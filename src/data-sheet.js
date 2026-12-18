// data-sheet.js
// The recorded data as a table, with the buttons to take it to Excel:
// - Copy for Excel: tab-separated text. Click the first cell of your sheet and paste.
// - Download CSV: a file Excel opens. The full log has every record, not only the newest per case.
// Used by the Data window (lab-hud.js) and the finish screen (finish-screen.js).
import { labState } from './lab-state.js';
import { logRows, table1Rows, toCsv, toTsv } from './logic/measurement-table.js';
import { createButton, createElement } from './page-overlay.js';

const BOM = '\uFEFF'; // tells Excel the file is UTF-8, so the degree sign shows right

// Starts a download of a text file.
function downloadText(fileName, text, type) {
  const url = URL.createObjectURL(new Blob([BOM + text], { type }));
  const link = createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Copies text. Falls back to a selected text box when the clipboard is blocked.
async function copyText(text, status) {
  try {
    await navigator.clipboard.writeText(text);
    status.textContent = 'Copied. In Excel, click the first cell and paste (Ctrl+V).';
  } catch {
    const box = createElement('textarea');
    box.value = text;
    box.style.cssText = 'width:100%;height:120px;margin-top:6px';
    status.replaceChildren('Copy was blocked. Select the text below and copy it (Ctrl+C):', box);
    box.select();
  }
}

// Draws rows (header first) as an HTML table.
function buildTable(rows) {
  const table = createElement('table', 'hud-table');
  const head = createElement('tr');
  rows[0].forEach((label) => head.append(createElement('th', '', label)));
  table.append(head);
  for (const row of rows.slice(1)) {
    const line = createElement('tr');
    row.forEach((value) => line.append(createElement('td', '', value)));
    table.append(line);
  }
  return table;
}

/**
 * Fills `container` with the data table and its buttons. Call it again to refresh.
 * @param {HTMLElement} container
 */
export function renderDataSheet(container) {
  const rows = table1Rows(labState.records);
  const status = createElement('div', 'hud-muted');
  const wrap = createElement('div', 'hud-table-wrap');
  if (rows.length === 1) {
    wrap.append(createElement('p', 'hud-muted', 'Nothing recorded yet. Balance the ring, then press Record.'));
  } else {
    wrap.append(buildTable(rows));
  }
  const note = createElement(
    'p',
    'hud-muted',
    'Mass rows: set values (force = mass x 9.8 N/kg). Spring scale row: your measurement and its error. ' +
      'The Error of the masses comes from the lab manual. Only the newest record of each case is shown.',
  );
  const buttons = createElement('div', 'hud-row');
  const hasData = rows.length > 1;
  const copy = createButton('Copy for Excel', () => copyText(toTsv(rows), status), 'primary');
  const csv = createButton('Download CSV', () => downloadText('lab5-table1.csv', toCsv(rows), 'text/csv'));
  const log = createButton('Download full log', () => downloadText('lab5-all-records.csv', toCsv(logRows(labState.records)), 'text/csv'));
  for (const button of [copy, csv, log]) button.disabled = !hasData;
  buttons.append(copy, csv, log);
  container.replaceChildren(wrap, note, buttons, status);
}
