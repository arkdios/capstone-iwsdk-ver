// lab-hud.js
// The page buttons on top of the 3D view: choose a case, and put every part back.
import { currentCase, labState, resetParts, selectCase } from './lab-state.js';
import { LAB5_CASES } from './logic/lab5-cases.js';
import { createButton, createOverlay } from './page-overlay.js';

// "Case A: 30° 200 g, 120° 200 g" for the case that is set up.
function caseSummary() {
  const loads = currentCase().loads.map((load) => `${load.angleDeg}° ${Math.round(load.massKg * 1000)} g`);
  return `Case ${labState.caseId}: ${loads.join(', ')}`;
}

export function setupLabHud() {
  const panel = createOverlay('left:12px;top:12px');
  const buttons = new Map();
  const summary = document.createElement('div');
  summary.style.cssText = 'margin-top:6px;font-size:18px';

  function refresh() {
    for (const [id, button] of buttons) {
      button.style.background = id === labState.caseId ? '#f5d90a' : '';
      button.style.fontWeight = id === labState.caseId ? '700' : '400';
    }
    summary.textContent = caseSummary();
  }

  const row = document.createElement('div');
  for (const lab of LAB5_CASES) {
    const button = createButton(`Case ${lab.id}`, () => {
      selectCase(lab.id);
      refresh();
    });
    buttons.set(lab.id, button);
    row.append(button);
  }
  panel.append(row, summary);
  refresh();

  const resetPanel = createOverlay('right:12px;top:80px');
  resetPanel.append(createButton('Reset parts', resetParts));
}
