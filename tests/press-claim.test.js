// press-claim.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { FRESH_FRAMES, createPressClaim } from '../src/logic/press-claim.js';

test('a fresh press can be claimed once', () => {
  const press = createPressClaim();
  press.pointerDown();
  assert.equal(press.claim(), true);
  assert.equal(press.claim(), false); // another part cannot take the same press
});

test('dragging onto a part after the press began cannot pick it up', () => {
  const press = createPressClaim();
  press.pointerDown();
  for (let i = 0; i <= FRESH_FRAMES; i++) press.nextFrame();
  assert.equal(press.claim(), false);
});

test('a press is fresh for a few frames, so a slow frame rate still works', () => {
  const press = createPressClaim();
  press.pointerDown();
  press.nextFrame();
  press.nextFrame();
  assert.equal(press.claim(), true);
});

test('no press, no claim; every new press can be claimed again', () => {
  const press = createPressClaim();
  assert.equal(press.claim(), false);
  press.pointerDown();
  assert.equal(press.claim(), true);
  press.pointerUp();
  assert.equal(press.claim(), false);
  press.pointerDown();
  assert.equal(press.claim(), true);
});
