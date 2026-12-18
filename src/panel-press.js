// panel-press.js
// A button on a 3D panel that works however long the trigger or pinch is held.
// The UI library's own "click" only counts a press shorter than 300 ms, and a first-time VR user often
// holds the trigger longer. Here a press counts when it starts and ends on the same button.

/**
 * @param {object} element A UIKit element (for example a Button from panel.getElementById()).
 * @param {() => void} action What the button does.
 * @returns {() => void} Removes the listeners again.
 */
export function onPanelPress(element, action) {
  const pressing = new Set(); // ids of the pointers that went down on this button
  const down = (event) => pressing.add(event.pointerId);
  const up = (event) => {
    if (pressing.delete(event.pointerId)) action();
  };
  const cancel = (event) => pressing.delete(event.pointerId);
  element.addEventListener('pointerdown', down);
  element.addEventListener('pointerup', up);
  element.addEventListener('pointercancel', cancel);
  element.addEventListener('pointerleave', cancel);
  return () => {
    element.removeEventListener('pointerdown', down);
    element.removeEventListener('pointerup', up);
    element.removeEventListener('pointercancel', cancel);
    element.removeEventListener('pointerleave', cancel);
  };
}
