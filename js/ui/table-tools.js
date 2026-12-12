// table-tools.js - the screen side of tables: the Table button's size picker, the row/column bar that
// shows while the cursor is inside a table, Tab / Enter between cells, and pasting from a spreadsheet.
// The table maths lives in ../text/table.js; the text editor is only used through its plain contract.
import { findTable, parseTable, formatTable, cellAt, cellRange, makeTable, addRow, deleteRow, addCol, deleteCol, tableFromPaste } from '../text/table.js';

// Where is the cursor in the text? -> the table around it, or null.
function context(ed) {
  const value = ed.getValue(), pos = ed.getCursor();
  const lines = value.split('\n');
  const starts = []; let o = 0;
  for (const l of lines) { starts.push(o); o += l.length + 1; }
  let i = starts.length - 1; while (i > 0 && starts[i] > pos) i--;
  const blk = findTable(lines, i);
  if (!blk) return null;
  const li = i - blk.start;
  const t = parseTable(lines.slice(blk.start, blk.end));
  const from = starts[blk.start], to = starts[blk.end - 1] + lines[blk.end - 1].length;
  const row = Math.min(Math.max(0, li - 1), t.cells.length - 1);     // header line and separator line both count as the header row
  const col = Math.min(cellAt(lines[i], pos - starts[i]), t.aligns.length - 1);
  return { t, from, to, row: li === 0 ? 0 : row, col };
}
export const inTable = (ed) => !!(ed && context(ed));

function put(ed, c, t, row, col) {
  const [a, b] = cellRange(t, row, col);                                  // the cell's text ends up selected, like a spreadsheet
  ed.replaceRange(c.from, c.to, formatTable(t).lines.join('\n'), c.from + a, c.from + b);
}

// A button on the row/column bar: 'next' | 'row+' | 'row-' | 'col+' | 'col-' | 'tidy'
export function tableAction(ed, act) {
  const c = context(ed); if (!c) return false;
  const { t, row, col } = c;
  if (act === 'next') return step(ed, c, 1);
  if (act === 'row+') { const r = addRow(t, row); put(ed, c, r.t, r.row, col); }
  else if (act === 'row-') { const r = deleteRow(t, row); put(ed, c, r.t, r.row, col); }
  else if (act === 'col+') { const r = addCol(t, col); put(ed, c, r.t, row, r.col); }
  else if (act === 'col-') { const r = deleteCol(t, col); put(ed, c, r.t, row, r.col); }
  else put(ed, c, t, row, col);                                         // tidy
  return true;
}

// Move to the next (dir 1) or previous (dir -1) cell; past the last cell a new row is added.
function step(ed, c, dir) {
  let { t, row, col } = c; const n = t.aligns.length;
  col += dir;
  if (col >= n) { col = 0; row++; } else if (col < 0) { col = n - 1; row--; }
  if (row < 0) { row = 0; col = 0; }
  if (row >= t.cells.length) { const r = addRow(t, t.cells.length - 1); t = r.t; row = r.row; }
  put(ed, c, t, row, col);
  return true;
}

// Tab / Shift-Tab / Enter while typing. Returns true when the key was used (the editor then does nothing).
export function tableKey(ed, key) {
  const c = context(ed); if (!c) return false;
  if (key === 'Tab') return step(ed, c, 1);
  if (key === 'Shift-Tab') return step(ed, c, -1);
  let { t, row } = c;                                                   // Enter: same column, next row
  if (row + 1 >= t.cells.length) { const r = addRow(t, t.cells.length - 1); t = r.t; }
  put(ed, c, t, row + 1, c.col);
  return true;
}

// Text in front of a new table so it sits on its own lines.
function lead(value, pos) {
  if (pos === 0) return '';
  const before = value.slice(0, pos);
  if (!before.endsWith('\n')) return '\n\n';
  return before.endsWith('\n\n') ? '' : '\n';
}

export function insertTable(ed, cols, rows) {
  const value = ed.getValue(), pos = ed.getCursor();
  const pre = lead(value, pos), table = makeTable(cols, rows);
  const t = parseTable(table.split('\n'));
  const [a, b] = cellRange(t, 0, 0);
  ed.replaceRange(pos, pos, pre + table + '\n', pos + pre.length + a, pos + pre.length + b);
}

// Pasted cells from Sheets / Excel -> a table (null: paste normally, also when already inside a table).
export function pasteText(ed, text) {
  const md = tableFromPaste(text);
  if (!md || !ed || context(ed)) return null;
  return lead(ed.getValue(), ed.getCursor()) + md + '\n';
}

// The small size picker under the Table button. Tap a square to pick "columns × rows".
let picker = null;
export function closePicker() { if (picker) { picker.remove(); picker = null; } }
export function openPicker(anchor, onPick) {
  closePicker();
  const N = 8;
  picker = document.createElement('div');
  picker.className = 'tbl-picker';
  picker.innerHTML = `<div class="tp-label" data-label>Choose a size</div>
    <div class="tp-grid" style="grid-template-columns:repeat(${N},1fr)">${Array.from({ length: N * N }, (_, i) => `<button class="tp-cell" data-c="${(i % N) + 1}" data-r="${Math.floor(i / N) + 1}" aria-label="${(i % N) + 1} columns, ${Math.floor(i / N) + 1} rows"></button>`).join('')}</div>
    <div class="tp-custom"><label>Columns <input type="number" min="1" max="12" value="3" data-cols></label><label>Rows <input type="number" min="1" max="60" value="3" data-rows></label>
      <button class="btn small primary" data-go>Insert</button></div>`;
  document.body.appendChild(picker);
  const r = anchor.getBoundingClientRect(), pw = picker.offsetWidth;
  picker.style.top = `${r.bottom + 6}px`; picker.style.left = `${Math.max(8, Math.min(r.left, window.innerWidth - pw - 8))}px`;
  const label = picker.querySelector('[data-label]');
  const light = (c, rr) => { picker.querySelectorAll('.tp-cell').forEach((b) => b.classList.toggle('on', +b.dataset.c <= c && +b.dataset.r <= rr)); label.textContent = `${c} columns × ${rr} rows`; };
  picker.addEventListener('pointerover', (e) => { const b = e.target.closest('.tp-cell'); if (b) light(+b.dataset.c, +b.dataset.r); });
  picker.addEventListener('pointerdown', (e) => e.preventDefault() || e.stopPropagation());   // keep the cursor in the note
  picker.addEventListener('click', (e) => {
    const b = e.target.closest('.tp-cell');
    if (b) { closePicker(); return onPick(+b.dataset.c, +b.dataset.r); }
    if (e.target.closest('[data-go]')) { const c = +picker.querySelector('[data-cols]').value || 3, rr = +picker.querySelector('[data-rows]').value || 3; closePicker(); onPick(c, rr); }
  });
  picker.querySelectorAll('input').forEach((i) => i.addEventListener('pointerdown', (e) => e.stopPropagation()));
  setTimeout(() => document.addEventListener('pointerdown', function off(e) { if (!picker || !picker.contains(e.target)) { closePicker(); document.removeEventListener('pointerdown', off); } }), 0);
  document.addEventListener('keydown', function esc(e) { if (e.key === 'Escape') { closePicker(); document.removeEventListener('keydown', esc); } });
}
