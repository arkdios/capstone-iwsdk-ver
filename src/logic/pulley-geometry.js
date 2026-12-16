// pulley-geometry.js
// Pure maths: where a string touches the wheel of the pulley that sits on a slot.
import {
  PULLEY_AXLE_OUT,
  PULLEY_AXLE_UP,
  PULLEY_WHEEL_RADIUS,
  TABLE_RADIUS,
  TABLE_X,
  TABLE_Y,
  TABLE_Z,
} from '../table-constants.js';
import { slotToPoint } from './slot-math.js';

const QUARTER_TURN_SHARE = Math.SQRT1_2; // cos and sin of 45 degrees

/**
 * @param {number} slot The pulley slot, 0 to 71.
 * @returns {{top: object, shoulder: object, outer: object}} Three points {x, y, z} in world metres.
 *   `top` is the top of the wheel. `shoulder` is half way round. `outer` is the outer side at axle
 *   height, where the string leaves the wheel and hangs down.
 */
export function pulleyStringPoints(slot) {
  const axleRadius = TABLE_RADIUS + PULLEY_AXLE_OUT; // distance from the table centre to the axle
  const axleY = TABLE_Y + PULLEY_AXLE_UP;
  const wheel = PULLEY_WHEEL_RADIUS;
  const pointAt = (radius, y) => {
    const flat = slotToPoint(slot, radius, TABLE_X, TABLE_Z);
    return { x: flat.x, y, z: flat.z };
  };
  return {
    top: pointAt(axleRadius, axleY + wheel),
    shoulder: pointAt(axleRadius + wheel * QUARTER_TURN_SHARE, axleY + wheel * QUARTER_TURN_SHARE),
    outer: pointAt(axleRadius + wheel, axleY),
  };
}
