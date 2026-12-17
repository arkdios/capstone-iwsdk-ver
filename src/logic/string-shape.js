// string-shape.js
// Pure maths for how a string looks. A tight string is straight. A loose string sags in the
// middle and cannot sink into the table or the bench
import { restingHeight } from './placement-rules.js';

export const TENSION_FULL_N = 4; // at this pull the string shows its full "tense" look
const SURFACE_LIFT = 0.004; // a loose string lies just above the surface
const MAX_SAG = 0.3; // the deepest sag, in metres
const SLACK_SAMPLES = 18;

/**
 * How tense a string looks for a pull.
 * @param {number} forceN The pull in newtons.
 * @returns {{share: number, thickness: number}} `share` is 0 (loose) to 1 (full tension).
 *   `thickness` is a factor for the string width: a tight string is a little thicker.
 */
export function tensionLook(forceN) {
  const share = Math.min(Math.max(forceN / TENSION_FULL_N, 0), 1);
  return { share, thickness: 1 + 0.8 * share };
}

// Running length along a list of points: [0, first piece, first + second, ...].
function runningLengths(points) {
  const lengths = [0];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    lengths.push(lengths[i - 1] + Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z));
  }
  return lengths;
}

// The point at a given distance along the list of points.
function pointAtLength(points, lengths, along) {
  for (let i = 1; i < points.length; i++) {
    if (along <= lengths[i] || i === points.length - 1) {
      const piece = lengths[i] - lengths[i - 1];
      const share = piece > 0 ? Math.min(Math.max((along - lengths[i - 1]) / piece, 0), 1) : 0;
      const a = points[i - 1];
      const b = points[i];
      return { x: a.x + (b.x - a.x) * share, y: a.y + (b.y - a.y) * share, z: a.z + (b.z - a.z) * share };
    }
  }
  return { ...points[0] };
}

/**
 * The points of a loose string. It follows the waypoints, hangs in a parabola between the
 * ends, and stays over whatever solid is below it.
 * @param {{x: number, y: number, z: number}[]} waypoints The route, from one end to the other.
 * @param {number} slack How much extra string there is, in metres.
 * @param {number} [samples] How many pieces to draw.
 */
export function slackPoints(waypoints, slack, samples = SLACK_SAMPLES) {
  const lengths = runningLengths(waypoints);
  const total = lengths[lengths.length - 1];
  const sag = Math.min(Math.sqrt((3 * total * Math.max(slack, 0)) / 8), MAX_SAG);
  const points = [];
  for (let i = 0; i <= samples; i++) {
    const share = i / samples;
    const base = pointAtLength(waypoints, lengths, share * total);
    const sagged = base.y - sag * 4 * share * (1 - share);
    const floor = restingHeight(base.x, base.z, base.y) + SURFACE_LIFT;
    points.push({ x: base.x, y: Math.max(sagged, floor), z: base.z });
  }
  return points;
}
