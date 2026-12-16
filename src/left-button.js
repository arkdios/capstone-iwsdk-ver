// left-button.js
// Tells if the left mouse button is held down right now
let isHeld = false;

function onPointerDown(event) {
  if (event.button === 0) isHeld = true;
}

function onPointerUp(event) {
  if (event.button === 0) isHeld = false;
}

// A cancelled pointer or a lost window focus also means "not held".
function onLost() {
  isHeld = false;
}

// The `true` means capture phase: we see every event before the page's own listeners.
window.addEventListener('pointerdown', onPointerDown, true);
window.addEventListener('pointerup', onPointerUp, true);
window.addEventListener('pointercancel', onLost, true);
window.addEventListener('blur', onLost);

export function isLeftButtonDown() {
  return isHeld;
}