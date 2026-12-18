// pulley-system.js
// The clamp pulleys. Drag one along the table rim. It snaps to one of 72 slots (every 5 degrees),
// and the wheel angle comes from the slot, so the wheel cannot spin. A case uses two or three
// pulleys. The unused one is hidden. In VR a hand grabs a pulley instead of the mouse (vr-grab.js).
import { Pressed, RayInteractable, createSystem } from '@iwsdk/core';
import { buildClampPulley } from './lab-assets/clamp-pulley-asset.js';
import { labState } from './lab-state.js';
import { claimPress, isLeftButtonDown, advanceFrame } from './left-button.js';
import { LAB5_CASES } from './logic/lab5-cases.js';
import { START_ANGLES_DEG, isSlotFree } from './logic/pulley-layout.js';
import { angleToSlot, pointToAngleDeg, slotToPoint, slotToYaw } from './logic/slot-math.js';
import { TABLE_RADIUS, TABLE_X, TABLE_Y, TABLE_Z } from './table-constants.js';
import { createTablePointer } from './table-pointer.js';
import { PartGrab } from './vr-grab.js';

const PULLEY_COUNT = 3;

export class PulleySystem extends createSystem({
  // Parts that can be picked AND are held down by the mouse right now.
  pressed: { required: [RayInteractable, Pressed] },
}) {
  init() {
    this.pointer = createTablePointer(document.getElementById('scene-container'), this.camera);
    this.dragged = null; // the pulley record while the mouse holds it

    for (let index = 0; index < PULLEY_COUNT; index++) {
      const object = buildClampPulley();
      object.userData.pulleyIndex = index;
      const entity = this.world.createTransformEntity(object).addComponent(RayInteractable);
      const grab = new PartGrab(this.world, object); // built before the pulley turns, so it fits the pulley's own shape
      labState.pulleys.push({ index, object, entity, grab, slot: angleToSlot(START_ANGLES_DEG[index]), active: false, masses: [] });
    }
    labState.caseListeners.push((caseId) => this.showCase(caseId));
    labState.resetCallbacks.push(() => this.resetSlots());
    this.showCase(labState.caseId);
    this.resetSlots();

    this.queries.pressed.subscribe('qualify', (entity) => {
      // In VR a hand grab (vr-grab.js) moves the part, not the mouse.
      if (this.world.session !== undefined || entity.object3D?.userData.kind !== 'pulley') return;
      const record = labState.pulleys[entity.object3D.userData.pulleyIndex];
      if (record?.active && claimPress()) this.dragged = record; // only a fresh press picks a part up
    });
    // No 'disqualify' handler, for the same reason as in the ring system.
    this.cleanupFuncs.push(() => this.pointer.destroy());
  }

  // Shows as many pulleys as the case needs, and only those can be picked.
  showCase(caseId) {
    const needed = LAB5_CASES.find((lab) => lab.id === caseId).loads.length;
    for (const record of labState.pulleys) {
      record.active = record.index < needed;
      record.object.visible = record.active;
      const pickable = record.entity.hasComponent(RayInteractable);
      if (record.active && !pickable) record.entity.addComponent(RayInteractable);
      if (!record.active && pickable) record.entity.removeComponent(RayInteractable);
      record.grab.setAllowed(record.active);
    }
    this.dragged = null;
  }

  resetSlots() {
    this.dragged = null;
    for (const record of labState.pulleys) {
      record.masses = [];
      this.moveToSlot(record, angleToSlot(START_ANGLES_DEG[record.index]));
    }
  }

  // Runs every frame. A pulley held by the mouse or a VR hand follows it around the rim.
  update() {
    advanceFrame(); // this is the first system, so it counts the frames for the press rules
    if (this.dragged !== null && !isLeftButtonDown()) this.dragged = null;
    if (this.dragged !== null) {
      const hit = this.pointer.read();
      if (hit !== null) this.slideTo(this.dragged, hit.x, hit.z);
    }
    for (const record of labState.pulleys) {
      if (!record.active) continue;
      record.grab.poll();
      if (record.grab.isHeld()) {
        const target = record.grab.targetPosition();
        this.slideTo(record, target.x, target.z);
      } else {
        record.grab.park();
      }
    }
  }

  // Moves a pulley to the slot nearest the spot, unless another pulley is too close to it.
  slideTo(record, x, z) {
    const slot = angleToSlot(pointToAngleDeg(x, z, TABLE_X, TABLE_Z));
    const others = labState.pulleys.filter((p) => p.active && p !== record).map((p) => p.slot);
    if (slot !== record.slot && isSlotFree(slot, others)) this.moveToSlot(record, slot);
  }

  moveToSlot(record, slot) {
    record.slot = slot;
    const point = slotToPoint(slot, TABLE_RADIUS, TABLE_X, TABLE_Z);
    record.object.position.set(point.x, TABLE_Y, point.z);
    record.object.rotation.y = slotToYaw(slot);
  }
}
