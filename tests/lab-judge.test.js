// lab-judge.test.js
// Checks the rule-based judge against hand-made Case A to D setups, and against the Unity build's
// own payloads (the golden test) when backend/eval holds the Unity test set.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  DEFAULT_TOLERANCES,
  angleDistance,
  evaluateStage,
  measureEquilibrium,
  signedAngleDifference,
} from '../src/logic/lab-judge.js';
import { diagnosis, failedChecks, passedIds, targets } from '../src/logic/check-payload.js';

// A correct Case A at equilibrium. `changes` replaces top-level fields.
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

// The same reading with one pulley changed.
function withPulley(reading, index, changes) {
  const pulleys = reading.pulleys.map((pulley, i) => (i === index ? { ...pulley, ...changes } : pulley));
  return { ...reading, pulleys };
}

function failedIds(checks) {
  return checks.filter((check) => !check.passed).map((check) => check.id);
}

function checkById(checks, id) {
  return checks.find((check) => check.id === id);
}

// ---------- five hand-made Case A setups ----------

test('Case A, all right: every equilibrium check passes, in Unity order', () => {
  const checks = evaluateStage('equilibrium', caseA());
  assert.deepEqual(failedIds(checks), []);
  assert.deepEqual(
    checks.map((check) => check.id),
    [
      'pulley-1-clamped',
      'pulley-1-angle',
      'pulley-1-mass',
      'pulley-2-clamped',
      'pulley-2-angle',
      'pulley-2-mass',
      'scale-attached',
      'scale-pulling',
      'ring-centred',
      'ring-stable',
    ],
  );
  assert.ok(checks.every((check) => check.diagnosis === ''));
});

test('Case A, pulley 1 at 35 degrees: only the pulley 1 angle fails, too large by 5', () => {
  const checks = evaluateStage('configure-masses', withPulley(caseA(), 0, { angleDeg: 35 }));
  assert.deepEqual(failedIds(checks), ['pulley-1-angle']);
  assert.deepEqual(checkById(checks, 'pulley-1-angle'), {
    id: 'pulley-1-angle',
    unit: 'deg',
    passed: false,
    actual: 35,
    limit: 2,
    subject: 'pulley-1',
    diagnosis: 'angle-too-large',
    target: 30,
    error: 5,
  });
});

test('Case A, pulley 1 holds 150 g: only the pulley 1 mass fails, too light by 50 g', () => {
  const checks = evaluateStage('configure-masses', withPulley(caseA(), 0, { massKg: 0.15 }));
  assert.deepEqual(failedIds(checks), ['pulley-1-mass']);
  const mass = checkById(checks, 'pulley-1-mass');
  assert.equal(mass.diagnosis, 'mass-too-light');
  assert.equal(mass.actual, 0.15);
  assert.equal(mass.target, 0.2);
  assert.equal(mass.error, -0.05);
});

test('Case A, the loads swapped between the pulleys: still passes', () => {
  const swapped = caseA({
    pulleys: [
      { id: 'pulley-1', angleDeg: 120, massKg: 0.2, clamped: true },
      { id: 'pulley-2', angleDeg: 30, massKg: 0.2, clamped: true },
    ],
  });
  assert.deepEqual(failedIds(evaluateStage('equilibrium', swapped)), []);
});

test('Case A, the scale is slack: only scale-pulling fails, at connect scale', () => {
  const checks = evaluateStage('connect-scale', caseA({ scaleReadingN: 0 }));
  assert.deepEqual(failedIds(checks), ['scale-pulling']);
  const pulling = checkById(checks, 'scale-pulling');
  assert.equal(pulling.diagnosis, 'scale-not-pulling');
  assert.equal(pulling.target, 0.1);
  assert.equal(pulling.error, -0.1);
});

test('Case A, the ring is 14 mm off the post: only ring-centred fails (limit 10 mm)', () => {
  const checks = evaluateStage('equilibrium', caseA({ ringOffsetM: 0.014 }));
  assert.deepEqual(failedIds(checks), ['ring-centred']);
  const ring = checkById(checks, 'ring-centred');
  assert.equal(ring.actual, 14);
  assert.equal(ring.limit, 10);
  assert.equal(ring.target, 0);
  assert.equal(ring.error, 14);
  assert.equal(ring.diagnosis, 'ring-off-centre');
});

