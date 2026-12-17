// press-claim.js
// Decides which part a mouse press picks up. IWSDK adds "Pressed" to a part whenever the pointer
// is over it while a button is down. That also happens when you drag across a part the user did not
// click
export const FRESH_FRAMES = 3;

export function createPressClaim() {
  let held = false;
  let frame = 0;
  let pressFrame = -1000; // the frame in which the last press began
  let presses = 0; // how many presses so far
  let claimed = 0; // the press that a part has claimed

  return {
    pointerDown() {
      held = true;
      presses += 1;
      pressFrame = frame;
    },
    pointerUp() {
      held = false;
    },
    nextFrame() {
      frame += 1;
    },
    isHeld() {
      return held;
    },
    /** True once per press, and only while the press is fresh. */
    claim() {
      if (!held || presses === claimed || frame - pressFrame > FRESH_FRAMES) return false;
      claimed = presses;
      return true;
    },
  };
}
