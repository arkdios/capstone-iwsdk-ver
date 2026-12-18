// lab-state.js
// The shared state of the lab: which case is set up, the pulleys, the masses, the ring and the
// scale. The systems read and write it. It holds no maths. Maths lives in src/logic.
import { LAB5_CASES } from './logic/lab5-cases.js';

export const labState = {
  caseId: 'A',
  ring: null, // the centre ring object
  scale: null, // the spring scale object
  scaleConnected: false, // the scale hooks onto the third string the first time you pick it up
  // One record per pulley: { index, object, entity, slot, active, masses: [mass records on its string, top first] }
  pulleys: [],
  // One record per loose mass: { id, grams, object, part, pulley: pulley record or null }
  masses: [],
  scaleState: null, // what the scale string does now (see scaleStringState)
  ringOffsetM: 0, // how far the ring is from the post, in metres
  caseListeners: [], // functions called with the case id when a case is chosen
  resetCallbacks: [], // functions that put one part back where it started
  scalePart: null, // the scale's FreePart, so others can see if it is held
  // What the lab monitor (lab-monitor-system.js) found last: the reading, the stage and the checks.
  monitor: null,
  monitorListeners: [], // functions called with labState.monitor a few times a second
  records: [], // saved measurements, oldest first (see measurement-recorder.js)
  recordListeners: [], // functions called when a measurement is saved
  events: [], // what the student did, newest last: { tMs, type, subject, detail }
};

const MAX_EVENTS = 30;
const PAGE_START_MS = performance.now();

/** Milliseconds since the page opened. */
export function labTimeMs() {
  return Math.round(performance.now() - PAGE_START_MS);
}

/** Notes one thing the student did (sent to the backend as recent events). */
export function logEvent(type, subject = '', detail = '') {
  labState.events.push({ tMs: labTimeMs(), type, subject, detail });
  if (labState.events.length > MAX_EVENTS) labState.events.shift();
}

/** The case data (Table 1) for the case that is set up. */
export function currentCase() {
  return LAB5_CASES.find((lab) => lab.id === labState.caseId) ?? LAB5_CASES[0];
}

/** The pulley strings in the form the rope maths wants: slot and the grams of each mass. */
export function pulleyArms() {
  return labState.pulleys
    .filter((pulley) => pulley.active)
    .map((pulley) => ({ slot: pulley.slot, masses: pulley.masses.map((mass) => mass.grams) }));
}

/** Puts every part back where it started. */
export function resetParts() {
  labState.resetCallbacks.forEach((reset) => reset());
  logEvent('reset', 'lab', 'every part back at its start');
}

/** Sets up a case: the right number of pulleys, and every part at its start. */
export function selectCase(caseId) {
  labState.caseId = caseId;
  logEvent('case-selected', `case-${caseId.toLowerCase()}`);
  labState.caseListeners.forEach((listener) => listener(caseId));
  resetParts();
}
