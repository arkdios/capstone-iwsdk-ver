// string-arm-asset.js
// The black nylon string. It is drawn as many short straight pieces (one draw call), so it can
// bend over a pulley wheel or sag when it is loose
import {
  Color,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  TorusGeometry,
  Vector3,
} from '@iwsdk/core';
import { tensionLook } from '../logic/string-shape.js';
import { COLORS, solid } from './lab-palette.js';

const STRING_RADIUS = 0.0035;
const ROD_RADIUS = 0.004;
const LOOP_RADIUS = 0.022;
const MAX_PIECES = 40;
const TENSE_COLOR = new Color(0xe0442a); // a tight string turns a warm red
const UP = new Vector3(0, 1, 0);

// Reused objects, so drawing each frame makes no garbage for the collector to clean up.
const fromPoint = new Vector3();
const toPoint = new Vector3();
const along = new Vector3();
const turn = new Quaternion();
const sizeVector = new Vector3();
const matrix = new Matrix4();
const baseColor = new Color(COLORS.string);

// A 1 m long piece standing on y = 0 and pointing up. Placing it stretches it to length.
function unitPiece() {
  const geometry = new CylinderGeometry(1, 1, 1, 6);
  geometry.translate(0, 0.5, 0);
  return geometry;
}

// Writes the transform of a piece that runs from one point to another.
function composePiece(from, to, radius) {
  fromPoint.set(from.x, from.y, from.z);
  toPoint.set(to.x, to.y, to.z);
  along.subVectors(toPoint, fromPoint);
  const length = Math.max(along.length(), 1e-6);
  turn.setFromUnitVectors(UP, along.divideScalar(length));
  sizeVector.set(radius, length, radius);
  return matrix.compose(fromPoint, turn, sizeVector);
}

/** A string that can follow any list of points. Call setStringPoints to shape it. */
export function buildString() {
  const material = new MeshStandardMaterial({ color: COLORS.string, roughness: 0.9 });
  const pieces = new InstancedMesh(unitPiece(), material, MAX_PIECES);
  pieces.frustumCulled = false; // the pieces move every frame, and the box would be stale
  pieces.count = 0;
  const loop = new Mesh(new TorusGeometry(LOOP_RADIUS, STRING_RADIUS, 8, 24), material);
  const string = new Group();
  string.add(pieces, loop);
  string.userData = { pieces, loop, material, thickness: 1 };
  return string;
}

/**
 * Shapes the string along a list of points and puts the loop on the last one.
 * @param {Group} string A string made by buildString.
 * @param {{x: number, y: number, z: number}[]} points At most MAX_PIECES + 1 points.
 */
export function setStringPoints(string, points) {
  const { pieces, loop, thickness } = string.userData;
  const count = Math.min(points.length - 1, MAX_PIECES);
  for (let i = 0; i < count; i++) {
    pieces.setMatrixAt(i, composePiece(points[i], points[i + 1], STRING_RADIUS * thickness));
  }
  pieces.count = count;
  pieces.instanceMatrix.needsUpdate = true;
  const last = points[points.length - 1];
  loop.position.set(last.x, last.y - LOOP_RADIUS, last.z);
}

/** Makes the string look tense for a pull in newtons (a loose string is black). */
export function setStringTension(string, forceN) {
  const look = tensionLook(forceN);
  string.userData.material.color.copy(baseColor).lerp(TENSE_COLOR, look.share);
  string.userData.thickness = look.thickness;
}

/** The steel rod of the spring scale that slides out of the case when the scale is pulled. */
export function buildScaleRod() {
  const rod = new Mesh(unitPiece(), solid(COLORS.steel, { roughness: 0.35, metalness: 0.6 }));
  rod.frustumCulled = false;
  return rod;
}

/** Puts the rod between two points. */
export function placeScaleRod(rod, from, to) {
  composePiece(from, to, ROD_RADIUS).decompose(rod.position, rod.quaternion, rod.scale);
}
