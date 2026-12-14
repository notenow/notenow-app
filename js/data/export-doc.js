// export-doc.js - turns notes into a printable page (for PDF) or a Word file. Several notes become one document.
import { renderMarkdown } from '../text/markdown.js';
import { esc, download } from '../util/dom.js';
import { imageRecord } from './images.js';

const CSS = `body{font:12pt/1.5 Georgia,'Times New Roman',serif;color:#111;margin:0}
h1.doc-title{font:700 22pt Arial,sans-serif;margin:0 0 12pt;page-break-before:always}h1.doc-title.first{page-break-before:auto}
h1,h2,h3,h4{font-family:Arial,sans-serif;line-height:1.25}h2{font-size:16pt}h3{font-size:13pt}
table{border-collapse:collapse;margin:8pt 0}td,th{border:1px solid #999;padding:4pt 8pt}th{background:#eee}
pre,code{font-family:Consolas,monospace;font-size:10pt;background:#f3f3f3}pre{padding:8pt;white-space:pre-wrap}
blockquote{border-left:3pt solid #bbb;margin:8pt 0;padding-left:10pt;color:#444}img{max-width:100%;height:auto}
ul.tasks{list-style:none;padding-left:4pt}.tag{color:#a24400}.muted{color:#666}`;

const toDataUrl = (blob) => new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => res(''); r.readAsDataURL(blob); });

// Tidy the preview HTML for paper: pictures inline, tick boxes as symbols, no buttons or app-only attributes.
export async function cleanForExport(html, getRecord = imageRecord) {
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html');
  for (const img of [...doc.querySelectorAll('img[data-img]')]) {
    const rec = await getRecord(img.dataset.img).catch(() => null);
    if (rec && rec.blob) { img.setAttribute('src', await toDataUrl(rec.blob)); img.removeAttribute('data-img'); } else img.remove();
  }
  doc.querySelectorAll('input[type=checkbox]').forEach((c) => c.replaceWith(doc.createTextNode(c.hasAttribute('checked') || c.checked ? '☑ ' : '☐ ')));
  doc.querySelectorAll('li.task-item').forEach((li) => li.parentElement && li.parentElement.classList.add('tasks'));
  doc.querySelectorAll('button').forEach((b) => { const s = doc.createElement('span'); s.className = 'muted'; s.textContent = ' ' + b.textContent; b.replaceWith(s); });
  doc.querySelectorAll('.task-cal').forEach((e) => e.remove());
  doc.querySelectorAll('a[href="#"]').forEach((a) => a.removeAttribute('href'));
  return doc.body.innerHTML;
}

// notes: [{title, body}]. Returns a full HTML page.
export async function buildDocHtml(notes, { word = false } = {}) {
  const parts = [];
  for (const [i, n] of notes.entries()) {
    parts.push(`<h1 class="doc-title${i ? '' : ' first'}">${esc(n.title)}</h1>` + await cleanForExport(renderMarkdown(n.body)));
  }
  const head = word ? '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">' : '<html>';
  return `${head}<head><meta charset="utf-8"><title>${esc(notes.length === 1 ? notes[0].title : 'NoteNow notes')}</title><style>${CSS}</style></head><body>${parts.join('')}</body></html>`;
}

const fileBase = (notes) => ((notes.length === 1 ? notes[0].title : `NoteNow notes (${notes.length})`).replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'Notes').slice(0, 80);

export async function exportWord(notes) {
  const html = await buildDocHtml(notes, { word: true });
  download(`${fileBase(notes)}.doc`, new Blob(['﻿', html], { type: 'application/msword' }));
}

// PDF: open the phone's or browser's print box with the document; choose "Save as PDF" there.
export async function exportPdf(notes) {
  const html = await buildDocHtml(notes);
  const f = document.createElement('iframe');
  f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
  document.body.appendChild(f);
  f.srcdoc = html;
  await new Promise((r) => { f.onload = r; });
  const w = f.contentWindow;
  const prevTitle = document.title; document.title = fileBase(notes);      // the suggested file name
  const done = () => { document.title = prevTitle; setTimeout(() => f.remove(), 500); };
  w.addEventListener('afterprint', done);
  setTimeout(() => { w.focus(); w.print(); setTimeout(done, 60000); }, 150);
}
