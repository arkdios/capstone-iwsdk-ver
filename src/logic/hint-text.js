// hint-text.js
// The rule-based guide: one or two short sentences for the student, made from the judge's checks.
// It is used when the AI backend is off, and shown next to the AI answer when it is on.
// The three levels follow Table 3 of the CMPT 496 report:
//   Level 1: a general cue (what to consult or look at). No part is named and no number is given.
//   Level 2: the diagnosis. It names the part and the problem, with no numbers.
//   Level 3: the correction, with numbers.
// The first failed check, in check order, is the one to fix first.

const PULLEY_CUE = 'Check the pulley settings for this case in Table 1 on the wall guide.';
const STRING_CUE = 'Check that every string pulls tight on the ring.';
const NOT_HOOKED = 'The spring scale is not hooked to the ring.';
const CASE_SAVED = 'Case saved. Choose the next case.';

// What to do next when every check of the stage passes.
const NEXT_TEXT = Object.freeze({
  'configure-masses': 'Pick up the spring scale and pull it away from the masses.',
  'connect-scale': 'Move the scale until the ring is centred on the post.',
  equilibrium: 'Press Record to save this case.',
  record: CASE_SAVED,
  done: CASE_SAVED,
});

// ---------- number and name formats ----------

// A number with at most this many decimals and no trailing zeros: 35, 34.5.
function formatNumber(value, decimals) {
  return String(Number(value.toFixed(decimals)));
}

// An angle for the student: "35°".
function degrees(value) {
  return `${formatNumber(value, 1)}°`;
}

// A mass in whole grams, without its sign: -0.05 kg is 50.
function grams(kg) {
  return Math.round(Math.abs(kg) * 1000);
}

// "pulley-2" becomes "pulley 2". The name comes from the check's subject, or from its id.
function partName(check) {
  const subject = check.subject || check.id.replace(/-(clamped|angle|mass)$/, '');
  return subject.replace(/-/g, ' ');
}

// The same text with a capital first letter, for the start of a sentence.
function capital(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// ---------- the sentences for each kind of check ----------

// "Pulley 1 holds 150 g. It needs 200 g: add 50 g."
function massCorrection(check) {
  const change = check.error < 0 ? `add ${grams(check.error)} g` : `take off ${grams(check.error)} g`;
  return `${capital(partName(check))} holds ${grams(check.actual)} g. It needs ${grams(check.target)} g: ${change}.`;
}

// For each kind of check: the level 1 cue, the level 2 diagnosis and the level 3 correction.
const RULES = Object.freeze({
  clamped: {
    cue: PULLEY_CUE,
    diagnosis: (check) => `${capital(partName(check))} is not clamped.`,
    correction: (check) => `Clamp ${partName(check)} to the table.`,
  },
  angle: {
    cue: PULLEY_CUE,
    diagnosis: (check) => `${capital(partName(check))} is at the wrong angle.`,
    correction: (check) => `Move ${partName(check)} from ${degrees(check.actual)} to ${degrees(check.target)}.`,
  },
  mass: {
    cue: PULLEY_CUE,
    diagnosis: (check) => `${capital(partName(check))} has the wrong mass.`,
    correction: massCorrection,
  },
  'scale-attached': {
    cue: STRING_CUE,
    diagnosis: () => NOT_HOOKED,
    correction: () => 'Hook the spring scale to the ring.',
  },
  'scale-pulling': {
    cue: STRING_CUE,
    diagnosis: (check) => (check.diagnosis === 'scale-not-attached' ? NOT_HOOKED : 'The spring scale string is slack.'),
    correction: (check) => `Pull the spring scale until it reads at least ${check.limit.toFixed(2)} N.`,
  },
  'ring-centred': {
    cue: 'Check where the ring sits compared with the centre post.',
    diagnosis: () => 'The ring is not centred on the post.',
    correction: (check) =>
      'Move the scale until the ring sits centred on the post ' +
      `(now ${formatNumber(check.actual, 1)} mm off, at most ${formatNumber(check.limit, 1)} mm).`,
  },
  'ring-stable': {
    cue: 'Watch the ring for a moment.',
    diagnosis: () => 'The ring is still moving.',
    correction: () => 'Hold still until the ring stops moving.',
  },
  'measurement-recorded': {
    cue: 'Check the wall guide for how to save this case.',
    diagnosis: () => 'This case is not recorded yet.',
    correction: () => 'Press Record.',
  },
});

// A check the guide does not know. It still gives a safe pointer.
const UNKNOWN_RULE = Object.freeze({
  cue: 'Check the wall guide for this step.',
  diagnosis: () => 'Something in this step is not right yet.',
  correction: () => 'Check the wall guide for this step.',
});

// The rule of a check: by its exact id, or by the end of a pulley check id ("pulley-2-angle" is "angle").
function ruleFor(check) {
  if (Object.hasOwn(RULES, check.id)) return RULES[check.id];
  const pulleyKind = /-(clamped|angle|mass)$/.exec(check.id);
  return pulleyKind ? RULES[pulleyKind[1]] : UNKNOWN_RULE;
}

// The check to fix first: the first failed one in check order. "Press Record" waits until
// nothing else fails, because Record cannot save a reading while the ring is off balance.
function checkToFix(failed) {
  return failed.find((check) => check.id !== 'measurement-recorded') ?? failed[0];
}

// " And 2 more to fix." when other checks fail too.
function moreNote(otherCount) {
  return otherCount > 0 ? ` And ${otherCount} more to fix.` : '';
}

/**
 * The guide's text for the student.
 * @param {string} stage A stage of lab5-steps.js, or 'done'.
 * @param {Array<object>} checks The judge's checks for that stage.
 * @param {number} [level] Hint level 1, 2 or 3.
 * @returns {string} One or two short sentences (plus "And N more to fix." when more checks fail).
 */
export function ruleHint(stage, checks, level = 1) {
  if (!Object.hasOwn(NEXT_TEXT, stage)) throw new RangeError(`unknown stage: ${stage}`);
  if (![1, 2, 3].includes(level)) throw new RangeError(`hint level must be 1, 2 or 3, not ${level}`);
  if (stage === 'done') return CASE_SAVED;

  const failed = checks.filter((check) => !check.passed);
  if (failed.length === 0) return NEXT_TEXT[stage];

  const check = checkToFix(failed);
  const rule = ruleFor(check);
  if (level === 1) return rule.cue;
  const text = level === 2 ? rule.diagnosis(check) : rule.correction(check);
  return text + moreNote(failed.length - 1);
}
