// help-panel.js
// The help box at the bottom right of the page. Two questions: "What should I do next?" and
// "Why is this happening?". Each press does two things:
// 1. The rule-based lab guide (logic/hint-text.js) answers at once. It is not AI: it reads the judge's checks.
// 2. The full lab state goes to John's backend (the AI assistant: lab manual search + the model).
//    Its answer shows under the guide's line, with how long the search and the model took.
// Asking again about the same problem goes one hint level up (1 to 3). Any change in the lab starts at 1
// again, like the Unity HintLadder (report, Table 3).
// The VR panel (vr-lab-panel.js) asks through ask() too, and shows the same answers through subscribe().
import { askBackend } from './assistant/ask-backend.js';
import { describeHealth, fetchHealth } from './assistant/backend-status.js';
import { QUESTIONS, buildLabRequest } from './assistant/lab-request.js';
import { describeLab } from './lab-reading.js';
import { labState, labTimeMs, logEvent } from './lab-state.js';
import { createHintLadder, isHelpQuestion } from './logic/hint-ladder.js';
import { ruleHint } from './logic/hint-text.js';
import { createButton, createElement, createOverlay } from './page-overlay.js';

// John's backend takes about 3 s (report, Table 5); a cold start loads the embedding model first.
const TIMEOUT_MS = 30000;
const HEALTH_EVERY_MS = 30000;
const SESSION_ID = `web-${Date.now().toString(36)}`; // one id for this page visit

// The text for an answer that did not come back.
function failureText(result) {
  if (result.reason === 'http_error') {
    return `AI assistant off (server said ${result.status}${result.detail ? `: ${result.detail}` : ''}).`;
  }
  const why = {
    timeout: 'no answer in 30 s',
    unreachable: 'backend not running or blocked',
    bad_reply: 'reply not understood',
  };
  return `AI assistant off (${why[result.reason] ?? result.reason}). The rule-based guide above still applies.`;
}

// The key that tells the hint ladder whether the lab changed: the step plus the failed checks.
function stateKey(monitor) {
  const failed = monitor.checks.filter((check) => !check.passed).map((check) => check.id).sort();
  return `${monitor.step.stepId}|${failed.join(',')}`;
}

/**
 * Builds the help box and starts watching the backend.
 * @param {{base: string, askUrl: string, healthUrl: string}} backend From resolveBackend().
 * @returns {{statusLine: HTMLElement, askCount: () => number, ask: (questionType: string) => Promise<void>,
 *   subscribe: (listener: (help: object) => void) => void}} statusLine is a second copy of the backend status,
 *   for the start screen. askCount counts the questions asked (for the finish screen). ask() asks one question.
 *   subscribe() calls the listener with { guide, ai, timing, aiOn, status, busy } whenever one of them changes.
 */
export function setupHelpPanel(backend) {
  const ladder = createHintLadder();
  let requestCount = 0;
  let busy = false;
  let aiOn = false;
  const listeners = [];

  // Bottom right: the masses on the bench sit at the bottom left of the default view.
  const box = createOverlay('right:12px;bottom:12px;width:min(640px,calc(100vw - 24px));');
  box.setAttribute('aria-live', 'polite');
  const chip = createElement('span', 'hud-chip', 'AI assistant: checking...');
  // The answers stay hidden until the first question, so the box covers less of the table.
  const answers = createElement('div');
  answers.hidden = true;
  const guideLine = createElement('div', 'hud-answer', '');
  const aiLine = createElement('div', 'hud-answer hud-muted', '');
  const timing = createElement('div', 'hud-muted', '');
  answers.append(guideLine, aiLine, timing);

  const statusLine = createElement('p', 'hud-muted', 'AI assistant: checking...');

  function tellListeners() {
    const help = {
      guide: guideLine.textContent,
      ai: aiLine.textContent,
      timing: timing.textContent,
      aiOn,
      status: statusLine.textContent,
      busy,
    };
    listeners.forEach((listener) => listener(help));
  }

  async function ask(questionType) {
    const monitor = labState.monitor;
    if (!monitor || busy) return;
    busy = true;
    answers.hidden = false;
    buttons.forEach((button) => (button.disabled = true));
    const level = ladder.levelFor(stateKey(monitor), isHelpQuestion(questionType));
    guideLine.textContent = `Lab guide (rule-based), hint ${level} of 3: ${ruleHint(monitor.stage, monitor.checks, level)}`;
    aiLine.textContent = 'AI assistant: thinking...';
    timing.textContent = '';
    tellListeners();
    logEvent('help-asked', questionType, `hint level ${level}`);
    try {
      requestCount += 1;
      const { question, ...fields } = buildLabRequest({
        session: { sessionId: SESSION_ID, requestId: requestCount, tMs: labTimeMs() },
        questionType,
        hintLevel: level,
        step: monitor.step,
        checks: monitor.checks,
        lab: describeLab(),
        events: labState.events,
        perf: monitor.perf,
      });
      const result = await askBackend(backend.askUrl, question, TIMEOUT_MS, fields);
      if (result.ok) {
        aiLine.textContent = `AI assistant (RAG): ${result.answer}`;
        timing.textContent = `Manual search ${Math.round(result.retrievalMs)} ms, model ${Math.round(result.llmMs)} ms.`;
      } else {
        aiLine.textContent = failureText(result);
      }
    } finally {
      busy = false;
      buttons.forEach((button) => (button.disabled = false));
      tellListeners();
    }
  }

  const buttons = [
    createButton(QUESTIONS.what_next, () => ask('what_next'), 'primary'),
    createButton(QUESTIONS.why_happening, () => ask('why_happening')),
  ];
  const row = createElement('div', 'hud-row');
  row.append(createElement('span', 'hud-title', 'Help'), ...buttons, chip);
  box.append(answers, row);

  // A reset or a new case starts the hints at level 1 again.
  labState.resetCallbacks.push(() => ladder.reset());

  async function checkBackend() {
    const status = describeHealth(await fetchHealth(backend.healthUrl), backend.base);
    aiOn = status.on;
    chip.textContent = status.on ? 'AI assistant on' : 'AI assistant off';
    chip.classList.toggle('on', status.on);
    chip.title = status.text;
    statusLine.textContent = status.text;
    tellListeners();
  }
  checkBackend();
  setInterval(checkBackend, HEALTH_EVERY_MS);

  return {
    statusLine,
    askCount: () => requestCount,
    ask,
    subscribe(listener) {
      listeners.push(listener);
      tellListeners();
    },
  };
}
