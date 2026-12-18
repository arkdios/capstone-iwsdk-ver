// backend-status.test.js
// Checks the one-line backend status the page shows.
import test from 'node:test';
import assert from 'node:assert/strict';
import { describeHealth } from '../src/assistant/backend-status.js';

test('no answer means off, and names where the page looked', () => {
  const status = describeHealth(null, '/rag');
  assert.equal(status.on, false);
  assert.match(status.text, /no backend at \/rag/);
});

test('a backend without a key is off and says where the key goes', () => {
  const status = describeHealth({ status: 'ok', chunks: 22, model: 'gpt-6-luna', has_key: false }, '/rag');
  assert.equal(status.on, false);
  assert.match(status.text, /backend\/\.env/);
});

test('a key and an index means on, with the model and the chunk count', () => {
  const status = describeHealth({ status: 'ok', chunks: 22, model: 'gpt-6-luna', has_key: true }, '/rag');
  assert.equal(status.on, true);
  assert.match(status.text, /gpt-6-luna, 22 lab manual chunks/);
});

test('a key without an index is on, but says the manual is missing', () => {
  const status = describeHealth({ status: 'ok', chunks: 0, model: 'gpt-6-luna', has_key: true }, '/rag');
  assert.equal(status.on, true);
  assert.match(status.text, /no lab manual index/);
});
