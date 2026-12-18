// measurement-table.js
// Turns recorded measurements into the rows of the lab's Excel table (Table 1, slide 16), and
// into text that Excel takes: tab-separated (for Copy, then paste) or CSV (for Download).
// Pure: no engine imports.
import { LAB5_CASES } from './lab5-cases.js';

export const GRAVITY_FOR_TABLE = 9.8; // the same g the simulation uses for the hanging masses

// The first five columns are the ones of Table 1, in its order, so they paste straight in.
// The last column only says where each number comes from.
export const TABLE1_HEADER = ['Case', 'Mass (kg)', 'Force (N)', 'Error (N)', 'Angle (°)', 'Where it comes from'];

export const LOG_HEADER = [
  'Time',
  'Case',
  'Scale force (N)',
  'Force error (N)',
  'Scale angle (°)',
  'Angle error (°)',
  'Ring offset (mm)',
  'Pulleys',
];

/**
 * The newest record of each case, in case order (A, B, C, D). Cases with no record are left out.
 * @param {object[]} records Every record, oldest first.
 */
export function latestPerCase(records) {
  return LAB5_CASES.map((lab) => records.filter((record) => record.caseId === lab.id).at(-1)).filter(Boolean);
}

/**
 * Table 1 rows (header first): one row for each hanging mass (set values), then one row for the
 * spring scale (measured values). The student computes the other columns in Excel.
 * @param {object[]} records Every record, oldest first. Only the newest of each case is used.
 * @returns {string[][]}
 */
export function table1Rows(records) {
  const rows = [TABLE1_HEADER];
  for (const record of latestPerCase(records)) {
    record.loads.forEach((load, index) => {
      rows.push([
        record.caseId,
        load.massKg.toFixed(3),
        (load.massKg * GRAVITY_FOR_TABLE).toFixed(3),
        '',
        load.angleDeg.toFixed(1),
        `set: pulley ${index + 1}, hanging mass x g`,
      ]);
    });
    rows.push([
      record.caseId,
      '--',
      record.forceN.toFixed(2),
      record.forceErrorN.toFixed(2),
      record.angleDeg.toFixed(1),
      'measured: spring scale',
    ]);
  }
  return rows;
}

/** Every record, one row each (header first), for the full log. */
export function logRows(records) {
  return [
    LOG_HEADER,
    ...records.map((record) => [
      record.time,
      record.caseId,
      record.forceN.toFixed(3),
      record.forceErrorN.toFixed(3),
      record.angleDeg.toFixed(1),
      record.angleErrorDeg.toFixed(2),
      record.ringOffsetMm.toFixed(1),
      record.loads.map((load) => `${load.pulleyId} ${load.angleDeg}° ${load.massKg.toFixed(3)} kg`).join('; '),
    ]),
  ];
}

/** Tab-separated text: paste it into Excel and every value lands in its own cell. */
export function toTsv(rows) {
  return rows.map((row) => row.join('\t')).join('\n');
}

// A CSV cell: quoted when it holds a comma, a quote or a new line.
function csvCell(value) {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/** CSV text with Windows line ends, which Excel opens directly. */
export function toCsv(rows) {
  return rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
}
