// lab-reading.js
// Reads the shared lab state and turns it into plain numbers:
// - readLab(): the reading the judge checks (logic/lab-judge.js), like Unity's LabReading.
// - describeLab(): every part with its position, for the backend request (assistant/lab-request.js).
// Positions sent to the backend are table-relative (the table centre is 0, 0, 0), in metres.
// No engine imports, so Node can test it.
import { labState } from './lab-state.js';
import { hookPoint } from './logic/lab-geometry.js';
import { SCALE_STRING_LENGTH } from './logic/ring-physics.js';
import { pointToAngleDeg, slotToAngleDeg } from './logic/slot-math.js';
import { GRAVITY } from './logic/placement-rules.js';
import { TABLE_X, TABLE_Y, TABLE_Z } from './table-constants.js';

/** The pulleys the chosen case uses. */
export function activePulleys() {
  return labState.pulleys.filter((pulley) => pulley.active);
}

/** "pulley-1" for the first pulley. The same ids as the Unity lab and John's backend. */
export function pulleyId(pulley) {
  return `pulley-${pulley.index + 1}`;
}

/** "mass-3-100g" for the third bench mass (100 g). */
export function massId(mass) {
  return `mass-${mass.id + 1}-${mass.grams}g`;
}

// Kilograms hanging on one pulley string.
function hangingKg(pulley) {
  return pulley.masses.reduce((sum, mass) => sum + mass.grams, 0) / 1000;
}

/** The direction the scale string pulls the ring, as a force-table angle (0 to 360 degrees). */
export function scaleAngleDeg() {
  const state = labState.scaleState;
  if (state === null || state === undefined) return 0;
  return pointToAngleDeg(state.pullX, state.pullZ, 0, 0);
}

/** The pull on the scale in newtons (0 before it is hooked on). */
export function scaleForceN() {
  return labState.scaleConnected ? (labState.scaleState?.forceN ?? 0) : 0;
}

// Three decimals: short JSON, no float noise.
function round3(value) {
  return Math.round(value * 1000) / 1000;
}

// A world position as a table-relative one.
function fromTable(position) {
  return { x: round3(position.x - TABLE_X), y: round3(position.y - TABLE_Y), z: round3(position.z - TABLE_Z) };
}

/**
 * The reading for the judge.
 * @param {{full: boolean, ringSpreadM: number, forceSpreadN: number}} spread From the stability window.
 * @param {number} validRecordsForCase How many measurements are saved for this case.
 */
export function readLab(spread, validRecordsForCase) {
  return {
    caseId: labState.caseId,
    pulleys: activePulleys().map((pulley) => ({
      id: pulleyId(pulley),
      angleDeg: slotToAngleDeg(pulley.slot),
      massKg: round3(hangingKg(pulley)),
      clamped: true, // a pulley here always sits in a slot
    })),
    scaleAttached: labState.scaleConnected,
    scaleReadingN: scaleForceN(),
    scaleSpreadN: spread.forceSpreadN,
    scaleAngleDeg: scaleAngleDeg(),
    scaleStringLengthM: SCALE_STRING_LENGTH,
    ringOffsetM: labState.ringOffsetM,
    ringSpreadM: spread.ringSpreadM,
    windowFull: spread.full,
    validRecordsForCase,
  };
}

/** Every part, table-relative, for the backend request. */
export function describeLab() {
  const ring = labState.ring.position;
  const scale = labState.scale.position;
  const state = labState.scaleState;
  return {
    ring: { x: round3(ring.x - TABLE_X), y: 0, z: round3(ring.z - TABLE_Z) },
    pulleys: activePulleys().map((pulley) => {
      const hook = hookPoint(pulley.slot);
      return {
        id: pulleyId(pulley),
        angleDeg: slotToAngleDeg(pulley.slot),
        hook: { x: round3(hook.x - TABLE_X), y: 0, z: round3(hook.z - TABLE_Z) },
        massIds: pulley.masses.map(massId),
        tensionN: round3(hangingKg(pulley) * GRAVITY),
      };
    }),
    masses: labState.masses.map((mass) => ({
      id: massId(mass),
      kg: mass.grams / 1000,
      position: fromTable(mass.object.position),
      pulleyId: mass.pulley ? pulleyId(mass.pulley) : null,
      held: mass.part?.state === 'held',
    })),
    scale: {
      position: fromTable(scale),
      readingN: round3(scaleForceN()),
      attached: labState.scaleConnected,
      taut: Boolean(labState.scaleConnected && state?.taut),
      angleDeg: round3(scaleAngleDeg()),
      held: labState.scalePart?.state === 'held',
    },
  };
}
