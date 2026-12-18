// panel-buttons.js
// Colours for the buttons on the 3D panels (the VR lab panel and the guide on the front wall), to
// match the page buttons in hud-style.js: blue for the main action, green for the chosen case, and a
// light blue for the rest. Horizon's own variants are grey, so each button gets its colours set here.
// 'off' is a button that cannot be used yet (Record before a balanced reading). Horizon's own
// `disabled` is not used: after it goes from true back to false the button stays grey (seen with
// @pmndrs/uikit-horizon in IWSDK 1.2). The actions check for themselves whether they can run.

export const BUTTON_COLORS = {
  blue: { rest: '#1d4ed8', hover: '#2563eb', pressed: '#1e40af', text: '#ffffff' },
  green: { rest: '#15803d', hover: '#16a34a', pressed: '#166534', text: '#ffffff' },
  plain: { rest: '#dbeafe', hover: '#bfdbfe', pressed: '#93c5fd', text: '#0b1b3a' },
  off: { rest: '#3a3f47', hover: '#3a3f47', pressed: '#3a3f47', text: '#9ca3af' },
};

/**
 * Paints one panel button.
 * @param {object | null | undefined} button A Horizon Button from a UIKit panel.
 * @param {'blue' | 'green' | 'plain' | 'off'} kind Which colours to use.
 */
export function paintButton(button, kind) {
  const colors = BUTTON_COLORS[kind];
  if (button == null || colors === undefined) return;
  button.setProperties({
    backgroundColor: colors.rest,
    color: colors.text,
    hover: { backgroundColor: colors.hover, color: colors.text },
    active: { backgroundColor: colors.pressed, color: colors.text },
  });
}
