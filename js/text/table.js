// table.js - everything about markdown tables, as plain text-in / text-out helpers (no screen code):
// make one, find the one under the cursor, move between cells, add or remove rows and columns,
// tidy the columns, and turn cells copied from Google Sheets / Excel into a table.

// ---- reading -------------------------------------------------------------------------------------

const SEP = /^\s*\|?\s*:?-{1,}:?\s*(\|\s*:?-{1,}:?\s*)*\|?\s*$/;
export const isSeparator = (l) => l.includes('-') && SEP.test(l) && (l.includes('|') || /^\s*:?-{3,}/.test(l));

// "a | b" or "| a | b |" -> ['a','b']  ("\|" stays inside a cell)
export function splitRow(line) {
  let s = line.trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|') && !s.endsWith('\\|')) s = s.slice(0, -1);
  const cells = []; let cur = '';
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '\\' && s[i + 1] === '|') { cur += '\\|'; i++; }
    else if (s[i] === '|') { cells.push(cur.trim()); cur = ''; }
    else cur += s[i];
  }
  cells.push(cur.trim());
  return cells;
}

// Finds the table that line number `i` belongs to: {start, end} (end is one past the last line), or null.
export function findTable(lines, i) {
  const rowish = (l) => l !== undefined && l.trim() !== '' && l.includes('|');
  if (!rowish(lines[i])) return null;
  let a = i, b = i;
  while (a > 0 && rowish(lines[a - 1])) a--;
  while (b + 1 < lines.length && rowish(lines[b + 1])) b++;
  // the table starts at the header line that has a separator line right under it
  for (let s = a; s < b; s++) if (isSeparator(lines[s + 1]) && !isSeparator(lines[s])) { if (i >= s) return { start: s, end: b + 1 }; }
  return null;
}

// Lines of a table -> { cells: rows (header first, separator left out), aligns: ['l'|'c'|'r'|''] }
export function parseTable(lines) {
  const head = splitRow(lines[0]);
  const aligns = splitRow(lines[1]).map((c) => (c.startsWith(':') && c.endsWith(':') ? 'c' : c.endsWith(':') ? 'r' : c.startsWith(':') ? 'l' : ''));
  const n = head.length;
  const cells = [head, ...lines.slice(2).map(splitRow)].map((r) => { const o = r.slice(0, n); while (o.length < n) o.push(''); return o; });
  while (aligns.length < n) aligns.push('');
  return { cells, aligns: aligns.slice(0, n) };
}

// Which cell is the cursor in? line = which line of the table (0 = header, 1 = separator), col = character in that line.
export function cellAt(lineText, col) {
  const s = lineText;
  let idx = s.trimStart().startsWith('|') ? -1 : 0;
  for (let i = 0; i < Math.min(col, s.length); i++) {
    if (s[i] === '\\' && s[i + 1] === '|') { i++; continue; }
    if (s[i] === '|') idx++;
  }
  return Math.max(0, idx);
}

// ---- writing -------------------------------------------------------------------------------------

// How wide text looks: Chinese / Japanese / full-width characters take two spaces.
export function textWidth(t) { let w = 0; for (const ch of t) { const c = ch.codePointAt(0); w += (c >= 0x1100 && (c <= 0x115f || (c >= 0x2e80 && c <= 0xa4cf) || (c >= 0xac00 && c <= 0xd7a3) || (c >= 0xf900 && c <= 0xfaff) || (c >= 0xfe30 && c <= 0xfe6f) || (c >= 0xff00 && c <= 0xff60) || (c >= 0xffe0 && c <= 0xffe6))) ? 2 : 1; } return w; }
const pad = (t, w, a) => { const gap = Math.max(0, w - textWidth(t)); return a === 'r' ? ' '.repeat(gap) + t : a === 'c' ? ' '.repeat(gap >> 1) + t + ' '.repeat(gap - (gap >> 1)) : t + ' '.repeat(gap); };
const MAX_PAD = 28;       // a very long cell does not stretch every other row

