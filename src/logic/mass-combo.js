// mass-combo.js
// The lab has three hooked masses: 50 g, 100 g and 200 g. Every case uses a mix of them
// (lab slides, slide 19). This picks the mix for a total mass.

export const HOOKED_MASS_GRAMS = [200, 100, 50]; // biggest first

/**
 * @param {number} totalGrams A total that the three masses can make, for example 150.
 * @returns {number[]} The masses to hang, biggest first. Empty when the total cannot be made.
 */
export function massCombination(totalGrams) {
  const picked = [];
  let left = totalGrams;
  for (const grams of HOOKED_MASS_GRAMS) {
    while (left >= grams) {
      picked.push(grams);
      left -= grams;
    }
  }
  return left === 0 ? picked : [];
}
