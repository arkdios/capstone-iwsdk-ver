// ask-payload.js
// Builds every field of a help request except the question text
import { CONDITIONS, QUESTION_TYPES } from './backend-contract.js';

const ORIGIN = { x: 0, y: 0, z: 0 };
const NO_EVENT = { t_ms: 0, type: '', subject: '', detail: '' };

// Our objects use camelCase. The backend uses snake_case. This turns an event into the backend shape.
function eventToWire(event) {
  return { t_ms: event.tMs, type: event.type, subject: event.subject, detail: event.detail };
}

/**
 * @param {object} snapshot What the lab knows right now. Every field is optional.
 * @param {string} [snapshot.sessionId] One id for the whole visit.
 * @param {number} [snapshot.requestId] Counts up with every question.
 * @param {number} [snapshot.tMs] Milliseconds since the visit started.
 * @param {string} [snapshot.condition] One of CONDITIONS.
 * @param {string} [snapshot.questionType] One of QUESTION_TYPES.
 * @param {string} [snapshot.currentStep] For example "case-a-connect-scale".
 * @param {string} [snapshot.previousStep]
 * @param {number} [snapshot.hintLevel] 1, 2 or 3.
 * @param {{fps: number, frameMsAvg: number, frameMsMax: number}} [snapshot.perf]
 * @returns {object} The request fields, without `question`.
 */
export function buildAskFields(snapshot = {}) {
  const condition = snapshot.condition ?? 'current_state';
  const questionType = snapshot.questionType ?? 'what_next';
  if (!CONDITIONS.includes(condition)) throw new RangeError(`unknown condition: ${condition}`);
  if (!QUESTION_TYPES.includes(questionType)) throw new RangeError(`unknown question type: ${questionType}`);

  const fields = {
    session_id: snapshot.sessionId ?? 'session-unknown',
    request_id: snapshot.requestId ?? 0,
    condition,
    question_type: questionType,
    t_ms: snapshot.tMs ?? 0,
    current_step: snapshot.currentStep ?? '',
    previous_step: snapshot.previousStep ?? '',
    previous_action: snapshot.previousAction ? eventToWire(snapshot.previousAction) : { ...NO_EVENT },
    held_object: snapshot.heldObject ?? '',
    selected_object: snapshot.selectedObject ?? '',
    ring_position: snapshot.ringPosition ?? { ...ORIGIN },
    pulleys: snapshot.pulleys ?? [],
    masses: snapshot.masses ?? [],
    spring_scale: snapshot.springScale ?? { id: 'spring_scale', object_position: { ...ORIGIN }, reading_n: 0 },
    recent_events: (snapshot.recentEvents ?? []).map(eventToWire),
    perf: {
      fps: snapshot.perf?.fps ?? 0,
      frame_ms_avg: snapshot.perf?.frameMsAvg ?? 0,
      frame_ms_max: snapshot.perf?.frameMsMax ?? 0,
    },
  };
  if (snapshot.hintLevel !== undefined) fields.hint_level = snapshot.hintLevel;
  return fields;
}
