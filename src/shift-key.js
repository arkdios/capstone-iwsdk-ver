// shift-key.js
// Tells if the Shift key is held down right now. Holding Shift while dragging lifts a part
// up and down instead of sliding it along the bench.

let isHeld = false;

function onKeyDown(event) {
  if (event.key === 'Shift') isHeld = true;
}

function onKeyUp(event) {
  if (event.key === 'Shift') isHeld = false;
}

// A lost window focus also means "not held". Otherwise the key could stay stuck.
function onLost() {
  isHeld = false;
}

window.addEventListener('keydown', onKeyDown);
window.addEventListener('keyup', onKeyUp);
window.addEventListener('blur', onLost);

export function isShiftDown() {
  return isHeld;
}
