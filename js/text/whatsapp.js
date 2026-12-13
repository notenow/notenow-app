// whatsapp.js - turns a markdown note into WhatsApp's own text style, ready to paste into a chat.
// WhatsApp understands: *bold*  _italic_  ~strike~  `code`  ```code block```  "> quote"  "- list"
// It does NOT understand headings, [links](url), tables or checkboxes, so those are rewritten:
//   # title -> *BOLD CAPITALS*, ## and smaller -> *bold*,
//   [x] -> ✅, [ ] -> ⌛, table rows -> `cell` | `cell`
import { parseTaskLine } from './tasks.js';
import { rangeLabel } from '../util/dates.js';

// opts.title: note title to put on top in bold (omit for none). opts.dates: keep task dates (default true).
export function toWhatsApp(md, opts = {}) {
  const lines = String(md || '').replace(/\r\n?/g, '\n').split('\n');
  const out = [];
  let inFence = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s*```/.test(line)) { inFence = !inFence; out.push('```'); continue; }
    if (inFence) { out.push(line); continue; }
    let m;
    if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) out.push('———');
    else if ((m = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line))) out.push(heading(m[1].length, plain(m[2])));
    else if (/^\s*>/.test(line)) out.push('> ' + inline(line.replace(/^\s*>+\s?/, '')));
    else if (parseTaskLine(line)) out.push(taskLine(line, opts.dates !== false));
    else if ((m = /^(\s*)[-*+]\s+(.*)$/.exec(line))) out.push(`${indent(m[1])}• ${inline(m[2])}`);
    else if ((m = /^(\s*)(\d+)[.)]\s+(.*)$/.exec(line))) out.push(`${indent(m[1])}${m[2]}. ${inline(m[3])}`);
    else if (line.includes('|') && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(lines[i + 1])) {
      out.push(cells(line).map(cell).join(' | ')); i++;      // header row; skip the --- row
    } else if (line.includes('|') && /^\s*\|.*\|\s*$/.test(line)) out.push(cells(line).map(cell).join(' | '));
    else out.push(inline(line));
  }
  let text = out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  if (opts.title) text = `${bold(opts.title)}\n\n${text}`.trim();
  return text;
}

// Headings: # = *BOLD CAPITALS*, ## and smaller = *bold*.
function heading(level, t) { return bold(level === 1 ? t.toUpperCase() : t); }
// A table cell is shown in code marks: `subject` | `subject`
const cell = (c) => { const t = inline(c).replace(/`/g, '').trim(); return t ? `\`${t}\`` : ''; };
const indent = (s) => '  '.repeat(Math.floor(s.replace(/\t/g, '    ').length / 2));
const cells = (l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
// *text*, without spaces just inside the stars (WhatsApp ignores bold with spaces there)
function bold(t) { t = t.trim(); return t ? `*${t.replace(/\*/g, '')}*` : ''; }
// text without markdown marks (used inside headings, which become bold lines)
function plain(t) { return inline(t).replace(/[*_~]/g, ''); }

function taskLine(line, withDates) {
  const t = parseTaskLine(line);
  const when = withDates && t.start ? ` (${rangeLabel(t.start, t.due)})` : '';
  return `${indent(t.indent)}${t.done ? '✅' : '⌛'} ${inline(t.text)}${when}`;
}

function inline(text) {
  const keep = [];
  const hold = (s) => { keep.push(s); return `\u0000${keep.length - 1}\u0000`; };
  let s = text.replace(/`([^`]+)`/g, (_, c) => hold('`' + c + '`'));
  s = s.replace(/\[\[([^\]\n|]+)(?:\|([^\]\n]*))?\]\]/g, (_, t, a) => (a || t).trim());          // [[wiki links]] -> plain words
  s = s.replace(/!\[([^\]]*)\]\(img:[\w-]+\)/g, (_, a) => hold(`📷 ${a || 'Photo'}`));                              // attached photos cannot travel as text
  s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, a, u) => hold(a ? `${a} ${u}` : u));            // pictures -> their address
  s = s.replace(/\[([^\]]+)\]\(((?:https?:\/\/|mailto:)[^)\s]+)\)/g, (_, t, u) => hold(t.trim() === u ? u : `${t} (${u})`));
  s = s.replace(/\*\*\*([^*]+)\*\*\*/g, (_, t) => hold(`*_${t.trim()}_*`));
  s = s.replace(/\*\*([^*]+)\*\*|__([^_]+)__/g, (_, a, b) => hold(`*${(a || b).trim()}*`));          // bold
  s = s.replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\w)/g, (_, pre, t) => `${pre}_${t.trim()}_`);     // *italic* -> _italic_
  s = s.replace(/~~([^~]+)~~/g, (_, t) => `~${t.trim()}~`);
  s = s.replace(/<\/?u>/g, '');                                                                  // WhatsApp has no underline
  return s.replace(/\u0000(\d+)\u0000/g, (_, n) => keep[+n]);
}
