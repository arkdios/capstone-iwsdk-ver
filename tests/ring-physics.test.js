// ring-physics.test.js
// Checks the ring balance and the spring scale model.
import test from 'node:test';
import assert from 'node:assert/strict';
import { armHang, maxHang } from '../src/logic/lab-geometry.js';
import {
  RING_REACH,
  SCALE_MAX_EXTENSION,
  SCALE_SPRING_RATE,
  SCALE_STRING_LENGTH,
  constrainRing,
  limitScaleHand,
  netForce,
  pullInScale,
  scaleStringState,
  stepRing,
} from '../src/logic/ring-physics.js';
import { slotToPoint } from '../src/logic/slot-math.js';
import { GRAVITY } from '../src/logic/placement-rules.js';
import { BENCH_TOP_Y, BENCH_WIDTH, TABLE_X, TABLE_Y, TABLE_Z } from '../src/table-constants.js';

const CENTRE = { x: TABLE_X, z: TABLE_Z };
const CASE_A = [
  { slot: 6, masses: [200] }, // 30 degrees
  { slot: 24, masses: [200] }, // 120 degrees
];
const HAND_HEIGHT = TABLE_Y + 0.03;

// A hand position on the 255 degree line (opposite the pull of case A), at a flat distance from the table centre.
function handAt(radius, slot = 51) {
  const spot = slotToPoint(slot, radius, TABLE_X, TABLE_Z);
  return { x: spot.x, y: HAND_HEIGHT, z: spot.z };
}

function run(ring, arms, hand, seconds) {
  let spot = ring;
  for (let i = 0; i < seconds * 60; i++) spot = stepRing(spot, arms, hand, 1 / 60);
  return spot;
}

test('a loose scale does not pull', () => {
  const state = scaleStringState(CENTRE, { x: 0.45, y: 0.7, z: -0.45 }); // on the bench
  assert.equal(state.taut, false);
  assert.equal(state.forceN, 0);
  assert.ok(state.slack > 0);
});

test('past the string length the spring stretches, and the force grows with the distance', () => {
  const near = scaleStringState(CENTRE, handAt(1.45));
  const far = scaleStringState(CENTRE, handAt(1.55));
  assert.ok(near.taut && far.taut);
  assert.ok(far.forceN > near.forceN && near.forceN > 0);
  const extra = far.route.length - near.route.length;
  assert.ok(Math.abs(far.forceN - near.forceN - extra * SCALE_SPRING_RATE) < 1e-9);
});

test('the string itself never gets longer than its length', () => {
  const state = scaleStringState(CENTRE, handAt(1.6));
  const first = Math.hypot(state.route.rim.x - CENTRE.x, state.route.rim.z - CENTRE.z);
  const second = Math.hypot(
    state.stringEnd.x - state.route.rim.x,
    state.stringEnd.y - state.route.rim.y,
    state.stringEnd.z - state.route.rim.z,
  );
  assert.ok(Math.abs(first + second - SCALE_STRING_LENGTH) < 0.01, `${first + second}`);
});

test('the hand cannot go farther than the rod allows, and then the scale shows 6 N', () => {
  const limited = limitScaleHand(CENTRE, handAt(3));
  const state = scaleStringState(CENTRE, limited);
  assert.ok(Math.abs(state.forceN - 6) < 0.01, `force ${state.forceN}`);
  assert.equal(limitScaleHand(CENTRE, handAt(1.0)).x, handAt(1.0).x); // inside the range: unchanged
  assert.ok(SCALE_MAX_EXTENSION > 0);
});

test('without a scale the ring is pulled toward the masses and stops against the centre post', () => {
  const end = run(CENTRE, CASE_A, null, 4);
  const moved = Math.hypot(end.x - CENTRE.x, end.z - CENTRE.z);
  assert.ok(moved > RING_REACH - 1e-3, `moved only ${moved}`); // the wire rests on the post
  assert.ok(moved <= RING_REACH + 1e-9); // and never passes through it
  for (const arm of CASE_A) assert.ok(armHang(end, arm.slot) <= maxHang(arm.masses) + 1e-6);
  // The ring went toward the 75 degree line (between the two pulleys).
  const direction = Math.atan2(-(end.x - CENTRE.x), end.z - CENTRE.z) * (180 / Math.PI);
  assert.ok(Math.abs(direction - 75) < 15, `direction ${direction}`);
});

