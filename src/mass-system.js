// mass-system.js
// The loose hooked masses on the bench. Pick one up with the mouse, carry it, and let go.
// Near the hook of a pulley it snaps on and hangs on that pulley's string, under any mass that is
// already there. Anywhere else it falls and rests on the bench, the table top or the floor.
// Hold Shift while dragging to lift a mass up and down. Grab a hanging mass to take it off again.
// In VR a hand grabs a mass instead of the mouse (vr-grab.js): squeeze or pinch on it, or point and pull the trigger.
import { Pressed, RayInteractable, createSystem } from '@iwsdk/core';
import { FreePart } from './free-part.js';
import { buildHookedMass } from './lab-assets/hooked-mass-asset.js';
import { labState } from './lab-state.js';
import { claimPress, isLeftButtonDown } from './left-button.js';
import { armHang, hookPoint, massEyeHeights } from './logic/lab-geometry.js';
import { hookedMassHeight, massSize } from './logic/mass-size.js';
import { createPartDrag } from './part-drag.js';
import { isShiftDown } from './shift-key.js';
import { PartGrab } from './vr-grab.js';
import { BENCH_TOP_Y, TABLE_X, TABLE_Z } from './table-constants.js';

// The masses on the bench: enough to make every mass of Table 1 (for example 150 g = 100 g + 50 g).
const BENCH_MASSES_GRAMS = [200, 200, 100, 100, 50];
const MAX_ON_ONE_STRING = 3;
const SNAP_DISTANCE = 0.18; // metres along the floor, from the hook
const SNAP_HEIGHT = 0.35; // metres up or down from the hanging height

// Where each mass waits on the bench: a row along the front edge, left of the table centre.
function benchSpot(index, grams) {
  return { x: TABLE_X - 1.1 + 0.15 * index, y: BENCH_TOP_Y + hookedMassHeight(grams), z: TABLE_Z + 0.85 };
}

export class MassSystem extends createSystem({
  // Parts that can be picked AND are held down by the mouse right now.
  pressed: { required: [RayInteractable, Pressed] },
}) {
  init() {
    this.drag = createPartDrag(document.getElementById('scene-container'), this.camera);
    BENCH_MASSES_GRAMS.forEach((grams, index) => {
      const object = buildHookedMass(grams);
      object.userData.massId = index;
      const record = { id: index, grams, object, part: null, pulley: null, grab: null };
      record.part = new FreePart({
        object,
        drag: this.drag,
        radius: massSize(grams).radius,
        height: hookedMassHeight(grams),
        bottomOffset: hookedMassHeight(grams),
        startSpot: benchSpot(index, grams),
        onRelease: () => this.trySnap(record),
      });
      this.world.createTransformEntity(object).addComponent(RayInteractable);
      record.grab = new PartGrab(this.world, object);
      labState.masses.push(record);
    });
    labState.resetCallbacks.push(() => labState.masses.forEach((record) => this.putBack(record)));

    this.queries.pressed.subscribe('qualify', (entity) => {
      // In VR a hand grab (vr-grab.js) moves the part, not the mouse.
      if (this.world.session !== undefined || entity.object3D?.userData.kind !== 'mass') return;
      if (!claimPress()) return; // only a fresh press picks a part up
      this.pickUp(labState.masses[entity.object3D.userData.massId]);
    });
    // No 'disqualify' handler on purpose. IWSDK clears Pressed when the pointer leaves the part,
    // even while the button is still down. The drag ends in update(), when the button is released.
    this.cleanupFuncs.push(() => this.drag.destroy());
  }

  update(delta) {
    const mouseDown = isLeftButtonDown();
    const liftMode = isShiftDown();
    for (const record of labState.masses) {
      const { grab, part } = record;
      if (grab.poll() === 'start') this.pickUp(record, grab.drag);
      part.update(delta, part.isHeldBy(grab.drag) ? grab.isHeld() : mouseDown, liftMode);
      if (!grab.isHeld()) grab.park();
    }
  }

  // Picks a mass up (off its string, if it hangs on one). The drag is the mouse unless a VR hand is given.
  pickUp(record, drag) {
    this.detach(record);
    record.part.grab(drag);
  }

  // Takes a mass off its string. The masses under it move up.
  detach(record) {
    if (record.pulley === null) return;
    record.pulley.masses = record.pulley.masses.filter((mass) => mass !== record);
    record.pulley = null;
  }

  putBack(record) {
    this.detach(record);
    record.part.reset();
  }

  // Runs when the mouse lets go. Snaps to the nearest free hook in reach. Returns true if it did.
  trySnap(record) {
    const ring = labState.ring.position;
    let best = null;
    for (const pulley of labState.pulleys) {
      if (!pulley.active || pulley.masses.length >= MAX_ON_ONE_STRING) continue;
      const hook = hookPoint(pulley.slot);
      const flat = Math.hypot(record.object.position.x - hook.x, record.object.position.z - hook.z);
      const grams = [...pulley.masses.map((mass) => mass.grams), record.grams];
      const eyes = massEyeHeights(armHang(ring, pulley.slot), grams);
      const up = Math.abs(record.object.position.y - eyes[eyes.length - 1]);
      if (flat <= SNAP_DISTANCE && up <= SNAP_HEIGHT && (best === null || flat < best.flat)) {
        best = { pulley, flat };
      }
    }
    if (best === null) return false;
    best.pulley.masses.push(record);
    record.pulley = best.pulley;
    return true;
  }
}
