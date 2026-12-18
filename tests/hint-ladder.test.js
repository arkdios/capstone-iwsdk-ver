// hint-ladder.test.js
// Checks how the hint level climbs, and that a request never holds more than its level allows.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FORBIDDEN_KEYS, createHintLadder, isHelpQuestion, limitToLevel } from '../src/logic/hint-ladder.js';

const KEY_A = 'case-a-connect-scale|pulley-2-angle,scale-pulling';
const KEY_B = 'case-a-connect-scale|scale-pulling';

// Request fields with one diagnosis entry and one target entry.
function fullFields() {
  return {
    current_step: 'case-a-connect-scale',
    failed_checks: [{ id: 'scale-pulling', actual: 0, limit: 0.1, unit: 'N' }],
    check_diagnosis: [{ id: 'scale-pulling', object_id: 'spring-scale', diagnosis: 'scale-not-pulling' }],
    check_targets: [{ id: 'scale-pulling', case_value: 0.1, error: -0.1, unit: 'N' }],
  };
}

test('what_next and why_happening are help questions, the other two are not', () => {
  assert.equal(isHelpQuestion('what_next'), true);
  assert.equal(isHelpQuestion('why_happening'), true);
  assert.equal(isHelpQuestion('what_is_this'), false);
  assert.equal(isHelpQuestion('how_affects_equation'), false);
});

test('each help question on the same state raises the level, up to 3', () => {
  const ladder = createHintLadder();
  assert.deepEqual(
    [1, 2, 3, 4].map(() => ladder.levelFor(KEY_A, true)),
    [1, 2, 3, 3],
  );
});

test('a question that is not a help question keeps the level reached (at least 1)', () => {
  const ladder = createHintLadder();
  assert.equal(ladder.levelFor(KEY_A, false), 1);
  ladder.levelFor(KEY_A, true);
  ladder.levelFor(KEY_A, true);
  assert.equal(ladder.levelFor(KEY_A, false), 2);
  assert.equal(ladder.levelFor(KEY_A, false), 2);
  assert.equal(ladder.levelFor(KEY_A, true), 3);
});

test('a new state starts again at 1', () => {
  const ladder = createHintLadder();
  ladder.levelFor(KEY_A, true);
  ladder.levelFor(KEY_A, true);
  assert.equal(ladder.levelFor(KEY_B, true), 1);
  assert.equal(ladder.levelFor(KEY_A, true), 1);
});

test('reset forgets the questions, and two ladders do not share a count', () => {
  const ladder = createHintLadder();
  const other = createHintLadder();
  ladder.levelFor(KEY_A, true);
  ladder.levelFor(KEY_A, true);
  assert.equal(other.levelFor(KEY_A, true), 1);
  ladder.reset();
  assert.equal(ladder.levelFor(KEY_A, true), 1);
});

test('level 1 holds neither the diagnosis nor the targets', () => {
  const limited = limitToLevel(fullFields(), 1);
  assert.equal(limited.hint_level, 1);
  assert.deepEqual(limited.check_diagnosis, []);
  assert.deepEqual(limited.check_targets, []);
  assert.equal(limited.failed_checks.length, 1);
});

test('level 2 keeps the diagnosis, level 3 keeps the targets too', () => {
  const two = limitToLevel(fullFields(), 2);
  assert.equal(two.check_diagnosis.length, 1);
  assert.deepEqual(two.check_targets, []);
  const three = limitToLevel(fullFields(), 3);
  assert.equal(three.hint_level, 3);
  assert.deepEqual(three.check_diagnosis, fullFields().check_diagnosis);
  assert.deepEqual(three.check_targets, fullFields().check_targets);
});

test('limitToLevel returns a copy, drops answer keys and refuses a bad level', () => {
  const fields = { ...fullFields(), next_step: 'case-a-equilibrium', answer: 'pull harder' };
  const limited = limitToLevel(fields, 1);
  for (const key of FORBIDDEN_KEYS) assert.equal(key in limited, false, key);
  assert.equal(fields.check_targets.length, 1);
  assert.equal(fields.next_step, 'case-a-equilibrium');
  assert.equal('hint_level' in fields, false);
  for (const bad of [0, 4, 1.5, '2', undefined]) assert.throws(() => limitToLevel(fields, bad), RangeError);
});