// ---------- more setups ----------

test('Case B, the 80 degree load on pulley 1 and the 30 degree load on pulley 2: passes', () => {
  const reading = caseA({
    caseId: 'B',
    pulleys: [
      { id: 'pulley-1', angleDeg: 80, massKg: 0.15, clamped: true },
      { id: 'pulley-2', angleDeg: 30, massKg: 0.2, clamped: true },
    ],
  });
  assert.deepEqual(failedIds(evaluateStage('configure-masses', reading)), []);
});

test('Unity A-01: pulley 1 at 120, pulley 2 at 35 fails pulley 2 against 30, not against 120', () => {
  const reading = caseA({
    pulleys: [
      { id: 'pulley-1', angleDeg: 120, massKg: 0.2, clamped: true },
      { id: 'pulley-2', angleDeg: 35, massKg: 0.2, clamped: true },
    ],
  });
  const checks = evaluateStage('configure-masses', reading);
  assert.deepEqual(failedIds(checks), ['pulley-2-angle']);
  assert.equal(checkById(checks, 'pulley-2-angle').target, 30);
});

test('an unclamped pulley fails its clamp check', () => {
  const checks = evaluateStage('configure-masses', withPulley(caseA(), 1, { clamped: false }));
  assert.deepEqual(failedIds(checks), ['pulley-2-clamped']);
  assert.equal(checkById(checks, 'pulley-2-clamped').diagnosis, 'not-clamped');
  assert.equal(checkById(checks, 'pulley-2-clamped').target, undefined);
});

test('a missing scale fails scale-attached, and scale-pulling says why', () => {
  const checks = evaluateStage('connect-scale', caseA({ scaleAttached: false }));
  assert.deepEqual(failedIds(checks), ['scale-attached', 'scale-pulling']);
  assert.equal(checkById(checks, 'scale-pulling').diagnosis, 'scale-not-attached');
});

test('the ring is not stable until the window is full and the ring stops moving', () => {
  assert.deepEqual(failedIds(evaluateStage('equilibrium', caseA({ windowFull: false }))), ['ring-stable']);
  const moving = evaluateStage('equilibrium', caseA({ ringSpreadM: 0.005 }));
  assert.deepEqual(failedIds(moving), ['ring-stable']);
  assert.equal(checkById(moving, 'ring-stable').actual, 5);
  assert.equal(checkById(moving, 'ring-stable').limit, 2);
  assert.equal(checkById(moving, 'ring-stable').target, undefined);
});

test('a spare pulley gets only a mass check, which expects 0 kg', () => {
  const spare = { id: 'pulley-3', angleDeg: 200, massKg: 0, clamped: true };
  const reading = caseA({ pulleys: [...caseA().pulleys, spare] });
  const checks = evaluateStage('configure-masses', reading);
  assert.deepEqual(failedIds(checks), []);
  assert.deepEqual(
    checks.filter((check) => check.subject === 'pulley-3').map((check) => check.id),
    ['pulley-3-mass'],
  );

  const loaded = evaluateStage('configure-masses', withPulley(reading, 2, { massKg: 0.1 }));
  assert.deepEqual(failedIds(loaded), ['pulley-3-mass']);
  assert.equal(checkById(loaded, 'pulley-3-mass').diagnosis, 'mass-too-heavy');
  assert.equal(checkById(loaded, 'pulley-3-mass').target, 0);
});

test('Case D with three pulleys in any order passes', () => {
  const reading = caseA({
    caseId: 'D',
    pulleys: [
      { id: 'pulley-1', angleDeg: 235, massKg: 0.3, clamped: true },
      { id: 'pulley-2', angleDeg: 40, massKg: 0.1, clamped: true },
      { id: 'pulley-3', angleDeg: 100, massKg: 0.2, clamped: true },
    ],
  });
  assert.deepEqual(failedIds(evaluateStage('configure-masses', reading)), []);
});

