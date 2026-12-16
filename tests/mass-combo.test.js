// mass-combo.test.js
// Checks the mix of 50 g, 100 g and 200 g masses for each total in Table 1.
import test from 'node:test';
import assert from 'node:assert/strict';
import { massCombination } from '../src/logic/mass-combo.js';

test('single masses are used alone', () => {
  assert.deepEqual(massCombination(200), [200]);
  assert.deepEqual(massCombination(100), [100]);
  assert.deepEqual(massCombination(50), [50]);
});

test('150 g is 100 g and 50 g', () => {
  assert.deepEqual(massCombination(150), [100, 50]);
});

test('300 g is 200 g and 100 g', () => {
  assert.deepEqual(massCombination(300), [200, 100]);
});

test('a total the masses cannot make gives an empty list', () => {
  assert.deepEqual(massCombination(75), []);
  assert.deepEqual(massCombination(0), []);
});
