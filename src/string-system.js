// string-system.js
// Draws every string, every hanging mass and the scale rod each frame, from the state that the
// other systems keep. It runs last, so it sees the final positions. It decides nothing about
// forces: that is in logic/ring-physics.js. A tight string is straight and turns red with the
// pull. A loose string sags. No string is ever longer than its fixed length.
import { createSystem } from '@iwsdk/core';
import { buildScaleRod, buildString, placeScaleRod, setStringPoints, setStringTension } from './lab-assets/string-arm-asset.js';
import { setSpringScaleReading } from './lab-assets/spring-scale-asset.js';
import { labState } from './lab-state.js';
import { RING_Y, armHang, hookPoint, massEyeHeights, pulleyArmPoints } from './logic/lab-geometry.js';
import { GRAVITY } from './logic/placement-rules.js';
import { scaleStringState } from './logic/ring-physics.js';
import { slackPoints } from './logic/string-shape.js';
import { angleToSlot, slotToPoint } from './logic/slot-math.js';
import { TABLE_X, TABLE_Y, TABLE_Z } from './table-constants.js';

const ROD_VISIBLE_FROM = 0.002; // the rod shows when it has slid out at least this far (metres)
// Before the scale is hooked on, the loop of the third string lies on the table here.
const LOOSE_END_SPOT = slotToPoint(angleToSlot(255), 0.5, TABLE_X, TABLE_Z);
const LOOSE_END = { x: LOOSE_END_SPOT.x, y: TABLE_Y + 0.004, z: LOOSE_END_SPOT.z };

export class StringSystem extends createSystem({}) {
  init() {
    this.pulleyStrings = labState.pulleys.map(() => {
      const string = buildString();
      this.world.createTransformEntity(string);
      return string;
    });
    this.scaleString = buildString();
    this.world.createTransformEntity(this.scaleString);
    this.rod = buildScaleRod();
    this.world.createTransformEntity(this.rod);
  }

  update() {
    const ring = { x: labState.ring.position.x, z: labState.ring.position.z };
    labState.pulleys.forEach((pulley) => this.drawPulleyString(pulley, ring));
    this.drawScaleString(ring);
  }

  // One pulley string, and the masses that hang on it.
  drawPulleyString(pulley, ring) {
    const string = this.pulleyStrings[pulley.index];
    string.visible = pulley.active;
    if (!pulley.active) return;
    const hang = armHang(ring, pulley.slot);
    const grams = pulley.masses.map((mass) => mass.grams);
    setStringPoints(string, pulleyArmPoints(ring, pulley.slot, hang));
    setStringTension(string, (grams.reduce((sum, value) => sum + value, 0) / 1000) * GRAVITY);
    const eyes = massEyeHeights(hang, grams);
    const hook = hookPoint(pulley.slot);
    pulley.masses.forEach((mass, index) => mass.object.position.set(hook.x, eyes[index], hook.z));
  }

  // The scale string, the rod, and the scale itself (its direction and its reading).
  drawScaleString(ring) {
    const scale = labState.scale;
    const ringPoint = { x: ring.x, y: RING_Y, z: ring.z };
    if (!labState.scaleConnected) {
      // Not hooked on yet: the string lies on the table, the scale shows 0 N and the rod is hidden.
      labState.scaleState = null;
      setStringPoints(this.scaleString, [ringPoint, LOOSE_END]);
      setStringTension(this.scaleString, 0);
      this.rod.visible = false;
      setSpringScaleReading(scale, 0);
      return;
    }
    const state = scaleStringState(ring, scale.position);
    labState.scaleState = state;
    // drawPoints bends over the table rim and, when the scale is low past the bench, over the bench edge.
    setStringPoints(this.scaleString, state.taut ? state.drawPoints : slackPoints(state.drawPoints, state.slack));
    setStringTension(this.scaleString, state.forceN);

    // The rod joins the end of the string to the hook of the scale when the spring is stretched.
    const rodStart = state.rodStart ?? state.stringEnd;
    const slidOut = Math.hypot(
      scale.position.x - rodStart.x,
      scale.position.y - rodStart.y,
      scale.position.z - rodStart.z,
    );
    this.rod.visible = state.taut && slidOut > ROD_VISIBLE_FROM;
    if (this.rod.visible) placeScaleRod(this.rod, rodStart, scale.position);

    // The hook (the low x end of the scale model) faces where the string comes from (its last bend).
    const corner = state.route.corners[state.route.corners.length - 1] ?? ringPoint;
    scale.rotation.y = Math.atan2(corner.z - scale.position.z, -(corner.x - scale.position.x));
    setSpringScaleReading(scale, state.forceN);
  }
}
