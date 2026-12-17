// ring-physics.js
// Pure maths for the centre ring. The ring has no weight of its own. It sits where the pulls on it
// cancel. Each hanging mass pulls it toward its pulley with a force of m x g. The spring scale pulls
// it with the force of its spring. We move the ring a little each frame toward the balance spot
import {
  TABLE_RADIUS,
  TABLE_X,
  TABLE_Y,
  TABLE_Z,
} from '../table-constants.js';
import { RING_Y, armRingLimits, wheelTopPoint } from './lab-geometry.js';
import { GRAVITY } from './placement-rules.js';
import { SCALE_MAX_N } from './scale-math.js';

export const SCALE_STRING_LENGTH = 1.3; // metres, from the ring over the rim to the scale rod
export const SCALE_MAX_EXTENSION = 0.36; // how far the rod can slide out, at 6 N
export const SCALE_SPRING_RATE = SCALE_MAX_N / SCALE_MAX_EXTENSION; // newtons per metre
export const RING_SPEED_PER_N = 0.25; // metres per second of ring movement for each newton of pull
export const RING_REACH = TABLE_RADIUS - 0.069 - 0.02; // keeps the whole ring on the table top
const RIM_LIFT = 0.004; // the string lies just above the table top
const SUB_STEPS = 3;
const QUIET_FORCE = 1e-4; // a pull this small is no pull

