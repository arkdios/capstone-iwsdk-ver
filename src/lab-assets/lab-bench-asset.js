// lab-bench-asset.js
// The lab bench the force table stands on
import { BoxGeometry, Group, Mesh } from '@iwsdk/core';
import { COLORS, solid } from './lab-palette.js';

const BENCH_WIDTH = 2.4; // left to right
const BENCH_DEPTH = 1.9; // front to back
const TOP_THICKNESS = 0.05;
const CABINET_INSET = 0.05; // the cabinets sit a little inside the bench top edge
const TOE_KICK = 0.1; // the dark strip at the bottom of the cabinets

export function buildLabBench(benchTopY) {
  const bench = new Group();

  const top = new Mesh(
    new BoxGeometry(BENCH_WIDTH, TOP_THICKNESS, BENCH_DEPTH),
    solid(COLORS.benchTop, { roughness: 0.3 }),
  );
  top.position.y = -TOP_THICKNESS / 2;

  const cabinetHeight = benchTopY - TOP_THICKNESS - TOE_KICK;
  const cabinets = new Mesh(
    new BoxGeometry(BENCH_WIDTH - CABINET_INSET * 2, cabinetHeight, BENCH_DEPTH - CABINET_INSET * 2),
    solid(COLORS.benchBase, { roughness: 0.6 }),
  );
  cabinets.position.y = -TOP_THICKNESS - cabinetHeight / 2;

  const toeKick = new Mesh(
    new BoxGeometry(BENCH_WIDTH - CABINET_INSET * 4, TOE_KICK, BENCH_DEPTH - CABINET_INSET * 4),
    solid(0x2a2d30, { roughness: 0.8 }),
  );
  toeKick.position.y = -benchTopY + TOE_KICK / 2;

  bench.add(top, cabinets, toeKick);
  return bench;
}
