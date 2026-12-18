// lab-judge.js
// The rule-based judge of Lab 5, ported from the Unity build (Lab5Judge.cs).
// It decides which checks a stage needs and whether they pass. It works on plain numbers
// (the reading), so it never touches the scene and Node can test it directly.
// Every stage gives the same kind of result: a list of checks, each with its measured value and its limit.
import { LAB5_CASES } from './lab5-cases.js';

// The limits the checks use. Metres, degrees, newtons and kilograms.
// The web parts are 3 times real size, so the ring may be 10 mm off the post (Unity used 3 mm).
export const DEFAULT_TOLERANCES = Object.freeze({
  pulleyAngleDeg: 2, // clamp spots are 5 degrees apart, so the next spot is always outside
  massKg: 0.005,
  scalePullingN: 0.1, // the scale must read at least this much to count as pulling
  ringCentredM: 0.01, // the ring is on the post when it is at most this far from the centre
  ringStableM: 0.002, // the ring is steady when it moved at most this much during the window
  stableSeconds: 1, // the length of that window (the app uses it, the judge does not)
  scaleResolutionN: 0.05, // the smallest scale step a student can read (an assumption: the slides show 1 N marks)
  angleResolutionDeg: 0.5, // the table is marked every 0.5 degrees (slide 18)
});

const MIN_STRING_LENGTH_M = 0.05;
const ANGLE_COST_WEIGHT = 0.01 / 180; // a tie-breaker, much smaller than one failed check
const MASS_COST_WEIGHT = 0.01 / 0.5;
const EMPTY_LOAD = Object.freeze({ angleDeg: 0, massKg: 0 });

// The objects a check can be about. The pulley ids come from the reading.
const SCALE_SUBJECT = 'spring-scale';
const RING_SUBJECT = 'ring';
const LAB_SUBJECT = 'lab';

// ---------- small helpers ----------

// Three decimals keep the numbers short and free of float noise like 0.0299999993.
function round3(value) {
  return Math.round(value * 1000) / 1000;
}

// The smallest turn from b to a, with its sign: 359 and 1 are -2 degrees apart, and 1 and 359 are 2.
// A negative result means a is before b (too small), a positive one means a is past b (too large).
export function signedAngleDifference(a, b) {
  let turn = (a - b) % 360;
  if (turn > 180) turn -= 360;
  if (turn <= -180) turn += 360;
  return turn;
}

// The smallest turn between two angles, so 359 and 1 are 2 degrees apart.
export function angleDistance(a, b) {
  const distance = Math.abs(a - b) % 360;
  return distance > 180 ? 360 - distance : distance;
}

// One check: what it measured, the limit, the object it is about and what is wrong.
// The diagnosis stays empty when the check passes.
function makeCheck({ id, unit, passed, actual, limit, subject, diagnosisWhenFailed }) {
  return { id, unit, passed, actual, limit, subject, diagnosis: passed ? '' : diagnosisWhenFailed };
}

// Adds the number the case asks for and how far off the lab is (actual minus target, signed).
function withTarget(check, target, error) {
  return { ...check, target, error };
}

// A yes/no check. Actual 1 means yes, and the limit is 1.
function flagCheck(id, value, subject, diagnosisWhenFailed) {
  const passed = Boolean(value);
  return makeCheck({ id, unit: 'yes/no', passed, actual: passed ? 1 : 0, limit: 1, subject, diagnosisWhenFailed });
}

// The case of Table 1 with this id. Throws for an id that is not in the table.
function caseById(caseId) {
  const lab5Case = LAB5_CASES.find((entry) => entry.id === caseId);
  if (!lab5Case) throw new RangeError(`unknown case: ${caseId}`);
  return lab5Case;
}

// The load at this position. Past the end it is an empty load (a pulley the case does not use).
function loadAt(loads, index) {
  return loads[index] ?? EMPTY_LOAD;
}

// True for a load with no mass: the case does not use that pulley.
function isEmptyLoad(load) {
  return load.massKg <= 0;
}

// The id of a pulley. A pulley without an id is named by its place in the list.
function pulleyIdOf(pulley, index) {
  return pulley.id ?? `pulley-${index + 1}`;
}

// ---------- matching loads to pulleys ----------

