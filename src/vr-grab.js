// vr-grab.js
// Lets a VR user grab a lab part with a controller or a tracked hand, through IWSDK's own grab
// components. The hand never moves the part directly. It moves an invisible box (a "proxy") around the
// part, and the part's system moves the part toward it with the same rules as the mouse: rim slots,
// string limits, no sinking into the bench. When the hand lets go, the proxy jumps back onto the part.
// Each part has two proxies:
// - near: put the hand on the part and squeeze the grip button, or pinch (OneHandGrabbable)
// - ray: point at the part and hold the trigger, or pinch from afar (DistanceGrabbable)
// Outside VR the proxies have no grab component and take no pointer events, so the mouse never meets them.
import {
  Box3,
  BoxGeometry,
  DistanceGrabbable,
  GrabSystem,
  Grabbed,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MovementMode,
  OneHandGrabbable,
  Vector3,
  VisibilityState,
} from '@iwsdk/core';
import { nextGrab } from './logic/grab-state.js';

const NEAR_MARGIN = 0.01; // the near proxy reaches this far past the part on every side, in metres
const RAY_MARGIN = 0.02; // a little more for the ray, so a part is easy to point at
const HAPTIC_STRENGTH = 0.4; // 0 to 1
const HAPTIC_MS = 30;

// Draws nothing and hides nothing.
const proxyMaterial = new MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });

/**
 * The box around every mesh of an object, in the object's own space (so it turns with the object).
 * @param {object} object An Object3D.
 * @returns {Box3}
 */
export function localBounds(object) {
  object.updateWorldMatrix(true, true);
  const toLocal = new Matrix4().copy(object.matrixWorld).invert();
  const meshToLocal = new Matrix4();
  const box = new Box3();
  object.traverse((child) => {
    if (!child.isMesh) return;
    if (child.geometry.boundingBox === null) child.geometry.computeBoundingBox();
    meshToLocal.multiplyMatrices(toLocal, child.matrixWorld);
    box.union(child.geometry.boundingBox.clone().applyMatrix4(meshToLocal));
  });
  return box;
}

export class PartGrab {
  /**
   * @param {object} world The IWSDK world.
   * @param {object} object The part. Its meshes set the size of the proxies. The part and the proxies
   *   must have the same parent (both made with world.createTransformEntity).
   */
  constructor(world, object) {
    this.world = world;
    this.object = object;
    const bounds = localBounds(object);
    this.localCenter = bounds.getCenter(new Vector3());
    const size = bounds.getSize(new Vector3());
    this.near = this.createProxy(size, NEAR_MARGIN);
    this.ray = this.createProxy(size, RAY_MARGIN);
    this.active = null; // 'near', 'ray' or null
    this.allowed = true; // false for a pulley the case does not use
    this.inVR = false;
    this.offset = new Vector3(); // from the parked proxy centre to the part origin
    this.target = new Vector3();
    this.center = new Vector3();
    // What a FreePart calls while this grab holds it (the same shape as the mouse drag).
    this.drag = { next: () => this.targetPosition(), end() {} };
    this.park();
    world.visibilityState.subscribe((state) => {
      this.inVR = state !== VisibilityState.NonImmersive;
      this.refresh();
    });
  }

  createProxy(size, margin) {
    const mesh = new Mesh(new BoxGeometry(size.x + 2 * margin, size.y + 2 * margin, size.z + 2 * margin), proxyMaterial);
    mesh.pointerEvents = 'none';
    const entity = this.world.createTransformEntity(mesh);
    return { mesh, entity };
  }

  /** A pulley the case does not use cannot be grabbed. */
  setAllowed(allowed) {
    this.allowed = allowed;
    this.refresh();
  }

  // Adds the grab components in VR, and takes them off (letting go first) everywhere else.
  refresh() {
    const on = this.inVR && this.allowed;
    this.toggle(this.near, OneHandGrabbable, on, { rotate: false, translate: true });
    this.toggle(this.ray, DistanceGrabbable, on, {
      rotate: false,
      scale: false,
      translate: true,
      movementMode: MovementMode.MoveFromTarget, // the part rides on the ray, like on the mouse
    });
  }

  toggle(proxy, component, on, options) {
    const has = proxy.entity.hasComponent(component);
    if (on && !has) proxy.entity.addComponent(component, options);
    if (!on && has) {
      this.world.getSystem(GrabSystem)?.forceRelease(proxy.entity);
      proxy.entity.removeComponent(component);
    }
    proxy.mesh.pointerEvents = on ? 'auto' : 'none';
  }

  /**
   * Call once per frame, before moving the part.
   * @returns {'start' | 'end' | null} Whether a grab started or ended this frame.
   */
  poll() {
    const { active, event } = nextGrab(
      this.active,
      this.near.entity.hasComponent(Grabbed),
      this.ray.entity.hasComponent(Grabbed),
    );
    this.active = active;
    if (active !== null) {
      // A second hand on the other proxy is let go at once, so it cannot take over from an old spot.
      const other = active === 'near' ? this.ray : this.near;
      if (other.entity.hasComponent(Grabbed)) this.world.getSystem(GrabSystem)?.forceRelease(other.entity);
    }
    if (event === 'start') this.pulse();
    return event;
  }

  isHeld() {
    return this.active !== null;
  }

  /** Where the hand wants the part origin: the held proxy, moved back by the parking offset. */
  targetPosition() {
    const proxy = this.active === 'ray' ? this.ray : this.near;
    return this.target.copy(proxy.mesh.position).add(this.offset);
  }

  /** Puts both proxies around the part again. Call after the part moved, while nothing holds it. */
  park() {
    this.object.updateMatrix();
    this.center.copy(this.localCenter).applyMatrix4(this.object.matrix);
    for (const proxy of [this.near, this.ray]) {
      proxy.mesh.position.copy(this.center);
      proxy.mesh.quaternion.copy(this.object.quaternion);
    }
    this.offset.copy(this.object.position).sub(this.center);
  }

  // A short buzz in the hand that grabbed, so the user feels the grab.
  pulse() {
    const proxy = this.active === 'ray' ? this.ray : this.near;
    const hand = this.world.getSystem(GrabSystem)?.getHolderHand(proxy.entity);
    const actuator = hand ? this.world.input?.xr?.gamepads?.[hand]?.gamepad?.hapticActuators?.[0] : undefined;
    try {
      actuator?.pulse?.(HAPTIC_STRENGTH, HAPTIC_MS);
    } catch {
      // no haptics on this device
    }
  }
}
