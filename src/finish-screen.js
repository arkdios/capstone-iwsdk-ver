// finish-screen.js
// The last screen: which cases are recorded, the data table with Copy and Download, and the way
// back to the lab or to a fresh start. It opens by itself when all four cases are recorded,
// and with the Finish button at any time.
import { renderDataSheet } from './data-sheet.js';
import { addHudStyle } from './hud-style.js';
import { labState, labTimeMs } from './lab-state.js';
import { recordedCases } from './measurement-recorder.js';
import { LAB5_CASES } from './logic/lab5-cases.js';
import { createButton, createElement } from './page-overlay.js';

// "12 min 5 s"
function formatDuration(ms) {
  const seconds = Math.round(ms / 1000);
  return `${Math.floor(seconds / 60)} min ${seconds % 60} s`;
}

/**
 * @param {object} options
 * @param {() => void} options.onRestart Clears the data and starts again.
 */
export function showFinishScreen({ onRestart }) {
  addHudStyle();
  document.querySelector('.hud-screen.finish')?.remove();
  const screen = createElement('div', 'hud-screen finish');
  screen.setAttribute('role', 'dialog');
  screen.setAttribute('aria-label', 'Finish');
  const card = createElement('div', 'hud-card');
  const done = recordedCases();
  const missing = LAB5_CASES.map((lab) => lab.id).filter((id) => !done.includes(id));
  const hints = labState.events.filter((event) => event.type === 'help-asked').length;

  const title = missing.length === 0 ? 'Lab complete' : 'Finish the lab';
  const summary =
    missing.length === 0
      ? 'All four cases are recorded. Copy the table into your Excel sheet.'
      : `Recorded: ${done.join(', ') || 'none'}. Still to do: ${missing.join(', ')}.`;

  const sheet = createElement('div');
  renderDataSheet(sheet);
  const close = () => screen.remove();
  const back = createButton('Back to the lab', close, missing.length === 0 ? '' : 'primary');
  const restart = createButton('Start again (clear data)', () => {
    close();
    onRestart();
  }, 'quiet');
  const buttons = createElement('div', 'hud-row');
  buttons.append(back, restart);

  card.append(
    createElement('div', 'hud-eyebrow', 'PHYS 124/144 - Experiment 5'),
    createElement('h1', '', title),
    createElement('p', '', summary),
    createElement('p', 'hud-muted', `Time in the lab: ${formatDuration(labTimeMs())}. Hints asked: ${hints}.`),
    createElement('h2', '', 'Your data (Table 1)'),
    sheet,
    createElement('h2', '', 'Next'),
    createElement('p', '', 'In Excel, find the x and y parts of each force, add them, and compare the sum with zero (slides 10 to 16).'),
    buttons,
  );
  screen.append(card);
  document.body.appendChild(screen);
  back.focus();
}
