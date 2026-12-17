// glove-hands.test.js
// Rebuilds the crash from the browser log with a fake hand model, then checks the fix.
// The visual adapter of IWSDK 1.2.0 calls: new Visual(scene, camera, gltfScene, layout).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AnimatedControllerHand,
  Bone,
  BufferAttribute,
  BufferGeometry,
  Group,
  PerspectiveCamera,
  Scene,
  Skeleton,
  SkinnedMesh,
  MeshBasicMaterial,
} from '@iwsdk/core';
import { GloveControllerHand, GloveTrackedHand } from '../src/glove-hands.js';

// A hand model with every joint the stock class looks for, and one skinned mesh.
function makeFakeHandModel() {
  const root = new Group();
  const bones = Object.keys(AnimatedControllerHand.defaultPose).map((name) => {
    const bone = new Bone();
    bone.name = name;
    return bone;
  });
  const holder = new Group();
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), 3));
  geometry.setAttribute('skinIndex', new BufferAttribute(new Uint16Array([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), 4));
  geometry.setAttribute('skinWeight', new BufferAttribute(new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]), 4));
  const mesh = new SkinnedMesh(geometry, new MeshBasicMaterial());
  holder.add(mesh, ...bones);
  root.add(holder);
  mesh.bind(new Skeleton(bones));
  return root;
}

const layout = {};
const skinnedMeshesOf = (model) => {
  const found = [];
  model.traverse((part) => part.isSkinnedMesh && found.push(part));
  return found;
};

test('the stock controller hand crashes when called in the adapter order (the bug we work around)', () => {
  assert.throws(
    () => new AnimatedControllerHand(new Scene(), new PerspectiveCamera(), makeFakeHandModel(), layout),
    /frustumCulled/,
  );
});

test('the glove controller hand builds when called in the adapter order', () => {
  const visual = new GloveControllerHand(new Scene(), new PerspectiveCamera(), makeFakeHandModel(), layout);
  const meshes = skinnedMeshesOf(visual.model);
  assert.equal(meshes.length, 2); // the hand and its outline copy
  assert.equal(meshes[0].material.isMeshStandardMaterial, true);
  assert.equal(meshes[1].visible, false);
});

test('the glove tracked hand builds and hides the outline', () => {
  const visual = new GloveTrackedHand(new Scene(), new PerspectiveCamera(), makeFakeHandModel(), layout);
  visual.init();
  const meshes = skinnedMeshesOf(visual.model);
  assert.equal(meshes.length, 2);
  assert.equal(meshes[0].material.isMeshStandardMaterial, true);
  assert.equal(meshes[1].visible, false);
});

test('each visual works on its own copy of the loaded model', () => {
  const loaded = makeFakeHandModel();
  const first = new GloveControllerHand(new Scene(), new PerspectiveCamera(), loaded, layout);
  const second = new GloveTrackedHand(new Scene(), new PerspectiveCamera(), loaded, layout);
  assert.notEqual(first.model, loaded);
  assert.notEqual(second.model, loaded);
  assert.notEqual(first.model, second.model);
  assert.equal(skinnedMeshesOf(loaded).length, 1); // the loaded model was not touched
});

test('the glove classes have their own cache keys', () => {
  assert.notEqual(GloveControllerHand.assetKeyPrefix, AnimatedControllerHand.assetKeyPrefix);
  assert.notEqual(GloveControllerHand.assetKeyPrefix, GloveTrackedHand.assetKeyPrefix);
});
