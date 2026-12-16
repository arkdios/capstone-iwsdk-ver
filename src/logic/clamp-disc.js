// clamp-disc.js
// Pure maths: keep a point inside a circle (a disc) on the table plane

/**
 * Returns the point itself when it is inside the disc, or the nearest point on the edge.
 * @param {number} x Point x.
 * @param {number} z Point z.
 * @param {number} centerX Disc centre x.
 * @param {number} centerZ Disc centre z.
 * @param {number} radius Disc radius, in metres.
 * @returns {{x: number, z: number}}
 */
export function clampToDisc(x, z, centerX, centerZ, radius) {
    const dx = x - centerX;
    const dz = z - centerZ;
    const distance = Math.hypot(dx, dz);
    if (distance <= radius) {
      return { x, z };
    }
    const scale = radius / distance;
    return { x: centerX + dx * scale, z: centerZ + dz * scale };
  }