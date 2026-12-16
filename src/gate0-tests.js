// gate0-tests.js
// Switches on every tests in the first sprint
import { setupCameraOrbit } from './camera-orbit.js';
import { DragTestSystem } from './drag-test-system.js';
import { TABLE_X, TABLE_Y, TABLE_Z } from './table-constants.js';
import { PulleySlotTestSystem } from './pulley-slot-test-system.js';
import { setupScaleDialTest } from './scale-dial-check.js';
import { MassSnapTestSystem } from './mass-snap-test-system.js';
import { setupHudTest } from './question-hud-check.js';
// add more imports below this line

export function registerGate0Tests(world) {
  const container = document.getElementById('scene-container');
  world.registerSystem(DragTestSystem);
  setupCameraOrbit(world, container, { x: TABLE_X, y: TABLE_Y, z: TABLE_Z });
  world.registerSystem(PulleySlotTestSystem);
  setupScaleDialTest(world);
  world.registerSystem(MassSnapTestSystem);
  setupHudTest('http://localhost:8001/ask');
  // add more tests below this line
}