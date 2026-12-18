// lab-monitor-system.js
// Watches the lab every frame and, five times a second, asks the judge (logic/lab-judge.js) how
// the chosen case is going. The result goes in labState.monitor and to the HUD listeners:
// the reading, the stage the student is on, the checks of that stage, and the frame times.
// The stage comes from the state itself (logic/lab5-steps.js): set the masses, pull the scale,
// centre the ring, record. There is no Next button to press.
// A balanced reading is kept ("held"), like Unity's MeasurementRecorder: on a desktop the student must let
// go of the scale to press Record, and the string then drags the scale in. The kept reading is dropped
// when a pulley or a mass changes, on Reset parts and on a new case.
import { createSystem } from '@iwsdk/core';
import { readLab, scaleForceN } from './lab-reading.js';
import { labState, logEvent } from './lab-state.js';
import { DEFAULT_TOLERANCES, evaluateStage } from './logic/lab-judge.js';
import { STEP_COUNT, currentStage, stepId, stepIndex } from './logic/lab5-steps.js';
import { createStabilityWindow } from './logic/stability-window.js';

const REPORT_EVERY_S = 0.2;

// The pulley setup as text, to see if it changed since a reading was kept.
function setupKey(reading) {
  return `${reading.caseId}|${reading.pulleys.map((pulley) => `${pulley.id}:${pulley.angleDeg}:${pulley.massKg}`).join(',')}`;
}
const PERF_WINDOW_S = 1;

// Counts frames over the last second: frames per second, average and longest frame.
function createFrameMeter() {
  let frames = []; // frame lengths in seconds, newest last
  return {
    add(delta) {
      frames.push(delta);
      let total = frames.reduce((sum, value) => sum + value, 0);
      while (frames.length > 1 && total - frames[0] >= PERF_WINDOW_S) total -= frames.shift();
    },
    summary() {
      const total = frames.reduce((sum, value) => sum + value, 0);
      if (frames.length === 0 || total <= 0) return { fps: 0, frameMsAvg: 0, frameMsMax: 0 };
      return {
        fps: Math.round((frames.length / total) * 10) / 10,
        frameMsAvg: Math.round((total / frames.length) * 10000) / 10,
        frameMsMax: Math.round(Math.max(...frames) * 10000) / 10,
      };
    },
  };
}

export class LabMonitorSystem extends createSystem({}) {
  init() {
    this.window = createStabilityWindow(DEFAULT_TOLERANCES.stableSeconds);
    this.frames = createFrameMeter();
    this.clock = 0;
    this.sinceReport = 0;
    this.stepId = '';
    this.previousStepId = '';
    this.stepStartS = 0;
    this.held = null; // the newest balanced reading, until the setup changes
    // A reset or a new case starts the still-ring timer again and forgets the kept reading.
    const forget = () => {
      this.window.clear();
      this.held = null;
    };
    labState.resetCallbacks.push(forget);
    labState.caseListeners.push(forget);
    labState.recordListeners.push(() => (this.held = null)); // a saved reading is not saved twice
  }

  update(delta) {
    this.clock += delta;
    this.frames.add(delta);
    const ring = labState.ring.position;
    this.window.push(this.clock, ring.x, ring.z, scaleForceN());
    this.sinceReport += delta;
    if (this.sinceReport < REPORT_EVERY_S) return;
    this.sinceReport = 0;
    this.report();
  }

  // Runs the judge and tells the listeners.
  report() {
    const caseId = labState.caseId;
    const saved = labState.records.filter((record) => record.caseId === caseId).length;
    const live = readLab(this.window.spread(), saved);
    const balanced = evaluateStage('equilibrium', live, DEFAULT_TOLERANCES).every((check) => check.passed);
    if (balanced) this.held = live;
    else if (this.held && setupKey(this.held) !== setupKey(live)) this.held = null;
    // With a kept reading the judge counts the scale and ring steps as done (lab5-steps.js).
    const reading = this.held ? { ...this.held, validRecordsForCase: saved, measurementReady: true } : live;
    const stage = currentStage(reading, DEFAULT_TOLERANCES);
    const checkStage = stage === 'done' ? 'record' : stage;
    const checks = evaluateStage(checkStage, reading, DEFAULT_TOLERANCES);
    const ready = Boolean(this.held);
    const id = stage === 'done' ? `case-${caseId.toLowerCase()}-done` : stepId(caseId, stage);
    if (id !== this.stepId) {
      this.previousStepId = this.stepId;
      this.stepId = id;
      this.stepStartS = this.clock;
      logEvent('step', id);
    }
    labState.monitor = {
      reading,
      stage,
      checks,
      ready, // a balanced reading is kept: Record can save it
      balancedNow: balanced, // the ring is balanced at this moment
      step: {
        caseId,
        stage,
        stepId: id,
        previousStepId: this.previousStepId,
        stepIndex: stepIndex(caseId, checkStage),
        stepCount: STEP_COUNT,
        stepElapsedS: this.clock - this.stepStartS,
      },
      perf: this.frames.summary(),
    };
    labState.monitorListeners.forEach((listener) => listener(labState.monitor));
  }
}
