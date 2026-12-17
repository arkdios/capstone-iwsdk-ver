// glove-hands.js
// In a headset, shows human hands in blue gloves instead of the plain controllers
import { AnimatedControllerHand, AnimatedHand, Color, MeshStandardMaterial } from '@iwsdk/core';
import { clone as cloneSkinnedModel } from 'three/examples/jsm/utils/SkeletonUtils.js';

const GLOVE_BLUE = 0x2f86e0;

// One shared glove material: a little shiny, like thin plastic.
const gloveMaterial = new MeshStandardMaterial({
  color: new Color(GLOVE_BLUE),
  roughness: 0.35,
  metalness: 0.05,
});

/**
 * The hand models hold two skinned meshes: the hand itself, and a copy that draws the outline.
 * We give the first the glove material and hide the outline.
 * @param {object} model The hand model (a Group).
 */
export function dressInGlove(model) {
  const meshes = [];
  model.traverse((part) => {
    if (part.isSkinnedMesh) meshes.push(part);
  });
  meshes.forEach((mesh, index) => {
    if (index === 0) mesh.material = gloveMaterial;
    else mesh.visible = false;
  });
}

// A hand that follows a controller, in a glove.
export class GloveControllerHand extends AnimatedControllerHand {
  static assetKeyPrefix = 'glove-controller-hand-'; // our own cache key, apart from the stock hand

  // The adapter's argument order: scene, camera, gltfScene, layout.
  constructor(scene, camera, gltfScene, layout) {
    super(cloneSkinnedModel(gltfScene), scene, camera, layout); // the parent wants model first
    dressInGlove(this.model);
  }
}

// A tracked hand, in a glove. The tracked hand builds its meshes in init().
export class GloveTrackedHand extends AnimatedHand {
  static assetKeyPrefix = 'glove-tracked-hand-';

  constructor(scene, camera, gltfScene, layout) {
    super(scene, camera, cloneSkinnedModel(gltfScene), layout);
  }

  init() {
    super.init();
    dressInGlove(this.model);
  }
}

/**
 * Swaps every controller and hand visual for the blue glove. Safe to call before a session starts.
 * @param {object} world The IWSDK world.
 * @returns {boolean} True when the visuals were swapped.
 */
export function applyBlueGloves(world) {
  const adapters = world.input?.xr?.visualAdapters;
  if (!adapters) {
    console.warn('glove-hands: no XR visual adapters found, the gloves were not applied');
    return false;
  }
  for (const side of ['left', 'right']) {
    adapters.controller[side].updateVisualImplementation(GloveControllerHand);
    adapters.hand[side].updateVisualImplementation(GloveTrackedHand);
  }
  return true;
}
