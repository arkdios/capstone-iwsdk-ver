// grab-state.js
// Which of a part's two grab proxies holds it in VR: the near one (hand on the part) or the ray one
// (pointing from afar). The first one grabbed wins. While it holds the part, the other is ignored.

/**
 * @param {'near' | 'ray' | null} active The proxy that held the part last frame.
 * @param {boolean} nearHeld True while IWSDK marks the near proxy as grabbed.
 * @param {boolean} rayHeld True while IWSDK marks the ray proxy as grabbed.
 * @returns {{active: 'near' | 'ray' | null, event: 'start' | 'end' | null}} Who holds the part now,
 *   and whether a grab started or ended this frame.
 */
export function nextGrab(active, nearHeld, rayHeld) {
  if (active === 'near' && nearHeld) return { active, event: null };
  if (active === 'ray' && rayHeld) return { active, event: null };
  if (active !== null) return { active: null, event: 'end' };
  if (nearHeld) return { active: 'near', event: 'start' };
  if (rayHeld) return { active: 'ray', event: 'start' };
  return { active: null, event: null };
}