test('angles wrap around 0: Case C wants 5 degrees, 4 passes and 359 is too small', () => {
  const caseC = caseA({
    caseId: 'C',
    pulleys: [
      { id: 'pulley-1', angleDeg: 4, massKg: 0.2, clamped: true },
      { id: 'pulley-2', angleDeg: 95, massKg: 0.15, clamped: true },
    ],
  });
  assert.deepEqual(failedIds(evaluateStage('configure-masses', caseC)), []);
  const checks = evaluateStage('configure-masses', withPulley(caseC, 0, { angleDeg: 359 }));
  assert.deepEqual(failedIds(checks), ['pulley-1-angle']);
  assert.equal(checkById(checks, 'pulley-1-angle').diagnosis, 'angle-too-small');
  assert.equal(checkById(checks, 'pulley-1-angle').error, -6);
});

test('signedAngleDifference and angleDistance take the short way round', () => {
  assert.equal(signedAngleDifference(359, 1), -2);
  assert.equal(signedAngleDifference(1, 359), 2);
  assert.equal(signedAngleDifference(35, 30), 5);
  assert.equal(signedAngleDifference(180, 0), 180);
  assert.equal(angleDistance(359, 1), 2);
  assert.equal(angleDistance(10, 350), 20);
});

test('numbers are rounded to 3 decimals', () => {
  const reading = withPulley(caseA({ scaleReadingN: 2.77149 }), 0, { angleDeg: 30.00049 });
  const checks = evaluateStage('connect-scale', reading);
  assert.equal(checkById(checks, 'pulley-1-angle').actual, 30);
  assert.equal(checkById(checks, 'scale-pulling').actual, 2.771);
});

// ---------- stage composition ----------

test('each stage repeats the checks of the earlier stages', () => {
  const ids = (stage) => evaluateStage(stage, caseA()).map((check) => check.id);
  assert.equal(ids('configure-masses').length, 6);
  assert.deepEqual(ids('connect-scale'), [...ids('configure-masses'), 'scale-attached', 'scale-pulling']);
  assert.deepEqual(ids('equilibrium'), [...ids('connect-scale'), 'ring-centred', 'ring-stable']);
});

test('record: nothing saved shows what blocks a good reading', () => {
  const checks = evaluateStage('record', caseA({ ringOffsetM: 0.014 }));
  assert.equal(checks[0].id, 'measurement-recorded');
  assert.equal(checks[0].unit, 'rows');
  assert.equal(checks[0].diagnosis, 'not-recorded');
  assert.deepEqual(failedIds(checks), ['measurement-recorded', 'ring-centred']);
});

test('record: a held measurement or a saved record asks for nothing else', () => {
  const ready = evaluateStage('record', caseA({ measurementReady: true, ringOffsetM: 0.05 }));
  assert.deepEqual(failedIds(ready), ['measurement-recorded']);
  assert.equal(ready.length, 1);

  const saved = evaluateStage('record', caseA({ validRecordsForCase: 2 }));
  assert.equal(saved.length, 1);
  assert.equal(saved[0].passed, true);
  assert.equal(saved[0].actual, 2);
  assert.deepEqual(evaluateStage('done', caseA({ validRecordsForCase: 1 })).length, 1);
});

test('an unknown stage or case is refused', () => {
  assert.throws(() => evaluateStage('setup', caseA()), RangeError);
  assert.throws(() => evaluateStage('equilibrium', caseA({ caseId: 'E' })), RangeError);
});

test('custom tolerances are used: Unity real-size 3 mm fails a 5 mm offset', () => {
  const unityRing = { ...DEFAULT_TOLERANCES, ringCentredM: 0.003 };
  const reading = caseA({ ringOffsetM: 0.005 });
  assert.deepEqual(failedIds(evaluateStage('equilibrium', reading)), []);
  assert.deepEqual(failedIds(evaluateStage('equilibrium', reading, unityRing)), ['ring-centred']);
});

// ---------- measureEquilibrium ----------

test('measureEquilibrium keeps the reading with its uncertainty', () => {
  const reading = caseA({ scaleReadingN: 2.7716, scaleSpreadN: 0.3, scaleAngleDeg: 254.9996, ringOffsetM: 0.01 });
  assert.deepEqual(measureEquilibrium(reading), {
    caseId: 'A',
    forceN: 2.772,
    forceErrorN: 0.15, // half the spread beats the 0.05 N step
    angleDeg: 255,
    angleErrorDeg: 0.667, // 0.5 degree step joined with atan(10 mm / 1.3 m)
    ringOffsetMm: 10,
  });
});

