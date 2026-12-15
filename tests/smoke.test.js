// smoke.test.js
// Checks that Node's built-in test runner works in this project.
import test from 'node:test';
import assert from 'node:assert/strict';

test('node test runner works', () => {
  assert.equal(1 + 1, 2);
});