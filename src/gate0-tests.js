// gate0-tests.js
// Switches on every test in the first sprint.
import { setupCameraOrbit } from './camera-orbit.js';
import { DragTestSystem } from './drag-test-system.js';
import { applyBlueGloves } from './glove-hands.js';
import { buildLabBench } from './lab-assets/lab-bench-asset.js';
import { MassSnapTestSystem } from './mass-snap-test-system.js';
import { createButton, createOverlay } from './page-overlay.js';
import { PulleySlotTestSystem } from './pulley-slot-test-system.js';
import { setupHudTest } from './question-hud-check.js';
import { setupScaleCheck } from './scale-asset-check.js';
import { ScaleDragSystem } from './scale-drag-system.js';
import { StringTestSystem } from './string-test-system.js';
import { BENCH_TOP_Y, TABLE_X, TABLE_Y, TABLE_Z } from './table-constants.js';
import { testState } from './gate0-state.js';
// add more imports below this line

// The bench under the force table. It does nothing. It only has to be there and look right.
function addLabBench(world) {
  const bench = buildLabBench(BENCH_TOP_Y);
  bench.position.set(TABLE_X, BENCH_TOP_Y, TABLE_Z);
  world.createTransformEntity(bench);
}

// A button that puts the loose parts back at their start spots.
function addResetButton() {
  const panel = createOverlay('right:12px;top:80px');
  panel.append(
    createButton('Reset parts', () => testState.resetCallbacks.forEach((reset) => reset())),
  );
}

export function registerGate0Tests(world) {
  const container = document.getElementById('scene-container');
  addLabBench(world);
  world.registerSystem(DragTestSystem);
  setupCameraOrbit(world, container, { x: TABLE_X, y: TABLE_Y, z: TABLE_Z });
  world.registerSystem(PulleySlotTestSystem);
  world.registerSystem(ScaleDragSystem);
  setupScaleCheck();
  world.registerSystem(MassSnapTestSystem);
  world.registerSystem(StringTestSystem); // last, so it reads the final part positions
  addResetButton();
  applyBlueGloves(world);
  setupHudTest('http://localhost:8001/ask');
  // add more tests below this line
}
