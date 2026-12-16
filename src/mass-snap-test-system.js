// mass-snap-test-system.js
// Gate 0 test: pick up a hooked mass with the mouse, carry it, and drop it.
// Near the pulley hook it snaps on and hangs. Anywhere else it falls and rests on the bench,
// the table top or the floor. Hold Shift while dragging to lift it up and down.
// This file is a test. We delete it after Gate 0.
import { Pressed, RayInteractable, createSystem } from '@iwsdk/core';
import { FreePart } from './free-part.js';
import { buildHookedMass, hookedMassHeight } from './lab-assets/hooked-mass-asset.js';
import { isLeftButtonDown } from './left-button.js';
import { slotToPoint } from './logic/slot-math.js';
import { createPartDrag } from './part-drag.js';
import { isShiftDown } from './shift-key.js';
import { BENCH_TOP_Y, HANG_EYE_Y, HOOK_RADIUS, TABLE_X, TABLE_Z } from './table-constants.js';
import { testState } from './gate0-state.js';
import { createOverlay } from './page-overlay.js';

const MASS_GRAMS = 200;
const MASS_HEIGHT = hookedMassHeight(MASS_GRAMS);
const MASS_RADIUS = 0.065;
const SNAP_DISTANCE = 0.12; // metres along the floor
const SNAP_HEIGHT = 0.3; // metres up or down from the hanging height
// The mass origin is the top of its hook, so it stands this high on the bench.
const START_SPOT = { x: TABLE_X - 0.95, y: BENCH_TOP_Y + MASS_HEIGHT, z: TABLE_Z + 0.55 };

export class MassSnapTestSystem extends createSystem({
  // Parts that can be picked AND are held down by the mouse right now.
  pressed: { required: [RayInteractable, Pressed] },
}) {
  init() {
    this.drag = createPartDrag(document.getElementById('scene-container'), this.camera);
    this.mass = buildHookedMass(MASS_GRAMS);
    this.status = createOverlay('left:12px;top:60px');
    this.status.textContent = 'Mass: at start';
    this.part = new FreePart({
      object: this.mass,
      drag: this.drag,
      radius: MASS_RADIUS,
      height: MASS_HEIGHT,
      bottomOffset: MASS_HEIGHT,
      startSpot: START_SPOT,
      onRelease: () => this.trySnap(),
    });

    this.world.createTransformEntity(this.mass).addComponent(RayInteractable);
    testState.settleMass = () => this.trySnap();
    testState.resetCallbacks.push(() => {
      this.part.reset();
      this.status.textContent = 'Mass: at start';
    });

    this.queries.pressed.subscribe('qualify', (entity) => {
      // In a headset the grab system moves the part, not the mouse.
      if (this.world.session !== undefined || entity.object3D?.userData.kind !== 'mass') return;
      if (!isLeftButtonDown()) return;
      this.part.grab();
      this.status.textContent = 'Mass: held (Shift = lift)';
    });
    // There is no 'disqualify' handler on purpose. IWSDK clears Pressed when the
    // pointer leaves the part, even while the button is still down. The drag ends in
    // update(), when the real button is released.
    this.cleanupFuncs.push(() => {
      this.drag.destroy();
      this.status.remove();
    });
  }

  update(delta) {
    const before = this.part.state;
    this.part.update(delta, isLeftButtonDown(), isShiftDown());
    if (before === 'falling' && this.part.state === 'resting') this.status.textContent = 'Mass: resting';
    if (before === 'held' && this.part.state === 'falling') this.status.textContent = 'Mass: falling';
  }

  // Runs when the mouse lets go. Snaps to the hook when close, and tells FreePart it did.
  trySnap() {
    const hook = slotToPoint(testState.pulleySlot, HOOK_RADIUS, TABLE_X, TABLE_Z);
    const flat = Math.hypot(this.mass.position.x - hook.x, this.mass.position.z - hook.z);
    const up = Math.abs(this.mass.position.y - HANG_EYE_Y);
    if (flat > SNAP_DISTANCE || up > SNAP_HEIGHT) return false;
    this.mass.position.set(hook.x, HANG_EYE_Y, hook.z);
    this.status.textContent = 'Mass: hanging on the hook';
    return true;
  }
}
