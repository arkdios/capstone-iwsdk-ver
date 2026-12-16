// clamp-disc.test.js
// Checks that points are kept inside a circle on the table.
import test from 'node:test';
import assert from 'node:assert/strict';
import { clampToDisc } from '../src/logic/clamp-disc.js';

test('a point inside the disc is returned unchanged', () => {
  assert.deepEqual(clampToDisc(0.1, -1.1, 0, -1.2, 0.5), { x: 0.1, z: -1.1 });
});

test('a point on the edge is returned unchanged', () => {
  assert.deepEqual(clampToDisc(0.5, -1.2, 0, -1.2, 0.5), { x: 0.5, z: -1.2 });
});

test('a far point is pulled to the nearest point on the edge', () => {
  const spot = clampToDisc(10, -1.2, 0, -1.2, 0.5);
  assert.ok(Math.abs(spot.x - 0.5) < 1e-9);
  assert.ok(Math.abs(spot.z - -1.2) < 1e-9);
});

test('the clamped point keeps the direction from the centre', () => {
  const spot = clampToDisc(3, 3 - 1.2, 0, -1.2, 1);
  assert.ok(Math.abs(spot.x - Math.SQRT1_2) < 1e-9);
  assert.ok(Math.abs(spot.z - (Math.SQRT1_2 - 1.2)) < 1e-9);
});

test('a point at the centre stays at the centre', () => {
  assert.deepEqual(clampToDisc(0, -1.2, 0, -1.2, 0.5), { x: 0, z: -1.2 });
});