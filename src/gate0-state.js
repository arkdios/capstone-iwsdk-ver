// gate0-state.js
// Small shared state for the Gate 0 tests.
// The pulley test writes the slot. The mass and string tests read it.
export const testState = {
  pulleySlot: 0,
  ring: null, // the centre ring object, set by the drag test
  scale: null, // the spring scale object, set by the scale drag test
  resetCallbacks: [], // each part adds a function that puts it back at its start spot
  // Set by the desktop tests. The headset test calls them.
  movePulleyToSlot: null,
  settleMass: null,
};
