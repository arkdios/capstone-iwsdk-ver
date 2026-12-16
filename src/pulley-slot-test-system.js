// pulley-slot-test-system.js
// This file is a test.
import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Pressed,
  RayInteractable,
  SphereGeometry,
  createSystem,
} from '@iwsdk/core';
import {
  SLOT_COUNT,
  angleToSlot,
  pointToAngleDeg,
  slotToAngleDeg,
  slotToPoint,
} from './logic/slot-math.js';
import { isLeftButtonDown } from './left-button.js';
import { HOOK_RADIUS, TABLE_RADIUS, TABLE_X, TABLE_Y, TABLE_Z } from './table-constants.js';
import { createTablePointer } from './table-pointer.js';
import { testState } from './gate0-state.js';
import { createOverlay } from './page-overlay.js';

const START_SLOT = 0;
const MAJOR_TICK_EVERY = 6; // a long tick every 6 slots (30 degrees)
const SHORT_TICK = 0.02; // metres
const LONG_TICK = 0.045; // metres
const TICK_GAP = 0.01; // gap between the tick end and the rim
const HIT_RADIUS = 0.1; // radius of the invisible grab shape, in metres

// Builds the 72 degree ticks that sit on the table top.
export function buildRimTicks() {
  const ticks = new Group();
  const material = new MeshBasicMaterial({ color: 0x111111 });
  const shortGeometry = new BoxGeometry(SHORT_TICK, 0.002, 0.004);
  const longGeometry = new BoxGeometry(LONG_TICK, 0.002, 0.006);
  for (let slot = 0; slot < SLOT_COUNT; slot++) {
    const isMajor = slot % MAJOR_TICK_EVERY === 0;
    const length = isMajor ? LONG_TICK : SHORT_TICK;
    const centerRadius = TABLE_RADIUS - TICK_GAP - length / 2;
    const point = slotToPoint(slot, centerRadius, TABLE_X, TABLE_Z);
    const tick = new Mesh(isMajor ? longGeometry : shortGeometry, material);
    tick.position.set(point.x, TABLE_Y + 0.001, point.z);
    tick.rotation.y = MathUtils.degToRad(slotToAngleDeg(slot));
    ticks.add(tick);
  }
  return ticks;
}

// Builds one pulley. Its local +x points away from the table centre.
// The wheel plane holds the outward direction and "up", so the wheel faces along the rim.
export function buildPulley() {
  const pulley = new Group();
  const metal = new MeshStandardMaterial({ color: 0x9aa4ad });
  const clamp = new Mesh(new BoxGeometry(0.06, 0.04, 0.05), metal);
  clamp.position.set(-0.02, 0.02, 0);
  const wheel = new Mesh(new CylinderGeometry(0.04, 0.04, 0.012, 32), metal);
  wheel.rotation.x = Math.PI / 2; // wheel axis points sideways
  wheel.position.set(0.02, 0.03, 0);
  const hook = new Mesh(
    new SphereGeometry(0.012, 16, 12),
    new MeshStandardMaterial({ color: 0xffcc00 }),
  );
  hook.position.set(HOOK_RADIUS - TABLE_RADIUS, -0.02, 0);
  // An invisible, bigger shape so the pulley is easy to hit with the mouse.
  const hitArea = new Mesh(
    new CylinderGeometry(HIT_RADIUS, HIT_RADIUS, 0.12, 24),
    new MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
  );
  hitArea.position.set(0, 0.05, 0);
  pulley.add(clamp, wheel, hook, hitArea);
  pulley.userData.kind = 'pulley'; // lets each test system tell parts apart
  return pulley;
}

export class PulleySlotTestSystem extends createSystem({
  // Parts that can be picked AND are held down by the mouse right now.
  pressed: { required: [RayInteractable, Pressed] },
}) {
  init() {
    this.pointer = createTablePointer(document.getElementById('scene-container'), this.camera);
    this.dragged = null; // the pulley entity while the mouse holds it
    this.currentSlot = -1; // -1 means "not placed yet"
    this.pulley = buildPulley();
    this.readout = createOverlay('left:12px;top:12px');

    this.world.createTransformEntity(buildRimTicks());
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
    this.pulley.rotation.y = MathUtils.degToRad(slotToAngleDeg(slot));
    this.readout.textContent = `Pulley: ${slotToAngleDeg(slot)}° (slot ${slot} of ${SLOT_COUNT})`;
  }
}