// placement-rules.test.js
// Checks that parts rest on the bench and the table, cannot pass through them, and fall.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isBlocked,
  moveWithCollision,
  resolveDrag,
  restingHeight,
  stepFall,
} from '../src/logic/placement-rules.js';
import {
  BENCH_DEPTH,
  BENCH_TOP_Y,
  BENCH_WIDTH,
  TABLE_RADIUS,
  TABLE_THICKNESS,
  TABLE_X,
  TABLE_Y,
  TABLE_Z,
} from '../src/table-constants.js';

const MASS = { radius: 0.065, height: 0.175 }; // the 200 g mass
// A lift (above the bench) that pushes the top of the mass 5 cm into the table slab.
const INTO_SLAB = TABLE_Y - TABLE_THICKNESS - MASS.height + 0.05 - BENCH_TOP_Y;
const FAR_X = TABLE_X + BENCH_WIDTH; // well outside the bench
const BENCH_SPOT_X = TABLE_X - 0.95;
const BENCH_SPOT_Z = TABLE_Z + 0.55;

test('a part above the bench lands on the bench top', () => {
  assert.equal(restingHeight(BENCH_SPOT_X, BENCH_SPOT_Z, BENCH_TOP_Y + 0.5), BENCH_TOP_Y);
});

test('a part above the table top lands on the table top', () => {
  assert.equal(restingHeight(TABLE_X, TABLE_Z, TABLE_Y + 0.3), TABLE_Y);
});

test('a part outside the bench falls to the floor', () => {
  assert.equal(restingHeight(FAR_X, TABLE_Z, 1.5), 0);
});

test('a part under the table rests on the bench, not on the table', () => {
  assert.equal(restingHeight(TABLE_X, TABLE_Z, BENCH_TOP_Y), BENCH_TOP_Y);
});

test('a part cannot sink into the bench', () => {
  assert.equal(isBlocked(BENCH_SPOT_X, BENCH_SPOT_Z, BENCH_TOP_Y - 0.1, MASS.radius, MASS.height), true);
  assert.equal(isBlocked(BENCH_SPOT_X, BENCH_SPOT_Z, BENCH_TOP_Y, MASS.radius, MASS.height), false);
});

test('a mass on the bench can slide under the table top', () => {
  assert.equal(isBlocked(TABLE_X, TABLE_Z, BENCH_TOP_Y, MASS.radius, MASS.height), false);
});

test('a mass held at bench height cannot go up through the table top', () => {
  // Its top would reach the table slab, so lift it higher first.
  assert.equal(isBlocked(TABLE_X, TABLE_Z, BENCH_TOP_Y + INTO_SLAB, MASS.radius, MASS.height), true);
});

test('a mass lifted above the table top can pass over it', () => {
  assert.equal(isBlocked(TABLE_X, TABLE_Z, TABLE_Y + 0.05, MASS.radius, MASS.height), false);
});

test('a part hanging beside the bench edge is free', () => {
  const x = TABLE_X + BENCH_WIDTH / 2 + MASS.radius + 0.05;
  assert.equal(isBlocked(x, TABLE_Z, 0, MASS.radius, MASS.height), false);
});

test('a move into the bench body is turned into a slide or a stop', () => {
  const from = { x: BENCH_SPOT_X, z: TABLE_Z + BENCH_DEPTH / 2 + MASS.radius + 0.1, bottomY: 0.2 };
  const wanted = { x: BENCH_SPOT_X, z: TABLE_Z + BENCH_DEPTH / 2 - 0.3, bottomY: 0.2 };
  const spot = moveWithCollision(from, wanted, MASS.radius, MASS.height);
  assert.deepEqual(spot, from);
});

test('resolveDrag lifts a part that would sink into a surface', () => {
  const from = { x: BENCH_SPOT_X, z: BENCH_SPOT_Z, bottomY: BENCH_TOP_Y };
  const wanted = { x: BENCH_SPOT_X + 0.1, z: BENCH_SPOT_Z, bottomY: BENCH_TOP_Y - 0.05 };
  const spot = resolveDrag(from, wanted, MASS.radius, MASS.height);
  assert.equal(spot.bottomY, BENCH_TOP_Y);
  assert.equal(spot.x, BENCH_SPOT_X + 0.1);
});

test('a mass pushed at the table rim at bench height is stopped by the table top', () => {
  // Start beside the table, lifted so its top would touch the table slab as it moves in.
  const from = { x: TABLE_X + TABLE_RADIUS + MASS.radius + 0.05, z: TABLE_Z, bottomY: BENCH_TOP_Y + INTO_SLAB };
  const wanted = { x: TABLE_X, z: TABLE_Z, bottomY: BENCH_TOP_Y + INTO_SLAB };
  const spot = resolveDrag(from, wanted, MASS.radius, MASS.height);
  assert.ok(Math.hypot(spot.x - TABLE_X, spot.z - TABLE_Z) >= TABLE_RADIUS + MASS.radius - 1e-9);
});

test('stepFall speeds up and then lands exactly on the rest height', () => {
  let state = { bottomY: 1.1, speed: 0, landed: false };
  let frames = 0;
  while (!state.landed && frames < 1000) {
    state = stepFall(state.bottomY, state.speed, 1 / 60, BENCH_TOP_Y);
    frames += 1;
  }
  assert.equal(state.landed, true);
  assert.equal(state.bottomY, BENCH_TOP_Y);
  assert.equal(state.speed, 0);
  assert.ok(frames > 10 && frames < 60);
});

test('a dragged part cannot leave the room', async () => {
  const { keepInRoom } = await import('../src/logic/placement-rules.js');
  const { ROOM_FRONT_Z, ROOM_HALF_WIDTH } = await import('../src/table-constants.js');
  const spot = keepInRoom({ x: 9, z: -9, bottomY: 1 }, 0.1);
  assert.equal(spot.x, ROOM_HALF_WIDTH - 0.1);
  assert.equal(spot.z, ROOM_FRONT_Z + 0.1);
  assert.equal(spot.bottomY, 1);
});
