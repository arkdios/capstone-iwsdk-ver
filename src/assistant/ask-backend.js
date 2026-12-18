// ask-backend.js
// Sends one question to the backend and returns a plain result object

const REASON_TIMEOUT = 'timeout';
const REASON_UNREACHABLE = 'unreachable';
const REASON_HTTP_ERROR = 'http_error';
const REASON_BAD_REPLY = 'bad_reply';

// The reply must have a text answer and two numbers.
function isValidReply(data) {
  return (
    data !== null &&
    typeof data === 'object' &&
    typeof data.answer === 'string' &&
    typeof data.retrieval_ms === 'number' &&
    typeof data.llm_ms === 'number'
  );
}

/**
 * @param {string} url Full address, for example /rag/ask or http://127.0.0.1:8000/ask
 * @param {string} question The question text.
 * @param {number} timeoutMs Give up after this many milliseconds.
 * @param {object} extraFields The other request fields, for example from buildAskFields().
 * @returns {Promise<{ok: true, answer: string, retrievalMs: number, llmMs: number} | {ok: false, reason: string, status?: number, detail?: string}>}
 */
export async function askBackend(url, question, timeoutMs = 3000, extraFields = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...extraFields, question }),
      signal: controller.signal,
    });
    if (!response.ok) {
      // John's backend answers 503 with a short "detail" when it cannot reach the model.
      const body = await response.json().catch(() => ({}));
      return { ok: false, reason: REASON_HTTP_ERROR, status: response.status, detail: String(body?.detail ?? '') };
    }
    const data = await response.json();
    if (!isValidReply(data)) {
      return { ok: false, reason: REASON_BAD_REPLY };
    }
    return {
      ok: true,
      answer: data.answer,
      retrievalMs: data.retrieval_ms,
      llmMs: data.llm_ms,
    };
  } catch (error) {
    if (error.name === 'AbortError') {
      return { ok: false, reason: REASON_TIMEOUT };
    }
    if (error instanceof SyntaxError) {
      return { ok: false, reason: REASON_BAD_REPLY };
    }
    if (error instanceof TypeError) {
      return { ok: false, reason: REASON_UNREACHABLE };
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}