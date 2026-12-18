// backend-status.js
// Asks John's backend if it is up (GET /health) and turns the answer into one line for the page.
// The page shows this line on the start screen and on the help panel, so the student (and the
// people at the showcase) can see if answers come from the AI assistant or only from the rule-based guide.

/**
 * Turns a /health reply into a short status. Pure, so Node can test it.
 * @param {object | null} health The JSON from /health ({ status, chunks, model, has_key, index_error }),
 *   or null when the backend did not answer.
 * @param {string} base Where the page looked for the backend, for the "not reachable" text.
 * @returns {{on: boolean, text: string}} on is true when questions can reach the model.
 */
export function describeHealth(health, base) {
  if (!health || health.status !== 'ok') {
    return { on: false, text: `AI assistant off: no backend at ${base}. The rule-based guide still answers.` };
  }
  if (!health.has_key) {
    return { on: false, text: 'AI assistant off: the backend runs but has no OPENAI_API_KEY in backend/.env.' };
  }
  const model = health.model || 'model';
  if (!health.chunks) {
    return { on: true, text: `AI assistant on (${model}), but no lab manual index: answers use the lab state only.` };
  }
  return { on: true, text: `AI assistant on (${model}, ${health.chunks} lab manual chunks).` };
}

/**
 * Fetches /health once.
 * @param {string} healthUrl For example /rag/health or http://127.0.0.1:8000/health
 * @param {number} [timeoutMs]
 * @returns {Promise<object | null>} The JSON, or null when the backend did not answer in time.
 */
export async function fetchHealth(healthUrl, timeoutMs = 3000) {
  try {
    const response = await fetch(healthUrl, { signal: AbortSignal.timeout(timeoutMs) });
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null; // not running, blocked, or too slow
  }
}
