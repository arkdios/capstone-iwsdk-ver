// ring-physics.js
// Pure maths for the centre ring. The ring has no weight of its own. It sits where the pulls on it
// cancel. Each hanging mass pulls it toward its pulley with a force of m x g. The spring scale pulls
// it with the force of its spring. We move the ring a little each frame toward the balance spot
import {
  BENCH_DEPTH,
  BENCH_TOP_Y,
  BENCH_WIDTH,
  RING_POST_PLAY,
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
// The ring goes around the centre post, so the post stops it: it can only move this far from the centre.
export const RING_REACH = RING_POST_PLAY;
const RIM_LIFT = 0.004; // the string lies just above the table top (and the bench top)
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

// Length of a line through a list of points.
function polylineLength(points) {
  let length = 0;
  for (let i = 1; i < points.length; i++) length += distance3(points[i - 1], points[i]);
  return length;
}

// The point at a given distance along a line through a list of points. Past the end: the last point.
function pointAlong(points, along) {
  let walked = 0;
  for (let i = 1; i < points.length; i++) {
    const piece = distance3(points[i - 1], points[i]);
    if (walked + piece >= along) return lerp3(points[i - 1], points[i], piece > 0 ? (along - walked) / piece : 0);
    walked += piece;
  }
  return { ...points[points.length - 1] };
}

// True when a spot (x, z) is over the bench top.
function overBench(x, z) {
  return Math.abs(x - TABLE_X) <= BENCH_WIDTH / 2 && Math.abs(z - TABLE_Z) <= BENCH_DEPTH / 2;
}

/**
 * A string that runs from `from` (over the bench) to a hand off the bench and lower than the bench
 * top would cut through the bench. It bends over the bench edge instead. Returns that corner, or
 * null when the straight line stays above the bench.
 */
function benchEdgeCorner(from, hand) {
  if (overBench(hand.x, hand.z)) return null;
  const dx = hand.x - from.x;
  const dz = hand.z - from.z;
  let share = 1; // share of the way from `from` to the hand where the line leaves the bench top
  if (dx !== 0) share = Math.min(share, (TABLE_X + Math.sign(dx) * (BENCH_WIDTH / 2) - from.x) / dx);
  if (dz !== 0) share = Math.min(share, (TABLE_Z + Math.sign(dz) * (BENCH_DEPTH / 2) - from.z) / dz);
  const edgeY = BENCH_TOP_Y + RIM_LIFT;
  const lineY = from.y + (hand.y - from.y) * share;
  if (lineY >= edgeY) return null;
  return { x: from.x + dx * share, y: edgeY, z: from.z + dz * share };
}

/**
 * The route of the scale string: ring, then over the table rim (if the scale is outside the
 * table), then over the bench edge (if the scale is off the bench and low), then to the scale hand.
 * @returns {{rim: object | null, corners: object[], length: number}} `rim` is the point where the
 *   string leaves the table. `corners` lists every bend, from the ring side.
 */
export function scaleRoute(ring, hand) {
  const ringPoint = { x: ring.x, y: RING_Y, z: ring.z };
  const dx = hand.x - TABLE_X;
  const dz = hand.z - TABLE_Z;
  const flat = Math.hypot(dx, dz);
  if (flat <= TABLE_RADIUS) {
    return { rim: null, corners: [], length: distance3(ringPoint, hand) };
  }
  const rim = {
    x: TABLE_X + (dx / flat) * TABLE_RADIUS,
    y: TABLE_Y + RIM_LIFT,
    z: TABLE_Z + (dz / flat) * TABLE_RADIUS,
  };
  const corners = [rim];
  const edge = benchEdgeCorner(rim, hand);
  if (edge !== null) corners.push(edge);
  return { rim, corners, length: polylineLength([ringPoint, ...corners, hand]) };
}

// Every point of the route, from the ring to the hand.
function routePoints(ring, hand, route) {
  return [{ x: ring.x, y: RING_Y, z: ring.z }, ...route.corners, { ...hand }];
}

/**
 * What to draw for the scale string: the points from the ring to where the string ends, and where
 * the spring rod starts. If the string ends before the last bend, the string is drawn to that bend
 * and the rod runs from there, so neither cuts through the bench.
 */
function stringDrawing(points, taut, stringEnd) {
  if (!taut) return { drawPoints: points, rodStart: null };
  const lastCorner = points.length - 2; // the last bend (index 0 is the ring itself)
  if (polylineLength(points.slice(0, lastCorner + 1)) >= SCALE_STRING_LENGTH) {
    return { drawPoints: points.slice(0, -1), rodStart: points[lastCorner] };
  }
  return { drawPoints: [...points.slice(0, -1), stringEnd], rodStart: stringEnd };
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
 *   `drawPoints` is the string to draw, and `rodStart` where the spring rod starts (null when loose).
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
  const points = routePoints(ring, hand, route);
  const stringEnd = taut ? pointAlong(points, SCALE_STRING_LENGTH) : { ...hand };
  return {
    forceN: extension * SCALE_SPRING_RATE,
    taut,
    slack: taut ? 0 : -stretch,
    route,
    stringEnd,
    ...stringDrawing(points, taut, stringEnd),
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
  return pointAlong(routePoints(ring, hand, route), longest);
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
  const corner = route.corners[route.corners.length - 1] ?? { x: ring.x, z: ring.z };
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