test('case A: the ring balances in the centre when the scale pulls 2.77 N the right way', () => {
  const arms = CASE_A;
  const pullEach = 0.2 * GRAVITY;
  const wanted = 2 * pullEach * Math.cos((45 * Math.PI) / 180);
  // Find the hand distance that gives this force with the ring in the centre.
  let low = 1.2;
  let high = 1.8;
  for (let i = 0; i < 60; i++) {
    const mid = (low + high) / 2;
    if (scaleStringState(CENTRE, handAt(mid)).forceN < wanted) low = mid;
    else high = mid;
  }
  const hand = handAt((low + high) / 2);
  const start = { x: CENTRE.x + 0.08, z: CENTRE.z - 0.05 };
  const end = run(start, arms, hand, 6);
  const offset = Math.hypot(end.x - CENTRE.x, end.z - CENTRE.z);
  assert.ok(offset < 0.003, `ring is ${offset} m off the post`);
  assert.ok(Math.abs(scaleStringState(end, hand).forceN - wanted) < 0.05);
  assert.ok(Math.abs(wanted - 2.77) < 0.01);
});

test('a hand held still too close lets the ring drift; the ring finds a spring balance, not a runaway', () => {
  const hand = handAt(1.35);
  const end = run(CENTRE, CASE_A, hand, 6);
  const next = stepRing(end, CASE_A, hand, 1 / 60);
  assert.ok(Math.hypot(next.x - end.x, next.z - end.z) < 1e-4);
});

test('net force: one 200 g mass pulls 1.96 N toward its pulley', () => {
  const { fx, fz } = netForce(CENTRE, [{ slot: 18, masses: [200] }], null); // 90 degrees = left
  assert.ok(Math.abs(Math.hypot(fx, fz) - 0.2 * GRAVITY) < 1e-9);
  assert.ok(fx < 0 && Math.abs(fz) < 1e-6);
});

test('the ring cannot pass through the centre post: its wire stops at the post', () => {
  // Ring wire: 0.06 m to its middle, 0.009 m thick. Post: 0.018 m. So the centre moves 0.033 m at most.
  assert.ok(Math.abs(RING_REACH - 0.033) < 1e-9);
});

test('constrainRing keeps the ring around the post', () => {
  const far = constrainRing({ x: 5, z: -1.2 }, []);
  assert.ok(Math.hypot(far.x - TABLE_X, far.z - TABLE_Z) <= RING_REACH + 1e-9);
});

test('a scale nobody holds is dragged in until the string is loose again', () => {
  let hand = { x: 1.5, y: TABLE_Y + 0.03, z: TABLE_Z };
  assert.ok(scaleStringState(CENTRE, hand).taut);
  for (let i = 0; i < 600 && scaleStringState(CENTRE, hand).taut; i++) hand = pullInScale(CENTRE, hand, 1 / 60);
  assert.equal(scaleStringState(CENTRE, hand).taut, false);
  assert.equal(scaleStringState(CENTRE, hand).forceN, 0);
});

test('a loose scale stays where it is', () => {
  const hand = { x: 0.45, y: 0.7, z: -0.45 };
  assert.equal(pullInScale(CENTRE, hand, 1 / 60), hand);
});

test('a scale on the floor past the bench: the string bends over the bench edge, not through it', () => {
  const hand = { x: TABLE_X + 1.5, y: 0.05, z: TABLE_Z }; // right of the bench, near the floor
  const state = scaleStringState(CENTRE, hand);
  assert.equal(state.route.corners.length, 2); // the table rim, then the bench edge
  const edge = state.route.corners[1];
  assert.ok(Math.abs(edge.x - (TABLE_X + BENCH_WIDTH / 2)) < 1e-9);
  assert.ok(edge.y > BENCH_TOP_Y);
  // No drawn piece of string dips below the bench top while it is over the bench.
  for (const point of state.drawPoints) {
    if (Math.abs(point.x - TABLE_X) < BENCH_WIDTH / 2 - 1e-6) assert.ok(point.y >= BENCH_TOP_Y, `point ${JSON.stringify(point)}`);
  }
});

test('a scale on the bench top needs no bench corner', () => {
  const hand = { x: TABLE_X + 0.95, y: BENCH_TOP_Y, z: TABLE_Z + 0.25 };
  assert.equal(scaleStringState(CENTRE, hand).route.corners.length, 1);
});
