// scale-asset-check.js
// This file is a test. It adds a slider that moves the spring scale tab from 0 N to 6 N,
// so we can read the scale at the default zoom. The scale itself is built and moved
// by scale-drag-system.js.
import { setSpringScaleReading } from './lab-assets/spring-scale-asset.js';
import { SCALE_MAX_N } from './logic/scale-math.js';
import { createOverlay } from './page-overlay.js';
import { testState } from './gate0-state.js';

// Adds the slider. Call it after the scale drag system is registered.
export function setupScaleCheck() {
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
    if (testState.scale !== null) setSpringScaleReading(testState.scale, force);
    label.textContent = `Test force: ${force.toFixed(1)} N`;
  }
  slider.addEventListener('input', showForce);
  panel.append(label, slider);
  showForce();
}
