// measurement-recorder.js
// Saves a measurement when the ring is balanced (the Record button), like Unity's
// MeasurementRecorder. The numbers come from the judge (measureEquilibrium): the scale force and
// angle with their errors. Records are kept in the browser too, so a page reload keeps them.
import { labState, logEvent } from './lab-state.js';
import { DEFAULT_TOLERANCES, measureEquilibrium } from './logic/lab-judge.js';
import { LAB5_CASES } from './logic/lab5-cases.js';

const STORAGE_KEY = 'lab5-records';

// Saves the records in the browser. Storage can be blocked (private window): then it only lives in memory.
function saveRecords() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(labState.records));
  } catch {
    // no storage: nothing else to do
  }
}

/** Loads the records of an earlier visit, if any. */
export function loadSavedRecords() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    if (Array.isArray(saved)) labState.records.splice(0, labState.records.length, ...saved);
  } catch {
    // broken or blocked storage: start with no records
  }
}

/** Forgets every record (Start again). */
export function clearRecords() {
  labState.records.splice(0, labState.records.length);
  saveRecords();
  labState.recordListeners.forEach((listener) => listener(null));
}

/**
 * Saves one measurement of the case that is set up. Only when the lab monitor says it is ready
 * (masses right, scale pulling, ring centred and still).
 * @returns {object | null} The record, or null when the lab is not ready.
 */
export function recordMeasurement() {
  const monitor = labState.monitor;
  if (!monitor?.ready) return null;
  const measured = measureEquilibrium(monitor.reading, DEFAULT_TOLERANCES);
  const record = {
    time: new Date().toISOString(),
    caseId: measured.caseId,
    loads: monitor.reading.pulleys.map((pulley) => ({
      pulleyId: pulley.id,
      angleDeg: pulley.angleDeg,
      massKg: pulley.massKg,
    })),
    forceN: measured.forceN,
    forceErrorN: measured.forceErrorN,
    angleDeg: measured.angleDeg,
    angleErrorDeg: measured.angleErrorDeg,
    ringOffsetMm: measured.ringOffsetMm,
  };
  labState.records.push(record);
  saveRecords();
  logEvent('recorded', `case-${record.caseId.toLowerCase()}`, `${record.forceN} N at ${record.angleDeg} degrees`);
  labState.recordListeners.forEach((listener) => listener(record));
  return record;
}

/** The case ids that have at least one record. */
export function recordedCases() {
  return LAB5_CASES.map((lab) => lab.id).filter((id) => labState.records.some((record) => record.caseId === id));
}
