// table-pointer.js
// Finds where the mouse points on a flat, level plane (for example the table top)
import { Plane, Raycaster, Vector2, Vector3 } from '@iwsdk/core';
import { TABLE_Y } from './table-constants.js';

/**
 * @param {HTMLElement} container The page element that holds the canvas.
 * @param {object} camera The camera to shoot the line from.
 * @param {number} planeY Height of the plane, in metres.
 */
export function createTablePointer(container, camera, planeY = TABLE_Y) {
  const raycaster = new Raycaster();
  const mouse = new Vector2(); // mouse position in the range -1 to 1
  const hit = new Vector3(); // reused every call, so do not keep it
  // Plane equation: y - planeY = 0
  const plane = new Plane(new Vector3(0, 1, 0), -planeY);

  function onMove(event) {
    const rect = container.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }
  container.addEventListener('pointermove', onMove);

  return {
    // Returns the hit point, or null when the mouse line misses the plane.
    read() {
      raycaster.setFromCamera(mouse, camera);
      return raycaster.ray.intersectPlane(plane, hit) ? hit : null;
    },
    // Removes the mouse listener.
    destroy() {
      container.removeEventListener('pointermove', onMove);
    },
  };
}