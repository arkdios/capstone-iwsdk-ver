// free-part.test.js
// Checks the loose-part behaviour: it follows a drag, cannot pass through the table or bench,
// falls when released, and can snap to a hook. The mouse and the 3D object are faked.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FreePart } from '../src/free-part.js';
import { BENCH_TOP_Y, TABLE_RADIUS, TABLE_THICKNESS, TABLE_X, TABLE_Y, TABLE_Z } from '../src/table-constants.js';

// A lift (above the bench) that pushes the top of a 200 g mass 5 cm into the table slab.
const INTO_SLAB = TABLE_Y - TABLE_THICKNESS - 0.175 + 0.05 - BENCH_TOP_Y;

const FRAME = 1 / 60;

// A stand-in for a 3D object: it only needs a position with set().
function fakeObject() {
  return {
    position: {
      x: 0,
      y: 0,
      z: 0,
      set(x, y, z) {
        this.x = x;
        this.y = y;
        this.z = z;
      },
    },
  };
}

// A stand-in for the mouse drag: it returns whatever target the test sets.
function fakeDrag() {
  return {
    target: null,
    lastLift: null,
    next(position, lift) {
      this.lastLift = lift;
      return this.target;
    },
    end() {},
  };
}

// A part like the 200 g mass: origin at the hook top, 0.175 m above its lowest point.
function makeMass(options = {}) {
  const drag = fakeDrag();
  const part = new FreePart({
    object: fakeObject(),
    drag,
    radius: 0.065,
    height: 0.175,
    bottomOffset: 0.175,
    startSpot: { x: TABLE_X - 0.95, y: BENCH_TOP_Y + 0.175, z: TABLE_Z + 0.55 },
    ...options,
  });
  return { part, drag };
}

// Runs frames until the part stops falling.
function letFall(part) {
  for (let frame = 0; frame < 600 && part.state === 'falling'; frame++) part.update(FRAME, false, false);
}

test('the part starts at its start spot, resting', () => {
  const { part } = makeMass();
  assert.equal(part.state, 'resting');
  assert.equal(part.object.position.y, BENCH_TOP_Y + 0.175);
});

test('a held part follows the drag target', () => {
  const { part, drag } = makeMass();
  part.grab();
  drag.target = { x: TABLE_X - 0.8, y: BENCH_TOP_Y + 0.175, z: TABLE_Z + 0.6 };
  part.update(FRAME, true, false);
  assert.equal(part.object.position.x, TABLE_X - 0.8);
  assert.equal(part.object.position.z, TABLE_Z + 0.6);
});

test('Shift (lift mode) is passed to the drag', () => {
  const { part, drag } = makeMass();
  part.grab();
  drag.target = { x: part.object.position.x, y: part.object.position.y, z: part.object.position.z };
  part.update(FRAME, true, true);
  assert.equal(drag.lastLift, true);
});

test('a part let go above the bench falls and rests on the bench top', () => {
  const { part, drag } = makeMass();
  part.grab();
  drag.target = { x: TABLE_X - 0.8, y: BENCH_TOP_Y + 0.175 + 0.5, z: TABLE_Z + 0.6 };
  part.update(FRAME, true, true);
  part.update(FRAME, false, false); // the button is up: release
  assert.equal(part.state, 'falling');
  letFall(part);
  assert.equal(part.state, 'resting');
  assert.ok(Math.abs(part.object.position.y - (BENCH_TOP_Y + 0.175)) < 1e-9);
});

test('a part let go over the table top lands on the table top', () => {
  const { part, drag } = makeMass();
  part.grab();
  drag.target = { x: TABLE_X + 0.2, y: TABLE_Y + 0.175 + 0.3, z: TABLE_Z };
  part.update(FRAME, true, true);
  part.update(FRAME, false, false);
  letFall(part);
  assert.ok(Math.abs(part.object.position.y - (TABLE_Y + 0.175)) < 1e-9);
});

test('a part dragged low into the table rim is stopped outside the rim', () => {
  const { part, drag } = makeMass({
    startSpot: { x: TABLE_X + TABLE_RADIUS + 0.2, y: BENCH_TOP_Y + 0.175 + INTO_SLAB, z: TABLE_Z },
  });
  part.grab();
  drag.target = { x: TABLE_X, y: BENCH_TOP_Y + 0.175 + INTO_SLAB, z: TABLE_Z };
  part.update(FRAME, true, false);
  const distance = Math.hypot(part.object.position.x - TABLE_X, part.object.position.z - TABLE_Z);
  assert.ok(distance >= TABLE_RADIUS + 0.065 - 1e-9);
});

test('onRelease can place the part, and then it does not fall', () => {
  let called = 0;
  const { part, drag } = makeMass({
    onRelease: (released) => {
      called += 1;
      released.object.position.set(1, 1.02, -1);
      return true;
    },
  });
  part.grab();
  drag.target = { x: 0, y: 1.5, z: -1 };
  part.update(FRAME, true, true);
  part.update(FRAME, false, false);
  assert.equal(called, 1);
  assert.equal(part.state, 'placed');
  assert.equal(part.object.position.y, 1.02);
});

test('reset puts the part back at the start and clears the fall', () => {
  const { part, drag } = makeMass();
  part.grab();
  drag.target = { x: 5, y: 3, z: 5 };
  part.update(FRAME, true, true);
  part.reset();
  assert.equal(part.state, 'resting');
  assert.equal(part.object.position.x, TABLE_X - 0.95);
});

test('a VR hand can hold the part instead of the mouse, and the mouse drag is then left alone', () => {
  const { part, drag } = makeMass();
  const hand = fakeDrag();
  part.grab(hand);
  assert.equal(part.isHeldBy(hand), true);
  assert.equal(part.isHeldBy(drag), false);
  const start = part.object.position;
  hand.target = { x: start.x, y: start.y + 0.2, z: start.z };
  drag.target = { x: 99, y: 99, z: 99 }; // must be ignored while the hand holds the part
  part.update(FRAME, true, false);
  assert.ok(Math.abs(part.object.position.y - hand.target.y) < 1e-9, 'the part follows the hand');
  assert.notEqual(part.object.position.x, 99);
  part.update(FRAME, false, false); // the hand lets go
  assert.equal(part.state, 'falling');
  assert.equal(part.isHeldBy(hand), false);
});

test('grab() with no drag still uses the mouse drag', () => {
  const { part, drag } = makeMass();
  part.grab();
  assert.equal(part.isHeldBy(drag), true);
});
