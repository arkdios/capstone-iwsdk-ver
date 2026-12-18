// measurement-table.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { TABLE1_HEADER, latestPerCase, logRows, table1Rows, toCsv, toTsv } from '../src/logic/measurement-table.js';

const CASE_A = {
  time: '2026-12-18T10:00:00.000Z',
  caseId: 'A',
  loads: [
    { pulleyId: 'pulley-1', angleDeg: 30, massKg: 0.2 },
    { pulleyId: 'pulley-2', angleDeg: 120, massKg: 0.2 },
  ],
  forceN: 2.7721,
  forceErrorN: 0.05,
  angleDeg: 255.04,
  angleErrorDeg: 0.51,
  ringOffsetMm: 0.4,
};

test('Table 1 rows: two set rows and one measured row per case', () => {
  const rows = table1Rows([CASE_A]);
  assert.deepEqual(rows[0], TABLE1_HEADER);
  assert.deepEqual(rows[1].slice(0, 5), ['A', '0.200', '1.960', '', '30.0']);
  assert.deepEqual(rows[2].slice(0, 5), ['A', '0.200', '1.960', '', '120.0']);
  assert.deepEqual(rows[3].slice(0, 5), ['A', '--', '2.77', '0.05', '255.0']);
});

test('only the newest record of a case goes in the table, cases in A to D order', () => {
  const older = { ...CASE_A, forceN: 1 };
  const caseB = { ...CASE_A, caseId: 'B' };
  const picked = latestPerCase([caseB, older, CASE_A]);
  assert.deepEqual(picked.map((record) => record.caseId), ['A', 'B']);
  assert.equal(picked[0].forceN, CASE_A.forceN);
});

test('tab text puts each value in its own Excel cell', () => {
  const text = toTsv([['a', 'b'], ['1', '2']]);
  assert.equal(text, 'a\tb\n1\t2');
});

test('CSV quotes cells with commas or quotes', () => {
  assert.equal(toCsv([['x, y', 'say "hi"'], ['1', '2']]), '"x, y","say ""hi"""\r\n1,2');
});

test('the log keeps every record with its pulleys', () => {
  const rows = logRows([CASE_A, CASE_A]);
  assert.equal(rows.length, 3);
  assert.match(rows[1][7], /pulley-1 30° 0.200 kg; pulley-2 120° 0.200 kg/);
});
