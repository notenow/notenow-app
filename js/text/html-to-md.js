// html-to-md.js - turns a piece of a web page (an EPUB chapter) into markdown text.
// opts.image(el) -> markdown for a picture (or '' to leave it out). Works on a DOM element.
const SKIP = new Set(['script', 'style', 'head', 'title', 'meta', 'link', 'svg', 'noscript']);
const BLOCK = new Set(['p', 'div', 'section', 'article', 'aside', 'header', 'footer', 'main', 'nav', 'figure', 'figcaption', 'body', 'html', 'address', 'details', 'summary', 'dl', 'dd', 'dt', 'center', 'span-block']);

export function htmlToMarkdown(root, opts = {}) {
  const out = walkChildren(root, { opts });
  return out.replace(/ /g, ' ').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

function walkChildren(el, ctx) { let s = ''; for (const c of el.childNodes) s += walk(c, ctx); return s; }
const inline = (el, ctx) => walkChildren(el, ctx).replace(/\s+/g, ' ').trim();

// wrap words in marks without swallowing the spaces around them
function wrap(s, mark) {
  const t = s.trim();
  if (!t) return s;
  return s.slice(0, s.length - s.trimStart().length) + mark + t + mark + s.slice(s.trimEnd().length);
}

function walk(node, ctx) {
  if (node.nodeType === 3) {
    const t = node.nodeValue;
    return ctx.pre ? t : t.replace(/\s+/g, ' ').replace(/\[\[/g, '[ [');
  }
  if (node.nodeType !== 1) return '';
  const tag = node.localName.toLowerCase();
  if (SKIP.has(tag)) return '';
  if (/^h[1-6]$/.test(tag)) { const t = inline(node, ctx); return t ? `\n\n${'#'.repeat(+tag[1])} ${t}\n\n` : ''; }
  switch (tag) {
    case 'p': { const t = walkChildren(node, ctx).replace(/[ \t]*\n[ \t]*/g, (m) => m).trim(); return t ? `\n\n${t}\n\n` : ''; }
    case 'br': return '  \n';
    case 'hr': return '\n\n---\n\n';
    case 'strong': case 'b': return wrap(walkChildren(node, ctx), '**');
    case 'em': case 'i': case 'cite': return wrap(walkChildren(node, ctx), '*');
    case 'del': case 's': case 'strike': return wrap(walkChildren(node, ctx), '~~');
    case 'u': return `<u>${walkChildren(node, ctx)}</u>`;
    case 'code': return ctx.pre ? walkChildren(node, ctx) : (node.textContent.trim() ? '`' + node.textContent.replace(/`/g, "'") + '`' : '');
    case 'pre': { const t = node.textContent.replace(/\n+$/, ''); return t.trim() ? `\n\n\`\`\`\n${t}\n\`\`\`\n\n` : ''; }
    case 'a': {
      const text = walkChildren(node, ctx), href = (node.getAttribute('href') || '').trim();
      return /^(https?:|mailto:)/i.test(href) && text.trim() ? `[${text.trim().replace(/[\[\]]/g, '')}](${href})` : text;
    }
    case 'img': return (ctx.opts.image && ctx.opts.image(node)) || '';
    case 'ul': case 'ol': return `\n\n${list(node, ctx)}\n\n`;
    case 'blockquote': {
      const t = walkChildren(node, ctx).replace(/\n{3,}/g, '\n\n').trim();
      return t ? `\n\n${t.split('\n').map((l) => (l ? `> ${l}` : '>')).join('\n')}\n\n` : '';
    }
    case 'table': return table(node, ctx);
    default: { const t = walkChildren(node, ctx); return BLOCK.has(tag) ? (t.trim() ? `\n\n${t.trim()}\n\n` : '') : t; }
  }
}

function list(el, ctx) {
  const ordered = el.localName.toLowerCase() === 'ol';
  let n = parseInt(el.getAttribute('start'), 10) || 1;
  const lines = [];
  for (const li of el.children) {
    if (li.localName.toLowerCase() !== 'li') continue;
    const mark = ordered ? `${n++}. ` : '- ';
    const body = walkChildren(li, ctx).replace(/\n{2,}/g, '\n').replace(/^\s+|\s+$/g, '');
    const pad = ' '.repeat(mark.length);
    lines.push(mark + body.split('\n').map((l, i) => (i ? pad + l : l)).join('\n'));
  }
  return lines.join('\n');
}

function table(el, ctx) {
  const rows = [...el.querySelectorAll('tr')].map((tr) => [...tr.children].filter((c) => /^(td|th)$/i.test(c.localName)).map((c) => inline(c, ctx).replace(/\|/g, '/')));
  const cols = Math.max(0, ...rows.map((r) => r.length));
  if (!rows.length || !cols) return '';
  const fix = (r) => `| ${Array.from({ length: cols }, (_, i) => r[i] || ' ').join(' | ')} |`;
  return `\n\n${[fix(rows[0]), `| ${Array(cols).fill('---').join(' | ')} |`, ...rows.slice(1).map(fix)].join('\n')}\n\n`;
}
