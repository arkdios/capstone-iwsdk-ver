// hud-text.js
// The short lines that the page HUD (lab-hud.js) and the VR panel (vr-lab-panel.js) both show:
// the case, the step, what Record waits for, and what is saved. Also the page's spring scale box.
// Pure: no engine imports.
import { STAGES, stageTitle } from './lab5-steps.js';
import { SCALE_MAX_N } from './scale-math.js';

const PANEL_SAFE = /[^\x20-\x7E°]/gu; // what the 3D panel font draws: plain ASCII and the degree sign
const TYPOGRAPHIC = [
  [/[\u2018\u2019\u201A\u2032]/gu, "'"],
  [/[\u201C\u201D\u201E\u2033]/gu, '"'],
  [/[\u2013\u2014\u2212]/gu, '-'],
  [/\u2026/gu, '...'],
  [/\u00B1/gu, '+/-'],
  [/\u00D7/gu, 'x'],
  [/\s+/gu, ' '],
];

/** "Case A: 30° 200 g, 120° 200 g" */
export function caseSummary(lab) {
  const loads = lab.loads.map((load) => `${load.angleDeg}° ${Math.round(load.massKg * 1000)} g`);
  return `Case ${lab.id}: ${loads.join(', ')}`;
}

/** "Step 2 of 4: Pull the spring scale", or what to do once the case has a record. */
export function stepText(stage) {
  if (stage === 'done') return 'Case saved. Pick the next case, or record again.';
  return `Step ${STAGES.indexOf(stage) + 1} of 4: ${stageTitle(stage)}`;
}

/**
 * The line under the checks: what Record would save, or what it waits for.
 * @param {{ready: boolean, balancedNow: boolean, stage: string, reading: object}} monitor
 * @param {string} letGo How to let go of the scale on this device ("let go of the scale").
 */
export function readyText(monitor, letGo = 'let go of the scale') {
  if (monitor.ready) {
    const { scaleReadingN, scaleAngleDeg } = monitor.reading;
    const kept = `${scaleReadingN.toFixed(2)} N at ${Math.round(scaleAngleDeg)}°`;
    if (monitor.balancedNow) return `Balanced: ${kept}. Press Record.`;
    return `Balanced reading kept: ${kept}. You can ${letGo}. Press Record.`;
  }
  return monitor.stage === 'done' ? '' : 'Record turns on when every line has a tick.';
}

/** "Recorded: A, C (of A, B, C, D)" */
export function savedText(recordedIds, allIds) {
  return `Recorded: ${recordedIds.length ? recordedIds.join(', ') : 'none yet'} (of ${allIds.join(', ')})`;
}

/**
 * "Saved Case A: 2.77 ± 0.05 N at 255.0°"
 * @param {object} record A saved measurement.
 * @param {string} plusMinus "±" on the page. The VR panel keeps to plain ASCII, so it passes "+/-".
 */
export function savedRecordText(record, plusMinus = '±') {
  const force = `${record.forceN.toFixed(2)} ${plusMinus} ${record.forceErrorN.toFixed(2)} N`;
  return `Saved Case ${record.caseId}: ${force} at ${record.angleDeg.toFixed(1)}°`;
}

/**
 * The page's spring scale box (not shown in VR): the pull in newtons and the direction of the string.
 * Two decimals, the same as Record saves.
 * @param {{attached: boolean, forceN: number, angleDeg: number}} scale The live scale.
 * @returns {{force: string, detail: string}}
 */
export function scaleBoxText({ attached, forceN, angleDeg }) {
  if (!attached) return { force: '-- N', detail: 'Not hooked on yet. Drag the scale onto the third string.' };
  const angle = `String angle: ${angleDeg.toFixed(1)}°`;
  if (forceN >= SCALE_MAX_N) return { force: `${SCALE_MAX_N.toFixed(2)} N`, detail: `${angle}. The scale is at its 6 N end.` };
  return { force: `${forceN.toFixed(2)} N`, detail: angle };
}

/**
 * Text for the 3D panel: typographic marks become plain ones, other symbols go, and long text is cut.
 * @param {string} text Any text, for example an answer from the AI assistant.
 * @param {number} maxLength The longest text to keep, "..." included.
 */
export function panelText(text, maxLength = 320) {
  let plain = String(text ?? '');
  for (const [pattern, replacement] of TYPOGRAPHIC) plain = plain.replace(pattern, replacement);
  plain = plain.replace(PANEL_SAFE, '').trim();
  return plain.length <= maxLength ? plain : `${plain.slice(0, maxLength - 3).trimEnd()}...`;
}
