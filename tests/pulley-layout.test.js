// pulley-layout.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { MIN_SLOT_GAP, isSlotFree, slotGap, startSlots } from '../src/logic/pulley-layout.js';
import { slotToAngleDeg } from '../src/logic/slot-math.js';

test('slot gap goes the short way round the table', () => {
  assert.equal(slotGap(0, 71), 1);
  assert.equal(slotGap(10, 20), 10);
  assert.equal(slotGap(0, 36), 36);
});

test('two pulleys cannot stand closer than the clamp width', () => {
  assert.equal(isSlotFree(10, [9]), false);
  assert.equal(isSlotFree(10, [10 + MIN_SLOT_GAP]), true);
  assert.equal(isSlotFree(10, []), true);
});

test('the start slots are not an answer of any case', () => {
  const angles = startSlots(3).map(slotToAngleDeg);
  assert.deepEqual(angles, [345, 15, 270]);
});
