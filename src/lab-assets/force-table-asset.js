// force-table-asset.js
// The force table from the lab slides (slide 18 and 20): a round white table with a
// degree scale around the edge, a black post in the centre, and three legs with blue feet.
import {
  CanvasTexture,
  CircleGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  SRGBColorSpace,
  SphereGeometry,
  Vector3,
} from '@iwsdk/core';
import { CENTER_POST_RADIUS, TABLE_LEG_HEIGHT, TABLE_RADIUS, TABLE_THICKNESS } from '../table-constants.js';
import { COLORS, solid } from './lab-palette.js';

const FACE_TEXTURE_SIZE = 2048; // pixels of the picture drawn on the table top
const FACE_COLOR = '#f1f1ee';
const SCALE_COLOR = '#1f4f9f'; // the blue degree marks
const SCALE_OUTER = 0.97; // the degree marks end here, as a share of the table radius
const POST_RADIUS = CENTER_POST_RADIUS; // shared with the ring maths, so the ring stops at the post
const POST_HEIGHT = 0.09;
const LEG_ANGLES_DEG = [60, 180, 300]; // one leg far from the viewer, two near (slide 18)
const LEG_TOP_RADIUS = 0.42; // where a leg meets the table, as a share of the table radius
const LEG_FOOT_RADIUS = 0.78; // where the foot stands, as a share of the table radius
const FOOT_RADIUS = 0.028;

// Draws a text label next to the degree marks. By default the label is turned so its top
// points to the table centre (readable from the edge). `stayUpright` keeps it level, as on the slides.
function drawLabel(pen, text, angleDeg, radius, centre, fontSize, stayUpright) {
  const rad = (angleDeg * Math.PI) / 180;
  pen.save();
  // Table angle 0 is the bottom of the picture and 90 is the left (the angle rule of the slides).
  pen.translate(centre - radius * Math.sin(rad), centre + radius * Math.cos(rad));
  if (!stayUpright) pen.rotate(rad);
  pen.font = `bold ${fontSize}px sans-serif`;
  pen.fillText(text, 0, 0);
  pen.restore();
}

// Draws the degree scale on a canvas and returns it as a texture.
// The top of the picture is the side far from the viewer (180 degrees).
function drawTableFace() {
  const canvas = document.createElement('canvas');
  canvas.width = FACE_TEXTURE_SIZE;
  canvas.height = FACE_TEXTURE_SIZE;
  const pen = canvas.getContext('2d');
  const centre = FACE_TEXTURE_SIZE / 2;
  const edge = centre; // the picture edge is the table edge

  pen.fillStyle = FACE_COLOR;
  pen.fillRect(0, 0, FACE_TEXTURE_SIZE, FACE_TEXTURE_SIZE);
  pen.strokeStyle = SCALE_COLOR;
  pen.fillStyle = SCALE_COLOR;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';

  // A mark every 0.5 degrees. Longer marks at 1, 5 and 10 degrees.
  for (let half = 0; half < 720; half++) {
    const deg = half / 2;
    const rad = (deg * Math.PI) / 180;
    let length = 0.02;
    let width = 1.5;
    if (deg % 1 === 0) length = 0.03;
    if (deg % 5 === 0) {
      length = 0.05;
      width = 2.5;
    }
    if (deg % 10 === 0) {
      length = 0.07;
      width = 4;
    }
    const outer = edge * SCALE_OUTER;
    const inner = outer - edge * length;
    pen.lineWidth = width;
    pen.beginPath();
    pen.moveTo(centre - outer * Math.sin(rad), centre + outer * Math.cos(rad));
    pen.lineTo(centre - inner * Math.sin(rad), centre + inner * Math.cos(rad));
    pen.stroke();
  }

  // A number every 10 degrees. The four main directions are bigger.
  for (let deg = 0; deg < 360; deg += 10) {
    const isMain = deg % 90 === 0;
    const fontSize = edge * (isMain ? 0.065 : 0.038);
    drawLabel(pen, `${deg}°`, deg, edge * (isMain ? 0.8 : 0.83), centre, fontSize, isMain);
  }

  // The title, upright for the viewer, on the far side of the post.
  pen.fillStyle = '#2a2f36';
  pen.font = `bold ${edge * 0.1}px sans-serif`;
  pen.fillText('Force Table', centre, centre - edge * 0.56);

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

// One leg: a thin tapered rod from the table underside to a blue foot on the bench.
function buildLeg(angleDeg) {
  const rad = (angleDeg * Math.PI) / 180;
  const direction = (share) => ({
    x: -TABLE_RADIUS * share * Math.sin(rad),
    z: TABLE_RADIUS * share * Math.cos(rad),
  });
  const top = direction(LEG_TOP_RADIUS);
  const foot = direction(LEG_FOOT_RADIUS);
  const topPoint = new Vector3(top.x, -TABLE_THICKNESS, top.z);
  const footPoint = new Vector3(foot.x, -TABLE_LEG_HEIGHT + FOOT_RADIUS, foot.z);

  const along = new Vector3().subVectors(footPoint, topPoint);
  const length = along.length();
  const rod = new Mesh(new CylinderGeometry(0.016, 0.012, length, 12), solid(COLORS.tableLeg, { roughness: 0.5 }));
  rod.position.copy(topPoint).addScaledVector(along, 0.5);
  // A cylinder stands along y. Turn it to run from the top point to the foot point.
  rod.quaternion.copy(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), along.normalize()));

  const foot3d = new Mesh(new SphereGeometry(FOOT_RADIUS, 16, 12), solid(COLORS.blueFoot, { roughness: 0.4 }));
  foot3d.position.copy(footPoint);
  return [rod, foot3d];
}

export function buildForceTable() {
  const table = new Group();

  // The table body. It sits a hair below y = 0 so the printed face does not flicker on top of it.
  const body = new Mesh(
    new CylinderGeometry(TABLE_RADIUS, TABLE_RADIUS, TABLE_THICKNESS, 64),
    solid(COLORS.tableEdge, { roughness: 0.5 }),
  );
  body.position.y = -TABLE_THICKNESS / 2 - 0.0005;

  // The printed face: a flat disc that lies on top of the body.
  const face = new Mesh(
    new CircleGeometry(TABLE_RADIUS, 96),
    new MeshStandardMaterial({ map: drawTableFace(), roughness: 0.55 }),
  );
  face.rotation.x = -Math.PI / 2; // lay the disc flat, facing up

  const post = new Mesh(
    new CylinderGeometry(POST_RADIUS, POST_RADIUS, POST_HEIGHT, 24),
    solid(COLORS.post, { roughness: 0.4 }),
  );
  post.position.y = POST_HEIGHT / 2;

  table.add(body, face, post);
  for (const angleDeg of LEG_ANGLES_DEG) {
    table.add(...buildLeg(angleDeg));
  }
  return table;
}
