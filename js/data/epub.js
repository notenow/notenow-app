// epub.js - opens an .epub book (a zip of web pages) and gives back the title, author and chapters as markdown.
import { readZip, textOf } from './zip.js';
import { htmlToMarkdown } from '../text/html-to-md.js';

const parse = (txt, type) => new DOMParser().parseFromString(txt, type);
const readXml = (txt) => { const d = parse(txt, 'application/xml'); return d.querySelector('parsererror') ? parse(txt, 'text/html') : d; };
const all = (doc, name) => [...doc.getElementsByTagName('*')].filter((e) => e.localName.toLowerCase() === name);
const dirOf = (p) => p.slice(0, p.lastIndexOf('/') + 1);
const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml' };

// a link inside the book, relative to the file it is written in
export function resolvePath(base, href) {
  let h = String(href || '').split('#')[0].split('?')[0];
  try { h = decodeURIComponent(h); } catch (e) { /* keep as is */ }
  if (!h) return base;
  const parts = ((h.startsWith('/') ? '' : dirOf(base)) + h).split('/'), out = [];
  for (const p of parts) { if (p === '..') out.pop(); else if (p && p !== '.') out.push(p); }
  return out.join('/');
}

// opts.pictures: true to keep pictures; opts.saveImage({bytes, name, type}) -> markdown text for it
export async function readEpub(buffer, opts = {}) {
  const files = new Map((await readZip(buffer)).map((f) => [f.name, f]));
  const text = async (name) => { const f = files.get(name); return f ? textOf(await f.bytes()) : null; };
  const container = await text('META-INF/container.xml');
  if (!container) throw new Error('This does not look like an EPUB book (no container file).');
  const opfPath = (all(readXml(container), 'rootfile')[0] || {}).getAttribute?.('full-path');
  const opfText = opfPath && await text(opfPath);
  if (!opfText) throw new Error('The book’s contents list is missing.');
  const opf = readXml(opfText);

  const meta = (n) => (all(opf, n)[0] || {}).textContent?.trim() || '';
  const manifest = new Map(all(opf, 'item').map((i) => [i.getAttribute('id'), { href: resolvePath(opfPath, i.getAttribute('href')), type: i.getAttribute('media-type') || '', props: i.getAttribute('properties') || '' }]));
  const spine = all(opf, 'itemref').map((r) => manifest.get(r.getAttribute('idref'))).filter((m) => m && /html|xml/.test(m.type) && !/ncx/.test(m.type));

  // chapter names from the book's own table of contents
  const names = new Map();
  for (const m of manifest.values()) {
    if (/\bnav\b/.test(m.props)) {
      const t = await text(m.href);
      if (t) for (const a of all(parse(t, 'text/html'), 'a')) { const k = resolvePath(m.href, a.getAttribute('href')); if (!names.has(k)) names.set(k, a.textContent.replace(/\s+/g, ' ').trim()); }
    } else if (/ncx/.test(m.type)) {
      const t = await text(m.href);
      if (t) for (const np of all(readXml(t), 'navpoint')) {
        const c = all(np, 'content')[0], l = all(np, 'text')[0];
        if (c && l) { const k = resolvePath(m.href, c.getAttribute('src')); if (!names.has(k)) names.set(k, l.textContent.replace(/\s+/g, ' ').trim()); }
      }
    }
  }

  const chapters = [];
  let pics = 0;
  for (const m of spine) {
    const raw = await text(m.href);
    if (!raw) continue;
    let doc = parse(raw, 'application/xhtml+xml');
    if (doc.querySelector('parsererror')) doc = parse(raw, 'text/html');
    const body = doc.body || doc.documentElement;
    // pictures: save each one first, then the converter just looks the answer up
    const found = new Map();
    if (opts.pictures && opts.saveImage) {
      for (const img of body.querySelectorAll('img')) {
        const path = resolvePath(m.href, img.getAttribute('src')), f = files.get(path);
        if (!f || found.has(img) || pics >= 150) continue;
        const ext = (path.split('.').pop() || '').toLowerCase();
        if (!MIME[ext] || ext === 'svg') continue;
        try { found.set(img, await opts.saveImage({ bytes: await f.bytes(), name: path.split('/').pop(), type: MIME[ext], alt: img.getAttribute('alt') || '' })); pics++; } catch (e) { /* leave this one out */ }
      }
    }
    const md = htmlToMarkdown(body, { image: (el) => (found.has(el) ? `\n\n${found.get(el)}\n\n` : '') });
    if (!md.replace(/\s/g, '')) continue;
    const first = /^#{1,6} (.+)$/m.exec(md);
    chapters.push({ title: names.get(m.href) || (first && first[1].trim()) || `Part ${chapters.length + 1}`, md });
  }
  if (!chapters.length) throw new Error('No readable text was found in this book.');
  return { title: meta('title') || 'Untitled book', author: meta('creator'), chapters };
}
