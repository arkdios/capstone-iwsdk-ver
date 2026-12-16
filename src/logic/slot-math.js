// slot-math.js
// Pure maths for the 72 pulley slots around the table rim.

export const SLOT_COUNT = 72;
export const SLOT_STEP_DEG = 360 / SLOT_COUNT; // 5 degrees

// Wrap any angle into the range 0 (included) to 360 (not included).
export function wrapDegrees(deg) {
  return ((deg % 360) + 360) % 360;
}

// Angle of a point around the table centre, in degrees.
export function pointToAngleDeg(x, z, centerX, centerZ) {
  const rad = Math.atan2(-(x - centerX), z - centerZ);
  return wrapDegrees((rad * 180) / Math.PI);
}

// Nearest slot number (0 to 71) for an angle.
export function angleToSlot(deg) {
  return Math.round(wrapDegrees(deg) / SLOT_STEP_DEG) % SLOT_COUNT;
}

// Angle of a slot, in degrees.
export function slotToAngleDeg(slot) {
  return slot * SLOT_STEP_DEG;
}

// Position of a slot on a circle of the given radius around the centre.
export function slotToPoint(slot, radius, centerX, centerZ) {
  const rad = (slotToAngleDeg(slot) * Math.PI) / 180;
  return {
    x: centerX - radius * Math.sin(rad),
    z: centerZ + radius * Math.cos(rad),
  };
}

// The turn around the up axis (three.js rotation.y, in radians) that makes an
// object's local +x point away from the table centre at this slot.
export function slotToYaw(slot) {
  return -((slotToAngleDeg(slot) * Math.PI) / 180 + Math.PI / 2);
}
