// vr-lab-panel.js
// The lab controls inside VR, where the page HUD cannot be seen: the case buttons, the step and its
// checks, Record, Reset parts and Exit VR, and the two help questions with their answers.
// The panel is in the scene file (node "vr-lab-panel") and drawn from public/ui/vr-lab-panel.uikitml.
// It shows only in VR. On a desktop the page HUD (lab-hud.js) does the same job, from the same state.
import { VisibilityState } from '@iwsdk/core';
import { currentCase, labState, resetParts, selectCase } from './lab-state.js';
import { checkLabel } from './logic/check-labels.js';
import { caseSummary, panelText, readyText, savedRecordText, savedText, stepText } from './logic/hud-text.js';
import { LAB5_CASES } from './logic/lab5-cases.js';
import { recordMeasurement, recordedCases } from './measurement-recorder.js';
import { paintButton } from './panel-buttons.js';
import { onPanelPress } from './panel-press.js';

const CHECK_LINES = 5; // check slots on the panel
const SAVED_NOTE_MS = 2500; // how long "Saved Case A: ..." stays before the list of recorded cases
const CASE_IDS = LAB5_CASES.map((lab) => lab.id);

/**
 * Wires the VR panel to the lab. Call once, after the scene is loaded.
 * @param {object} world The IWSDK world.
 * @param {ReturnType<import('./help-panel.js').setupHelpPanel>} help The help box, for ask() and its answers.
 * @returns {object | null} The panel's buttons and text fields (for browser checks), or null without a panel.
 */
export function setupVrLabPanel(world, help) {
  const panel = world.getSceneObject('vr-lab-panel');
  if (panel == null) {
    console.warn('vr-lab-panel: the vr-lab-panel node is missing from the scene');
    return null;
  }
  const byId = (id) => panel.getElementById(id);
  const fields = {
    caseTitle: byId('vr-case'),
    step: byId('vr-step'),
    checks: Array.from({ length: CHECK_LINES }, (_, i) => byId(`vr-check-${i + 1}`)),
    ready: byId('vr-ready'),
    saved: byId('vr-saved'),
    helpGuide: byId('vr-help-guide'),
    helpAi: byId('vr-help-ai'),
    aiStatus: byId('vr-ai-status'),
  };
  const buttons = {
    cases: new Map(CASE_IDS.map((id) => [id, byId(`vr-case-${id.toLowerCase()}`)])),
    record: byId('vr-record'),
    reset: byId('vr-reset'),
    exit: byId('vr-exit'),
    askNext: byId('vr-ask-next'),
    askWhy: byId('vr-ask-why'),
  };

  // Sets a text only when it changed, so the panel does not lay itself out again five times a second.
  const shown = new Map();
  function show(element, text, extra = {}) {
    const key = JSON.stringify([text, extra]);
    if (element == null || shown.get(element) === key) return;
    shown.set(element, key);
    element.setProperties({ text, ...extra });
  }

  // Paints a button only when its look changed (Record is checked five times a second).
  const painted = new Map();
  function paint(button, kind) {
    if (button == null || painted.get(button) === kind) return;
    painted.set(button, kind);
    paintButton(button, kind);
  }

  function refreshCase() {
    show(fields.caseTitle, caseSummary(currentCase()));
    for (const [id, button] of buttons.cases) {
      paint(button, id === labState.caseId ? 'green' : 'plain');
    }
  }

  function refreshSaved() {
    const done = recordedCases();
    const text =
      done.length === CASE_IDS.length
        ? 'All four cases recorded. Exit VR to see the data table and the finish screen.'
        : savedText(done, CASE_IDS);
    show(fields.saved, text);
  }

  // Five times a second, from the lab monitor. Failed checks first, so what to fix is on top.
  function onMonitor(monitor) {
    show(fields.step, stepText(monitor.stage));
    const ordered = [...monitor.checks.filter((check) => !check.passed), ...monitor.checks.filter((check) => check.passed)];
    fields.checks.forEach((line, index) => {
      const check = ordered[index];
      if (check === undefined) {
        show(line, '', { display: 'none' });
        return;
      }
      const mark = check.passed ? '[x]' : '[ ]';
      show(line, panelText(`${mark} ${checkLabel(check)}`), { display: 'flex', color: check.passed ? '#86efac' : '#fca5a5' });
    });
    show(fields.ready, panelText(readyText(monitor, 'let go of the scale')));
    paint(buttons.record, monitor.ready ? 'blue' : 'off'); // recordMeasurement() itself waits for ready
  }

  function onRecorded(record) {
    if (!record) {
      refreshSaved();
      return;
    }
    show(fields.saved, panelText(savedRecordText(record, '+/-')));
    setTimeout(refreshSaved, SAVED_NOTE_MS);
  }

  function onHelp({ guide, ai, aiOn, busy }) {
    show(fields.helpGuide, panelText(guide), { display: guide ? 'flex' : 'none' });
    show(fields.helpAi, panelText(ai), { display: ai ? 'flex' : 'none' });
    show(fields.aiStatus, aiOn ? 'AI assistant on' : 'AI assistant off: the rule-based guide still answers.');
    paint(buttons.askNext, busy ? 'off' : 'blue'); // help.ask() itself ignores a press while busy
    paint(buttons.askWhy, busy ? 'off' : 'plain');
  }

  // ---------- buttons ----------
  const actions = [
    ...[...buttons.cases].map(([id, button]) => [button, () => selectCase(id)]),
    [buttons.record, () => recordMeasurement()],
    [buttons.reset, resetParts],
    [buttons.exit, () => world.exitXR()],
    [buttons.askNext, () => help.ask('what_next')],
    [buttons.askWhy, () => help.ask('why_happening')],
  ];
  for (const [button, action] of actions) if (button) onPanelPress(button, action);
  paint(buttons.record, 'off');
  paint(buttons.askNext, 'blue');
  for (const button of [buttons.reset, buttons.exit, buttons.askWhy]) paint(button, 'plain');

  // ---------- only in VR ----------
  // Outside VR the panel is hidden and takes no pointer events, so it never catches the mouse.
  world.visibilityState.subscribe((state) => {
    const inVR = state !== VisibilityState.NonImmersive;
    panel.visible = inVR;
    panel.pointerEvents = inVR ? undefined : 'none';
  });

  labState.monitorListeners.push(onMonitor);
  labState.caseListeners.push(refreshCase);
  labState.recordListeners.push(onRecorded);
  help.subscribe(onHelp);
  refreshCase();
  refreshSaved();
  return { panel, buttons, fields };
}
