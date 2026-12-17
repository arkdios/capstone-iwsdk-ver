// string-shape.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { TENSION_FULL_N, slackPoints, tensionLook } from '../src/logic/string-shape.js';
import { restingHeight } from '../src/logic/placement-rules.js';
import { TABLE_X, TABLE_Y, TABLE_Z } from '../src/table-constants.js';

test('tension look grows with the pull and stops at full tension', () => {
  assert.equal(tensionLook(0).share, 0);
  assert.equal(tensionLook(0).thickness, 1);
  assert.ok(tensionLook(2).share > 0 && tensionLook(2).share < 1);
  assert.equal(tensionLook(TENSION_FULL_N * 3).share, 1);
  assert.ok(tensionLook(3).thickness > tensionLook(1).thickness);
});

test('a loose string keeps both ends where they are', () => {
  const ends = [{ x: 0, y: 1.5, z: -2 }, { x: 1, y: 1.5, z: -2 }];
  const points = slackPoints(ends, 0.2);
  assert.deepEqual(points[0], ends[0]);
  assert.deepEqual(points[points.length - 1], ends[1]);
});

test('a loose string sags in the middle; a taut one (no slack) does not', () => {
  const ends = [{ x: 3, y: 2, z: 0 }, { x: 4, y: 2, z: 0 }]; // far from every solid
  const loose = slackPoints(ends, 0.3);
  const flat = slackPoints(ends, 0);
  assert.ok(loose[Math.floor(loose.length / 2)].y < 1.9);
  assert.ok(flat.every((point) => Math.abs(point.y - 2) < 1e-9));
});

test('a loose string never goes below the table top', () => {
  const ends = [{ x: TABLE_X - 0.3, y: TABLE_Y + 0.009, z: TABLE_Z }, { x: TABLE_X + 0.3, y: TABLE_Y + 0.009, z: TABLE_Z }];
  const points = slackPoints(ends, 0.4);
  for (const point of points) {
    assert.ok(point.y >= restingHeight(point.x, point.z, point.y) - 1e-9);
    assert.ok(point.y >= TABLE_Y);
  }
});
