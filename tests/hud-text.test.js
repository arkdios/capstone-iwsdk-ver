// hud-text.test.js
// Checks the short lines shared by the page HUD and the VR panel, and the page's spring scale box.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  caseSummary,
  panelText,
  readyText,
  savedRecordText,
  savedText,
  scaleBoxText,
  stepText,
} from '../src/logic/hud-text.js';
import { LAB5_CASES } from '../src/logic/lab5-cases.js';
import { STAGES } from '../src/logic/lab5-steps.js';

const PANEL_SAFE = /^[\x20-\x7E°]*$/;

test('caseSummary lists each load as angle and grams', () => {
  const caseA = LAB5_CASES.find((lab) => lab.id === 'A');
  assert.match(caseSummary(caseA), /^Case A: \d+° \d+ g, /);
});

test('stepText gives the step number, or the done line', () => {
  assert.match(stepText('done'), /^Case saved/);
  assert.match(stepText(STAGES[0]), /^Step 1 of 4: /);
});

test('readyText shows the kept reading once Record can save it', () => {
  const monitor = { ready: true, balancedNow: false, stage: 'record', reading: { scaleReadingN: 2.7712, scaleAngleDeg: 254.6 } };
  assert.equal(readyText(monitor, 'let go'), 'Balanced reading kept: 2.77 N at 255°. You can let go. Press Record.');
  assert.match(readyText({ ...monitor, balancedNow: true }), /^Balanced: 2\.77 N at 255°\. Press Record\.$/);
  assert.equal(readyText({ ready: false, stage: 'connect-scale' }), 'Record turns on when every line has a tick.');
});

test('savedText and savedRecordText', () => {
  assert.equal(savedText([], ['A', 'B']), 'Recorded: none yet (of A, B)');
  assert.equal(savedText(['A'], ['A', 'B']), 'Recorded: A (of A, B)');
  const record = { caseId: 'B', forceN: 3.1, forceErrorN: 0.05, angleDeg: 200 };
  assert.equal(savedRecordText(record), 'Saved Case B: 3.10 ± 0.05 N at 200.0°');
  assert.equal(savedRecordText(record, '+/-'), 'Saved Case B: 3.10 +/- 0.05 N at 200.0°');
});

test('panelText keeps only what the 3D panel font draws, and cuts long text', () => {
  const text = panelText('“Pull” — about 2.8 N ± 0.05… 🙂');
  assert.match(text, PANEL_SAFE);
  assert.equal(text, '"Pull" - about 2.8 N +/- 0.05...');
  const long = panelText('x'.repeat(400), 20);
  assert.equal(long.length, 20);
  assert.ok(long.endsWith('...'));
});

test('scaleBoxText: not hooked on, a normal pull, and the 6 N end', () => {
  assert.deepEqual(scaleBoxText({ attached: false, forceN: 0, angleDeg: 0 }), {
    force: '-- N',
    detail: 'Not hooked on yet. Drag the scale onto the third string.',
  });
  assert.deepEqual(scaleBoxText({ attached: true, forceN: 2.7712, angleDeg: 254.64 }), {
    force: '2.77 N',
    detail: 'String angle: 254.6°',
  });
  assert.equal(scaleBoxText({ attached: true, forceN: 6, angleDeg: 90 }).force, '6.00 N');
  assert.match(scaleBoxText({ attached: true, forceN: 6, angleDeg: 90 }).detail, /6 N end/);
});