test('measureEquilibrium uses the scale step and a 5 cm string at least', () => {
  const steady = measureEquilibrium(caseA({ scaleSpreadN: 0.02, ringOffsetM: 0 }));
  assert.equal(steady.forceErrorN, 0.05);
  assert.equal(steady.angleErrorDeg, 0.5);
  const shortString = measureEquilibrium(caseA({ scaleStringLengthM: 0, ringOffsetM: 0.01 }));
  assert.equal(shortString.angleErrorDeg, 11.321);
});

// ---------- golden test: the Unity build's own payloads ----------
// The Unity test set (16 setups, each at hint levels 1 to 3) holds the pulleys, the masses and the scale,
// so configure-masses and connect-scale readings can be rebuilt. It does not hold the ring offset, the ring
// spread or the record state (ring_position stays at 0 even when ring-centred fails), so the equilibrium,
// record and setup setups are left out.

const EVAL_DIR = new URL('../backend/eval/', import.meta.url);
const TEST_SET = new URL('test_set.jsonl', EVAL_DIR);
const ANSWERS = new URL('answers.json', EVAL_DIR);
const GOLDEN_STAGES = ['configure-masses', 'connect-scale'];
const haveTestSet = existsSync(TEST_SET) && existsSync(ANSWERS);

// The mass that hangs from the string over this pulley, in kg.
function hangingMassOn(payload, pulleyId) {
  const strings = payload.strings.filter((string) => string.via === pulleyId).map((string) => string.id);
  return payload.masses
    .filter((mass) => mass.attached_to.some((id) => strings.includes(id)))
    .reduce((sum, mass) => sum + mass.mass_value, 0);
}

// A judge reading built from a Unity payload (pulleys, masses and scale only).
function readingFromPayload(payload) {
  return {
    caseId: payload.case_id,
    pulleys: payload.pulleys.map((pulley) => ({
      id: pulley.id,
      angleDeg: pulley.angle_deg,
      massKg: hangingMassOn(payload, pulley.id),
      clamped: pulley.status === 'clamped',
    })),
    scaleAttached: payload.spring_scale.attached,
    scaleReadingN: payload.spring_scale.reading_n,
    scaleAngleDeg: payload.spring_scale.angle_deg,
  };
}

// Unity wrote 32-bit floats (0.10000000149011612), so numbers are compared with a small margin.
function assertSameEntries(actual, expected, label) {
  assert.equal(actual.length, expected.length, label);
  actual.forEach((entry, i) => {
    for (const [key, value] of Object.entries(expected[i])) {
      if (typeof value === 'number') assert.ok(Math.abs(entry[key] - value) < 1e-6, `${label} ${key}`);
      else assert.equal(entry[key], value, `${label} ${key}`);
    }
  });
}

test(
  'golden: the judge matches Unity on every configure-masses and connect-scale setup',
  { skip: haveTestSet ? false : 'backend/eval/test_set.jsonl and answers.json are not there' },
  () => {
    const answers = JSON.parse(readFileSync(ANSWERS, 'utf8')).setups;
    const rows = readFileSync(TEST_SET, 'utf8').trim().split('\n').map((line) => JSON.parse(line));
    const fullLevel = rows.filter((row) => row.hint_level === 3 && GOLDEN_STAGES.includes(row.payload.step_stage));
    assert.equal(fullLevel.length, 12);

    for (const { config_id: id, payload } of fullLevel) {
      const checks = evaluateStage(payload.step_stage, readingFromPayload(payload));
      const expected = answers.find((setup) => setup.config_id === id);
      assert.deepEqual(failedIds(checks), expected.expected_failed_checks, `${id} answers.json`);
      assert.deepEqual(passedIds(checks), payload.passed_checks, `${id} passed_checks`);
      assertSameEntries(failedChecks(checks), payload.failed_checks, `${id} failed_checks`);
      assert.deepEqual(diagnosis(checks), payload.check_diagnosis, `${id} check_diagnosis`);
      assertSameEntries(targets(checks), payload.check_targets, `${id} check_targets`);
    }
  },
);
