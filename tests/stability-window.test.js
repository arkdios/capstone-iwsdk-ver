// stability-window.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { createStabilityWindow } from '../src/logic/stability-window.js';

test('a still ring over one second: window full, no spread', () => {
  const window = createStabilityWindow(1);
  for (let t = 0; t <= 1.2; t += 0.1) window.push(t, 0, -1.2, 2.77);
  const result = window.spread();
  assert.equal(result.full, true);
  assert.ok(result.ringSpreadM < 1e-12);
  assert.ok(result.forceSpreadN < 1e-12);
});

test('half a second is not a full window', () => {
  const window = createStabilityWindow(1);
  for (let t = 0; t <= 0.5; t += 0.1) window.push(t, 0, 0, 0);
  assert.equal(window.spread().full, false);
});

test('old movement drops out of the window', () => {
  const window = createStabilityWindow(1);
  window.push(0, 0.05, 0, 1); // a jump long ago
  for (let t = 1; t <= 3; t += 0.1) window.push(t, 0, 0, 2);
  const result = window.spread();
  assert.ok(result.ringSpreadM < 1e-12, `spread ${result.ringSpreadM}`);
  assert.ok(result.forceSpreadN < 1e-12);
});

test('a moving ring has a spread, and clear() empties the window', () => {
  const window = createStabilityWindow(1);
  window.push(0, 0, 0, 1);
  window.push(0.5, 0.003, 0.004, 1.2);
  assert.ok(Math.abs(window.spread().ringSpreadM - 0.005) < 1e-12);
  assert.ok(Math.abs(window.spread().forceSpreadN - 0.2) < 1e-12);
  window.clear();
  assert.equal(window.spread().full, false);
});
