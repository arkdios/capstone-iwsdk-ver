// lab-palette.js
// The colours of the lab equipment
import { MeshStandardMaterial } from '@iwsdk/core';

export const COLORS = {
  benchSteel: 0xc4cacf, // grey steel bench top (multiplies the brushed pattern)
  benchBase: 0xb4babf, // grey cabinets under the bench
  tableEdge: 0xe9eae6, // off-white edge of the force table
  tableLeg: 0xd5d9dc, // pale grey table legs
  blueFoot: 0x1f6fe0, // blue adjustable feet
  post: 0x18181a, // black post in the table centre
  steel: 0xb9c0c6, // ring, axle and hooks
  blackPlastic: 0x1b1c1e, // pulley clamp
  pulleyBlue: 0x1f78e8, // pulley wheel
  massBlack: 0x141416, // hooked masses
  labelWhite: 0xf2f2ee, // label band on each mass
  scaleBody: 0xcfe3f2, // clear case of the spring scale
  scalePlate: 0xeaf2f8, // printed plate inside the spring scale
  string: 0x0c0c0d, // black nylon string
};

const cache = new Map();

/**
 * Returns a shared solid material for a colour. Asking twice gives the same object,
 * so the GPU has fewer materials to switch between.
 * @param {number} color A hex colour, for example 0x1f6fe0.
 * @param {{roughness?: number, metalness?: number}} look How shiny the surface is.
 */
export function solid(color, { roughness = 0.6, metalness = 0 } = {}) {
  const key = `${color}-${roughness}-${metalness}`;
  if (!cache.has(key)) {
    cache.set(key, new MeshStandardMaterial({ color, roughness, metalness }));
  }
  return cache.get(key);
}
