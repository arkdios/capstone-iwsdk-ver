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
};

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
}

/** Sets up a case: the right number of pulleys, and every part at its start. */
export function selectCase(caseId) {
  labState.caseId = caseId;
  labState.caseListeners.forEach((listener) => listener(caseId));
  resetParts();
}
