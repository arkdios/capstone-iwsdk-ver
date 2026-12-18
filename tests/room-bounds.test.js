// room-bounds.test.js
// The VR head must stay inside the four walls.
import test from 'node:test';
import assert from 'node:assert/strict';
import { WALL_MARGIN, headCorrection } from '../src/logic/room-bounds.js';
import { ROOM_BACK_Z, ROOM_FRONT_Z, ROOM_HALF_WIDTH } from '../src/table-constants.js';

test('a head inside the room needs no move', () => {
  assert.deepEqual(headCorrection({ x: 0, z: 0 }), { dx: 0, dz: 0 });
});

test('a head through the right wall is pushed back left, to the margin', () => {
  const { dx, dz } = headCorrection({ x: ROOM_HALF_WIDTH + 0.4, z: 0 });
  assert.ok(Math.abs(dx - -(0.4 + WALL_MARGIN)) < 1e-9);
  assert.equal(dz, 0);
});

test('a head through the front wall is pushed back toward the user start', () => {
  const { dz } = headCorrection({ x: 0, z: ROOM_FRONT_Z - 1 });
  assert.ok(Math.abs(dz - (1 + WALL_MARGIN)) < 1e-9);
});

test('a head in a corner is pushed out of both walls', () => {
  const { dx, dz } = headCorrection({ x: -ROOM_HALF_WIDTH - 0.1, z: ROOM_BACK_Z + 0.1 });
  assert.ok(dx > 0 && dz < 0);
});
