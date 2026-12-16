// part-drag.js
// Turns the mouse position into a 3D target for a part that is being dragged.
// Without Shift the part slides on a flat plane at its own height.
// With Shift held the part moves up and down on a wall that faces the camera.
import { Plane, Raycaster, Vector2, Vector3 } from '@iwsdk/core';

/**
 * @param {HTMLElement} container The page element that holds the canvas.
 * @param {object} camera The camera to shoot the line from.
 */
export function createPartDrag(container, camera) {
  const raycaster = new Raycaster();
  const mouse = new Vector2(); // mouse position in the range -1 to 1
  const hit = new Vector3(); // reused every call, so do not keep it
  const flatPlane = new Plane(new Vector3(0, 1, 0), 0);
  const wallPlane = new Plane();
  const wallNormal = new Vector3();
  const grabPoint = new Vector3();
  const offset = new Vector3(); // from the mouse hit to the part origin, taken when a mode starts
  let lifting = null; // null = no drag yet, false = sliding, true = lifting

  function onMove(event) {
    const rect = container.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }
  container.addEventListener('pointermove', onMove);

  // Finds where the mouse line meets a plane. Returns null when it misses.
  function intersect(plane) {
    raycaster.setFromCamera(mouse, camera);
    return raycaster.ray.intersectPlane(plane, hit) ? hit : null;
  }

  // Starts a mode (sliding or lifting) at the part's current position. Returns false on a miss.
  function startMode(position, wantLift) {
    lifting = wantLift;
    if (wantLift) {
      // The wall faces the camera but stays upright: only the flat direction counts.
      camera.getWorldDirection(wallNormal);
      wallNormal.y = 0;
      if (wallNormal.lengthSq() < 1e-6) wallNormal.set(0, 0, -1);
      wallNormal.normalize().negate();
      grabPoint.copy(position);
      wallPlane.setFromNormalAndCoplanarPoint(wallNormal, grabPoint);
    } else {
      flatPlane.constant = -position.y;
    }
    const point = intersect(wantLift ? wallPlane : flatPlane);
    if (point === null) return false;
    offset.copy(position).sub(point);
    return true;
  }

  return {
    /**
     * @param {{x: number, y: number, z: number}} position The part origin now.
     * @param {boolean} wantLift True while Shift is held.
     * @returns {{x: number, y: number, z: number} | null} Where the part should go, or null on a miss.
     */
    next(position, wantLift) {
      if (lifting !== wantLift && !startMode(position, wantLift)) return null;
      const point = intersect(wantLift ? wallPlane : flatPlane);
      if (point === null) return null;
      return wantLift
        ? { x: position.x, y: point.y + offset.y, z: position.z }
        : { x: point.x + offset.x, y: position.y, z: point.z + offset.z };
    },
    // Call when the part is let go or picked up again.
    end() {
      lifting = null;
    },
    destroy() {
      container.removeEventListener('pointermove', onMove);
    },
  };
}
