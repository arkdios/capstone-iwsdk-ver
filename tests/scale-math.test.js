// scale-math.test.js
// Checks how a force becomes a tab position on the 0 to 6 N scale.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SCALE_MAX_N, clampForce, forceToFraction } from '../src/logic/scale-math.js';

test('the scale reads up to 6 N, like the lab scale', () => {
  assert.equal(SCALE_MAX_N, 6);
});

test('0 N sits at the start and 6 N at the end', () => {
  assert.equal(forceToFraction(0), 0);
  assert.equal(forceToFraction(6), 1);
});

test('3 N sits in the middle', () => {
  assert.equal(forceToFraction(3), 0.5);
});

test('a force below 0 or above 6 N is held at the ends', () => {
  assert.equal(clampForce(-1), 0);
  assert.equal(clampForce(9), 6);
  assert.equal(forceToFraction(12), 1);
});
