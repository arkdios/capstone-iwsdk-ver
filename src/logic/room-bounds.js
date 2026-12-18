// room-bounds.js
// Pure maths: keep the VR head inside the room. A headset user can walk (in the real room, or
// with the emulator keys) past a virtual wall, and locomotion cannot stop that, because the head
// moves, not the player origin. So when the head is past a wall, we move the whole player back.
import { ROOM_BACK_Z, ROOM_FRONT_Z, ROOM_HALF_WIDTH } from '../table-constants.js';

export const WALL_MARGIN = 0.25; // the head stays at least this far from every wall, in metres

// How far a value is past the range low..high (negative below, positive above, 0 inside).
function overshoot(value, low, high) {
  if (value < low) return value - low;
  if (value > high) return value - high;
  return 0;
}

/**
 * How far to move the player so the head is back inside the room.
 * @param {{x: number, z: number}} head Head position in the world.
 * @param {number} [margin] Distance to keep from the walls.
 * @returns {{dx: number, dz: number}} Add these to the player position. Both 0 when the head is inside.
 */
export function headCorrection(head, margin = WALL_MARGIN) {
  return {
    dx: 0 - overshoot(head.x, -ROOM_HALF_WIDTH + margin, ROOM_HALF_WIDTH - margin),
    dz: 0 - overshoot(head.z, ROOM_FRONT_Z + margin, ROOM_BACK_Z - margin),
  };
}
