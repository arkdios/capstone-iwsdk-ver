// lab-hud.js
// The page HUD on top of the 3D view:
// - top left: the case buttons, what the case needs, the step the student is on with its checks,
//   and the Record, Data and Finish buttons
// - top right, under the view arrows: Reset parts and Enter VR, and the spring scale reading
//   (the scale itself is hard to read on a screen; in VR the student leans in, so there is no box there)
// - inside VR: only an Exit VR button (the lab controls are on the VR panel, vr-lab-panel.js)
// - under those: frames per second
// It also opens the start screen, and the finish screen once all four cases are recorded.
import { VisibilityState } from '@iwsdk/core';
import { renderDataSheet } from './data-sheet.js';
import { showFinishScreen } from './finish-screen.js';
import { currentCase, labState, resetParts, selectCase } from './lab-state.js';
import { checkLabel } from './logic/check-labels.js';
import { caseSummary, readyText, savedRecordText, savedText, scaleBoxText, stepText } from './logic/hud-text.js';
import { LAB5_CASES } from './logic/lab5-cases.js';
import { scaleAngleDeg, scaleForceN } from './lab-reading.js';
import { clearRecords, loadSavedRecords, recordMeasurement, recordedCases } from './measurement-recorder.js';
import { createButton, createElement, createOverlay } from './page-overlay.js';
import { showStartScreen } from './start-screen.js';

const MAX_CHECK_LINES = 6; // failed checks first, so what to fix is always on screen

// Starts VR when the browser can. On a desktop the page injects the IWER emulator, so this works there too.
async function enterVR(world, note) {
  let supported = false;
  try {
    supported = Boolean(await navigator.xr?.isSessionSupported('immersive-vr'));
  } catch {
    supported = false; // blocked by the browser or by a page setting
  }
  if (!supported) {
    note.textContent = 'This browser has no VR. Use Chrome, or the Quest browser.';
    return;
  }
  note.textContent = '';
  world.launchXR();
}

// A small window over the page with the data table (the Data button).
function showDataWindow() {
  document.querySelector('.hud-screen.data')?.remove();
  const screen = createElement('div', 'hud-screen data');
  screen.setAttribute('role', 'dialog');
  screen.setAttribute('aria-label', 'Recorded data');
  const card = createElement('div', 'hud-card');
  const sheet = createElement('div');
  renderDataSheet(sheet);
  const close = createButton('Close', () => screen.remove(), 'primary');
  card.append(createElement('h1', '', 'Recorded data'), sheet, createElement('div', 'hud-row'), close);
  screen.append(card);
  document.body.appendChild(screen);
  close.focus();
}

/**
 * @param {object} world The IWSDK world.
 * @param {{statusLine: HTMLElement}} help From setupHelpPanel(), for the start screen's backend line.
 */
