// hint-ladder.js
// Tiered hints, ported from the Unity build (HintLadder.cs and PayloadGuard.cs).
// The lab picks the level and sends it as hint_level. The guide writes the answer for that level.
//   Level 1 (table):  point to Table 1 or to what to look at. No part is named and no number is given.
//   Level 2 (step):   name the part that is wrong and what is wrong. No number is given.
//   Level 3 (answer): give the exact change.
// What the request holds grows with the level (limitToLevel), so a low level cannot leak the answer
// even if the backend prompt is wrong.

export const TABLE_LEVEL = 1;
export const STEP_LEVEL = 2;
export const ANSWER_LEVEL = 3;

// Keys that could carry the expected answer. Unity refused to send a request with any of them.
export const FORBIDDEN_KEYS = Object.freeze([
  'next_step',
  'next_action',
  'expected_value',
  'expected_answer',
  'answer',
  'solution',
]);

const HELP_QUESTIONS = Object.freeze(['what_next', 'why_happening']);

// True for the questions that ask the lab what to do or why. These raise the level.
export function isHelpQuestion(questionType) {
  return HELP_QUESTIONS.includes(questionType);
}

/**
 * A hint ladder for one visit.
 * levelFor(stateKey, isHelpQuestion): a help question raises the level by one on the same stateKey, up to 3.
 * A new stateKey starts again at 1. A question that is not a help question (what is this, how does it affect
 * the equation) gets the level reached so far (at least 1) and does not raise it.
 * The app passes stateKey = step id + '|' + the sorted failed check ids, so any change of state resets it.
 */
export function createHintLadder() {
  let currentKey = '';
  let helpQuestions = 0; // help questions asked on the current stateKey

  // The level for this question.
  function levelFor(stateKey, helpQuestion) {
    const key = stateKey ?? '';
    if (key !== currentKey) {
      currentKey = key;
      helpQuestions = 0;
    }
    if (helpQuestion) helpQuestions++;
    return Math.max(TABLE_LEVEL, Math.min(helpQuestions, ANSWER_LEVEL));
  }

  // Forgets the questions asked so far, for example when a case is reset.
  function reset() {
    currentKey = '';
    helpQuestions = 0;
  }

  return { levelFor, reset };
}

/**
 * A copy of the backend request fields that holds only what this level may hold:
 * hint_level is set, check_diagnosis is emptied below level 2, check_targets is emptied below level 3,
 * and the answer keys (FORBIDDEN_KEYS) are left out.
 * @param {object} fields The request fields (snake_case, the backend wire format).
 * @param {number} level 1, 2 or 3.
 * @returns {object} A new object. The input is not changed.
 */
export function limitToLevel(fields, level) {
  if (!Number.isInteger(level) || level < TABLE_LEVEL || level > ANSWER_LEVEL) {
    throw new RangeError(`hint level must be 1, 2 or 3, not ${level}`);
  }
  const limited = { ...fields, hint_level: level };
  for (const key of FORBIDDEN_KEYS) delete limited[key];
  if (level < STEP_LEVEL) limited.check_diagnosis = [];
  if (level < ANSWER_LEVEL) limited.check_targets = [];
  return limited;
}
