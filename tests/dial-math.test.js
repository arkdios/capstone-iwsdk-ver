// dial-math.test.js
// Checks the needle angle for a force on the dial.
import test from 'node:test';
import assert from 'node:assert/strict';
import { clampForce, forceToNeedleDeg } from '../src/logic/dial-math.js';

const MAX_N = 5;

test('0 N points to the start of the dial', () => {
  assert.equal(forceToNeedleDeg(0, MAX_N), -135);
});

test('the top force points to the end of the dial', () => {
  assert.equal(forceToNeedleDeg(MAX_N, MAX_N), 135);
});

test('half the top force points straight up', () => {
  assert.equal(forceToNeedleDeg(2.5, MAX_N), 0);
});

test('forces outside the dial are clamped, not extended', () => {
  assert.equal(forceToNeedleDeg(9, MAX_N), 135);
  assert.equal(forceToNeedleDeg(-1, MAX_N), -135);
  assert.equal(clampForce(7, MAX_N), 5);
  assert.equal(clampForce(-3, MAX_N), 0);
});