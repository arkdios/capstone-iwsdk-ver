// hint-text.test.js
// Checks the rule-based guide text at each hint level (CMPT 496 report, Table 3).
import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateStage } from '../src/logic/lab-judge.js';
import { ruleHint } from '../src/logic/hint-text.js';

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

// The same reading with one pulley changed.
function withPulley(reading, index, changes) {
  const pulleys = reading.pulleys.map((pulley, i) => (i === index ? { ...pulley, ...changes } : pulley));
  return { ...reading, pulleys };
}

// Unity test set A-01: pulley 1 at 120 degrees (right), pulley 2 at 35 (should be 30).
function caseA01(changes = {}) {
  return withPulley(withPulley(caseA(changes), 0, { angleDeg: 120 }), 1, { angleDeg: 35 });
}

// The guide's text for a stage of this reading at all three levels.
function hints(stage, reading) {
  const checks = evaluateStage(stage, reading);
  return [1, 2, 3].map((level) => ruleHint(stage, checks, level));
}

test('a pulley at the wrong angle: cue, diagnosis, then the exact move', () => {
  assert.deepEqual(hints('configure-masses', caseA01()), [
    'Check the pulley settings for this case in Table 1 on the wall guide.',
    'Pulley 2 is at the wrong angle.',
    'Move pulley 2 from 35° to 30°.',
  ]);
});

test('a mass that is too light or too heavy says how many grams to change', () => {
  const [, light2, light3] = hints('configure-masses', withPulley(caseA(), 0, { massKg: 0.15 }));
  assert.equal(light2, 'Pulley 1 has the wrong mass.');
  assert.equal(light3, 'Pulley 1 holds 150 g. It needs 200 g: add 50 g.');
  const [, , heavy3] = hints('configure-masses', withPulley(caseA(), 1, { massKg: 0.25 }));
  assert.equal(heavy3, 'Pulley 2 holds 250 g. It needs 200 g: take off 50 g.');
});

test('an unclamped pulley asks for the clamp', () => {
  const [, two, three] = hints('configure-masses', withPulley(caseA(), 0, { clamped: false }));
  assert.equal(two, 'Pulley 1 is not clamped.');
  assert.equal(three, 'Clamp pulley 1 to the table.');
});

test('a slack scale asks for at least 0.10 N', () => {
  assert.deepEqual(hints('connect-scale', caseA({ scaleReadingN: 0 })), [
    'Check that every string pulls tight on the ring.',
    'The spring scale string is slack.',
    'Pull the spring scale until it reads at least 0.10 N.',
  ]);
});

test('a missing scale asks to hook it on first', () => {
  const [, two, three] = hints('connect-scale', caseA({ scaleAttached: false }));
  assert.equal(two, 'The spring scale is not hooked to the ring. And 1 more to fix.');
  assert.equal(three, 'Hook the spring scale to the ring. And 1 more to fix.');
});

test('a ring off the post gives the offset and the limit', () => {
  const [, two, three] = hints('equilibrium', caseA({ ringOffsetM: 0.014 }));
  assert.equal(two, 'The ring is not centred on the post.');
  assert.equal(three, 'Move the scale until the ring sits centred on the post (now 14 mm off, at most 10 mm).');
});

test('a moving ring asks the student to hold still', () => {
  const [, two, three] = hints('equilibrium', caseA({ windowFull: false }));
  assert.equal(two, 'The ring is still moving.');
  assert.equal(three, 'Hold still until the ring stops moving.');
});

test('record: Press Record once nothing else blocks it', () => {
  assert.equal(hints('record', caseA())[2], 'Press Record.');
  assert.equal(hints('record', caseA({ measurementReady: true, scaleReadingN: 0 }))[2], 'Press Record.');
});

test('record: a ring off the post is fixed before Press Record', () => {
  const [, , three] = hints('record', caseA({ ringOffsetM: 0.014 }));
  assert.equal(three, 'Move the scale until the ring sits centred on the post (now 14 mm off, at most 10 mm). And 1 more to fix.');
});

test('the first failed check comes first, and the rest are counted', () => {
  const reading = withPulley(withPulley(caseA({ scaleReadingN: 0 }), 0, { massKg: 0.15 }), 1, { angleDeg: 125 });
  const [one, two, three] = hints('connect-scale', reading);
  assert.equal(one, 'Check the pulley settings for this case in Table 1 on the wall guide.');
  assert.equal(two, 'Pulley 1 has the wrong mass. And 2 more to fix.');
  assert.equal(three, 'Pulley 1 holds 150 g. It needs 200 g: add 50 g. And 2 more to fix.');
});

test('when every check passes, the guide says what to do next', () => {
  const next = (stage) => ruleHint(stage, evaluateStage(stage, caseA({ validRecordsForCase: 1 })), 1);
  assert.equal(next('configure-masses'), 'Pick up the spring scale and pull it away from the masses.');
  assert.equal(next('connect-scale'), 'Move the scale until the ring is centred on the post.');
  assert.equal(next('equilibrium'), 'Press Record to save this case.');
  assert.equal(next('record'), 'Case saved. Choose the next case.');
  assert.equal(ruleHint('done', [], 3), 'Case saved. Choose the next case.');
});

test('level 1 names no pulley and level 2 gives no measured number', () => {
  const readings = [
    caseA01(),
    withPulley(caseA(), 0, { massKg: 0.15 }),
    caseA({ scaleReadingN: 0 }),
    caseA({ ringOffsetM: 0.014 }),
  ];
  for (const reading of readings) {
    const [one, two] = hints('equilibrium', reading);
    assert.doesNotMatch(one, /pulley \d/i);
    assert.doesNotMatch(two, /\d+(\.\d+)? ?(°|g\b|N\b|mm)/);
  }
});

test('all text is plain ASCII plus the degree sign', () => {
  const reading = withPulley(caseA01({ scaleReadingN: 0, ringOffsetM: 0.014 }), 1, { angleDeg: 35.5 });
  for (const stage of ['configure-masses', 'connect-scale', 'equilibrium', 'record']) {
    for (const text of hints(stage, reading)) assert.match(text, /^[\x20-\x7E°]+$/, text);
  }
  assert.equal(hints('configure-masses', reading)[2], 'Move pulley 2 from 35.5° to 30°.');
});

test('an unknown check still gives a safe pointer, and bad input is refused', () => {
  const odd = [{ id: 'mystery', passed: false, actual: 0, limit: 1, unit: 'yes/no' }];
  assert.equal(ruleHint('equilibrium', odd, 3), 'Check the wall guide for this step.');
  assert.throws(() => ruleHint('setup', [], 1), RangeError);
  assert.throws(() => ruleHint('record', [], 4), RangeError);
});
