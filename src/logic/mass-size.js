// mass-size.js
// Pure maths for the size of a hooked mass. The bigger the mass, the bigger the cone.
// The asset file draws the mass. The rope maths needs the height to know how far a mass can drop.
export const BIGGEST_GRAMS = 200;
export const BIGGEST_RADIUS = 0.065; // base radius of the 200 g mass
export const BIGGEST_BODY_HEIGHT = 0.1; // body height of the 200 g mass
export const HOOK_STEM = 0.075; // from the top of the hook down to the top of the cone

// Body size grows with the cube root of the mass, so a 50 g mass looks smaller than a 200 g one.
export function massSize(grams) {
  const factor = Math.cbrt(grams / BIGGEST_GRAMS);
  return { radius: BIGGEST_RADIUS * factor, bodyHeight: BIGGEST_BODY_HEIGHT * factor };
}

// Distance from the hook top to the bottom of the mass.
export function hookedMassHeight(grams) {
  return HOOK_STEM + massSize(grams).bodyHeight;
}
