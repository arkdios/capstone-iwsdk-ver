// question-hud-check.js
import { askBackend } from './assistant/ask-backend.js';
import { buildAskFields } from './assistant/ask-payload.js';
import { createButton, createOverlay } from './page-overlay.js';

const QUESTION = 'What should I do next?';
// John's backend answers in about 3 seconds (CMPT 496 report, Table 5), so 3 s is too short.
const TIMEOUT_MS = 20000;
const FPS_WINDOW_MS = 1000;

const SESSION_ID = `session-${Date.now()}`; // one id for this page visit
const VISIT_START_MS = performance.now();
let requestCount = 0;

// Shows the frames per second, updated once a second.
function startFpsReadout() {
  const box = createOverlay('right:12px;bottom:12px');
  let frames = 0;
  let windowStart = performance.now();

  function onFrame(now) {
    frames += 1;
    if (now - windowStart >= FPS_WINDOW_MS) {
      box.textContent = `FPS: ${Math.round((frames * 1000) / (now - windowStart))}`;
      frames = 0;
      windowStart = now;
    }
    requestAnimationFrame(onFrame);
  }
  requestAnimationFrame(onFrame);
}

/**
 * @param {string} backendUrl Full address of the backend, for example http://localhost:8001/ask
 */
export function setupHudTest(backendUrl) {
  const panel = createOverlay(
    'left:50%;bottom:12px;transform:translateX(-50%);max-width:50vw;text-align:center',
  );
  const answer = document.createElement('div');
  answer.textContent = 'Press the button to test the guide.';

  async function onAsk() {
    button.disabled = true;
    answer.textContent = 'Thinking...';
    try {
      requestCount += 1;
      const fields = buildAskFields({
        sessionId: SESSION_ID,
        requestId: requestCount,
        tMs: Math.round(performance.now() - VISIT_START_MS),
      });
      const result = await askBackend(backendUrl, QUESTION, TIMEOUT_MS, fields);
      answer.textContent = result.ok
        ? `${result.answer} (retrieval ${result.retrievalMs} ms, llm ${result.llmMs} ms)`
        : `No backend (${result.reason}). The rule-based guide answers here.`;
    } finally {
      button.disabled = false;
    }
  }

  const button = createButton(QUESTION, onAsk);
  panel.append(answer, button);
  startFpsReadout();
}