// start-screen.js
// The first screen: what the lab is, the steps, the controls, and whether the AI assistant is on.
// "Start the lab" closes it. "Enter VR" goes straight into VR (look around only).
import { createButton, createElement } from './page-overlay.js';
import { addHudStyle } from './hud-style.js';

const STEPS = [
  'Choose a case (A to D) at the top left. The table shows the pulleys that case needs.',
  'Drag each pulley along the table edge to its angle. The angles and masses are in Table 1 on the wall guide.',
  'Drag masses from the bench onto the pulley hooks. 150 g is 100 g plus 50 g on the same string.',
  'Pick up the spring scale and pull it away from the masses until the ring sits centred on the post. Hold still for a second.',
  'When the step box says "Balanced", you can let go of the scale. Press Record. Do all four cases, then press Finish.',
];

const CONTROLS =
  'Mouse: drag a part. Wheel: zoom. Arrow keys or the arrow buttons: turn the view. ' +
  'Shift + drag: lift the scale or a mass up and down. Reset parts puts everything back.';

/**
 * @param {object} options
 * @param {() => void} options.onStart Called when the student starts the lab.
 * @param {() => void} options.onEnterVR Called by the Enter VR button.
 * @param {HTMLElement} options.statusLine Shows whether the AI assistant is on (kept up to date elsewhere).
 * @param {number} options.savedCount Measurements kept from an earlier visit.
 * @param {() => void} options.onClearSaved Called by "Start fresh".
 * @returns {HTMLElement} The screen.
 */
export function showStartScreen({ onStart, onEnterVR, statusLine, savedCount, onClearSaved }) {
  addHudStyle();
  const screen = createElement('div', 'hud-screen');
  screen.setAttribute('role', 'dialog');
  screen.setAttribute('aria-label', 'Start');
  const card = createElement('div', 'hud-card');

  const steps = createElement('ol');
  STEPS.forEach((text) => steps.append(createElement('li', '', text)));

  const close = () => screen.remove();
  const start = createButton('Start the lab', () => {
    close();
    onStart();
  }, 'primary');
  const vr = createButton('Enter VR (look only)', () => {
    close();
    onStart();
    onEnterVR();
  });
  const buttons = createElement('div', 'hud-row');
  buttons.append(start, vr);

  card.append(
    createElement('div', 'hud-eyebrow', 'PHYS 124/144 - Experiment 5 - Vector addition of forces'),
    createElement('h1', '', 'Force table lab'),
    createElement('p', '', 'Balance the centre ring with hanging masses and a spring scale. Then record the scale force and angle for your Excel sheet.'),
    createElement('h2', '', 'What to do'),
    steps,
    createElement('h2', '', 'Controls'),
    createElement('p', '', CONTROLS),
    createElement('h2', '', 'Help'),
    createElement('p', '', 'Stuck? Press "What should I do next?" at the bottom right. Each press on the same problem gives a more exact hint (3 levels).'),
    statusLine,
  );
  if (savedCount > 0) {
    const fresh = createButton('Start fresh (clear them)', () => {
      onClearSaved();
      fresh.remove();
      kept.textContent = 'Saved measurements cleared.';
    }, 'quiet');
    const kept = createElement('p', 'hud-muted', `${savedCount} measurement(s) from your last visit are kept. `);
    card.append(kept, fresh);
  }
  card.append(createElement('div', '', ''), buttons);
  screen.append(card);
  document.body.appendChild(screen);
  start.focus();
  return screen;
}
