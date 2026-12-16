// placement-rules.js
// Pure maths for loose parts (masses, the spring scale). It answers: what can a part rest on,
// what is it blocked by, and how does it fall. No engine imports, so Node can test it.
//
// A part is described by its spot {x, z, bottomY} (bottomY is the height of its lowest point),
// a footprint radius and a height. The solid things in the room are:
//   - the floor (height 0),
//   - the bench: a box from the floor up to BENCH_TOP_Y,
//   - the force table top: a thin disc between TABLE_Y - TABLE_THICKNESS and TABLE_Y.
// The table legs and the post are too thin to matter and are ignored.
import {
  BENCH_DEPTH,
  BENCH_TOP_Y,
  BENCH_WIDTH,
  TABLE_RADIUS,
  TABLE_THICKNESS,
  TABLE_X,
  TABLE_Y,
  TABLE_Z,
} from '../table-constants.js';

export const GRAVITY = 9.8; // metres per second, per second
const STEP_UP = 0.03; // a part this far below a surface still counts as standing on it
const CONTACT = 0.002; // touching is not overlapping

function insideTable(x, z, margin) {
  return Math.hypot(x - TABLE_X, z - TABLE_Z) <= TABLE_RADIUS + margin;
}

function insideBench(x, z, margin) {
  return (
    Math.abs(x - TABLE_X) <= BENCH_WIDTH / 2 + margin && Math.abs(z - TABLE_Z) <= BENCH_DEPTH / 2 + margin
  );
}

/**
 * The height of the surface a part would stand on at this spot.
 * Only surfaces at or below the part (plus a small step) count.
 */
export function restingHeight(x, z, bottomY) {
  let rest = 0;
  if (insideBench(x, z, 0) && BENCH_TOP_Y <= bottomY + STEP_UP) rest = Math.max(rest, BENCH_TOP_Y);
  if (insideTable(x, z, 0) && TABLE_Y <= bottomY + STEP_UP) rest = Math.max(rest, TABLE_Y);
  return rest;
}

/** True when a part at this spot would be inside the bench or inside the table top. */
export function isBlocked(x, z, bottomY, radius, height) {
  const topY = bottomY + height;
  const insideBenchBody = insideBench(x, z, radius) && bottomY < BENCH_TOP_Y - CONTACT;
  const insideTableSlab =
    insideTable(x, z, radius) && topY > TABLE_Y - TABLE_THICKNESS + CONTACT && bottomY < TABLE_Y - CONTACT;
  return insideBenchBody || insideTableSlab;
}

/**
 * Moves a part toward a wanted spot without going through the bench or the table.
 * If the whole move is blocked it tries to slide along x, then along z. If both are blocked it stays.
 */
export function moveWithCollision(from, wanted, radius, height) {
  const tries = [
    wanted,
    { x: wanted.x, z: from.z, bottomY: wanted.bottomY },
    { x: from.x, z: wanted.z, bottomY: wanted.bottomY },
  ];
  for (const spot of tries) {
    if (!isBlocked(spot.x, spot.z, spot.bottomY, radius, height)) return spot;
  }
  return from;
}

/** A drag step: the part cannot sink into a surface, and cannot pass through a solid. */
export function resolveDrag(from, wanted, radius, height) {
  // Judge the support from the higher of the old and the wanted height, so pulling a part
  // down into a surface holds it on that surface instead of letting it sink.
  const support = restingHeight(wanted.x, wanted.z, Math.max(from.bottomY, wanted.bottomY));
  const raised = { x: wanted.x, z: wanted.z, bottomY: Math.max(wanted.bottomY, support) };
  return moveWithCollision(from, raised, radius, height);
}

/**
 * One frame of falling.
 * @returns {{bottomY: number, speed: number, landed: boolean}}
 */
export function stepFall(bottomY, speed, deltaSeconds, restY) {
  const nextSpeed = speed + GRAVITY * deltaSeconds;
  const nextY = bottomY - nextSpeed * deltaSeconds;
  if (nextY <= restY) return { bottomY: restY, speed: 0, landed: true };
  return { bottomY: nextY, speed: nextSpeed, landed: false };
}
