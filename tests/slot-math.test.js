// slot-math.test.js
// Checks the slot maths: wrapping, angle of a point, snapping, and round trips.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SLOT_COUNT,
  angleToSlot,
  pointToAngleDeg,
  slotToAngleDeg,
  slotToPoint,
  wrapDegrees,
} from '../src/logic/slot-math.js';

const CENTER_X = 0;
const CENTER_Z = -1.2;

test('wrapDegrees keeps angles in 0 to 359', () => {
  assert.equal(wrapDegrees(-5), 355);
  assert.equal(wrapDegrees(360), 0);
  assert.equal(wrapDegrees(725), 5);
  assert.equal(wrapDegrees(0), 0);
});

test('pointToAngleDeg: right is 0, away is 90, left is 180, toward is 270', () => {
  assert.equal(pointToAngleDeg(1, CENTER_Z, CENTER_X, CENTER_Z), 0);
  assert.equal(pointToAngleDeg(0, CENTER_Z - 1, CENTER_X, CENTER_Z), 90);
  assert.equal(pointToAngleDeg(-1, CENTER_Z, CENTER_X, CENTER_Z), 180);
  assert.equal(pointToAngleDeg(0, CENTER_Z + 1, CENTER_X, CENTER_Z), 270);
});

test('angleToSlot rounds to the nearest 5 degrees', () => {
  assert.equal(angleToSlot(0), 0);
  assert.equal(angleToSlot(2.4), 0);
  assert.equal(angleToSlot(2.6), 1);
  assert.equal(angleToSlot(90), 18);
  assert.equal(angleToSlot(357.4), 71);
});

test('angleToSlot wraps 357.5 degrees and above back to slot 0', () => {
  assert.equal(angleToSlot(357.5), 0);
  assert.equal(angleToSlot(359.9), 0);
  assert.equal(angleToSlot(-1), 0);
});

test('slotToAngleDeg gives multiples of 5', () => {
  assert.equal(slotToAngleDeg(0), 0);
  assert.equal(slotToAngleDeg(1), 5);
  assert.equal(slotToAngleDeg(71), 355);
});

test('slotToPoint puts slot 0 on the right and slot 18 on the far side', () => {
  const right = slotToPoint(0, 0.5, CENTER_X, CENTER_Z);
  assert.ok(Math.abs(right.x - 0.5) < 1e-9);
  assert.ok(Math.abs(right.z - CENTER_Z) < 1e-9);
  const far = slotToPoint(18, 0.5, CENTER_X, CENTER_Z);
  assert.ok(Math.abs(far.x) < 1e-9);
  assert.ok(Math.abs(far.z - (CENTER_Z - 0.5)) < 1e-9);
});

test('every slot survives a round trip: slot to point to angle to slot', () => {
  for (let slot = 0; slot < SLOT_COUNT; slot++) {
    const point = slotToPoint(slot, 0.6, CENTER_X, CENTER_Z);
    const angle = pointToAngleDeg(point.x, point.z, CENTER_X, CENTER_Z);
    assert.equal(angleToSlot(angle), slot);
  }
});