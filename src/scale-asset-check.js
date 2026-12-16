// scale-asset-check.js
// This file is a test. It puts the spring scale on the bench and adds a slider that moves
// the tab from 0 N to 6 N, so we can read the scale at the default zoom.
import { buildSpringScale, setSpringScaleReading } from './lab-assets/spring-scale-asset.js';
import { SCALE_MAX_N } from './logic/scale-math.js';
import { createOverlay } from './page-overlay.js';
import { BENCH_TOP_Y, TABLE_X, TABLE_Z } from './table-constants.js';

// The scale lies on the bench, front right, with its hook pointing at the table.
const SCALE_X = TABLE_X + 0.45;
const SCALE_Z = TABLE_Z + 0.75;

// Adds the scale to the world and a slider that drives it.
export function setupScaleCheck(world) {
  const scale = buildSpringScale();
  scale.position.set(SCALE_X, BENCH_TOP_Y, SCALE_Z);
  world.createTransformEntity(scale);

  const panel = createOverlay('left:12px;bottom:12px');
  const label = document.createElement('div');
  const slider = document.createElement('input');
  slider.type = 'range';
  slider.min = '0';
  slider.max = String(SCALE_MAX_N);
  slider.step = '0.1';
  slider.value = '0';

  function showForce() {
    const force = Number(slider.value);
    setSpringScaleReading(scale, force);
    label.textContent = `Test force: ${force.toFixed(1)} N`;
  }
  slider.addEventListener('input', showForce);
  panel.append(label, slider);
  showForce();
}
