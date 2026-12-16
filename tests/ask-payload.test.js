// ask-payload.test.js
// Checks that a help request always carries every field John's backend needs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildAskFields } from '../src/assistant/ask-payload.js';
import { REQUIRED_REQUEST_KEYS } from '../src/assistant/backend-contract.js';

const QUESTION = 'What should I do next?';

test('an empty snapshot still gives every required field', () => {
  const body = { ...buildAskFields(), question: QUESTION };
  for (const key of REQUIRED_REQUEST_KEYS) {
    assert.ok(key in body, `missing ${key}`);
  }
});

test('camelCase input becomes snake_case output', () => {
  const fields = buildAskFields({
    sessionId: 's1',
    requestId: 7,
    tMs: 1200,
    currentStep: 'case-a-connect-scale',
    perf: { fps: 90, frameMsAvg: 11, frameMsMax: 20 },
    hintLevel: 2,
  });
  assert.equal(fields.session_id, 's1');
  assert.equal(fields.request_id, 7);
  assert.equal(fields.t_ms, 1200);
  assert.equal(fields.current_step, 'case-a-connect-scale');
  assert.deepEqual(fields.perf, { fps: 90, frame_ms_avg: 11, frame_ms_max: 20 });
  assert.equal(fields.hint_level, 2);
});

test('an event keeps its four fields in the backend shape', () => {
  const fields = buildAskFields({
    previousAction: { tMs: 5, type: 'grab', subject: 'mass-1', detail: '' },
    recentEvents: [{ tMs: 5, type: 'grab', subject: 'mass-1', detail: '' }],
  });
  assert.deepEqual(fields.previous_action, { t_ms: 5, type: 'grab', subject: 'mass-1', detail: '' });
  assert.deepEqual(fields.recent_events, [{ t_ms: 5, type: 'grab', subject: 'mass-1', detail: '' }]);
});

test('hint_level is left out when no level is given', () => {
  assert.equal('hint_level' in buildAskFields(), false);
});

test('an unknown condition or question type is refused', () => {
  assert.throws(() => buildAskFields({ condition: 'guess' }), RangeError);
  assert.throws(() => buildAskFields({ questionType: 'guess' }), RangeError);
});
