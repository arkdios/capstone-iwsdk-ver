// free-part.js
// A loose part (a mass or the spring scale) that you can pick up, move in 3D, and drop.
// It cannot go through the bench or the table, and it falls when you let go.
// The part's own system (mass or scale) creates one FreePart and calls update() every frame.
// What moves it is a "drag": the mouse drag (part-drag.js) or, in VR, a hand grab (vr-grab.js).
import { resolveDrag, restingHeight, stepFall } from './logic/placement-rules.js';

const LANDED_TOLERANCE = 0.001; // metres

export class FreePart {
  /**
   * @param {object} options
   * @param {object} options.object The Object3D that moves.
   * @param {object} options.drag The mouse drag (createPartDrag), used when grab() gets no other drag.
   * @param {number} options.radius Footprint radius in metres, for collisions.
   * @param {number} options.height Height in metres, for collisions.
   * @param {number} options.bottomOffset How far the object origin is above the lowest point.
   * @param {{x: number, y: number, z: number}} options.startSpot Where Reset puts the part (origin).
   * @param {(part: FreePart) => boolean} [options.onRelease] Called when you let go. Return true if
   *   it placed the part itself (for example it snapped to a hook).
   */
  constructor({ object, drag, radius, height, bottomOffset, startSpot, onRelease }) {
    this.object = object;
    this.drag = drag;
    this.activeDrag = drag; // the drag that holds the part now
    this.radius = radius;
    this.height = height;
    this.bottomOffset = bottomOffset;
    this.startSpot = startSpot;
    this.onRelease = onRelease;
    this.state = 'resting'; // 'resting', 'held', 'falling' or 'placed' (placed by onRelease)
    this.speed = 0;
    this.object.position.set(startSpot.x, startSpot.y, startSpot.z);
  }

  // The lowest point of the part, as a spot for the collision rules.
  bottomSpot() {
    const { x, y, z } = this.object.position;
    return { x, z, bottomY: y - this.bottomOffset };
  }

  // Moves the object so its lowest point is at the given spot.
  place(spot) {
    this.object.position.set(spot.x, spot.bottomY + this.bottomOffset, spot.z);
  }

  /**
   * Call when the mouse presses the part, or a VR hand grabs it.
   * @param {object} [drag] What moves the part: { next(position, liftMode), end() }. Default: the mouse drag.
   */
  grab(drag = this.drag) {
    this.state = 'held';
    this.activeDrag = drag;
    drag.end();
  }

  /** True while this drag holds the part. */
  isHeldBy(drag) {
    return this.state === 'held' && this.activeDrag === drag;
  }

  // Puts the part back where it started.
  reset() {
    this.object.position.set(this.startSpot.x, this.startSpot.y, this.startSpot.z);
    this.state = 'resting';
    this.speed = 0;
  }

  /**
   * @param {number} deltaSeconds Time since the last frame.
   * @param {boolean} buttonDown True while the drag that holds the part is still down (mouse button or hand).
   * @param {boolean} liftMode True while Shift is held.
   */
  update(deltaSeconds, buttonDown, liftMode) {
    if (this.state === 'held') {
      if (buttonDown) this.follow(liftMode);
      else this.release();
    } else if (this.state === 'falling') {
      this.fall(deltaSeconds);
    }
  }

  // Follows the drag, without going through the bench or the table.
  follow(liftMode) {
    const target = this.activeDrag.next(this.object.position, liftMode);
    if (target === null) return;
    const wanted = { x: target.x, z: target.z, bottomY: target.y - this.bottomOffset };
    this.place(resolveDrag(this.bottomSpot(), wanted, this.radius, this.height));
  }

  release() {
    this.activeDrag.end();
    this.speed = 0;
    this.state = this.onRelease?.(this) ? 'placed' : 'falling';
  }

  // One frame of falling toward the surface under the part.
  fall(deltaSeconds) {
    const spot = this.bottomSpot();
    const rest = restingHeight(spot.x, spot.z, spot.bottomY);
    if (spot.bottomY - rest <= LANDED_TOLERANCE) {
      this.state = 'resting';
      return;
    }
    const step = stepFall(spot.bottomY, this.speed, Math.min(deltaSeconds, 1 / 20), rest);
    this.speed = step.speed;
    this.place({ x: spot.x, z: spot.z, bottomY: step.bottomY });
    if (step.landed) this.state = 'resting';
  }
}

