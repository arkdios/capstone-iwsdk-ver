// hooked-mass-asset.js
// The hooked masses
import {
  CanvasTexture,
  CatmullRomCurve3,
  CylinderGeometry,
  Group,
  LatheGeometry,
  Mesh,
  MeshStandardMaterial,
  SRGBColorSpace,
  TubeGeometry,
  Vector2,
  Vector3,
} from '@iwsdk/core';
import { COLORS, solid } from './lab-palette.js';
import { createCylinderHitArea } from './invisible-hit-area.js';

const BIGGEST_GRAMS = 200;
const BIGGEST_RADIUS = 0.065; // base radius of the 200 g mass
const BIGGEST_BODY_HEIGHT = 0.1; // body height of the 200 g mass
const HOOK_STEM = 0.075; // from the top of the hook down to the top of the cone
const HOOK_WIRE = 0.0065;
const TOP_SHARE = 0.42; // the flat top of the cone is this share of the base radius
const BAND_START = 0.18; // the label band starts this share of the body height above the base
const BAND_END = 0.62; // and ends at this share
const LABEL_WIDTH = 1024;
const LABEL_HEIGHT = 128;

const labelMaterials = new Map(); // one label material per mass, built on first use

// Body size grows with the cube root of the mass, so a 50 g mass looks smaller than a 200 g one.
function sizeOf(grams) {
  const factor = Math.cbrt(grams / BIGGEST_GRAMS);
  return { radius: BIGGEST_RADIUS * factor, bodyHeight: BIGGEST_BODY_HEIGHT * factor };
}

// Distance from the hook top to the bottom of the mass.
export function hookedMassHeight(grams) {
  return HOOK_STEM + sizeOf(grams).bodyHeight;
}

// The label: white band with the mass in black, written on the front and on the back.
function labelMaterialFor(grams) {
  if (!labelMaterials.has(grams)) {
    const canvas = document.createElement('canvas');
    canvas.width = LABEL_WIDTH;
    canvas.height = LABEL_HEIGHT;
    const pen = canvas.getContext('2d');
    pen.fillStyle = '#f2f2ee';
    pen.fillRect(0, 0, LABEL_WIDTH, LABEL_HEIGHT);
    pen.fillStyle = '#111111';
    pen.font = 'bold 96px sans-serif';
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    // The picture wraps around the cone. The middle faces the viewer and the edge is the back.
    pen.fillText(`${grams}g`, LABEL_WIDTH / 2, LABEL_HEIGHT / 2 + 4);
    pen.fillText(`${grams}g`, 0, LABEL_HEIGHT / 2 + 4);
    pen.fillText(`${grams}g`, LABEL_WIDTH, LABEL_HEIGHT / 2 + 4);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    labelMaterials.set(grams, new MeshStandardMaterial({ map: texture, roughness: 0.7 }));
  }
  return labelMaterials.get(grams);
}

// The hook: a thin curved wire. The top of the curve sits at the group origin.
function buildHook() {
  const curve = new CatmullRomCurve3([
    new Vector3(-0.02, -HOOK_STEM - 0.005, 0),
    new Vector3(-0.02, -0.04, 0),
    new Vector3(-0.014, -0.012, 0),
    new Vector3(0, 0, 0),
    new Vector3(0.014, -0.01, 0),
    new Vector3(0.02, -0.026, 0),
    new Vector3(0.012, -0.04, 0),
  ]);
  return new Mesh(
    new TubeGeometry(curve, 24, HOOK_WIRE, 8, false),
    solid(COLORS.massBlack, { roughness: 0.4, metalness: 0.4 }),
  );
}

export function buildHookedMass(grams) {
  const { radius, bodyHeight } = sizeOf(grams);
  const total = hookedMassHeight(grams);
  const mass = new Group();

  // The cone: a lathe shape (profile spun around the y axis). From the base up to a flat top.
  const baseY = -total;
  const topY = -HOOK_STEM;
  const topRadius = radius * TOP_SHARE;
  const profile = [
    [0.001, baseY],
    [radius, baseY],
    [radius * 0.98, baseY + 0.012],
    [topRadius + 0.004, topY - 0.004],
    [topRadius, topY],
    [0.001, topY],
  ].map(([r, y]) => new Vector2(r, y));
  const body = new Mesh(
    new LatheGeometry(profile, 40),
    solid(COLORS.massBlack, { roughness: 0.45, metalness: 0.3 }),
  );

  // The label band is a short open cone that hugs the body between two heights.
  const coneRadiusAt = (y) => {
    const along = (y - (baseY + 0.012)) / (topY - 0.004 - (baseY + 0.012));
    return radius * 0.98 + (topRadius + 0.004 - radius * 0.98) * along;
  };
  const bandBottomY = baseY + bodyHeight * BAND_START;
  const bandTopY = baseY + bodyHeight * BAND_END;
  const band = new Mesh(
    new CylinderGeometry(coneRadiusAt(bandTopY) + 0.0015, coneRadiusAt(bandBottomY) + 0.0015, bandTopY - bandBottomY, 40, 1, true),
    labelMaterialFor(grams),
  );
  band.position.y = (bandTopY + bandBottomY) / 2;
  band.rotation.y = Math.PI; // the middle of the picture now faces +z, toward the viewer

  const hitArea = createCylinderHitArea(radius * 1.2, total);
  hitArea.position.y = -total / 2;

  mass.add(body, band, buildHook(), hitArea);
  mass.userData.kind = 'mass'; // lets the test systems tell parts apart
  mass.userData.grams = grams;
  return mass;
}