export function setupLabHud(world, help) {
  // ---------- top left: cases, step, record ----------
  const panel = createOverlay('left:12px;top:12px;width:min(370px,calc(100vw - 24px))');
  const caseRow = createElement('div', 'hud-row');
  caseRow.append(createElement('span', 'hud-title', 'Case'));
  const caseButtons = new Map();
  for (const lab of LAB5_CASES) {
    const button = createButton(lab.id, () => {
      selectCase(lab.id);
      refreshCase();
    });
    button.setAttribute('aria-label', `Case ${lab.id}`);
    caseButtons.set(lab.id, button);
    caseRow.append(button);
  }
  const summary = createElement('div', 'hud-title');
  const step = createElement('div', '', 'Loading the lab...');
  const checks = createElement('ul', 'hud-checks');
  const ready = createElement('div', 'hud-muted', '');
  const recordButton = createButton('Record', onRecord, 'primary');
  recordButton.disabled = true;
  const dataButton = createButton('Data', showDataWindow);
  const finishButton = createButton('Finish', () => openFinish());
  const actionsRow = createElement('div', 'hud-row');
  actionsRow.append(recordButton, dataButton, finishButton);
  const saved = createElement('div', 'hud-muted', '');
  panel.append(caseRow, summary, step, checks, ready, actionsRow, saved);

  function refreshCase() {
    for (const [id, button] of caseButtons) {
      button.classList.toggle('selected', id === labState.caseId);
      button.setAttribute('aria-pressed', String(id === labState.caseId));
    }
    summary.textContent = caseSummary(currentCase());
  }

  function refreshSaved() {
    saved.textContent = savedText(recordedCases(), LAB5_CASES.map((lab) => lab.id));
  }

  // Five times a second, from the lab monitor.
  function onMonitor(monitor) {
    step.textContent = stepText(monitor.stage);
    const ordered = [...monitor.checks.filter((check) => !check.passed), ...monitor.checks.filter((check) => check.passed)];
    const lines = ordered.slice(0, MAX_CHECK_LINES).map((check) => {
      return createElement('li', check.passed ? 'ok' : 'bad', checkLabel(check));
    });
    checks.replaceChildren(...lines);
    recordButton.disabled = !monitor.ready;
    ready.textContent = readyText(monitor);
    fps.textContent = `FPS: ${Math.round(monitor.perf.fps)}`;
    showScale();
  }

  // The live pull, not the kept reading: it drops to 0 N when the student lets go of the scale.
  function showScale() {
    const text = scaleBoxText({ attached: labState.scaleConnected, forceN: scaleForceN(), angleDeg: scaleAngleDeg() });
    scaleForce.textContent = text.force;
    scaleDetail.textContent = text.detail;
  }

  let finishShown = false;
  function onRecord() {
    recordMeasurement(); // onRecorded() shows it, here and on the VR panel alike
  }

  // A measurement was saved (by Record here or on the VR panel), or the records were cleared (null).
  function onRecorded(record) {
    if (!record) return;
    saved.textContent = savedRecordText(record);
    setTimeout(refreshSaved, 2500);
    if (!finishShown && recordedCases().length === LAB5_CASES.length) {
      finishShown = true;
      openFinish(); // opened in VR too: it waits on the page for when the student leaves VR
    }
  }

  function openFinish() {
    showFinishScreen({ onRestart: restart });
  }

  // Start again: no data, Case A, parts back, start screen.
  function restart() {
    clearRecords();
    finishShown = false;
    selectCase('A');
    refreshCase();
    refreshSaved();
    openStart();
  }

  // ---------- top right: reset and VR ----------
  const actions = createOverlay('right:12px;top:80px;max-width:220px');
  const vrNote = createElement('div', 'hud-muted', '');
  const actionRow = createElement('div', 'hud-row');
  actionRow.append(
    createButton('Reset parts', resetParts),
    createButton('Enter VR', () => enterVR(world, vrNote)),
  );
  const fps = createElement('div', 'hud-muted', 'FPS: --');
  const scaleBox = createElement('div', 'hud-scale');
  const scaleForce = createElement('div', 'hud-scale-force');
  const scaleDetail = createElement('div', 'hud-muted');
  scaleBox.append(createElement('div', 'hud-eyebrow', 'Spring scale'), scaleForce, scaleDetail);
  actions.append(actionRow, vrNote, scaleBox, fps);

  // ---------- in VR: only Exit VR (the rest of the HUD hides) ----------
  const vrBox = createOverlay('right:12px;top:12px');
  vrBox.classList.add('vr-only');
  vrBox.append(createButton('Exit VR', () => world.exitXR(), 'primary'));
  world.visibilityState.subscribe((state) => {
    document.body.classList.toggle('in-vr', state !== VisibilityState.NonImmersive);
  });

  // ---------- start screen ----------
  function openStart() {
    showStartScreen({
      onStart: () => {},
      onEnterVR: () => enterVR(world, vrNote),
      statusLine: help.statusLine,
      savedCount: labState.records.length,
      onClearSaved: () => {
        clearRecords();
        refreshSaved();
      },
    });
  }

  labState.monitorListeners.push(onMonitor);
  labState.caseListeners.push(refreshCase);
  labState.recordListeners.push(onRecorded);
  loadSavedRecords();
  refreshCase();
  refreshSaved();
  showScale();
  openStart();
}
