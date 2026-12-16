// slot-math.test.js
// Checks the slot maths: wrapping, angle of a point, snapping, round trips and the yaw.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SLOT_COUNT,
  angleToSlot,
  pointToAngleDeg,
  slotToAngleDeg,
  slotToPoint,
  slotToYaw,
  wrapDegrees,
} from '../src/logic/slot-math.js';

const CENTER_X = 0;
const CENTER_Z = -1.2;
const EPSILON = 1e-9;

test('wrapDegrees keeps angles in 0 to 359', () => {
  assert.equal(wrapDegrees(-5), 355);
  assert.equal(wrapDegrees(360), 0);
  assert.equal(wrapDegrees(725), 5);
  assert.equal(wrapDegrees(0), 0);
});

test('pointToAngleDeg follows the slides: toward 0, left 90, away 180, right 270', () => {
  assert.equal(pointToAngleDeg(0, CENTER_Z + 1, CENTER_X, CENTER_Z), 0);
  assert.equal(pointToAngleDeg(-1, CENTER_Z, CENTER_X, CENTER_Z), 90);
  assert.equal(pointToAngleDeg(0, CENTER_Z - 1, CENTER_X, CENTER_Z), 180);
  assert.equal(pointToAngleDeg(1, CENTER_Z, CENTER_X, CENTER_Z), 270);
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

test('slotToPoint puts slot 0 toward the viewer and slot 18 on the left', () => {
  const near = slotToPoint(0, 0.5, CENTER_X, CENTER_Z);
  assert.ok(Math.abs(near.x) < EPSILON);
  assert.ok(Math.abs(near.z - (CENTER_Z + 0.5)) < EPSILON);
  const left = slotToPoint(18, 0.5, CENTER_X, CENTER_Z);
  assert.ok(Math.abs(left.x - -0.5) < EPSILON);
  assert.ok(Math.abs(left.z - CENTER_Z) < EPSILON);
});

test('every slot survives a round trip: slot to point to angle to slot', () => {
  for (let slot = 0; slot < SLOT_COUNT; slot++) {
    const point = slotToPoint(slot, 0.6, CENTER_X, CENTER_Z);
    const angle = pointToAngleDeg(point.x, point.z, CENTER_X, CENTER_Z);
    assert.equal(angleToSlot(angle), slot);
  }
});

test('slotToYaw turns local +x to point away from the centre', () => {
  for (let slot = 0; slot < SLOT_COUNT; slot++) {
    const yaw = slotToYaw(slot);
    // three.js rotation.y turns the vector (1, 0, 0) into (cos yaw, 0, -sin yaw).
    const facing = { x: Math.cos(yaw), z: -Math.sin(yaw) };
    const outward = slotToPoint(slot, 1, 0, 0);
    assert.ok(Math.abs(facing.x - outward.x) < EPSILON);
    assert.ok(Math.abs(facing.z - outward.z) < EPSILON);
  }
});
