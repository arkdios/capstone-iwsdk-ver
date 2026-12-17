// guide-pages.test.js
// Checks the guide text: every page has text, stays short enough for the panel,
// and uses only characters the panel font is sure to have.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LAB_GUIDE_PAGES, WALL_NOTES, clampPage } from '../src/logic/guide-pages.js';
import { LAB5_CASES } from '../src/logic/lab5-cases.js';

const MAX_BODY_CHARS = 420; // about 7 lines on the panel
const SAFE_TEXT = /^[\x20-\x7E\n°]*$/; // ASCII, new lines and the degree sign

test('every guide page has a step, a title and a short body', () => {
  assert.ok(LAB_GUIDE_PAGES.length >= 10);
  for (const page of LAB_GUIDE_PAGES) {
    assert.ok(page.step && page.title && page.body, JSON.stringify(page));
    assert.ok(page.body.length <= MAX_BODY_CHARS, `${page.title}: ${page.body.length} characters`);
  }
});

test('the paragraphs fit the slots of the panels (6 for the guide, 5 for a wall note)', () => {
  for (const page of LAB_GUIDE_PAGES) assert.ok(page.body.split('\n').length <= 6, page.title);
  for (const note of Object.values(WALL_NOTES)) assert.ok(note.body.split('\n').length <= 5, note.title);
});

test('all text uses only safe characters', () => {
  const texts = [
    ...LAB_GUIDE_PAGES.flatMap((page) => [page.step, page.title, page.body]),
    ...Object.values(WALL_NOTES).flatMap((note) => [note.title, note.body]),
  ];
  for (const text of texts) assert.match(text, SAFE_TEXT, text);
});

test('the Table 1 page lists the angles and masses of every case in the data', () => {
  const page = LAB_GUIDE_PAGES.find((entry) => entry.title.startsWith('Table 1'));
  for (const lab of LAB5_CASES) {
    const line = page.body.split('\n').find((text) => text.startsWith(`${lab.id}:`));
    assert.ok(line, `case ${lab.id} is missing`);
    for (const load of lab.loads) {
      assert.ok(line.includes(`${load.angleDeg}°`), `${lab.id}: ${load.angleDeg}`);
      assert.ok(line.includes(`${Math.round(load.massKg * 1000)} g`), `${lab.id}: ${load.massKg}`);
    }
  }
});

test('clampPage keeps the page inside the guide', () => {
  assert.equal(clampPage(-3), 0);
  assert.equal(clampPage(999), LAB_GUIDE_PAGES.length - 1);
  assert.equal(clampPage(4), 4);
});
