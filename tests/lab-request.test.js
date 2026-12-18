// lab-request.test.js
// Checks the help request the page sends to John's backend: the fields his schema needs are there,
// and the hint level hides the diagnosis and the targets like the Unity HintLadder did.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildLabRequest } from '../src/assistant/lab-request.js';
import { evaluateStage } from '../src/logic/lab-judge.js';

// Case A with pulley 2 at the wrong angle and the scale not pulling yet.
const READING = {
  caseId: 'A',
  pulleys: [
    { id: 'pulley-1', angleDeg: 30, massKg: 0.2, clamped: true },
    { id: 'pulley-2', angleDeg: 155, massKg: 0.2, clamped: true },
  ],
  scaleAttached: true,
  scaleReadingN: 0,
  scaleSpreadN: 0,
  scaleAngleDeg: 0,
  scaleStringLengthM: 0,
  ringOffsetM: 0.05,
  ringSpreadM: 0,
  windowFull: true,
  validRecordsForCase: 0,
};

// What describeLab() gives for that setup (positions in metres from the table centre).
const LAB = {
  ring: { x: 0.01, y: 0, z: 0.04 },
  pulleys: [
    { id: 'pulley-1', angleDeg: 30, hook: { x: -0.4, y: 0, z: 0.7 }, massIds: ['mass-1-200g'], tensionN: 1.96 },
    { id: 'pulley-2', angleDeg: 155, hook: { x: -0.3, y: 0, z: -0.7 }, massIds: ['mass-2-200g'], tensionN: 1.96 },
  ],
  masses: [
    { id: 'mass-1-200g', kg: 0.2, position: { x: -0.4, y: -0.3, z: 0.7 }, pulleyId: 'pulley-1', held: false },
    { id: 'mass-2-200g', kg: 0.2, position: { x: -0.3, y: -0.3, z: -0.7 }, pulleyId: 'pulley-2', held: false },
    { id: 'mass-3-100g', kg: 0.1, position: { x: 1, y: 0, z: 0 }, pulleyId: null, held: false },
  ],
  scale: { position: { x: 1.2, y: 0.1, z: 0.3 }, readingN: 0, attached: true, taut: false, angleDeg: 0, held: false },
};

const STEP = {
  caseId: 'A',
  stage: 'configure-masses',
  stepId: 'case-a-configure-masses',
  previousStepId: '',
  stepIndex: 0,
  stepCount: 16,
  stepElapsedS: 12.34,
};

function request(hintLevel, questionType = 'what_next') {
  return buildLabRequest({
    session: { sessionId: 'session-test', requestId: 1, tMs: 5000 },
    questionType,
    hintLevel,
    step: STEP,
    checks: evaluateStage('configure-masses', READING),
    lab: LAB,
    events: [{ tMs: 4000, type: 'case-selected', subject: 'case-a', detail: '' }],
    perf: { fps: 60, frameMsAvg: 16.7, frameMsMax: 20 },
  });
}

test('the request has every field the backend schema needs', () => {
  const body = request(1);
  for (const key of [
    'session_id', 'request_id', 'condition', 'question_type', 'question', 't_ms', 'current_step',
    'previous_step', 'previous_action', 'held_object', 'selected_object', 'ring_position', 'pulleys',
    'masses', 'spring_scale', 'recent_events', 'perf',
  ]) {
    assert.ok(Object.hasOwn(body, key), `missing ${key}`);
  }
  assert.equal(body.question, 'What should I do next?');
  assert.equal(body.current_step, 'case-a-configure-masses');
  assert.equal(body.case_id, 'A');
  assert.equal(body.step_elapsed_s, 12.3);
  assert.equal(body.spring_scale.reading_n, 0);
  assert.equal(body.strings.length, 3); // two pulley strings and the scale string
  assert.equal(body.strings[2].from, 'ring');
});

test('the failed pulley angle is sent at every level', () => {
  const ids = request(1).failed_checks.map((check) => check.id);
  assert.ok(ids.includes('pulley-2-angle'), ids.join(','));
});

test('level 1 hides the diagnosis and the targets', () => {
  const body = request(1);
  assert.equal(body.hint_level, 1);
  assert.deepEqual(body.check_diagnosis, []);
  assert.deepEqual(body.check_targets, []);
});

test('level 2 adds the diagnosis but not the targets', () => {
  const body = request(2);
  assert.ok(body.check_diagnosis.length > 0);
  assert.deepEqual(body.check_targets, []);
});

test('level 3 adds the targets, with the case angle of pulley 2', () => {
  const target = request(3).check_targets.find((item) => item.id === 'pulley-2-angle');
  assert.ok(target, 'no target for pulley-2-angle');
  assert.equal(target.case_value, 120);
});
