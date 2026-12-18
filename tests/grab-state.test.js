// grab-state.test.js
// Checks which of a part's two VR grab proxies holds it: the first one grabbed wins.
import test from 'node:test';
import assert from 'node:assert/strict';
import { nextGrab } from '../src/logic/grab-state.js';

test('nothing held, nothing happens', () => {
  assert.deepEqual(nextGrab(null, false, false), { active: null, event: null });
});

test('a near grab or a ray grab starts a hold', () => {
  assert.deepEqual(nextGrab(null, true, false), { active: 'near', event: 'start' });
  assert.deepEqual(nextGrab(null, false, true), { active: 'ray', event: 'start' });
});

test('the hand already holding the part keeps it when the other proxy is grabbed too', () => {
  assert.deepEqual(nextGrab('near', true, true), { active: 'near', event: null });
  assert.deepEqual(nextGrab('ray', true, true), { active: 'ray', event: null });
});

test('letting go of the holding proxy ends the hold, even if the other one is still grabbed', () => {
  assert.deepEqual(nextGrab('near', false, false), { active: null, event: 'end' });
  assert.deepEqual(nextGrab('near', false, true), { active: null, event: 'end' });
  // The next frame the ray grab can start a new hold.
  assert.deepEqual(nextGrab(null, false, true), { active: 'ray', event: 'start' });
});
