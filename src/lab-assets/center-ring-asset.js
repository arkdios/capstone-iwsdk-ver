// center-ring-asset.js
// The small steel ring that all string arms are tied to (slide 18 and 20).
// When the pulls of all arms cancel, the ring sits around the post in the table centre.
import { Group, Mesh, TorusGeometry } from '@iwsdk/core';
import { RING_REST_ABOVE_TABLE } from '../table-constants.js';
import { COLORS, solid } from './lab-palette.js';
import { createCylinderHitArea } from './invisible-hit-area.js';

export const CENTER_RING_RADIUS = 0.06; // from the ring centre to the middle of its wire
const WIRE_RADIUS = RING_REST_ABOVE_TABLE;
// The ring lies flat on the table, so its middle is one wire radius above the surface.
export const CENTER_RING_REST_Y = RING_REST_ABOVE_TABLE;
// The outer edge of the ring, used to keep the whole ring on the table.
export const CENTER_RING_OUTER_RADIUS = CENTER_RING_RADIUS + WIRE_RADIUS;

export function buildCenterRing() {
  const ring = new Group();
  const wire = new Mesh(
    new TorusGeometry(CENTER_RING_RADIUS, WIRE_RADIUS, 16, 48),
    solid(COLORS.steel, { roughness: 0.35, metalness: 0.6 }),
  );
  wire.rotation.x = Math.PI / 2; // lay the ring flat

  // The ring is hollow, so a click in the hole would miss. This fills the hole for clicks only.
  const hitArea = createCylinderHitArea(CENTER_RING_OUTER_RADIUS * 1.15, 0.03);
  hitArea.position.y = 0;

  ring.add(wire, hitArea);
  ring.userData.kind = 'ring'; // lets the test systems tell parts apart
  return ring;
}
