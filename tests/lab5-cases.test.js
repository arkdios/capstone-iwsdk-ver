// lab5-cases.test.js
// Ties Table 1 to the rest of the code: every angle must be a pulley slot,
// and every mass must be made from the 50 g, 100 g and 200 g masses.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LAB5_CASES } from '../src/logic/lab5-cases.js';
import { massCombination } from '../src/logic/mass-combo.js';
import { angleToSlot, slotToAngleDeg } from '../src/logic/slot-math.js';

test('there are four cases, with 2, 2, 2 and 3 pulleys', () => {
  assert.deepEqual(
    LAB5_CASES.map((lab5Case) => lab5Case.loads.length),
    [2, 2, 2, 3],
  );
});

test('every Table 1 angle lands exactly on a pulley slot', () => {
  for (const lab5Case of LAB5_CASES) {
    for (const load of lab5Case.loads) {
      assert.equal(slotToAngleDeg(angleToSlot(load.angleDeg)), load.angleDeg);
    }
  }
});

test('every Table 1 mass can be made from the hooked masses', () => {
  for (const lab5Case of LAB5_CASES) {
    for (const load of lab5Case.loads) {
      const grams = Math.round(load.massKg * 1000);
      assert.ok(massCombination(grams).length > 0, `case ${lab5Case.id}: ${grams} g`);
    }
  }
});