// One point for each check this pairing would fail, plus a tiny part for how far off it is,
// so equal pairings pick the closer one.
function pairCost(load, pulley, tolerances) {
  const massError = Math.abs(pulley.massKg - load.massKg);
  let cost = massError > tolerances.massKg ? 1 : 0;
  cost += massError * MASS_COST_WEIGHT;
  if (isEmptyLoad(load)) return cost;

  const angleError = angleDistance(pulley.angleDeg, load.angleDeg);
  if (!pulley.clamped) cost += 1;
  if (angleError > tolerances.pulleyAngleDeg) cost += 1;
  return cost + angleError * ANGLE_COST_WEIGHT;
}

// The pulleys are the same, so the student may hang a load on any of them.
// This tries every way to hand the loads out and keeps the one with the fewest mistakes.
// It returns the load each pulley should carry, in pulley order. Spare pulleys get an empty load.
function assignLoadsToPulleys(loads, pulleys, tolerances) {
  const slotCount = Math.max(loads.length, pulleys.length);
  const taken = new Array(slotCount).fill(false);
  const trial = new Array(pulleys.length);
  let bestCost = Infinity;
  let best = [];

  // Gives pulley number `index` each free load in turn, then moves on to the next pulley.
  function search(index, costSoFar) {
    if (costSoFar >= bestCost) return;
    if (index === pulleys.length) {
      bestCost = costSoFar;
      best = [...trial];
      return;
    }
    for (let load = 0; load < slotCount; load++) {
      if (taken[load]) continue;
      taken[load] = true;
      trial[index] = load;
      search(index + 1, costSoFar + pairCost(loadAt(loads, load), pulleys[index], tolerances));
      taken[load] = false;
    }
  }

  search(0, 0);
  return best.map((load) => loadAt(loads, load));
}

// ---------- stage checks ----------

// The checks of one pulley: clamped, angle and mass. A pulley the case does not use
// only gets the mass check, which expects 0 kg.
function pulleyChecks(pulley, index, load, tolerances) {
  const subject = pulleyIdOf(pulley, index);
  const checks = [];
  if (!isEmptyLoad(load)) {
    checks.push(flagCheck(`${subject}-clamped`, pulley.clamped, subject, 'not-clamped'));
    const angleError = signedAngleDifference(pulley.angleDeg, load.angleDeg);
    const angleCheck = makeCheck({
      id: `${subject}-angle`,
      unit: 'deg',
      passed: Math.abs(angleError) <= tolerances.pulleyAngleDeg,
      actual: round3(pulley.angleDeg),
      limit: tolerances.pulleyAngleDeg,
      subject,
      diagnosisWhenFailed: angleError < 0 ? 'angle-too-small' : 'angle-too-large',
    });
    checks.push(withTarget(angleCheck, load.angleDeg, round3(angleError)));
  }
  const massError = pulley.massKg - load.massKg;
  const massCheck = makeCheck({
    id: `${subject}-mass`,
    unit: 'kg',
    passed: Math.abs(massError) <= tolerances.massKg,
    actual: round3(pulley.massKg),
    limit: tolerances.massKg,
    subject,
    diagnosisWhenFailed: massError < 0 ? 'mass-too-light' : 'mass-too-heavy',
  });
  checks.push(withTarget(massCheck, load.massKg, round3(massError)));
  return checks;
}

// The "configure masses" checks: every pulley is clamped at its case angle and carries its case mass.
function configChecks(reading, tolerances) {
  const pulleys = reading.pulleys ?? [];
  const loads = assignLoadsToPulleys(caseById(reading.caseId).loads, pulleys, tolerances);
  return pulleys.flatMap((pulley, index) => pulleyChecks(pulley, index, loads[index], tolerances));
}

// The scale string is always tied on in this lab, so "scale-attached" only fails if the string is missing.
// A scale that is tied on but reads too little is "scale-not-pulling": its string is slack.
function scaleChecks(reading, tolerances) {
  const attached = Boolean(reading.scaleAttached);
  const readingN = reading.scaleReadingN ?? 0;
  const pulling = makeCheck({
    id: 'scale-pulling',
    unit: 'N',
    passed: attached && readingN >= tolerances.scalePullingN,
    actual: round3(readingN),
    limit: tolerances.scalePullingN,
    subject: SCALE_SUBJECT,
    diagnosisWhenFailed: attached ? 'scale-not-pulling' : 'scale-not-attached',
  });
  return [
    flagCheck('scale-attached', attached, SCALE_SUBJECT, 'scale-not-attached'),
    withTarget(pulling, tolerances.scalePullingN, round3(readingN - tolerances.scalePullingN)),
  ];
}

