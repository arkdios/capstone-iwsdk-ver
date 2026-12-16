// clamp-pulley-asset.js
// The clamp pulley from the lab slides (slide 18): a black plastic clamp that grips the
// table rim, and a blue wheel that the string runs over.
import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  LatheGeometry,
  Mesh,
  Vector2,
} from '@iwsdk/core';
import {
  PULLEY_AXLE_OUT,
  PULLEY_AXLE_UP,
  PULLEY_WHEEL_RADIUS,
  TABLE_THICKNESS,
} from '../table-constants.js';
import { COLORS, solid } from './lab-palette.js';
import { createBoxHitArea } from './invisible-hit-area.js';

const WHEEL_HALF_WIDTH = 0.017; // half of the wheel thickness
const GROOVE_DEPTH = 0.01; // how deep the string groove is cut into the rim
const FORK_OFFSET = 0.03; // the two fork plates stand this far left and right of the wheel
const CLAMP_HALF_WIDTH = 0.05; // half of the clamp width, along the rim

// The wheel is a lathe shape: a profile (radius, height along the axle) spun around an axis.
function buildWheelGeometry() {
  const r = PULLEY_WHEEL_RADIUS;
  const w = WHEEL_HALF_WIDTH;
  const groove = r - GROOVE_DEPTH;
  const profile = [
    [0.01, -w],
    [r - 0.005, -w],
    [r, -w + 0.003],
    [r, -0.008],
    [groove, -0.005],
    [groove, 0.005],
    [r, 0.008],
    [r, w - 0.003],
    [r - 0.005, w],
    [0.01, w],
  ].map(([radius, height]) => new Vector2(radius, height));
  return new LatheGeometry(profile, 48);
}

export function buildClampPulley() {
  const pulley = new Group();
  const black = solid(COLORS.blackPlastic, { roughness: 0.5 });
  const steel = solid(COLORS.steel, { roughness: 0.35, metalness: 0.6 });

  // Upper jaw: lies on the table top, inside the rim.
  const upperJaw = new Mesh(new BoxGeometry(0.14, 0.035, CLAMP_HALF_WIDTH * 2), black);
  upperJaw.position.set(-0.06, 0.0175, 0);

  // Lower jaw: under the table, inside the rim.
  const lowerJaw = new Mesh(new BoxGeometry(0.14, 0.03, CLAMP_HALF_WIDTH * 2), black);
  lowerJaw.position.set(-0.03, -TABLE_THICKNESS - 0.015, 0);

  // Spine: the upright part that joins both jaws and carries the wheel fork. It stands past the rim.
  const spineBottom = -TABLE_THICKNESS - 0.03;
  const spineTop = PULLEY_AXLE_UP + 0.03;
  const spine = new Mesh(new BoxGeometry(0.035, spineTop - spineBottom, 0.07), black);
  spine.position.set(0.0225, (spineTop + spineBottom) / 2, 0);

  // Fork: two plates, one each side of the wheel, from the spine to the axle.
  const forkLength = PULLEY_AXLE_OUT + 0.025 - 0.04;
  const forkGeometry = new BoxGeometry(forkLength, 0.05, 0.012);
  const forkCentreX = 0.04 + forkLength / 2;
  const forkLeft = new Mesh(forkGeometry, black);
  forkLeft.position.set(forkCentreX, PULLEY_AXLE_UP, -FORK_OFFSET);
  const forkRight = new Mesh(forkGeometry, black);
  forkRight.position.set(forkCentreX, PULLEY_AXLE_UP, FORK_OFFSET);

  // Clamp screw and its knob under the table.
  const screwKnob = new Mesh(new CylinderGeometry(0.03, 0.03, 0.02, 16), black);
  screwKnob.position.set(-0.07, -TABLE_THICKNESS - 0.075, 0);
  const screwRod = new Mesh(new CylinderGeometry(0.01, 0.01, 0.06, 10), steel);
  screwRod.position.set(-0.07, -TABLE_THICKNESS - 0.04, 0);

  // Wheel. The lathe axis is y, so turn it to make the axle run along z.
  const wheel = new Mesh(buildWheelGeometry(), solid(COLORS.pulleyBlue, { roughness: 0.4 }));
  wheel.rotation.x = Math.PI / 2;
  wheel.position.set(PULLEY_AXLE_OUT, PULLEY_AXLE_UP, 0);

  // Axle bolt through the wheel and both fork plates.
  const axle = new Mesh(new CylinderGeometry(0.01, 0.01, FORK_OFFSET * 2 + 0.03, 12), steel);
  axle.rotation.x = Math.PI / 2;
  axle.position.set(PULLEY_AXLE_OUT, PULLEY_AXLE_UP, 0);

  // Bigger click area around the whole pulley, above the table top and a little below it.
  const hitArea = createBoxHitArea(0.33, 0.25, 0.14, 0.045, 0.1, 0);

  pulley.add(upperJaw, lowerJaw, spine, forkLeft, forkRight, screwRod, screwKnob, wheel, axle, hitArea);
  pulley.userData.kind = 'pulley'; // lets the test systems tell parts apart
  return pulley;
}