// Rows -> neat text lines (columns lined up). Also tells where each cell's text starts (for the cursor).
export function formatTable({ cells, aligns }) {
  const n = aligns.length;
  const widths = Array.from({ length: n }, (_, c) => Math.max(3, Math.min(MAX_PAD, Math.max(...cells.map((r) => textWidth(r[c]))))));
  const sep = widths.map((w, c) => { const a = aligns[c]; const d = '-'.repeat(Math.max(3, w)); return a === 'c' ? ':' + d.slice(2) + ':' : a === 'r' ? d.slice(1) + ':' : a === 'l' ? ':' + d.slice(1) : d; });
  const lines = []; const starts = [];
  cells.forEach((r, ri) => {
    let line = '|'; const st = [];
    r.forEach((t, c) => { const p = pad(t, widths[c], ri === 0 ? '' : aligns[c]); st.push([line.length + 1 + (t === '' ? 0 : p.length - p.trimStart().length), t.length]); line += ` ${p} |`; });
    lines.push(line); starts.push(st);
    if (ri === 0) lines.push(`| ${sep.join(' | ')} |`);
  });
  // starts[row] = column of each cell's text; lines[] include the separator at index 1
  return { lines, starts };
}

// Where a cell's text sits, counted from the start of the table text: [from, to]. row 0 = header, 1 = first body row.
export function cellRange(t, row, col) {
  const f = formatTable(t);
  const li = row === 0 ? 0 : row + 1;
  let off = 0; for (let i = 0; i < li; i++) off += f.lines[i].length + 1;
  const [s, len] = f.starts[row][col];
  return [off + s, off + s + len];
}
export const cellOffset = (t, row, col) => cellRange(t, row, col)[0];

export function makeTable(cols, rows) {
  const c = Math.max(1, Math.min(12, cols | 0)), r = Math.max(1, Math.min(60, rows | 0));
  const cells = [Array.from({ length: c }, (_, i) => `Column ${i + 1}`), ...Array.from({ length: r }, () => Array(c).fill(''))];
  return formatTable({ cells, aligns: Array(c).fill('') }).lines.join('\n');
}

// ---- changing a table (each gives a new table and where the cursor should go) ----------------------

export const addRow = (t, row) => { const cells = [...t.cells]; cells.splice(row + 1, 0, Array(t.aligns.length).fill('')); return { t: { ...t, cells }, row: row + 1 }; };
export function deleteRow(t, row) { if (row === 0 || t.cells.length <= 2) return { t, row }; const cells = t.cells.filter((_, i) => i !== row); return { t: { ...t, cells }, row: Math.min(row, cells.length - 1) }; }
export function addCol(t, col) {
  const cells = t.cells.map((r, i) => { const o = [...r]; o.splice(col + 1, 0, i === 0 ? `Column ${col + 2}` : ''); return o; });
  const aligns = [...t.aligns]; aligns.splice(col + 1, 0, '');
  return { t: { cells, aligns }, col: col + 1 };
}
export function deleteCol(t, col) {
  if (t.aligns.length <= 1) return { t, col };
  return { t: { cells: t.cells.map((r) => r.filter((_, i) => i !== col)), aligns: t.aligns.filter((_, i) => i !== col) }, col: Math.min(col, t.aligns.length - 2) };
}

// ---- cells copied from a spreadsheet -----------------------------------------------------------------

// Text copied from Google Sheets / Excel has tabs between cells. Returns a markdown table, or null if it is not that.
export function tableFromPaste(text) {
  const t = String(text || '').replace(/\r\n?/g, '\n');
  if (!t.includes('\t')) return null;
  const rows = parseTsv(t);
  if (rows.length < 2 || Math.max(...rows.map((r) => r.length)) < 2) return null;
  const n = Math.max(...rows.map((r) => r.length));
  const clean = (c) => c.replace(/\n/g, ' ').replace(/\|/g, '\\|').trim();
  const cells = rows.map((r) => { const o = r.map(clean); while (o.length < n) o.push(''); return o; });
  return formatTable({ cells, aligns: Array(n).fill('') }).lines.join('\n');
}
// Tab-separated values; "quoted cells" may hold new lines and doubled quotes (that is how Sheets copies them).
function parseTsv(t) {
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) { if (ch === '"' && t[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
    else if (ch === '"' && cur === '') q = true;
    else if (ch === '\t') { row.push(cur); cur = ''; }
    else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
    else cur += ch;
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  return rows;
}
