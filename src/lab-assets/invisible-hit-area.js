// invisible-hit-area.js
// A part you can click but cannot see. Thin or hollow parts (a ring, a hook, a small
// wheel) are hard to hit with a mouse or a controller ray. This adds a bigger shape around them.
import { BoxGeometry, CylinderGeometry, Mesh, MeshBasicMaterial } from '@iwsdk/core';

// One material for every hit area. It draws nothing and does not hide what is behind it.
const hitMaterial = new MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });

// A round hit area. It stands on y = 0 and reaches up by `height`.
export function createCylinderHitArea(radius, height) {
  const area = new Mesh(new CylinderGeometry(radius, radius, height, 20), hitMaterial);
  area.position.y = height / 2;
  return area;
}

// A box hit area around the point (centerX, centerY, centerZ).
export function createBoxHitArea(width, height, depth, centerX, centerY, centerZ) {
  const area = new Mesh(new BoxGeometry(width, height, depth), hitMaterial);
  area.position.set(centerX, centerY, centerZ);
  return area;
}
