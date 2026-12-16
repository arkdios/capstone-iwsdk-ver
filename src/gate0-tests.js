// gate0-tests.js
// Switches on every test in the first sprint.
import { setupCameraOrbit } from './camera-orbit.js';
import { DragTestSystem } from './drag-test-system.js';
import { buildLabBench } from './lab-assets/lab-bench-asset.js';
import { BENCH_TOP_Y, TABLE_X, TABLE_Y, TABLE_Z } from './table-constants.js';
import { PulleySlotTestSystem } from './pulley-slot-test-system.js';
import { setupScaleCheck } from './scale-asset-check.js';
import { MassSnapTestSystem } from './mass-snap-test-system.js';
import { setupHudTest } from './question-hud-check.js';
// add more imports below this line

// The bench under the force table. It does nothing. It only has to be there and look right.
function addLabBench(world) {
  const bench = buildLabBench(BENCH_TOP_Y);
  bench.position.set(TABLE_X, BENCH_TOP_Y, TABLE_Z);
  world.createTransformEntity(bench);
}

export function registerGate0Tests(world) {
  const container = document.getElementById('scene-container');
  addLabBench(world);
  world.registerSystem(DragTestSystem);
  setupCameraOrbit(world, container, { x: TABLE_X, y: TABLE_Y, z: TABLE_Z });
  world.registerSystem(PulleySlotTestSystem);
  setupScaleCheck(world);
  world.registerSystem(MassSnapTestSystem);
  setupHudTest('http://localhost:8001/ask');
  // add more tests below this line
}
