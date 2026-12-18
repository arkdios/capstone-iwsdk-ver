// lab-request.js
// Builds the full help request for John's backend (backend/schemas.py, UnityAskRequest) from the
// lab: the parts and where they are, the step, the judge's checks and the hint level. The CMPT 496
// experiment found the current observations and the checks make the biggest difference (report,
// Table 5), so they are all sent. What the hint level may not show is removed (limitToLevel), as in
// the Unity HintLadder, so a low level cannot leak the answer.
// Pure: no engine imports.
import { diagnosis, failedChecks, passedIds, targets } from '../logic/check-payload.js';
import { limitToLevel } from '../logic/hint-ladder.js';
import { buildAskFields } from './ask-payload.js';

export const QUESTIONS = {
  what_next: 'What should I do next?',
  why_happening: 'Why is this happening?',
  what_is_this: 'What is this?',
  how_affects_equation: 'How does this affect the equation?',
};

const SCALE_ID = 'spring-scale';
const SCALE_STRING_ID = 'string-scale';

// The string ids, as the Unity lab named them.
function pulleyStringId(pulleyId) {
  return `string-${pulleyId}`;
}

// Parts in John's schema shape (LabObjectState and its children).
function ringState(lab) {
  return {
    id: 'ring',
    object_position: lab.ring,
    held_by_user: false,
    attached_to: [...lab.pulleys.map((pulley) => pulleyStringId(pulley.id)), SCALE_STRING_ID],
    status: 'free',
  };
}

function pulleyStates(lab) {
  return lab.pulleys.map((pulley) => ({
    id: pulley.id,
    object_position: pulley.hook,
    angle_deg: pulley.angleDeg,
    held_by_user: false,
    attached_to: [pulleyStringId(pulley.id)],
    status: 'clamped',
  }));
}

function massStates(lab) {
  return lab.masses.map((mass) => ({
    id: mass.id,
    object_position: mass.position,
    mass_value: mass.kg,
    held_by_user: mass.held,
    attached_to: mass.pulleyId ? [pulleyStringId(mass.pulleyId)] : [],
    status: mass.held ? 'held' : mass.pulleyId ? 'hanging' : 'loose',
  }));
}

function scaleState(lab) {
  const scale = lab.scale;
  let connection = 'not attached';
  if (scale.attached) connection = scale.taut ? 'connected' : 'slack';
  const state = {
    id: SCALE_ID,
    object_position: scale.position,
    held_by_user: scale.held,
    attached_to: scale.attached ? [SCALE_STRING_ID] : [],
    status: scale.held ? 'held' : 'free',
    attached: scale.attached,
    connection,
    reading_n: scale.readingN,
  };
  if (scale.attached) state.angle_deg = scale.angleDeg;
  return state;
}

function stringStates(lab) {
  const strings = lab.pulleys.map((pulley) => ({
    id: pulleyStringId(pulley.id),
    from: 'ring',
    via: pulley.id,
    to: pulley.massIds.join('+') || 'none',
    taut: pulley.tensionN > 0,
    tension_n: pulley.tensionN,
  }));
  strings.push({
    id: SCALE_STRING_ID,
    from: 'ring',
    via: 'table-rim',
    to: lab.scale.attached ? SCALE_ID : 'none',
    taut: lab.scale.taut,
    tension_n: lab.scale.readingN,
  });
  return strings;
}

/**
 * @param {object} input
 * @param {{sessionId: string, requestId: number, tMs: number}} input.session
 * @param {string} input.questionType One of the keys of QUESTIONS.
 * @param {number} input.hintLevel 1, 2 or 3.
 * @param {{caseId: string, stage: string, stepId: string, previousStepId: string, stepIndex: number,
 *   stepCount: number, stepElapsedS: number}} input.step
 * @param {object[]} input.checks The judge's checks for this stage.
 * @param {object} input.lab From describeLab() (lab-reading.js).
 * @param {object[]} input.events Newest last: { tMs, type, subject, detail }.
 * @param {{fps: number, frameMsAvg: number, frameMsMax: number}} input.perf
 * @returns {object} The request body, question included.
 */
export function buildLabRequest({ session, questionType, hintLevel, step, checks, lab, events, perf }) {
  const recent = events.slice(-8);
  const fields = buildAskFields({
    sessionId: session.sessionId,
    requestId: session.requestId,
    tMs: session.tMs,
    condition: 'current_state',
    questionType,
    currentStep: step.stepId,
    previousStep: step.previousStepId,
    previousAction: recent.at(-1),
    heldObject: lab.scale.held ? SCALE_ID : (lab.masses.find((mass) => mass.held)?.id ?? ''),
    ringPosition: lab.ring,
    pulleys: pulleyStates(lab),
    masses: massStates(lab),
    springScale: scaleState(lab),
    recentEvents: recent,
    perf,
  });
  const done = step.stage === 'done';
  const request = {
    ...fields,
    question: QUESTIONS[questionType],
    hint_policy: 'auto',
    case_id: step.caseId,
    step_stage: step.stage,
    step_index: step.stepIndex,
    step_count: step.stepCount,
    step_completed: done,
    step_elapsed_s: Math.round(step.stepElapsedS * 10) / 10,
    passed_checks: passedIds(checks),
    failed_checks: failedChecks(checks, done),
    check_diagnosis: diagnosis(checks, done),
    check_targets: targets(checks, done),
    ring: ringState(lab),
    strings: stringStates(lab),
  };
  return limitToLevel(request, hintLevel);
}
