// lab5-steps.js
// The steps of Lab 5, ported from the Unity build (Lab5Procedure.cs).
// Each case (A to D) has four stages. The web version has no setup step: the strings, the clamps
// and the scale zero are always right here. Step ids match Unity, for example "case-a-connect-scale".
//
// The reading the app gives the judge:
// { caseId, pulleys: [{ id: 'pulley-1', angleDeg, massKg, clamped }], scaleAttached, scaleReadingN,
//   scaleSpreadN, scaleAngleDeg, scaleStringLengthM, ringOffsetM, ringSpreadM, windowFull,
//   validRecordsForCase, measurementReady (optional) }
import { LAB5_CASES } from './lab5-cases.js';
import { DEFAULT_TOLERANCES, evaluateStage } from './lab-judge.js';

export const STAGES = Object.freeze(['configure-masses', 'connect-scale', 'equilibrium', 'record']);

// Short text for the HUD, one for each stage. "done" is what currentStage gives after Record.
const STAGE_TITLES = Object.freeze({
  'configure-masses': 'Set pulleys and masses',
  'connect-scale': 'Pull the spring scale',
  equilibrium: 'Centre the ring',
  record: 'Record the reading',
  done: 'Case saved',
});

// Throws for a stage name that is not one of STAGES.
function requireStage(stage) {
  if (!STAGES.includes(stage)) throw new RangeError(`unknown stage: ${stage}`);
}

// The step id the backend gets as current_step, for example stepId('A', 'record') is "case-a-record".
export function stepId(caseId, stage) {
  requireStage(stage);
  return `case-${String(caseId).toLowerCase()}-${stage}`;
}

// The HUD text of a stage, for example "Pull the spring scale".
export function stageTitle(stage) {
  const title = STAGE_TITLES[stage];
  if (title === undefined) throw new RangeError(`unknown stage: ${stage}`);
  return title;
}

// Every step in order: Case A's four stages, then Case B's, and so on.
export const ALL_STEPS = Object.freeze(
  LAB5_CASES.flatMap((lab5Case) =>
    STAGES.map((stage) =>
      Object.freeze({
        id: stepId(lab5Case.id, stage),
        caseId: lab5Case.id,
        stage,
        title: `Case ${lab5Case.id}: ${stageTitle(stage)}`,
      }),
    ),
  ),
);

export const STEP_COUNT = ALL_STEPS.length; // 16

// The place of a step in ALL_STEPS (0 to 15), or -1 for a case that is not in Table 1.
export function stepIndex(caseId, stage) {
  const id = stepId(caseId, stage);
  return ALL_STEPS.findIndex((step) => step.id === id);
}

// True when no check of the stage fails.
function stagePasses(stage, reading, tolerances) {
  return evaluateStage(stage, reading, tolerances).every((check) => check.passed);
}

/**
 * The stage the student is on now: the first stage whose checks do not all pass.
 * "done" once the case has a saved record.
 * As in Unity, a held measurement (reading.measurementReady) keeps "connect scale" and "equilibrium" done,
 * because on a desktop the student lets go of the scale to press Record. The app drops that measurement
 * when a pulley or a mass changes, and "configure masses" is always checked again.
 * @returns {'configure-masses'|'connect-scale'|'equilibrium'|'record'|'done'}
 */
export function currentStage(reading, tolerances = DEFAULT_TOLERANCES) {
  if ((reading.validRecordsForCase ?? 0) > 0) return 'done';
  for (const stage of STAGES) {
    const heldByMeasurement = reading.measurementReady && (stage === 'connect-scale' || stage === 'equilibrium');
    if (!heldByMeasurement && !stagePasses(stage, reading, tolerances)) return stage;
  }
  return 'done';
}
