// left-button.js
// Tells if the left mouse button is held down right now, and lets a part claim a fresh press.
// The rules for a fresh press are in logic/press-claim.js.
import { createPressClaim } from './logic/press-claim.js';

const press = createPressClaim();

function onPointerDown(event) {
  if (event.button === 0) press.pointerDown();
}

function onPointerUp(event) {
  if (event.button === 0) press.pointerUp();
}

// A cancelled pointer or a lost window focus also means "not held".
function onLost() {
  press.pointerUp();
}

// The `true` means capture phase: we see every event before the page's own listeners.
window.addEventListener('pointerdown', onPointerDown, true);
window.addEventListener('pointerup', onPointerUp, true);
window.addEventListener('pointercancel', onLost, true);
window.addEventListener('blur', onLost);

export function isLeftButtonDown() {
  return press.isHeld();
}

/** Call once per frame (the first system does it). */
export function advanceFrame() {
  press.nextFrame();
}

/** True when this part may be picked up by the press that is happening now. */
export function claimPress() {
  return press.claim();
}
