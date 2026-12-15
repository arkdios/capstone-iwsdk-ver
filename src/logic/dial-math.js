// dial-math.js
// Pure maths for the scale needle

export const DIAL_START_DEG = -135;
export const DIAL_END_DEG = 135;

// Keep a force between 0 and the top of the dial.
export function clampForce(forceN, maxN) {
  return Math.min(Math.max(forceN, 0), maxN);
}

// Needle angle in degrees for a force in newtons.
export function forceToNeedleDeg(forceN, maxN) {
  const share = clampForce(forceN, maxN) / maxN;
  return DIAL_START_DEG + share * (DIAL_END_DEG - DIAL_START_DEG);
}