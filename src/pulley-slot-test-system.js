// pulley-slot-test-system.js
// Gate 0 test: drag a pulley along the table rim. It snaps to one of 72 slots (every 5 degrees).
// The wheel angle comes from the slot, so the wheel cannot spin.
// This file is a test. We delete it after Gate 0.
import { Pressed, RayInteractable, createSystem } from '@iwsdk/core';
import { buildClampPulley } from './lab-assets/clamp-pulley-asset.js';
import { isLeftButtonDown } from './left-button.js';
import { LAB5_CASES } from './logic/lab5-cases.js';
import {
  SLOT_COUNT,
  angleToSlot,
  pointToAngleDeg,
  slotToAngleDeg,
  slotToPoint,
  slotToYaw,
} from './logic/slot-math.js';
import { TABLE_RADIUS, TABLE_X, TABLE_Y, TABLE_Z } from './table-constants.js';
import { createTablePointer } from './table-pointer.js';
import { testState } from './gate0-state.js';
import { createOverlay } from './page-overlay.js';

// Start on the first pulley of Case A (30 degrees).
const START_SLOT = angleToSlot(LAB5_CASES[0].loads[0].angleDeg);

export class PulleySlotTestSystem extends createSystem({
  // Parts that can be picked AND are held down by the mouse right now.
  pressed: { required: [RayInteractable, Pressed] },
}) {
  init() {
    this.pointer = createTablePointer(document.getElementById('scene-container'), this.camera);
    this.dragged = null; // the pulley entity while the mouse holds it
    this.currentSlot = -1; // -1 means "not placed yet"
    this.pulley = buildClampPulley();
    this.readout = createOverlay('left:12px;top:12px');

    this.world.createTransformEntity(this.pulley).addComponent(RayInteractable);
    this.moveToSlot(START_SLOT);
    testState.movePulleyToSlot = (slot, force) => this.moveToSlot(slot, force);

    this.queries.pressed.subscribe('qualify', (entity) => {
      // In a headset the grab system moves the part, not the mouse.
      if (
        this.world.session === undefined &&
        entity.object3D?.userData.kind === 'pulley' &&
        isLeftButtonDown()
      ) {
        this.dragged = entity;
      }
    });
    // There is no 'disqualify' handler on purpose. IWSDK clears Pressed when the
    // pointer leaves the part, even while the button is still down. We end the
    // drag in update(), when the real button is released.
    this.cleanupFuncs.push(() => {
      this.pointer.destroy();
      this.readout.remove();
    });
  }

  // Runs every frame. While dragging, follow the mouse around the rim.
  update() {
    if (this.dragged === null) return;
    if (!isLeftButtonDown()) {
      this.dragged = null;
      return;
    }
    const hit = this.pointer.read();
    if (hit === null) return;
    const angle = pointToAngleDeg(hit.x, hit.z, TABLE_X, TABLE_Z);
    this.moveToSlot(angleToSlot(angle));
  }

  // Puts the pulley on a slot. Does nothing when it is already there.
  // `force` places the pulley again even when the slot did not change.
  moveToSlot(slot, force = false) {
    if (slot === this.currentSlot && !force) return;
    this.currentSlot = slot;
    testState.pulleySlot = slot;
    const point = slotToPoint(slot, TABLE_RADIUS, TABLE_X, TABLE_Z);
    this.pulley.position.set(point.x, TABLE_Y, point.z);
    this.pulley.rotation.y = slotToYaw(slot);
    this.readout.textContent = `Pulley: ${slotToAngleDeg(slot)}° (slot ${slot} of ${SLOT_COUNT})`;
  }
}
