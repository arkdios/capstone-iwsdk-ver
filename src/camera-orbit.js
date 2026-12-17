// camera-orbit.js
// Turn and zoom the camera around a target point and control using on-screen buttons, arrow keys, and the mouse wheel
import { Vector3 } from '@iwsdk/core';
import { createButton, createOverlay } from './page-overlay.js';

const TURN_STEP = 0.15; // radians per press
const ZOOM_STEP = 0.15; // metres per press
const MIN_DISTANCE = 0.6;
const MAX_DISTANCE = 2.2; // keeps the camera inside the room
const MIN_PITCH = 0.15; // lowest view, radians above the table
const MAX_PITCH = 1.4; // highest view, almost straight down

function clamp(value, low, high) {
  return Math.min(Math.max(value, low), high);
}

/**
 * @param {object} world The IWSDK world.
 * @param {HTMLElement} container The page element that holds the canvas.
 * @param {{x: number, y: number, z: number}} target The point to look at.
 * @returns {() => void} A function that removes everything this set up.
 */
export function setupCameraOrbit(world, container, target) {
  const camera = world.camera;
  const spot = new Vector3();
  let yaw = 0; // turn around the target
  let pitch = 0.42; // height angle above the table
  let distance = 1.9; // metres from the target

  function applyView() {
    const flat = distance * Math.cos(pitch);
    spot.set(
      target.x + flat * Math.sin(yaw),
      target.y + distance * Math.sin(pitch),
      target.z + flat * Math.cos(yaw),
    );
    // The camera may sit inside a parent object. Convert the world spot to the camera's own space.
    if (camera.parent) {
      camera.parent.updateWorldMatrix(true, false);
      camera.parent.worldToLocal(spot);
    }
    camera.position.copy(spot);
    camera.lookAt(target.x, target.y, target.z);
  }

  function turn(deltaYaw, deltaPitch) {
    yaw += deltaYaw;
    pitch = clamp(pitch + deltaPitch, MIN_PITCH, MAX_PITCH);
    applyView();
  }

  function zoom(deltaDistance) {
    distance = clamp(distance + deltaDistance, MIN_DISTANCE, MAX_DISTANCE);
    applyView();
  }

  const KEY_ACTIONS = {
    ArrowLeft: () => turn(-TURN_STEP, 0),
    ArrowRight: () => turn(TURN_STEP, 0),
    ArrowUp: () => turn(0, TURN_STEP),
    ArrowDown: () => turn(0, -TURN_STEP),
  };

  function onKeyDown(event) {
    // Let the slider keep its own arrow keys.
    if (event.target.tagName === 'INPUT') return;
    const action = KEY_ACTIONS[event.key];
    if (action) {
      event.preventDefault();
      action();
    }
  }

  function onWheel(event) {
    event.preventDefault();
    zoom(event.deltaY > 0 ? ZOOM_STEP : -ZOOM_STEP);
  }

  function onContextMenu(event) {
    event.preventDefault();
  }

  const bar = createOverlay('right:12px;top:12px');
  bar.append(
    createButton('◀', () => turn(-TURN_STEP, 0)),
    createButton('▶', () => turn(TURN_STEP, 0)),
    createButton('▲', () => turn(0, TURN_STEP)),
    createButton('▼', () => turn(0, -TURN_STEP)),
    createButton('+', () => zoom(-ZOOM_STEP)),
    createButton('−', () => zoom(ZOOM_STEP)),
  );

  window.addEventListener('keydown', onKeyDown);
  container.addEventListener('wheel', onWheel, { passive: false });
  container.addEventListener('contextmenu', onContextMenu);
  applyView();

  return function removeOrbit() {
    window.removeEventListener('keydown', onKeyDown);
    container.removeEventListener('wheel', onWheel);
    container.removeEventListener('contextmenu', onContextMenu);
    bar.remove();
  };
}