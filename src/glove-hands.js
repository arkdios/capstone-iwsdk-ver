// glove-hands.js
// In a headset, shows human hands in blue gloves
import { AnimatedControllerHand, AnimatedHand, Color, MeshStandardMaterial } from '@iwsdk/core';

const GLOVE_BLUE = 0x2f86e0;

// One shared glove material: a little shiny, like thin plastic.
const gloveMaterial = new MeshStandardMaterial({
  color: new Color(GLOVE_BLUE),
  roughness: 0.35,
  metalness: 0.05,
});

// The hand models hold two skinned meshes: the hand itself, and a clone that draws the outline.
// We give the first the glove material and hide the outline.
function dressInGlove(model) {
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
class GloveControllerHand extends AnimatedControllerHand {
  constructor(model, scene, camera, layout) {
    super(model, scene, camera, layout);
    dressInGlove(model);
  }
}

// A tracked hand, in a glove. The tracked hand builds its meshes in init().
class GloveTrackedHand extends AnimatedHand {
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
