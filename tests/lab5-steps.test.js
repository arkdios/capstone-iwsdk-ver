// lab5-steps.test.js
// Checks the step list (ids as in Unity) and which stage the student is on.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_STEPS,
  STAGES,
  STEP_COUNT,
  currentStage,
  stageTitle,
  stepId,
  stepIndex,
} from '../src/logic/lab5-steps.js';

// A correct Case A at equilibrium, nothing recorded yet. `changes` replaces top-level fields.
function caseA(changes = {}) {
  return {
    caseId: 'A',
    pulleys: [
      { id: 'pulley-1', angleDeg: 30, massKg: 0.2, clamped: true },
      { id: 'pulley-2', angleDeg: 120, massKg: 0.2, clamped: true },
    ],
    scaleAttached: true,
    scaleReadingN: 2.77,
    scaleSpreadN: 0.02,
    scaleAngleDeg: 255,
    scaleStringLengthM: 1.3,
    ringOffsetM: 0.001,
    ringSpreadM: 0.0005,
    windowFull: true,
    validRecordsForCase: 0,
    ...changes,
  };
}

// Case A with pulley 1 carrying this mass.
function caseAWithMass(massKg, changes = {}) {
  const reading = caseA(changes);
  return { ...reading, pulleys: [{ ...reading.pulleys[0], massKg }, reading.pulleys[1]] };
}

test('the four stages come in lab order, with no setup step', () => {
  assert.deepEqual(STAGES, ['configure-masses', 'connect-scale', 'equilibrium', 'record']);
});

test('step ids match the Unity build', () => {
  assert.equal(stepId('A', 'connect-scale'), 'case-a-connect-scale');
  assert.equal(stepId('D', 'record'), 'case-d-record');
  assert.equal(stepId('b', 'configure-masses'), 'case-b-configure-masses');
  assert.throws(() => stepId('A', 'setup'), RangeError);
  assert.throws(() => stepId('A', 'done'), RangeError);
});

test('every stage has a short plain HUD title', () => {
  for (const stage of [...STAGES, 'done']) {
    const title = stageTitle(stage);
    assert.ok(title.length > 0 && title.length <= 24, stage);
    assert.match(title, /^[\x20-\x7E]+$/);
  }
  assert.throws(() => stageTitle('setup'), RangeError);
});

test('ALL_STEPS holds 16 steps, Case A to D, four stages each', () => {
  assert.equal(STEP_COUNT, 16);
  assert.equal(ALL_STEPS.length, STEP_COUNT);
  assert.deepEqual(ALL_STEPS[0], {
    id: 'case-a-configure-masses',
    caseId: 'A',
    stage: 'configure-masses',
    title: 'Case A: Set pulleys and masses',
  });
  assert.equal(ALL_STEPS[15].id, 'case-d-record');
  assert.deepEqual(
    ALL_STEPS.map((step) => step.caseId).join(''),
    'AAAABBBBCCCCDDDD',
  );
  ALL_STEPS.forEach((step, index) => assert.equal(step.id, stepId(step.caseId, step.stage), `step ${index}`));
});

test('stepIndex finds a step in ALL_STEPS', () => {
  assert.equal(stepIndex('A', 'configure-masses'), 0);
  assert.equal(stepIndex('B', 'configure-masses'), 4);
  assert.equal(stepIndex('C', 'equilibrium'), 10);
  assert.equal(stepIndex('D', 'record'), 15);
  assert.equal(stepIndex('E', 'record'), -1);
});

test('currentStage is the first stage that still fails', () => {
  assert.equal(currentStage(caseAWithMass(0.15)), 'configure-masses');
  assert.equal(currentStage(caseA({ scaleReadingN: 0 })), 'connect-scale');
  assert.equal(currentStage(caseA({ ringOffsetM: 0.014 })), 'equilibrium');
  assert.equal(currentStage(caseA({ windowFull: false })), 'equilibrium');
  assert.equal(currentStage(caseA()), 'record');
});

test('currentStage is done once the case has a saved record', () => {
  assert.equal(currentStage(caseA({ validRecordsForCase: 1 })), 'done');
  assert.equal(currentStage(caseA({ validRecordsForCase: 1, scaleReadingN: 0 })), 'done');
});

test('a held measurement lets the student let go of the scale and press Record', () => {
  const letGo = caseA({ measurementReady: true, scaleReadingN: 0, ringOffsetM: 0.05, windowFull: false });
  assert.equal(currentStage(letGo), 'record');
  assert.equal(currentStage(caseAWithMass(0.15, { measurementReady: true })), 'configure-masses');
});
