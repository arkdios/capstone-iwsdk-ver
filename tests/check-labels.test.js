// check-labels.test.js
// Checks the HUD text of the judge's checks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkLabel } from '../src/logic/check-labels.js';

test('a wrong pulley angle shows the case angle and the angle now', () => {
  const check = { id: 'pulley-2-angle', passed: false, actual: 135.2, limit: 2, subject: 'pulley-2', target: 120 };
  assert.equal(checkLabel(check), 'Pulley 2 at 120° (now 135°)');
});

test('a passed check shows no "now" note', () => {
  const check = { id: 'pulley-1-angle', passed: true, actual: 30, limit: 2, subject: 'pulley-1', target: 30 };
  assert.equal(checkLabel(check), 'Pulley 1 at 30°');
});

test('masses show in grams, and a spare pulley wants no mass', () => {
  const heavy = { id: 'pulley-1-mass', passed: false, actual: 0.25, limit: 0.005, subject: 'pulley-1', target: 0.2 };
  const spare = { id: 'pulley-3-mass', passed: false, actual: 0.05, limit: 0.005, subject: 'pulley-3', target: 0 };
  assert.equal(checkLabel(heavy), 'Pulley 1 carries 200 g (now 250 g)');
  assert.equal(checkLabel(spare), 'Pulley 3 carries no mass (now 50 g)');
});

test('the ring and scale checks read plainly', () => {
  assert.equal(
    checkLabel({ id: 'ring-centred', passed: false, actual: 24.6, limit: 10, subject: 'ring', target: 0 }),
    'Ring on the post, within 10 mm (now 25 mm)',
  );
  assert.equal(
    checkLabel({ id: 'scale-pulling', passed: false, actual: 0, limit: 0.1, subject: 'spring-scale', target: 0.1 }),
    'Spring scale pulling (now 0.00 N)',
  );
});
