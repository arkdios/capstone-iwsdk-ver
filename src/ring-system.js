// ring-system.js
// Builds the force table and the centre ring. The ring has no weight of its own: each frame it
// moves toward the spot where the pulls of the hanging masses and the spring scale cancel
// (maths in logic/ring-physics.js). You can also drag the ring with the mouse. While you hold it,
// the pulls do not move it.
import { Pressed, RayInteractable, createSystem } from '@iwsdk/core';
import { CENTER_RING_OUTER_RADIUS, buildCenterRing } from './lab-assets/center-ring-asset.js';
import { buildForceTable } from './lab-assets/force-table-asset.js';
import { labState, pulleyArms } from './lab-state.js';
import { claimPress, isLeftButtonDown } from './left-button.js';
import { RING_Y } from './logic/lab-geometry.js';
import { clampToDisc } from './logic/clamp-disc.js';
import { RING_REACH, constrainRing, stepRing } from './logic/ring-physics.js';
import { TABLE_X, TABLE_Y, TABLE_Z } from './table-constants.js';
import { createTablePointer } from './table-pointer.js';

export class RingSystem extends createSystem({
  // Parts that can be picked AND are held down by the mouse right now.
  pressed: { required: [RayInteractable, Pressed] },
}) {
  init() {
    this.pointer = createTablePointer(document.getElementById('scene-container'), this.camera);
    this.held = false; // true while the left button holds the ring
    this.grabOffset = { x: 0, z: 0 }; // where the mouse took the ring, relative to its centre

    const table = buildForceTable();
    table.position.set(TABLE_X, TABLE_Y, TABLE_Z);
    this.world.createTransformEntity(table);

    const ring = buildCenterRing();
    ring.position.set(TABLE_X, RING_Y, TABLE_Z);
    this.world.createTransformEntity(ring).addComponent(RayInteractable);
    labState.ring = ring;
    labState.resetCallbacks.push(() => ring.position.set(TABLE_X, RING_Y, TABLE_Z));

    this.queries.pressed.subscribe('qualify', (entity) => {
      // In a headset the grab system moves the part, not the mouse.
      if (this.world.session !== undefined || entity.object3D?.userData.kind !== 'ring') return;
      this.startDrag();
    });
    // No 'disqualify' handler on purpose. IWSDK clears Pressed when the pointer leaves the part,
    // even while the button is still down. The drag ends in update(), when the button is released.
    this.cleanupFuncs.push(() => this.pointer.destroy());
  }

  // Starts a drag, only when the left button is really down.
  startDrag() {
    if (!claimPress()) return; // only a fresh press picks a part up
    const hit = this.pointer.read();
    if (hit === null) return;
    this.held = true;
    this.grabOffset.x = labState.ring.position.x - hit.x;
    this.grabOffset.z = labState.ring.position.z - hit.z;
  }

  update(delta) {
    const ring = labState.ring.position;
    if (this.held && !isLeftButtonDown()) this.held = false;
    if (this.held) {
      const hit = this.pointer.read();
      if (hit !== null) {
        const onTable = clampToDisc(hit.x + this.grabOffset.x, hit.z + this.grabOffset.z, TABLE_X, TABLE_Z, RING_REACH);
        const allowed = constrainRing(onTable, pulleyArms()); // the strings cannot stretch
        ring.x = allowed.x;
        ring.z = allowed.z;
      }
    } else {
      const hand = labState.scaleConnected ? labState.scale.position : null; // no pull before the scale is hooked on
      const next = stepRing({ x: ring.x, z: ring.z }, pulleyArms(), hand, delta);
      ring.x = next.x;
      ring.z = next.z;
    }
    labState.ringOffsetM = Math.hypot(ring.x - TABLE_X, ring.z - TABLE_Z);
  }
}
