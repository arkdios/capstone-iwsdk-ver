// scale-system.js
// The spring scale. Pick it up with the mouse (it lifts to table height), carry it, let go.
// It is tied to the centre ring by a string that cannot stretch. The scale cannot be pulled
// farther than the string and the spring allow, and its reading comes from the spring pull
// (maths in logic/ring-physics.js). Hold Shift while dragging to lift it up and down.
// In VR a hand grabs it instead (vr-grab.js), and the hand sets the height.
import { Pressed, RayInteractable, createSystem } from '@iwsdk/core';
import { FreePart } from './free-part.js';
import { buildSpringScale } from './lab-assets/spring-scale-asset.js';
import { labState } from './lab-state.js';
import { claimPress, isLeftButtonDown } from './left-button.js';
import { moveWithCollision } from './logic/placement-rules.js';
import { limitScaleHand, pullInScale } from './logic/ring-physics.js';
import { createPartDrag } from './part-drag.js';
import { isShiftDown } from './shift-key.js';
import { PartGrab } from './vr-grab.js';
import { BENCH_TOP_Y, TABLE_X, TABLE_Y, TABLE_Z } from './table-constants.js';

const SCALE_RADIUS = 0.08; // footprint around the hook tip, in metres
const SCALE_HEIGHT = 0.05;
const HOLD_Y = TABLE_Y + 0.03; // a held scale rises to this height, so the string runs along the table
// The scale origin is the hook tip and its bottom is at y = 0. It lies on the bench, right of the table.
const START_SPOT = { x: TABLE_X + 0.95, y: BENCH_TOP_Y, z: TABLE_Z + 0.25 };

export class ScaleSystem extends createSystem({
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
    labState.scale = this.scale;
    labState.scalePart = this.part;
    labState.resetCallbacks.push(() => {
      this.part.reset();
      labState.scaleConnected = false;
    });
    this.world.createTransformEntity(this.scale).addComponent(RayInteractable);
    this.grab = new PartGrab(this.world, this.scale);

    this.queries.pressed.subscribe('qualify', (entity) => {
      // In VR a hand grab (vr-grab.js) moves the part, not the mouse.
      if (this.world.session !== undefined || entity.object3D?.userData.kind !== 'scale') return;
      if (!claimPress()) return; // only a fresh press picks a part up
      this.part.grab();
      labState.scaleConnected = true; // the hook clips onto the loop of the third string
      // Lift to table height at once, so the string runs along the table, unless Shift is held.
      if (!isShiftDown() && this.scale.position.y < HOLD_Y) this.scale.position.y = HOLD_Y;
    });
    // No 'disqualify' handler, for the same reason as in the mass system.
    this.cleanupFuncs.push(() => this.drag.destroy());
  }

  update(delta) {
    const { grab, part } = this;
    if (grab.poll() === 'start') {
      part.grab(grab.drag);
      labState.scaleConnected = true; // the hook clips onto the loop of the third string
    }
    part.update(delta, part.isHeldBy(grab.drag) ? grab.isHeld() : isLeftButtonDown(), isShiftDown());
    const ring = labState.ring.position;
    if (part.state !== 'held') {
      if (labState.scaleConnected) this.dragInLooseScale(ring, delta);
    } else {
      // The rod can only slide out so far: keep the hand inside that reach.
      const reach = limitScaleHand({ x: ring.x, z: ring.z }, this.scale.position);
      if (reach !== this.scale.position) this.scale.position.set(reach.x, reach.y, reach.z);
    }
    if (!grab.isHeld()) grab.park();
  }

  // Nobody holds the scale and its string is tight: the string drags it toward the ring.
  dragInLooseScale(ring, delta) {
    const here = this.scale.position;
    const next = pullInScale({ x: ring.x, z: ring.z }, here, delta);
    if (next === here) return;
    const from = this.part.bottomSpot();
    const spot = moveWithCollision(from, { x: next.x, z: next.z, bottomY: from.bottomY }, SCALE_RADIUS, SCALE_HEIGHT);
    here.x = spot.x;
    here.z = spot.z;
  }
}
