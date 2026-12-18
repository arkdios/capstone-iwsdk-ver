// ask-backend.test.js
// Starts a tiny local server and checks every way a backend call can end.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { askBackend } from '../src/assistant/ask-backend.js';

// Starts a server on a free port. `handler` decides the reply.
function startServer(handler) {
  return new Promise((resolve) => {
    const server = http.createServer(handler);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, url: `http://127.0.0.1:${port}/ask` });
    });
  });
}

function stopServer(server) {
  server.closeAllConnections();
  return new Promise((resolve) => server.close(resolve));
}

function sendJson(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(body);
}

test('a good reply gives ok, answer and both times', async () => {
  const { server, url } = await startServer((req, res) =>
    sendJson(res, 200, JSON.stringify({ answer: 'Do this', retrieval_ms: 12, llm_ms: 34 })),
  );
  const result = await askBackend(url, 'What should I do next?', 1000);
  await stopServer(server);
  assert.deepEqual(result, { ok: true, answer: 'Do this', retrievalMs: 12, llmMs: 34 });
});

test('the question is sent as JSON in the body', async () => {
  let received = null;
  const { server, url } = await startServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => {
      received = JSON.parse(body);
      sendJson(res, 200, JSON.stringify({ answer: 'x', retrieval_ms: 1, llm_ms: 1 }));
    });
  });
  await askBackend(url, 'Hello?', 1000);
  await stopServer(server);
  assert.deepEqual(received, { question: 'Hello?' });
});

test('a slow server gives reason timeout', async () => {
  const { server, url } = await startServer(() => {
    // Never answers.
  });
  const result = await askBackend(url, 'q', 100);
  await stopServer(server);
  assert.deepEqual(result, { ok: false, reason: 'timeout' });
});

test('a server error gives reason http_error', async () => {
  const { server, url } = await startServer((req, res) => sendJson(res, 500, '{}'));
  const result = await askBackend(url, 'q', 1000);
  await stopServer(server);
  assert.deepEqual(result, { ok: false, reason: 'http_error', status: 500, detail: '' });
});

test('a 503 passes the server detail through', async () => {
  const body = JSON.stringify({ detail: 'OPENAI_API_KEY is not set in backend/.env' });
  const { server, url } = await startServer((req, res) => sendJson(res, 503, body));
  const result = await askBackend(url, 'q', 1000);
  await stopServer(server);
  assert.equal(result.reason, 'http_error');
  assert.equal(result.status, 503);
  assert.match(result.detail, /OPENAI_API_KEY/);
});

test('text that is not JSON gives reason bad_reply', async () => {
  const { server, url } = await startServer((req, res) => sendJson(res, 200, 'not json'));
  const result = await askBackend(url, 'q', 1000);
  await stopServer(server);
  assert.deepEqual(result, { ok: false, reason: 'bad_reply' });
});

test('JSON with a missing field gives reason bad_reply', async () => {
  const { server, url } = await startServer((req, res) =>
    sendJson(res, 200, JSON.stringify({ answer: 'Do this', retrieval_ms: 12 })),
  );
  const result = await askBackend(url, 'q', 1000);
  await stopServer(server);
  assert.deepEqual(result, { ok: false, reason: 'bad_reply' });
});

test('a stopped server gives reason unreachable', async () => {
  const { server, url } = await startServer(() => {});
  await stopServer(server);
  const result = await askBackend(url, 'q', 1000);
  assert.deepEqual(result, { ok: false, reason: 'unreachable' });
});

test('extra fields are sent next to the question', async () => {
  let received = null;
  const { server, url } = await startServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
    });
    req.on('end', () => {
      received = JSON.parse(body);
      sendJson(res, 200, JSON.stringify({ answer: 'ok', retrieval_ms: 1, llm_ms: 1 }));
    });
  });
  try {
    await askBackend(url, 'Hello?', 3000, { session_id: 's1', request_id: 3 });
    assert.deepEqual(received, { session_id: 's1', request_id: 3, question: 'Hello?' });
  } finally {
    await stopServer(server);
  }
});
