// backend-url.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveBackend } from '../src/assistant/backend-url.js';

test('npm run dev on localhost goes through the Vite proxy', () => {
  const backend = resolveBackend({ hostname: 'localhost', search: '' });
  assert.equal(backend.askUrl, '/rag/ask');
  assert.equal(backend.healthUrl, '/rag/health');
});

test('a Quest on the LAN dev server also uses the proxy', () => {
  assert.equal(resolveBackend({ hostname: '192.168.1.20', search: '' }).base, '/rag');
});

test('GitHub Pages calls the backend on the same laptop', () => {
  assert.equal(resolveBackend({ hostname: 'arkdios.github.io', search: '' }).askUrl, 'http://127.0.0.1:8000/ask');
});

test('?backend= wins, with or without /ask and a slash', () => {
  const backend = resolveBackend({ hostname: 'arkdios.github.io', search: '?backend=https://lab.example.org/ask/', saved: 'http://x' });
  assert.equal(backend.askUrl, 'https://lab.example.org/ask');
  assert.equal(backend.fromQuery, true);
});

test('a remembered address is used when there is no ?backend=', () => {
  assert.equal(resolveBackend({ hostname: 'arkdios.github.io', search: '', saved: 'http://10.0.0.5:8000' }).askUrl, 'http://10.0.0.5:8000/ask');
});
