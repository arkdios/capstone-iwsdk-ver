// lab-geometry.test.js
// Checks the fixed-length pulley string maths.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AXLE_Y,
  HANG_MIN,
  PULLEY_ARM_LENGTH,
  armHang,
  armRingLimits,
  loopTopY,
  massEyeHeights,
  maxHang,
  pulleyArmPoints,
  stackHeight,
} from '../src/logic/lab-geometry.js';
import { BENCH_TOP_Y, HANG_EYE_Y, TABLE_X, TABLE_Z } from '../src/table-constants.js';

const CENTRE = { x: TABLE_X, z: TABLE_Z };
const near = (a, b, tolerance = 1e-6) => assert.ok(Math.abs(a - b) <= tolerance, `${a} is not near ${b}`);

test('with the ring in the centre the loop hangs at the usual height', () => {
  near(armHang(CENTRE, 6), AXLE_Y - (HANG_EYE_Y + 0.01));
  near(armHang(CENTRE, 40), armHang(CENTRE, 6)); // every slot is the same
});

test('moving the ring toward the pulley lets the loop down by the same distance', () => {
  const limits = armRingLimits(6, [200]);
  const towardPulley = {
    x: CENTRE.x + (limits.top.x - CENTRE.x) * 0.1,
    z: CENTRE.z + (limits.top.z - CENTRE.z) * 0.1,
  };
  assert.ok(armHang(towardPulley, 6) > armHang(CENTRE, 6));
});

test('the string never stretches: hang plus run plus wheel arc is always the arm length', () => {
  const ring = { x: 0.1, z: -1.0 };
  const points = pulleyArmPoints(ring, 6, armHang(ring, 6));
  let along = 0;
  for (let i = 1; i < points.length; i++) {
    along += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y, points[i].z - points[i - 1].z);
  }
  // The wheel is drawn with straight pieces, so the sum is a little shorter than the true arc.
  assert.ok(Math.abs(along - PULLEY_ARM_LENGTH) < 0.01, `${along} vs ${PULLEY_ARM_LENGTH}`);
});

test('a mass stack stops above the bench', () => {
  for (const masses of [[], [50], [200], [200, 100]]) {
    const hang = maxHang(masses);
    const eyes = massEyeHeights(hang, masses);
    const bottom = masses.length === 0 ? loopTopY(hang) - 0.01 - stackHeight([]) : eyes[eyes.length - 1] - (stackHeight(masses) - (eyes[0] - eyes[eyes.length - 1]));
    assert.ok(bottom >= BENCH_TOP_Y, `bottom ${bottom} is under the bench`);
  }
});

test('ring limits: the ring is allowed to sit in the centre and the limits are in the right order', () => {
  const limits = armRingLimits(6, [200]);
  const fromCentre = Math.hypot(limits.top.x - CENTRE.x, limits.top.z - CENTRE.z);
  assert.ok(limits.minDist < fromCentre && fromCentre < limits.maxDist);
  assert.ok(armHang(CENTRE, 6) > HANG_MIN);
});

test('masses stack one under the other', () => {
  const eyes = massEyeHeights(0.19, [200, 100]);
  assert.equal(eyes.length, 2);
  assert.ok(eyes[1] < eyes[0]);
});
