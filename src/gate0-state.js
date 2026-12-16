// gate0-state.js
// Small shared state for the Gate 0 tests.
export const testState = {
    pulleySlot: 0,
    // Set by the desktop tests. The headset test calls them.
    movePulleyToSlot: null,
    settleMass: null,
  };