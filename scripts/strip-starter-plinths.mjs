// strip-starter-plinths.mjs
// Removes the three starter plinths from the scene file
import fs from 'node:fs';

const SCENE_PATH = 'public/scenes/main.iwsdk.scene.json';
const REMOVE_NAMES = new Set(['Grab Plinth', 'Select Plinth', 'Spin Plinth']);

const scene = JSON.parse(fs.readFileSync(SCENE_PATH, 'utf8'));
const removedNames = scene.nodes.filter((node) => REMOVE_NAMES.has(node.name)).map((node) => node.name);

if (removedNames.length === 0) {
  console.log('Nothing to remove. The plinths are already gone.');
  process.exit(0);
}

scene.nodes = scene.nodes.filter((node) => !REMOVE_NAMES.has(node.name));
fs.writeFileSync(SCENE_PATH, `${JSON.stringify(scene, null, 2)}\n`);
console.log(`Removed ${removedNames.length} nodes: ${removedNames.join(', ')}`);
console.log(`Nodes left in the scene: ${scene.nodes.length}`);