// lab-setup.js
// Builds the lab: the room, the bench, the force table, the parts, the page HUD and the VR panel.
// The order of the systems matters. They run in this order every frame:
// pulleys, scale, masses, ring (the balance), strings (draws everything), then the lab monitor
// (reads the final positions and runs the judge).
import { EnvironmentType, LocomotionEnvironment } from '@iwsdk/core';
import { STORAGE_KEY, resolveBackend } from './assistant/backend-url.js';
import { setupCameraOrbit } from './camera-orbit.js';
import { GuideWallSystem } from './guide-wall-system.js';
import { applyBlueGloves } from './glove-hands.js';
import { buildLabBench } from './lab-assets/lab-bench-asset.js';
import { buildRoom } from './lab-assets/room-asset.js';
import { setupHelpPanel } from './help-panel.js';
import { setupLabHud } from './lab-hud.js';
import { LabMonitorSystem } from './lab-monitor-system.js';
import { labState } from './lab-state.js';
import { MassSystem } from './mass-system.js';
import { PulleySystem } from './pulley-system.js';
import { RingSystem } from './ring-system.js';
import { RoomBoundsSystem } from './room-bounds-system.js';
import { ScaleSystem } from './scale-system.js';
import { StringSystem } from './string-system.js';
import { setupVrLabPanel } from './vr-lab-panel.js';
import { BENCH_TOP_Y, TABLE_X, TABLE_Y, TABLE_Z } from './table-constants.js';

// The room. The floor takes the locomotion component, so a VR user can walk or teleport on it.
// The walls take it too, so the thumbstick slide stops at them (RoomBoundsSystem does the rest).
function addRoom(world) {
  const { room, floor, walls } = buildRoom();
  world.createTransformEntity(room);
  for (const surface of [floor, walls]) {
    world.createTransformEntity(surface).addComponent(LocomotionEnvironment, { type: EnvironmentType.STATIC });
  }
}

// Where John's backend is (see assistant/backend-url.js). A ?backend= address is remembered.
function chooseBackend() {
  let saved = null;
  try {
    saved = localStorage.getItem(STORAGE_KEY);
  } catch {
    // storage blocked: use the default
  }
  const backend = resolveBackend({ hostname: location.hostname, search: location.search, saved });
  if (backend.fromQuery) {
    try {
      localStorage.setItem(STORAGE_KEY, backend.base);
    } catch {
      // storage blocked: it only lasts for this visit
    }
  }
  return backend;
}

// The bench under the force table. It does nothing. It only has to be there and look right.
function addLabBench(world) {
  const bench = buildLabBench(BENCH_TOP_Y);
  bench.position.set(TABLE_X, BENCH_TOP_Y, TABLE_Z);
  world.createTransformEntity(bench);
}

export function setupLab(world) {
  const container = document.getElementById('scene-container');
  addRoom(world);
  addLabBench(world);
  world.registerSystem(PulleySystem);
  world.registerSystem(ScaleSystem);
  world.registerSystem(MassSystem);
  world.registerSystem(RingSystem);
  world.registerSystem(StringSystem); // draws the final positions
  world.registerSystem(LabMonitorSystem); // after the parts move: runs the judge on where they ended up
  world.registerSystem(GuideWallSystem);
  world.registerSystem(RoomBoundsSystem); // VR only: keeps the head inside the walls
  setupCameraOrbit(world, container, { x: TABLE_X, y: TABLE_Y, z: TABLE_Z });
  const help = setupHelpPanel(chooseBackend());
  setupLabHud(world, help);
  const vrPanel = setupVrLabPanel(world, help); // the same controls inside VR
  applyBlueGloves(world);
  // For checks in the browser console: window.__lab.pulleys, .masses, .scaleState, .ringOffsetM, .camera
  labState.camera = world.camera; // lets a browser check project parts to screen positions
  labState.guide = world.getSystem(GuideWallSystem); // lets a browser check find the guide buttons
  labState.vrPanel = vrPanel; // and the VR panel buttons
  window.__lab = labState;
}
