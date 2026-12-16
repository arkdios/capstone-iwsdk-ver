// pulley-geometry.test.js
// Checks that the string points lie on the pulley wheel and that the outer point is the hook.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HOOK_RADIUS,
  HOOK_TOP_Y,
  PULLEY_AXLE_OUT,
  PULLEY_AXLE_UP,
  PULLEY_WHEEL_RADIUS,
  TABLE_RADIUS,
  TABLE_X,
  TABLE_Y,
  TABLE_Z,
} from '../src/table-constants.js';
import { pulleyStringPoints } from '../src/logic/pulley-geometry.js';
import { SLOT_COUNT } from '../src/logic/slot-math.js';

const EPSILON = 1e-9;

// Distance of a point from the table centre, along the floor.
function radialDistance(point) {
  return Math.hypot(point.x - TABLE_X, point.z - TABLE_Z);
}

test('the outer point is the hook: same radius and height as a hanging mass uses', () => {
  for (let slot = 0; slot < SLOT_COUNT; slot++) {
    const { outer } = pulleyStringPoints(slot);
    assert.ok(Math.abs(radialDistance(outer) - HOOK_RADIUS) < EPSILON);
    assert.ok(Math.abs(outer.y - HOOK_TOP_Y) < EPSILON);
  }
});

test('all three points lie on the wheel circle, one wheel radius from the axle', () => {
  const axleRadius = TABLE_RADIUS + PULLEY_AXLE_OUT;
  const axleY = TABLE_Y + PULLEY_AXLE_UP;
  for (const slot of [0, 6, 24, 47]) {
    const { top, shoulder, outer } = pulleyStringPoints(slot);
    for (const point of [top, shoulder, outer]) {
      const offsetOut = radialDistance(point) - axleRadius;
      const offsetUp = point.y - axleY;
      assert.ok(Math.abs(Math.hypot(offsetOut, offsetUp) - PULLEY_WHEEL_RADIUS) < EPSILON);
    }
  }
});

test('the top point is the highest of the three', () => {
  const { top, shoulder, outer } = pulleyStringPoints(10);
  assert.ok(top.y > shoulder.y);
  assert.ok(shoulder.y > outer.y);
});
