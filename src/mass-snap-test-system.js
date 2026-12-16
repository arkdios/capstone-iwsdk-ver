// mass-snap-test-system.js
// This file is a test
import {
  CylinderGeometry,
  Mesh,
  MeshStandardMaterial,
  Pressed,
  RayInteractable,
  createSystem,
} from '@iwsdk/core';
import { isLeftButtonDown } from './left-button.js';
import { clampToDisc } from './logic/clamp-disc.js';
import { slotToPoint } from './logic/slot-math.js';
import {
  HANG_Y,
  HOOK_RADIUS,
  TABLE_X,
  TABLE_Y,
  TABLE_Z,
} from './table-constants.js';
import { createTablePointer } from './table-pointer.js';
import { testState } from './gate0-state.js';
import { createOverlay } from './page-overlay.js';

const MASS_HEIGHT = 0.06;
const REST_Y = TABLE_Y + MASS_HEIGHT / 2; // centre height of a mass lying on the table
const SNAP_DISTANCE = 0.12; // metres, measured along the table
const START_X = TABLE_X - 0.3;
const START_Z = TABLE_Z + 0.35;
const MASS_REACH = 1.0; // the mass cannot be dragged further than this from the table centre

// Builds one mass.
export function buildMass() {
  const mass = new Mesh(
    new CylinderGeometry(0.025, 0.025, MASS_HEIGHT, 24),
    new MeshStandardMaterial({ color: 0x2f6fd0 }),
  );
  mass.userData.kind = 'mass'; // lets each test system tell parts apart
  return mass;
}

export class MassSnapTestSystem extends createSystem({
  // Parts that can be picked AND are held down by the mouse right now.
  pressed: { required: [RayInteractable, Pressed] },
}) {
  init() {
    // The plane sits at the mass centre height, so the mass slides flat on the table.
    this.pointer = createTablePointer(document.getElementById('scene-container'), this.camera, REST_Y);
    this.dragged = null; // the mass entity while the left button holds it
    this.grabOffset = { x: 0, z: 0 }; // where the mouse took the mass, relative to its centre
    this.mass = buildMass();
    this.mass.position.set(START_X, REST_Y, START_Z);
    this.status = createOverlay('left:12px;top:60px');
    this.status.textContent = 'Mass: at start';

    this.world.createTransformEntity(this.mass).addComponent(RayInteractable);
    testState.settleMass = () => this.settle();

    this.queries.pressed.subscribe('qualify', (entity) => {
      // In a headset the grab system moves the part, not the mouse.
      if (this.world.session === undefined && entity.object3D?.userData.kind === 'mass') {
        this.startDrag(entity);
      }
    });
    // There is no 'disqualify' handler on purpose. IWSDK clears Pressed when the
    // pointer leaves the part, even while the button is still down. We end the
    // drag in update(), when the real button is released.
    this.cleanupFuncs.push(() => {
      this.pointer.destroy();
      this.status.remove();
    });
  }

  // Starts a drag, only when the left button is really down.
  startDrag(entity) {
    if (!isLeftButtonDown()) return;
    const hit = this.pointer.read();
    if (hit === null) return;
    this.dragged = entity;
    this.grabOffset.x = this.mass.position.x - hit.x;
    this.grabOffset.z = this.mass.position.z - hit.z;
    this.status.textContent = 'Mass: held';
  }

  // Runs every frame. While dragging, follow the mouse on the table plane.
  update() {
    if (this.dragged === null) return;
    if (!isLeftButtonDown()) {
      this.dragged = null;
      this.settle();
      return;
    }
    const hit = this.pointer.read();
    if (hit === null) return;
    const spot = clampToDisc(
      hit.x + this.grabOffset.x,
      hit.z + this.grabOffset.z,
      TABLE_X,
      TABLE_Z,
      MASS_REACH,
    );
    this.mass.position.set(spot.x, REST_Y, spot.z);
  }

  // Runs when the mouse lets go. Snap to the hook, or go back to the start.
  settle() {
    const hook = slotToPoint(testState.pulleySlot, HOOK_RADIUS, TABLE_X, TABLE_Z);
    const distance = Math.hypot(this.mass.position.x - hook.x, this.mass.position.z - hook.z);
    if (distance <= SNAP_DISTANCE) {
      this.mass.position.set(hook.x, HANG_Y, hook.z);
      this.status.textContent = 'Mass: hanging on the hook';
    } else {
      this.mass.position.set(START_X, REST_Y, START_Z);
      this.status.textContent = 'Mass: back at start';
    }
  }
}