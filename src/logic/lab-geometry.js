// lab-geometry.js
// Pure maths for the pulley strings. A pulley string has a fixed length. One end is tied to the
// centre ring. The string runs over the pulley wheel and the other end hangs down, with the
// hooked masses on it. When the ring moves toward the pulley the hanging end goes down. When the
// ring moves away the hanging end goes up
import {
  BENCH_TOP_Y,
  HANG_EYE_Y,
  HOOK_RADIUS,
  PULLEY_AXLE_OUT,
  PULLEY_AXLE_UP,
  PULLEY_WHEEL_RADIUS,
  RING_REST_ABOVE_TABLE,
  TABLE_RADIUS,
  TABLE_X,
  TABLE_Y,
  TABLE_Z,
} from '../table-constants.js';
import { hookedMassHeight } from './mass-size.js';
import { pulleyStringPoints } from './pulley-geometry.js';
import { slotToPoint } from './slot-math.js';

export const RING_Y = TABLE_Y + RING_REST_ABOVE_TABLE; // height of the ring middle
export const AXLE_Y = TABLE_Y + PULLEY_AXLE_UP; // height of the wheel axle
export const LOOP_TOP_ABOVE_EYE = 0.01; // the string loop sits just over the top of a mass hook
export const STACK_OVERLAP = 0.02; // a second mass hangs this much inside the one above it
export const HANG_MIN = 0.06; // the hanging end never comes closer than this to the wheel
export const BENCH_CLEARANCE = 0.004; // a mass stops this far over the bench
export const EMPTY_TAIL = 0.05; // an arm with no mass still has a loop that hangs this low
export const ARC_LENGTH = (Math.PI / 2) * PULLEY_WHEEL_RADIUS; // string on the wheel, top to outer side

const ARC_STEPS = 4;

function distance3(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

/** The top of the wheel on a slot, where the string leaves the table. */
export function wheelTopPoint(slot) {
  return pulleyStringPoints(slot).top;
}

/** Where a mass hangs from a pulley on this slot (x and z only). */
export function hookPoint(slot) {
  return slotToPoint(slot, HOOK_RADIUS, TABLE_X, TABLE_Z);
}

// Nominal numbers: ring in the centre, loop top at the usual hanging height.
const NOMINAL_RUN = distance3({ x: TABLE_X, y: RING_Y, z: TABLE_Z }, wheelTopPoint(0));
const NOMINAL_HANG = AXLE_Y - (HANG_EYE_Y + LOOP_TOP_ABOVE_EYE);

/** Total length of one pulley string, from the ring to the loop at the free end. */
export const PULLEY_ARM_LENGTH = NOMINAL_RUN + ARC_LENGTH + NOMINAL_HANG;

/** How far the loop hangs below the wheel when the ring is at `ring` ({x, z}). */
export function armHang(ring, slot) {
  const run = distance3({ x: ring.x, y: RING_Y, z: ring.z }, wheelTopPoint(slot));
  return PULLEY_ARM_LENGTH - run - ARC_LENGTH;
}

/** Height of the top of the loop for a hang length. */
export function loopTopY(hang) {
  return AXLE_Y - hang;
}

/**
 * The heights of the eyes (hook tops) of the masses hanging on one loop, top one first.
 * Masses hang one under the other, a little overlapped.
 * @param {number} hang How far the loop hangs below the wheel.
 * @param {number[]} gramsList Masses on this loop, in order from the top.
 * @returns {number[]}
 */
export function massEyeHeights(hang, gramsList) {
  const eyes = [];
  let eye = loopTopY(hang) - LOOP_TOP_ABOVE_EYE;
  for (const grams of gramsList) {
    eyes.push(eye);
    eye = eye - hookedMassHeight(grams) + STACK_OVERLAP;
  }
  return eyes;
}

/** Height of the stack, from the top eye to the bottom of the lowest mass. */
export function stackHeight(gramsList) {
  if (gramsList.length === 0) return EMPTY_TAIL;
  const total = gramsList.reduce((sum, grams) => sum + hookedMassHeight(grams), 0);
  return total - STACK_OVERLAP * (gramsList.length - 1);
}

/** The longest hang before the lowest mass (or the empty loop) would touch the bench. */
export function maxHang(gramsList) {
  return AXLE_Y - LOOP_TOP_ABOVE_EYE - stackHeight(gramsList) - BENCH_TOP_Y - BENCH_CLEARANCE;
}

/**
 * How far from the wheel top (along the table) the ring may be for one arm.
 * @param {number} slot Pulley slot.
 * @param {number[]} gramsList Masses hanging on this arm.
 * @returns {{top: {x: number, z: number}, minDist: number, maxDist: number}}
 */
export function armRingLimits(slot, gramsList) {
  const top = wheelTopPoint(slot);
  const rise = top.y - RING_Y;
  const flat = (run3) => Math.sqrt(Math.max(run3 * run3 - rise * rise, 0));
  const base = PULLEY_ARM_LENGTH - ARC_LENGTH;
  return {
    top: { x: top.x, z: top.z },
    minDist: flat(base - maxHang(gramsList)),
    maxDist: flat(base - HANG_MIN),
  };
}

/**
 * The points of one pulley string, from the ring to the top of the loop.
 * Ring, over the top of the wheel, round the wheel, then straight down.
 * @param {{x: number, z: number}} ring Ring position on the table.
 * @param {number} slot Pulley slot.
 * @param {number} hang How far the loop hangs below the wheel.
 * @returns {{x: number, y: number, z: number}[]}
 */
export function pulleyArmPoints(ring, slot, hang) {
  const axle = slotToPoint(slot, TABLE_RADIUS + PULLEY_AXLE_OUT, TABLE_X, TABLE_Z);
  const out = { x: axle.x - TABLE_X, z: axle.z - TABLE_Z };
  const length = Math.hypot(out.x, out.z) || 1;
  const points = [{ x: ring.x, y: RING_Y, z: ring.z }];
  for (let step = 0; step <= ARC_STEPS; step++) {
    const turn = (step / ARC_STEPS) * (Math.PI / 2);
    const along = Math.sin(turn) * PULLEY_WHEEL_RADIUS;
    points.push({
      x: axle.x + (out.x / length) * along,
      y: AXLE_Y + Math.cos(turn) * PULLEY_WHEEL_RADIUS,
      z: axle.z + (out.z / length) * along,
    });
  }
  const outer = points[points.length - 1];
  points.push({ x: outer.x, y: loopTopY(hang), z: outer.z });
  return points;
}