function distance3(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

function lerp3(a, b, share) {
  return {
    x: a.x + (b.x - a.x) * share,
    y: a.y + (b.y - a.y) * share,
    z: a.z + (b.z - a.z) * share,
  };
}

/**
 * The route of the scale string: ring, then over the table rim (if the scale is outside the
 * table), then to the scale hand.
 * @returns {{rim: object | null, length: number}} `rim` is the point where the string leaves the table.
 */
export function scaleRoute(ring, hand) {
  const ringPoint = { x: ring.x, y: RING_Y, z: ring.z };
  const dx = hand.x - TABLE_X;
  const dz = hand.z - TABLE_Z;
  const flat = Math.hypot(dx, dz);
  if (flat <= TABLE_RADIUS) {
    return { rim: null, length: distance3(ringPoint, hand) };
  }
  const rim = {
    x: TABLE_X + (dx / flat) * TABLE_RADIUS,
    y: TABLE_Y + RIM_LIFT,
    z: TABLE_Z + (dz / flat) * TABLE_RADIUS,
  };
  return { rim, length: distance3(ringPoint, rim) + distance3(rim, hand) };
}

// The point at a given distance along the route, counted from the ring.
function pointAlongRoute(ring, hand, route, along) {
  const ringPoint = { x: ring.x, y: RING_Y, z: ring.z };
  const corner = route.rim ?? hand;
  const firstLeg = distance3(ringPoint, corner);
  if (along <= firstLeg || route.rim === null) {
    return lerp3(ringPoint, corner, firstLeg > 0 ? Math.min(along / firstLeg, 1) : 0);
  }
  const secondLeg = distance3(route.rim, hand);
  return lerp3(route.rim, hand, secondLeg > 0 ? Math.min((along - firstLeg) / secondLeg, 1) : 1);
}

/**
 * What the scale string does for a ring and a scale hand position.
 * @param {{x: number, z: number}} ring
 * @param {{x: number, y: number, z: number}} hand The scale body (the hook tip is its origin).
 * @returns {{
 *   forceN: number, taut: boolean, slack: number, route: object,
 *   stringEnd: object, pullX: number, pullZ: number
 * }}
 *   `slack` is how much string is loose (0 when taut). `stringEnd` is where the string ends:
 *   the hand when the string is loose, otherwise the point one string length from the ring.
 *   `pullX` and `pullZ` are the unit direction (along the table) in which the string pulls the ring.
 */
export function scaleStringState(ring, hand) {
  const route = scaleRoute(ring, hand);
  const stretch = route.length - SCALE_STRING_LENGTH;
  const corner = route.rim ?? hand;
  const toX = corner.x - ring.x;
  const toZ = corner.z - ring.z;
  const toLength = Math.hypot(toX, toZ) || 1;
  const taut = stretch > 0;
  const extension = Math.min(Math.max(stretch, 0), SCALE_MAX_EXTENSION);
  return {
    forceN: extension * SCALE_SPRING_RATE,
    taut,
    slack: taut ? 0 : -stretch,
    route,
    stringEnd: taut ? pointAlongRoute(ring, hand, route, SCALE_STRING_LENGTH) : { ...hand },
    pullX: toX / toLength,
    pullZ: toZ / toLength,
  };
}

/**
 * Keeps the scale hand within reach: the rod cannot slide out more than SCALE_MAX_EXTENSION.
 * Returns the same object when nothing changes.
 */
export function limitScaleHand(ring, hand) {
  const route = scaleRoute(ring, hand);
  const longest = SCALE_STRING_LENGTH + SCALE_MAX_EXTENSION;
  if (route.length <= longest) return hand;
  const ringPoint = { x: ring.x, y: RING_Y, z: ring.z };
  if (route.rim === null) {
    return lerp3(ringPoint, hand, longest / route.length);
  }
  const rest = longest - distance3(ringPoint, route.rim);
  const legLength = distance3(route.rim, hand);
  if (rest <= 0) return { ...route.rim };
  return lerp3(route.rim, hand, rest / legLength);
}

export const LOOSE_SCALE_SPEED = 1.5; // metres per second: how fast a string drags in a scale nobody holds

/**
 * A scale that nobody holds is dragged toward the ring by its tight string, until the string is
 * loose again. Only x and z change. Returns the same object when the string is not tight.
 */
export function pullInScale(ring, hand, deltaSeconds) {
  const route = scaleRoute(ring, hand);
  const excess = route.length - SCALE_STRING_LENGTH;
  if (excess <= 0) return hand;
  const corner = route.rim ?? { x: ring.x, z: ring.z };
  const dx = corner.x - hand.x;
  const dz = corner.z - hand.z;
  const flat = Math.hypot(dx, dz);
  if (flat < 1e-6) return hand;
  const move = Math.min(excess, LOOSE_SCALE_SPEED * deltaSeconds, flat);
  return { x: hand.x + (dx / flat) * move, y: hand.y, z: hand.z + (dz / flat) * move };
}

/** The pull of every hanging mass plus the scale, along the table. Newtons. */
export function netForce(ring, arms, scaleState) {
  let fx = 0;
  let fz = 0;
  for (const arm of arms) {
    if (arm.masses.length === 0) continue;
    const grams = arm.masses.reduce((sum, mass) => sum + mass, 0);
    const top = wheelTopPoint(arm.slot);
    const dx = top.x - ring.x;
    const dz = top.z - ring.z;
    const length = Math.hypot(dx, dz) || 1;
    const pull = (grams / 1000) * GRAVITY;
    fx += (pull * dx) / length;
    fz += (pull * dz) / length;
  }
  if (scaleState !== null && scaleState.forceN > QUIET_FORCE) {
    fx += scaleState.forceN * scaleState.pullX;
    fz += scaleState.forceN * scaleState.pullZ;
  }
  return { fx, fz };
}

/**
 * Pushes the ring back to where the strings allow it: on the table, and not farther from or closer
 * to a pulley than its string and the bench allow.
 * @param {{x: number, z: number}} ring
 * @param {{slot: number, masses: number[]}[]} arms `masses` lists the grams hanging on that arm.
 * @returns {{x: number, z: number}}
 */
export function constrainRing(ring, arms) {
  let x = ring.x;
  let z = ring.z;
  for (let pass = 0; pass < 4; pass++) {
    for (const arm of arms) {
      const limits = armRingLimits(arm.slot, arm.masses);
      const dx = x - limits.top.x;
      const dz = z - limits.top.z;
      const length = Math.hypot(dx, dz) || 1e-9;
      const wanted = Math.min(Math.max(length, limits.minDist), limits.maxDist);
      if (wanted !== length) {
        x = limits.top.x + (dx / length) * wanted;
        z = limits.top.z + (dz / length) * wanted;
      }
    }
    const fromCentre = Math.hypot(x - TABLE_X, z - TABLE_Z);
    if (fromCentre > RING_REACH) {
      x = TABLE_X + ((x - TABLE_X) / fromCentre) * RING_REACH;
      z = TABLE_Z + ((z - TABLE_Z) / fromCentre) * RING_REACH;
    }
  }
  return { x, z };
}

/**
 * Moves the ring toward the spot where all pulls cancel.
 * @param {{x: number, z: number}} ring Ring position now.
 * @param {{slot: number, masses: number[]}[]} arms The pulley strings.
 * @param {{x: number, y: number, z: number} | null} hand Scale position, or null for no scale.
 * @param {number} deltaSeconds Time since the last frame.
 * @returns {{x: number, z: number, scale: object | null}} New ring spot and the scale state there.
 */
export function stepRing(ring, arms, hand, deltaSeconds) {
  const step = Math.min(deltaSeconds, 1 / 20) / SUB_STEPS;
  let spot = { x: ring.x, z: ring.z };
  let scaleState = hand === null ? null : scaleStringState(spot, hand);
  for (let i = 0; i < SUB_STEPS; i++) {
    const { fx, fz } = netForce(spot, arms, scaleState);
    spot = constrainRing(
      { x: spot.x + fx * RING_SPEED_PER_N * step, z: spot.z + fz * RING_SPEED_PER_N * step },
      arms,
    );
    scaleState = hand === null ? null : scaleStringState(spot, hand);
  }
  return { x: spot.x, z: spot.z, scale: scaleState };
}
