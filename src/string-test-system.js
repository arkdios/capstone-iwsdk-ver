// string-test-system.js
// Gate 0 test: draws the black string. One arm runs from the centre ring over the pulley
// wheel and hangs down to a loop at the hook. A second arm runs from the ring, over the
// table rim, to the hook of the spring scale. Both follow the parts every frame.
// There is no tension maths yet. This only shows the string. We replace this file with the
// rope solver later.
import { createSystem } from '@iwsdk/core';
import { buildStringArm, placeStringArm } from './lab-assets/string-arm-asset.js';
import { pulleyStringPoints } from './logic/pulley-geometry.js';
import { slotToPoint } from './logic/slot-math.js';
import { HANG_EYE_Y, HOOK_RADIUS, TABLE_RADIUS, TABLE_X, TABLE_Y, TABLE_Z } from './table-constants.js';
import { testState } from './gate0-state.js';

const LOOP_TOP_ABOVE_EYE = 0.01; // the loop top sits just over the top of the mass hook
const SCALE_HOOK_UP = 0.02; // the scale hook is this far above the scale origin
const RIM_LIFT = 0.004; // the string lies just above the table top
const RIM_DROP = 0.012; // past the rim the string drops a little

export class StringTestSystem extends createSystem({}) {
  init() {
    this.pulleyArm = buildStringArm();
    this.scaleArm = buildStringArm();
    this.scaleArm.userData.loop.visible = false; // the scale hook has no loop in this test
    this.world.createTransformEntity(this.pulleyArm);
    this.world.createTransformEntity(this.scaleArm);
  }

  update() {
    if (testState.ring === null || testState.scale === null) return;
    const ringPoint = testState.ring.position;
    this.placePulleyArm(ringPoint);
    this.placeScaleArm(ringPoint);
  }

  // Ring, over the pulley wheel, down to the loop at the hook.
  placePulleyArm(ringPoint) {
    const slot = testState.pulleySlot;
    const hook = slotToPoint(slot, HOOK_RADIUS, TABLE_X, TABLE_Z);
    const loopTop = { x: hook.x, y: HANG_EYE_Y + LOOP_TOP_ABOVE_EYE, z: hook.z };
    placeStringArm(this.pulleyArm, ringPoint, pulleyStringPoints(slot), loopTop);
  }

  // Ring, along the table top to the rim, then down to the hook of the scale.
  placeScaleArm(ringPoint) {
    const scalePosition = testState.scale.position;
    const hook = { x: scalePosition.x, y: scalePosition.y + SCALE_HOOK_UP, z: scalePosition.z };
    // The rim point is on the line from the table centre to the scale, at the table edge.
    const dx = hook.x - TABLE_X;
    const dz = hook.z - TABLE_Z;
    const away = Math.hypot(dx, dz) || 1;
    const rim = {
      x: TABLE_X + (dx / away) * TABLE_RADIUS,
      y: TABLE_Y + RIM_LIFT,
      z: TABLE_Z + (dz / away) * TABLE_RADIUS,
    };
    const overEdge = {
      x: TABLE_X + (dx / away) * (TABLE_RADIUS + 0.01),
      y: TABLE_Y - RIM_DROP,
      z: TABLE_Z + (dz / away) * (TABLE_RADIUS + 0.01),
    };
    placeStringArm(this.scaleArm, ringPoint, { top: rim, shoulder: overEdge, outer: overEdge }, hook);
  }
}
