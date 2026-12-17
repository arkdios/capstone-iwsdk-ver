// pulley-layout.js
// Pure rules for where pulleys may stand on the table rim, and where they start.
import { SLOT_COUNT, angleToSlot } from './slot-math.js';

export const MIN_SLOT_GAP = 2; // two clamps need at least 2 slots (10 degrees) between them
export const START_ANGLES_DEG = [345, 15, 270]; // where pulley 1, 2 and 3 wait at the start

/** The distance between two slots, going the short way round. */
export function slotGap(a, b) {
  const apart = Math.abs(a - b) % SLOT_COUNT;
  return Math.min(apart, SLOT_COUNT - apart);
}

/** True when a pulley may stand on `slot` while the other pulleys stand on `others`. */
export function isSlotFree(slot, others) {
  return others.every((other) => slotGap(slot, other) >= MIN_SLOT_GAP);
}

/** The start slots for a number of pulleys. */
export function startSlots(count) {
  return START_ANGLES_DEG.slice(0, count).map((deg) => angleToSlot(deg));
}
