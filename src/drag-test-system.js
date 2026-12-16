// drag-test-system.js
// Gate 0 test: build the force table and the centre ring, then drag the ring with the mouse.
// The ring stays on the table top. This file is a test. We delete it after Gate 0.
import { Pressed, RayInteractable, createSystem } from '@iwsdk/core';
import {
  CENTER_RING_OUTER_RADIUS,
  CENTER_RING_REST_Y,
  buildCenterRing,
} from './lab-assets/center-ring-asset.js';
import { buildForceTable } from './lab-assets/force-table-asset.js';
import { isLeftButtonDown } from './left-button.js';
import { clampToDisc } from './logic/clamp-disc.js';
import { TABLE_RADIUS, TABLE_X, TABLE_Y, TABLE_Z } from './table-constants.js';
import { createTablePointer } from './table-pointer.js';
import { testState } from './gate0-state.js';

const RING_REST_Y = TABLE_Y + CENTER_RING_REST_Y; // the ring lies flat on the table
const RING_REACH = TABLE_RADIUS - CENTER_RING_OUTER_RADIUS - 0.02; // keeps the whole ring on the table top

export class DragTestSystem extends createSystem({
  // Parts that can be picked AND are pressed by the mouse right now.
  pressed: { required: [RayInteractable, Pressed] },
}) {
  init() {
    this.pointer = createTablePointer(document.getElementById('scene-container'), this.camera);
    this.dragged = null; // the ring entity while the left button holds it
    this.grabOffset = { x: 0, z: 0 }; // where the mouse took the ring, relative to its centre

    this.buildTable();
    this.buildRing();

    this.queries.pressed.subscribe('qualify', (entity) => {
      // In a headset the grab system moves the part, not the mouse.
      if (this.world.session !== undefined || entity.object3D?.userData.kind !== 'ring') return;
      this.startDrag(entity);
    });
    // There is no 'disqualify' handler on purpose. IWSDK clears Pressed when the
    // pointer leaves the part, even while the button is still down. We end the
    // drag in update(), when the real button is released.

    this.cleanupFuncs.push(() => this.pointer.destroy());
  }

  // Adds the force table (not pickable).
  buildTable() {
    const table = buildForceTable();
    table.position.set(TABLE_X, TABLE_Y, TABLE_Z);
    this.world.createTransformEntity(table);
  }

  // Adds the centre ring (pickable with the mouse).
  buildRing() {
    const ring = buildCenterRing();
    ring.position.set(TABLE_X, RING_REST_Y, TABLE_Z);
    this.world.createTransformEntity(ring).addComponent(RayInteractable);
    testState.ring = ring; // the string test reads the ring position from here
  }

  // Starts a drag, only when the left button is really down.
  startDrag(entity) {
    if (!isLeftButtonDown()) return;
    const hit = this.pointer.read();
    if (hit === null) return;
    this.dragged = entity;
    this.grabOffset.x = entity.object3D.position.x - hit.x;
    this.grabOffset.z = entity.object3D.position.z - hit.z;
  }

  // Runs every frame. Move the ring with the mouse, or end the drag.
  update() {
    if (this.dragged === null) return;
    if (!isLeftButtonDown()) {
      this.dragged = null;
      return;
    }
    const hit = this.pointer.read();
    if (hit === null) return;
    const spot = clampToDisc(
      hit.x + this.grabOffset.x,
      hit.z + this.grabOffset.z,
      TABLE_X,
      TABLE_Z,
      RING_REACH,
    );
    // Move only along the table. The height stays fixed.
    this.dragged.object3D.position.x = spot.x;
    this.dragged.object3D.position.z = spot.z;
  }
}