// The ring sits on the post (centred) and has stopped moving (stable). Both in millimetres.
function ringChecks(reading, tolerances) {
  const offsetM = reading.ringOffsetM ?? 0;
  const spreadM = reading.ringSpreadM ?? 0;
  const offsetMm = round3(offsetM * 1000);
  const centred = makeCheck({
    id: 'ring-centred',
    unit: 'mm',
    passed: offsetM <= tolerances.ringCentredM,
    actual: offsetMm,
    limit: round3(tolerances.ringCentredM * 1000),
    subject: RING_SUBJECT,
    diagnosisWhenFailed: 'ring-off-centre',
  });
  const stable = makeCheck({
    id: 'ring-stable',
    unit: 'mm',
    passed: Boolean(reading.windowFull) && spreadM <= tolerances.ringStableM,
    actual: round3(spreadM * 1000),
    limit: round3(tolerances.ringStableM * 1000),
    subject: RING_SUBJECT,
    diagnosisWhenFailed: 'ring-moving',
  });
  return [withTarget(centred, 0, offsetMm), stable];
}

// The "equilibrium" checks: pulleys and masses, then the scale, then the ring.
function equilibriumChecks(reading, tolerances) {
  return [...configChecks(reading, tolerances), ...scaleChecks(reading, tolerances), ...ringChecks(reading, tolerances)];
}

// Once a measurement is saved, nothing else is asked. Until then the student sees what blocks a good one.
// A measurement that is held (measurementReady) only waits for the Record button.
function recordChecks(reading, tolerances) {
  const records = reading.validRecordsForCase ?? 0;
  const saved = records > 0;
  const recorded = makeCheck({
    id: 'measurement-recorded',
    unit: 'rows',
    passed: saved,
    actual: records,
    limit: 1,
    subject: LAB_SUBJECT,
    diagnosisWhenFailed: 'not-recorded',
  });
  if (saved || reading.measurementReady) return [recorded];
  return [recorded, ...equilibriumChecks(reading, tolerances)];
}

/**
 * The checks of one stage. Later stages repeat the checks of the earlier ones,
 * so a student who undoes earlier work sees it fail again.
 * @param {string} stage 'configure-masses', 'connect-scale', 'equilibrium' or 'record'
 *   ('done' gives the record checks, which all pass once the case is saved).
 * @param {object} reading What the app measured (see lab5-steps.js for the shape).
 * @param {object} [tolerances] The limits, DEFAULT_TOLERANCES when left out.
 * @returns {Array<object>} Checks `{ id, unit, passed, actual, limit, subject, diagnosis }`,
 *   plus `target` and `error` for the checks that have a case value.
 */
export function evaluateStage(stage, reading, tolerances = DEFAULT_TOLERANCES) {
  switch (stage) {
    case 'configure-masses':
      return configChecks(reading, tolerances);
    case 'connect-scale':
      return [...configChecks(reading, tolerances), ...scaleChecks(reading, tolerances)];
    case 'equilibrium':
      return equilibriumChecks(reading, tolerances);
    case 'record':
    case 'done':
      return recordChecks(reading, tolerances);
    default:
      throw new RangeError(`unknown stage: ${stage}`);
  }
}

/**
 * The numbers to keep at equilibrium. The force error is the scale step or half of how much the reading
 * moved, whichever is bigger. The angle error joins the reading step with the angle the ring offset
 * can hide (slide 21: a ring off the post means a larger uncertainty).
 * @returns {{caseId: string, forceN: number, forceErrorN: number, angleDeg: number,
 *   angleErrorDeg: number, ringOffsetMm: number}}
 */
export function measureEquilibrium(reading, tolerances = DEFAULT_TOLERANCES) {
  const offsetM = reading.ringOffsetM ?? 0;
  const forceError = Math.max(tolerances.scaleResolutionN, 0.5 * (reading.scaleSpreadN ?? 0));
  const stringLength = Math.max(reading.scaleStringLengthM ?? 0, MIN_STRING_LENGTH_M);
  const offsetAngle = (Math.atan2(offsetM, stringLength) * 180) / Math.PI;
  const angleError = Math.hypot(tolerances.angleResolutionDeg, offsetAngle);
  return {
    caseId: reading.caseId,
    forceN: round3(reading.scaleReadingN ?? 0),
    forceErrorN: round3(forceError),
    angleDeg: round3(reading.scaleAngleDeg ?? 0),
    angleErrorDeg: round3(angleError),
    ringOffsetMm: round3(offsetM * 1000),
  };
}
