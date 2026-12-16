// lab-bench-asset.js
// The lab bench the force table stands on: a grey steel bench top over grey cabinets.
// The group origin is the middle of the bench top surface.
// Put the group at (TABLE_X, BENCH_TOP_Y, TABLE_Z).
import { BoxGeometry, CanvasTexture, Group, Mesh, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace } from '@iwsdk/core';
import { BENCH_DEPTH, BENCH_WIDTH } from '../table-constants.js';
import { COLORS, solid } from './lab-palette.js';

const TOP_THICKNESS = 0.05;
const CABINET_INSET = 0.05; // the cabinets sit a little inside the bench top edge
const TOE_KICK = 0.1; // the dark strip at the bottom of the cabinets
const STEEL_TEXTURE_SIZE = 512;
const BRUSH_LINES = 1600;

// A small repeatable random number, so the brushed pattern is the same on every start.
function makeRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

// Draws fine light and dark lines in one direction, like brushed steel.
function drawBrushedSteel() {
  const canvas = document.createElement('canvas');
  canvas.width = STEEL_TEXTURE_SIZE;
  canvas.height = STEEL_TEXTURE_SIZE;
  const pen = canvas.getContext('2d');
  const random = makeRandom(7);
  pen.fillStyle = '#9aa1a8';
  pen.fillRect(0, 0, STEEL_TEXTURE_SIZE, STEEL_TEXTURE_SIZE);
  for (let line = 0; line < BRUSH_LINES; line++) {
    const y = random() * STEEL_TEXTURE_SIZE;
    const length = 60 + random() * 300;
    const x = random() * STEEL_TEXTURE_SIZE;
    const light = random() > 0.5;
    pen.strokeStyle = light ? 'rgba(255,255,255,0.16)' : 'rgba(40,46,52,0.16)';
    pen.lineWidth = 0.6 + random() * 0.8;
    pen.beginPath();
    pen.moveTo(x, y);
    pen.lineTo(x + length, y);
    pen.stroke();
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(4, 4);
  texture.anisotropy = 8;
  return texture;
}

export function buildLabBench(benchTopY) {
  const bench = new Group();

  const steel = new MeshStandardMaterial({
    color: COLORS.benchSteel,
    map: drawBrushedSteel(),
    roughness: 0.42,
    metalness: 0.65,
  });
  const top = new Mesh(new BoxGeometry(BENCH_WIDTH, TOP_THICKNESS, BENCH_DEPTH), steel);
  top.position.y = -TOP_THICKNESS / 2;

  const cabinetHeight = benchTopY - TOP_THICKNESS - TOE_KICK;
  const cabinets = new Mesh(
    new BoxGeometry(BENCH_WIDTH - CABINET_INSET * 2, cabinetHeight, BENCH_DEPTH - CABINET_INSET * 2),
    solid(COLORS.benchBase, { roughness: 0.6 }),
  );
  cabinets.position.y = -TOP_THICKNESS - cabinetHeight / 2;

  const toeKick = new Mesh(
    new BoxGeometry(BENCH_WIDTH - CABINET_INSET * 4, TOE_KICK, BENCH_DEPTH - CABINET_INSET * 4),
    solid(0x3a3f44, { roughness: 0.8 }),
  );
  toeKick.position.y = -benchTopY + TOE_KICK / 2;

  bench.add(top, cabinets, toeKick);
  return bench;
}
