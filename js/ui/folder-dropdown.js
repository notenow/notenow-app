// folder-dropdown.js - tap the list title ("All notes") to get a panel: search, then every folder to jump to.
import { categoryCounts } from '../data/categories.js';
import { state, setState } from '../state.js';
import { listNotes } from '../data/notes.js';
import { folderCounts, tagCounts } from '../data/query.js';
import { getSetting } from '../data/settings.js';
import { esc } from '../util/dom.js';
import { icon } from './icons.js';

let panel = null;
export function closeFolderDropdown() {
  if (!panel) return;
  panel.remove(); panel = null;
  document.removeEventListener('pointerdown', onOutside, true);
  document.removeEventListener('keydown', onKey);
}
const onOutside = (e) => { if (panel && !panel.contains(e.target) && !e.target.closest('[data-act=pick-folder]')) closeFolderDropdown(); };
const onKey = (e) => { if (e.key === 'Escape') closeFolderDropdown(); };
export const isFolderDropdownOpen = () => !!panel;

function rows(q) {
  const notes = listNotes();
  const f = q.toLowerCase();
  const out = [];
  const add = (label, count, patch, ic, on) => { if (!f || label.toLowerCase().includes(f)) out.push({ label, count, patch, ic, on }); };
  const cur = state.filter;
  if (!f || 'all notes'.includes(f)) add('All notes', notes.length, { filter: { kind: 'all' } }, 'note', cur.kind === 'all' && !state.search);
  add('Daily notes', null, { filter: { kind: 'daily' } }, 'sun', cur.kind === 'daily');
  for (const [name, c] of folderCounts(notes, getSetting('extraFolders'))) add(name, c, { filter: { kind: 'folder', value: name } }, 'folder', cur.kind === 'folder' && cur.value === name);
  for (const [name, c] of categoryCounts(notes).rows) add(name, c, { filter: { kind: 'category', value: name } }, 'tag', cur.kind === 'category' && cur.value === name);
  for (const [name, c] of tagCounts(notes)) add(`#${name}`, c, { filter: { kind: 'tag', value: name } }, 'tag', cur.kind === 'tag' && cur.value === name);
  return out;
}

export function openFolderDropdown(anchor) {
  if (panel) return closeFolderDropdown();
  panel = document.createElement('div');
  panel.className = 'folder-dd';
  panel.innerHTML = `<label class="searchbox">${icon('search', 17)}<input type="search" data-q placeholder="Search notes or folders" aria-label="Search notes or folders" enterkeyhint="search"></label><div class="dd-list" data-list></div>`;
  document.body.appendChild(panel);
  const r = anchor.getBoundingClientRect();
  panel.style.top = `${r.bottom + 6}px`;
  panel.style.left = `${Math.max(8, Math.min(r.left + r.width / 2 - panel.offsetWidth / 2, window.innerWidth - panel.offsetWidth - 8))}px`;
  const input = panel.querySelector('[data-q]'), list = panel.querySelector('[data-list]');
  input.value = state.search || '';
  const draw = () => {
    const q = input.value.trim();
    const rs = rows(q);
    list.innerHTML = (q ? `<button class="dd-row" data-search-now><span class="dd-ic">${icon('search', 16)}</span><span class="dd-label">Search all notes for “${esc(q)}”</span></button>` : '')
      + rs.map((x, i) => `<button class="dd-row${x.on ? ' on' : ''}" data-i="${i}"><span class="dd-ic">${icon(x.ic, 16)}</span><span class="dd-label">${esc(x.label)}</span>${x.count == null ? '' : `<span class="muted">${x.count}</span>`}</button>`).join('')
      || '<div class="muted dd-none">Nothing matches.</div>';
    list._rows = rs;
  };
  draw();
  input.addEventListener('input', draw);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const q = input.value.trim(); closeFolderDropdown(); setState({ view: 'notes', search: q }); } });
  list.addEventListener('click', (e) => {
    const s = e.target.closest('[data-search-now]');
    if (s) { const q = input.value.trim(); closeFolderDropdown(); return setState({ view: 'notes', search: q }); }
    const b = e.target.closest('[data-i]');
    if (!b) return;
    const row = list._rows[+b.dataset.i];
    closeFolderDropdown();
    setState({ view: 'notes', search: '', ...row.patch });
  });
  document.addEventListener('pointerdown', onOutside, true);
  document.addEventListener('keydown', onKey);
  setTimeout(() => input.focus(), 30);
}
