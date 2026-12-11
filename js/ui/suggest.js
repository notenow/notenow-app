// suggest.js - the small pop-up list that appears when you type [[ (note links) or # (tags).
import { listNotes } from '../data/notes.js';
import { tagCounts } from '../data/query.js';
import { esc } from '../util/dom.js';

let box = null, current = null, index = 0;

export function hideSuggestions() { if (box) { box.remove(); box = null; } current = null; }

// info = {kind, query, apply(text)} from the editor, or null to hide.
export function showSuggestions(info, editor) {
  if (!info) return hideSuggestions();
  const q = info.query.toLowerCase();
  let items;
  if (info.kind === 'wiki') {
    items = listNotes().filter((n) => n.title.toLowerCase().includes(q)).slice(0, 6).map((n) => n.title);
    if (q.trim() && !items.some((t) => t.toLowerCase() === q.trim())) items.push(info.query.trim());   // new note title
  } else items = tagCounts(listNotes()).map(([t]) => t).filter((t) => t.includes(q) && t !== q).slice(0, 6);
  if (!items.length) return hideSuggestions();
  current = { info, items }; index = 0;
  if (!box) { box = document.createElement('div'); box.className = 'suggest'; document.body.appendChild(box);
    box.addEventListener('mousedown', (e) => { const b = e.target.closest('[data-i]'); if (b) { e.preventDefault(); pick(+b.dataset.i); } }); }
  const ta = document.activeElement;
  const r = info.rect ? { left: info.rect.left - 10, top: info.rect.bottom - 70 } : ta && ta.getBoundingClientRect ? ta.getBoundingClientRect() : { left: 100, top: 100 };
  box.style.left = `${Math.max(8, Math.min(r.left + 30, window.innerWidth - 260))}px`; box.style.top = `${Math.min(r.top + 80, window.innerHeight - 220)}px`;
  draw();
}
function draw() {
  box.innerHTML = current.items.map((t, i) => `<button data-i="${i}" class="${i === index ? 'on' : ''}">${current.info.kind === 'tag' ? '#' : ''}${esc(t)}</button>`).join('');
}
function pick(i) { const c = current; hideSuggestions(); c.info.apply(c.items[i]); }

// Arrow keys / Enter / Esc while the list is open.
document.addEventListener('keydown', (e) => {
  if (!box || !current) return;
  if (e.key === 'ArrowDown') { index = (index + 1) % current.items.length; draw(); e.preventDefault(); }
  else if (e.key === 'ArrowUp') { index = (index - 1 + current.items.length) % current.items.length; draw(); e.preventDefault(); }
  else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); e.stopPropagation(); pick(index); }
  else if (e.key === 'Escape') hideSuggestions();
}, true);
