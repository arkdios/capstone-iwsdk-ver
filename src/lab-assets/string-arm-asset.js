// string-arm-asset.js
// The black nylon string
import { CylinderGeometry, Group, Mesh, Quaternion, TorusGeometry, Vector3 } from '@iwsdk/core';
import { COLORS, solid } from './lab-palette.js';

const STRING_RADIUS = 0.0035;
const LOOP_RADIUS = 0.022;
const UP = new Vector3(0, 1, 0);

// Reused vectors, so placing an arm each frame makes no garbage for the collector to clean up.
const fromPoint = new Vector3();
const toPoint = new Vector3();
const along = new Vector3();
const turn = new Quaternion();

// One straight string piece, 1 m long, standing on y = 0 and pointing up. Placing it stretches it.
function buildSegment() {
  const geometry = new CylinderGeometry(STRING_RADIUS, STRING_RADIUS, 1, 6);
  geometry.translate(0, 0.5, 0);
  return new Mesh(geometry, solid(COLORS.string, { roughness: 0.9 }));
}

// Puts a segment between two points. A point is {x, y, z}.
function placeSegment(segment, from, to) {
  fromPoint.set(from.x, from.y, from.z);
  toPoint.set(to.x, to.y, to.z);
  along.subVectors(toPoint, fromPoint);
  const length = along.length();
  segment.position.copy(fromPoint);
  segment.scale.y = Math.max(length, 1e-6);
  if (length > 1e-6) {
    segment.quaternion.copy(turn.setFromUnitVectors(UP, along.divideScalar(length)));
  }
}

export function buildStringArm() {
  const arm = new Group();
  const pieces = [buildSegment(), buildSegment(), buildSegment(), buildSegment()];
  const loop = new Mesh(new TorusGeometry(LOOP_RADIUS, STRING_RADIUS, 8, 24), solid(COLORS.string, { roughness: 0.9 }));
  arm.add(...pieces, loop);
  arm.userData.pieces = pieces;
  arm.userData.loop = loop;
  return arm;
}

/**
 * @param {Group} arm An arm made by buildStringArm.
 * @param {{x: number, y: number, z: number}} ringPoint Where the arm ties to the centre ring.
 * @param {{top: object, shoulder: object, outer: object}} wheel The points where the string
 *   touches the wheel. Get them from pulleyStringPoints(slot).
 * @param {{x: number, y: number, z: number}} loopPoint The top of the loop at the free end.
 */
export function placeStringArm(arm, ringPoint, wheel, loopPoint) {
  const [first, second, third, fourth] = arm.userData.pieces;
  placeSegment(first, ringPoint, wheel.top);
  placeSegment(second, wheel.top, wheel.shoulder);
  placeSegment(third, wheel.shoulder, wheel.outer);
  placeSegment(fourth, wheel.outer, loopPoint);
  // The loop hangs just below its top point, standing upright in the plane of the arm.
  arm.userData.loop.position.set(loopPoint.x, loopPoint.y - LOOP_RADIUS, loopPoint.z);
}
