// scale-math.js
// Pure maths for the spring scale tab. The scale is a straight tube with a sliding tab
// and a printed scale from 0 N to 6 N

export const SCALE_MAX_N = 6;

// Keep a force between 0 and the top of the scale.
export function clampForce(forceN, maxN = SCALE_MAX_N) {
  return Math.min(Math.max(forceN, 0), maxN);
}

// How far along the scale a force sits: 0 at 0 N, 1 at the top mark.
export function forceToFraction(forceN, maxN = SCALE_MAX_N) {
  return clampForce(forceN, maxN) / maxN;
}
