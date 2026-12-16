// markdown.js - turns markdown text into safe HTML for the preview.
// Supports: headings, paragraphs, bold/italic/strike, code, links, lists, task lists,
// quotes, tables, rules, [[wiki links]] and #tags. All text is escaped first.
import { esc } from '../util/dom.js';
import { parseTaskLine } from './tasks.js';
import { rangeLabel } from '../util/dates.js';
import { normTitle } from './links.js';

const BLOCK_START = /^(\s{0,3}#{1,6}\s|\s*```|\s*>|\s*([-*+]|\d+[.)])\s|\s*(-{3,}|\*{3,}|_{3,})\s*$)/;

// opts.titles: Set of lower-case note titles (to mark broken wiki links)
export function renderMarkdown(src, opts = {}) {
  const lines = String(src || '').replace(/\r\n?/g, '\n').split('\n');
  return blocks(lines, 0, opts);
}

function blocks(lines, base, opts) {
  let html = '';
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }

    let m;
    if ((m = /^\s*```(.*)$/.exec(line))) {                       // code block
      const buf = []; i++;
      while (i < lines.length && !/^\s*```/.test(lines[i])) buf.push(lines[i++]);
      i++;
      html += `<pre><code>${esc(buf.join('\n'))}</code></pre>`;
    } else if ((m = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line))) { // heading
      const n = m[1].length;
      html += `<h${n} data-line="${base + i}">${inline(m[2], opts)}</h${n}>`; i++;
    } else if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {      // rule
      html += '<hr>'; i++;
    } else if (/^\s*>/.test(line)) {                             // quote
      const buf = []; const start = i;
      while (i < lines.length && /^\s*>/.test(lines[i])) buf.push(lines[i++].replace(/^\s*> ?/, ''));
      html += `<blockquote>${blocks(buf, base + start, opts)}</blockquote>`;
    } else if (/^\s*([-*+]|\d+[.)])\s/.test(line)) {             // list
      const items = [];
      while (i < lines.length && /^\s*([-*+]|\d+[.)])\s/.test(lines[i])) {
        const mm = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/.exec(lines[i]);
        items.push({ indent: mm[1].replace(/\t/g, '    ').length, ordered: /\d/.test(mm[2]), raw: lines[i], text: mm[3], line: base + i });
        i++;
      }
      // a checkbox with no text, then the text as a paragraph below it (common in pasted lists): show the text beside the box
      const last = items[items.length - 1], lt = parseTaskLine(last.raw);
      if (lt && !lt.text) {
        let j = i; while (j < lines.length && !lines[j].trim()) j++;
        const buf = []; while (j < lines.length && lines[j].trim() && !BLOCK_START.test(lines[j]) && !(buf.length === 0 && /^\s*\|/.test(lines[j]))) buf.push(lines[j++].trim());
        if (buf.length) { last.raw = `${last.raw.replace(/\s+$/, '')} ${buf.join(' ')}`; i = j; }
      }
      html += renderList(items, opts);
    } else if (line.includes('|') && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(lines[i + 1])) { // table
      const head = cells(line); i += 2;
      const rows = [];
      while (i < lines.length && lines[i].includes('|') && lines[i].trim()) rows.push(cells(lines[i++]));
      html += '<table><thead><tr>' + head.map((c) => `<th>${inline(c, opts)}</th>`).join('') + '</tr></thead><tbody>' +
        rows.map((r) => '<tr>' + r.map((c) => `<td>${inline(c, opts)}</td>`).join('') + '</tr>').join('') + '</tbody></table>';
    } else {                                                     // paragraph
      const buf = [];
      while (i < lines.length && lines[i].trim() && !(buf.length && BLOCK_START.test(lines[i]))) buf.push(lines[i++]);
      html += `<p>${buf.map((l) => inline(l, opts)).join('<br>')}</p>`;
    }
  }
  return html;
}

function cells(line) { return line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()); }

// Nested lists: items with a bigger indent become children of the item before them.
function renderList(items, opts) {
  let pos = 0;
  function level(indent) {
    const ordered = items[pos].ordered;
    let out = '';
    while (pos < items.length && items[pos].indent >= indent) {
      if (items[pos].indent > indent) { out += level(items[pos].indent); continue; }
      const it = items[pos++];
      const task = parseTaskLine(it.raw);
      let body;
      if (task) {
        const chips = (task.start ? `<button type="button" class="task-date" data-edit-line="${it.line}">${esc(rangeLabel(task.start, task.due))}</button>` : '') +   // no "+ date" chip in the preview
          (task.cal ? `<span class="task-cal">${task.eventId ? 'On calendar' : 'Waiting for calendar'}</span>` : '');
        body = `<label class="task${task.done ? ' done' : ''}"><input type="checkbox" data-line="${it.line}"${task.done ? ' checked' : ''}> <span class="task-text">${inline(task.text, opts)}</span>${chips}</label>`;
      } else body = inline(it.text, opts);
      let sub = '';
      if (pos < items.length && items[pos].indent > it.indent) sub = level(items[pos].indent);
      out += `<li${task ? ' class="task-item"' : ''}>${body}${sub}</li>`;
    }
    return `<${ordered ? 'ol' : 'ul'}>${out}</${ordered ? 'ol' : 'ul'}>`;
  }
  return level(items[0].indent);
}

// Inline formatting. Code spans are set aside first so their text stays as typed.
function inline(text, opts) {
  const keep = [];
  let s = text.replace(/`([^`]+)`/g, (_, c) => { keep.push(`<code>${esc(c)}</code>`); return `\u0000${keep.length - 1}\u0000`; });
  s = esc(s);
  s = s.replace(/\[\[([^\]\n|]+)(?:\|([^\]\n]*))?\]\]/g, (_, t, alias) => {
    const title = t.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
    const missing = opts.titles && !opts.titles.has(normTitle(title));
    keep.push(`<a href="#" class="wikilink${missing ? ' missing' : ''}" data-title="${esc(title)}">[[${alias ? alias : t}]]</a>`);
    return `\u0000${keep.length - 1}\u0000`;
  });
  s = s.replace(/!\[([^\]]*)\]\(img:([\w-]+)\)/g, (_, alt, id) => { keep.push(`<img class="note-img" data-img="${id}" alt="${alt}">`); return `\u0000${keep.length - 1}\u0000`; });   // attached photos (see data/images.js)
  s = s.replace(/\[([^\]]+)\]\(((?:https?:\/\/|mailto:)[^)\s]+)\)/g, (_, t, u) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${t}</a>`);
  s = s.replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, (_, a, u) => `${a}<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`);
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*\w])\*([^*\s][^*]*)\*(?!\w)/g, '$1<em>$2</em>')
    .replace(/(^|[^\w])_([^_\s][^_]*)_(?!\w)/g, '$1<em>$2</em>')
    .replace(/~~([^~]+)~~/g, '<del>$1</del>')
    .replace(/&lt;u&gt;(.+?)&lt;\/u&gt;/g, '<u>$1</u>');
  s = s.replace(/(^|[\s(])#((?=[\p{L}\p{N}_\/-]*\p{L})[\p{L}\p{N}_\/-]+)/gu, '$1<a href="#" class="tag" data-tag="$2">#$2</a>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, n) => keep[+n]);
}
