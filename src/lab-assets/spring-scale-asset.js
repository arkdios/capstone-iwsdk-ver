// spring-scale-asset.js
// The spring scale
import {
  BoxGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  Shape,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from '@iwsdk/core';
import { SCALE_MAX_N, forceToFraction } from '../logic/scale-math.js';
import { COLORS, solid } from './lab-palette.js';
import { createBoxHitArea } from './invisible-hit-area.js';

const CASE_START = 0.07; // the case starts this far from the hook tip
const CASE_LENGTH = 0.46;
const CASE_WIDTH = 0.075;
const CASE_HEIGHT = 0.05;
const CASE_CORNER = 0.02;
const PLATE_START = 0.12; // the printed plate runs from here to here
const PLATE_END = 0.49;
const PLATE_WIDTH = 0.05;
const ZERO_X = 0.15; // position of the 0 N mark on the x axis
const FULL_X = 0.46; // position of the 6 N mark on the x axis
const PLATE_TEXTURE_WIDTH = 2048;
const PLATE_TEXTURE_HEIGHT = 256;
const TAB_HEIGHT = 0.014;

// A rounded rectangle for the clear case, seen from above.
function buildCaseShape() {
  const shape = new Shape();
  const x0 = CASE_START;
  const x1 = CASE_START + CASE_LENGTH;
  const z0 = -CASE_WIDTH / 2;
  const z1 = CASE_WIDTH / 2;
  const c = CASE_CORNER;
  shape.moveTo(x0 + c, z0);
  shape.lineTo(x1 - c, z0);
  shape.quadraticCurveTo(x1, z0, x1, z0 + c);
  shape.lineTo(x1, z1 - c);
  shape.quadraticCurveTo(x1, z1, x1 - c, z1);
  shape.lineTo(x0 + c, z1);
  shape.quadraticCurveTo(x0, z1, x0, z1 - c);
  shape.lineTo(x0, z0 + c);
  shape.quadraticCurveTo(x0, z0, x0 + c, z0);
  return shape;
}

// The printed plate: blue marks and numbers from 0 N to 6 N.
function drawScalePlate() {
  const canvas = document.createElement('canvas');
  canvas.width = PLATE_TEXTURE_WIDTH;
  canvas.height = PLATE_TEXTURE_HEIGHT;
  const pen = canvas.getContext('2d');
  pen.fillStyle = '#eaf2f8';
  pen.fillRect(0, 0, PLATE_TEXTURE_WIDTH, PLATE_TEXTURE_HEIGHT);
  pen.strokeStyle = '#1f4f9f';
  pen.fillStyle = '#1f4f9f';
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';

  const plateLength = PLATE_END - PLATE_START;
  // Picture x of a force: the plate runs along the picture width.
  const pictureX = (force) =>
    ((ZERO_X + forceToFraction(force) * (FULL_X - ZERO_X) - PLATE_START) / plateLength) * PLATE_TEXTURE_WIDTH;

  for (let tenth = 0; tenth <= SCALE_MAX_N * 10; tenth++) {
    const force = tenth / 10;
    const isWhole = tenth % 10 === 0;
    const isHalf = tenth % 5 === 0;
    const length = isWhole ? 120 : isHalf ? 80 : 50;
    pen.lineWidth = isWhole ? 7 : 3;
    pen.beginPath();
    pen.moveTo(pictureX(force), 20);
    pen.lineTo(pictureX(force), 20 + length);
    pen.stroke();
    if (isWhole) {
      pen.font = 'bold 70px sans-serif';
      pen.fillText(`${force} N`, pictureX(force), 200);
    }
  }

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

// The hook at the tip: a thin curved wire.
function buildHook() {
  const curve = new CatmullRomCurve3([
    new Vector3(CASE_START, 0.025, 0),
    new Vector3(0.05, 0.025, 0),
    new Vector3(0.02, 0.026, 0),
    new Vector3(0.0, 0.012, 0),
    new Vector3(0.01, -0.002, 0),
    new Vector3(0.028, 0.0, 0),
  ]);
  return new Mesh(
    new TubeGeometry(curve, 24, 0.0045, 8, false),
    solid(COLORS.steel, { roughness: 0.35, metalness: 0.6 }),
  );
}

export function buildSpringScale() {
  const scale = new Group();
  const steel = solid(COLORS.steel, { roughness: 0.35, metalness: 0.6 });

  // The clear case. The shape is drawn in x and y, so turn it flat. Its height runs up from y = 0.
  const caseGeometry = new ExtrudeGeometry(buildCaseShape(), { depth: CASE_HEIGHT, bevelEnabled: false });
  caseGeometry.rotateX(-Math.PI / 2);
  const caseMesh = new Mesh(
    caseGeometry,
    new MeshStandardMaterial({
      color: COLORS.scaleBody,
      transparent: true,
      opacity: 0.3,
      roughness: 0.15,
      depthWrite: false,
    }),
  );

  // The printed plate lies on top of the case.
  const plate = new Mesh(
    new PlaneGeometry(PLATE_END - PLATE_START, PLATE_WIDTH),
    new MeshStandardMaterial({ map: drawScalePlate(), roughness: 0.6 }),
  );
  plate.rotation.x = -Math.PI / 2;
  plate.position.set((PLATE_START + PLATE_END) / 2, CASE_HEIGHT + 0.0008, 0);

  // The white rod inside the case that the tab rides on.
  const rod = new Mesh(new CylinderGeometry(0.007, 0.007, 0.4, 12), solid(0xf4f4f0, { roughness: 0.5 }));
  rod.rotation.z = Math.PI / 2;
  rod.position.set(0.3, CASE_HEIGHT / 2, 0);

  // The black tab. It crosses the plate and slides with the force. Its centre line is the reading.
  const tab = new Mesh(
    new BoxGeometry(0.018, TAB_HEIGHT, PLATE_WIDTH * 0.9),
    solid(0x0e0e10, { roughness: 0.5 }),
  );
  tab.position.set(ZERO_X, CASE_HEIGHT + TAB_HEIGHT / 2 + 0.001, 0);
  const tabLine = new Mesh(new BoxGeometry(0.002, 0.001, PLATE_WIDTH * 0.9), solid(0xffffff, { roughness: 0.5 }));
  tabLine.position.y = TAB_HEIGHT / 2 + 0.0005;
  tab.add(tabLine);

  // The ring handle at the far end, where a hand pulls.
  const handle = new Mesh(new TorusGeometry(0.03, 0.005, 12, 32), steel);
  handle.position.set(CASE_START + CASE_LENGTH + 0.03, CASE_HEIGHT / 2, 0);
  handle.rotation.y = Math.PI / 2; // the ring stands upright, facing along the scale

  const hitArea = createBoxHitArea(CASE_START + CASE_LENGTH + 0.1, 0.12, 0.13, (CASE_START + CASE_LENGTH + 0.1) / 2, 0.04, 0);

  scale.add(caseMesh, plate, rod, tab, buildHook(), handle, hitArea);
  scale.userData.kind = 'scale'; // lets the test systems tell parts apart
  scale.userData.tab = tab;
  return scale;
}

/**
 * Moves the tab to show a force.
 * @param {Group} scale A scale made by buildSpringScale.
 * @param {number} forceN The pull in newtons. Values outside 0 to 6 N are held at the ends.
 */
export function setSpringScaleReading(scale, forceN) {
  scale.userData.tab.position.x = ZERO_X + forceToFraction(forceN) * (FULL_X - ZERO_X);
}
