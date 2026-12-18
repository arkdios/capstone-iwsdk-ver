// check-payload.test.js
// Checks the lists that go to the backend: failed_checks, passed_checks, check_diagnosis and check_targets.
import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateStage } from '../src/logic/lab-judge.js';
import { diagnosis, failedChecks, passedIds, targets } from '../src/logic/check-payload.js';

// Like Unity test set A-01 (Case A, pulley 1 at 120 degrees, pulley 2 at 35 instead of 30, scale slack),
// with pulley 2 also left unclamped, so a check without a case value fails too.
const A01_CHECKS = evaluateStage('connect-scale', {
  caseId: 'A',
  pulleys: [
    { id: 'pulley-1', angleDeg: 120, massKg: 0.2, clamped: true },
    { id: 'pulley-2', angleDeg: 35, massKg: 0.2, clamped: false },
  ],
  scaleAttached: true,
  scaleReadingN: 0,
});

test('failedChecks lists id, actual, limit and unit of each failed check', () => {
  assert.deepEqual(failedChecks(A01_CHECKS), [
    { id: 'pulley-2-clamped', actual: 0, limit: 1, unit: 'yes/no' },
    { id: 'pulley-2-angle', actual: 35, limit: 2, unit: 'deg' },
    { id: 'scale-pulling', actual: 0, limit: 0.1, unit: 'N' },
  ]);
});

test('passedIds lists the checks that pass, in check order', () => {
  assert.deepEqual(passedIds(A01_CHECKS), [
    'pulley-1-clamped',
    'pulley-1-angle',
    'pulley-1-mass',
    'pulley-2-mass',
    'scale-attached',
  ]);
});

test('diagnosis names the part and what is wrong, with no numbers', () => {
  assert.deepEqual(diagnosis(A01_CHECKS), [
    { id: 'pulley-2-clamped', object_id: 'pulley-2', diagnosis: 'not-clamped' },
    { id: 'pulley-2-angle', object_id: 'pulley-2', diagnosis: 'angle-too-large' },
    { id: 'scale-pulling', object_id: 'spring-scale', diagnosis: 'scale-not-pulling' },
  ]);
});

test('targets holds only failed checks that have a case value', () => {
  assert.deepEqual(targets(A01_CHECKS), [
    { id: 'pulley-2-angle', case_value: 30, error: 5, unit: 'deg' },
    { id: 'scale-pulling', case_value: 0.1, error: -0.1, unit: 'N' },
  ]);
});

test('a step that is done reports no failed checks, diagnosis or targets', () => {
  assert.deepEqual(failedChecks(A01_CHECKS, true), []);
  assert.deepEqual(diagnosis(A01_CHECKS, true), []);
  assert.deepEqual(targets(A01_CHECKS, true), []);
  assert.equal(passedIds(A01_CHECKS).length, 5);
});

test('a check with no subject or diagnosis gives empty text', () => {
  const bare = [{ id: 'x', unit: 'yes/no', passed: false, actual: 0, limit: 1 }];
  assert.deepEqual(diagnosis(bare), [{ id: 'x', object_id: '', diagnosis: '' }]);
  assert.deepEqual(targets(bare), []);
});
