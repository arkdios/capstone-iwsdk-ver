// drag-test-system.js
// This file is a test.
import {
  CylinderGeometry,
  Mesh,
  MeshStandardMaterial,
  Pressed,
  RayInteractable,
  TorusGeometry,
  createSystem,
} from '@iwsdk/core';
import { isLeftButtonDown } from './left-button.js';
import { clampToDisc } from './logic/clamp-disc.js';
import { TABLE_RADIUS, TABLE_X, TABLE_Y, TABLE_Z } from './table-constants.js';
import { createTablePointer } from './table-pointer.js';

const RING_RADIUS = 0.06;
const RING_REST_Y = TABLE_Y + 0.015; // the ring lies flat on the table
const RING_REACH = TABLE_RADIUS - RING_RADIUS - 0.02; // keeps the whole ring on the table top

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

  // Build a round table top (not pickable).
  buildTable() {
    const table = new Mesh(
      new CylinderGeometry(TABLE_RADIUS, TABLE_RADIUS, 0.04, 64),
      new MeshStandardMaterial({ color: 0x8b6b4a }),
    );
    table.position.set(TABLE_X, TABLE_Y - 0.02, TABLE_Z);
    this.world.createTransformEntity(table);
  }

  // Build a flat ring (pickable with the mouse).
  buildRing() {
    const ring = new Mesh(
      new TorusGeometry(RING_RADIUS, 0.015, 16, 48),
      new MeshStandardMaterial({ color: 0xcc3333 }),
    );
    ring.rotation.x = Math.PI / 2; // lay the ring flat on the table
    ring.position.set(TABLE_X, RING_REST_Y, TABLE_Z);
    ring.userData.kind = 'ring'; // lets the other test systems tell parts apart
    this.world.createTransformEntity(ring).addComponent(RayInteractable);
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