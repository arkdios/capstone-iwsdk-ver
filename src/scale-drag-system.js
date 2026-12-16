// scale-drag-system.js
// Gate 0 test: pick up the spring scale with the mouse, carry it, and drop it.
// It rests on the bench, the table top or the floor, and cannot go through them.
// Hold Shift while dragging to lift it up and down.
// This file is a test. We delete it after Gate 0.
import { Pressed, RayInteractable, createSystem } from '@iwsdk/core';
import { FreePart } from './free-part.js';
import { buildSpringScale } from './lab-assets/spring-scale-asset.js';
import { isLeftButtonDown } from './left-button.js';
import { createPartDrag } from './part-drag.js';
import { isShiftDown } from './shift-key.js';
import { BENCH_TOP_Y, TABLE_X, TABLE_Z } from './table-constants.js';
import { testState } from './gate0-state.js';

const SCALE_RADIUS = 0.08; // footprint around the hook tip, in metres
const SCALE_HEIGHT = 0.05;
// The scale origin is the hook tip and its bottom is at y = 0. It lies on the bench, front right.
const START_SPOT = { x: TABLE_X + 0.45, y: BENCH_TOP_Y, z: TABLE_Z + 0.75 };

export class ScaleDragSystem extends createSystem({
  // Parts that can be picked AND are held down by the mouse right now.
  pressed: { required: [RayInteractable, Pressed] },
}) {
  init() {
    this.drag = createPartDrag(document.getElementById('scene-container'), this.camera);
    this.scale = buildSpringScale();
    this.part = new FreePart({
      object: this.scale,
      drag: this.drag,
      radius: SCALE_RADIUS,
      height: SCALE_HEIGHT,
      bottomOffset: 0,
      startSpot: START_SPOT,
    });
    testState.scale = this.scale;
    testState.resetCallbacks.push(() => this.part.reset());

    this.world.createTransformEntity(this.scale).addComponent(RayInteractable);

    this.queries.pressed.subscribe('qualify', (entity) => {
      // In a headset the grab system moves the part, not the mouse.
      if (this.world.session !== undefined || entity.object3D?.userData.kind !== 'scale') return;
      if (isLeftButtonDown()) this.part.grab();
    });
    // No 'disqualify' handler, for the same reason as the mass system.
    this.cleanupFuncs.push(() => this.drag.destroy());
  }

  update(delta) {
    this.part.update(delta, isLeftButtonDown(), isShiftDown());
  }
}
