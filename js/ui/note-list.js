// note-list.js - the second column: a list of notes for the chosen folder / tag / search.
import { state, setState } from '../state.js';
import { on, onBusy } from '../util/events.js';
import { esc } from '../util/dom.js';
import { listDate } from '../util/dates.js';
import { listNotes, createNote } from '../data/notes.js';
import { filterNotes, noteTags, snippetOf } from '../data/query.js';
import { icon } from './icons.js';
import { closeDrawers, openDrawer } from './layout.js';

let el;
export function mountNoteList(root) {
  el = root;
  el.innerHTML = `<div class="nl-head"><button class="icon-btn only-small" data-act="drawer-left" aria-label="Open menu">${icon('menu')}</button><h2 data-title></h2><button class="icon-btn not-phone" data-act="toggle-list" aria-label="Hide the note list" title="Hide the note list">${icon('panelL')}</button><button class="icon-btn accent" data-new aria-label="New note">${icon('plus', 18, 2.2)}</button></div><div class="nl-items" data-items></div>`;
  el.addEventListener('click', (e) => {
    if (e.target.closest('[data-act=drawer-left]')) return openDrawer('left');
    if (e.target.closest('[data-new]')) return newNote();
    const card = e.target.closest('[data-id]');
    if (card) { setState({ selectedId: card.dataset.id, pane: 'editor' }); closeDrawers(); }
  });
  on('state', render); onBusy(['notes'], render);
  render();
}

export function visibleNotes() { return filterNotes(listNotes(), state.filter, state.search); }

function heading() {
  if (state.search.trim()) return 'Search results';
  const f = state.filter;
  return f.kind === 'folder' ? f.value : f.kind === 'tag' ? `#${f.value}` : f.kind === 'daily' ? 'Daily notes' : 'All notes';
}
function newNote() {
  const folder = state.filter.kind === 'folder' ? state.filter.value : '';
  const body = state.filter.kind === 'tag' ? `#${state.filter.value}\n\n` : '';
  const n = createNote({ title: 'Untitled', folder, body });
  setState({ selectedId: n.id, preview: false, search: '', view: 'notes', pane: 'editor' });
  closeDrawers();
  setTimeout(() => { const t = document.querySelector('.note-title'); t && (t.focus(), t.select()); }, 50);
}

function render() {
  if (state.view !== 'notes') return;
  el.querySelector('[data-title]').textContent = heading();
  const notes = visibleNotes();
  el.querySelector('[data-items]').innerHTML = notes.length ? notes.map((n) => {
    const tags = noteTags(n).slice(0, 2).map((t) => `#${esc(t)}`).join(' ');
    return `<article class="card${n.id === state.selectedId ? ' on' : ''}" data-id="${n.id}" tabindex="0">
      <div class="card-title">${esc(n.title)}</div><div class="card-snip">${esc(snippetOf(n.body))}</div>
      <div class="card-foot"><span>${tags}</span><span>${listDate(n.updated)}</span></div></article>`;
  }).join('') : `<div class="nl-empty muted">${state.search ? 'No notes match.' : 'No notes here yet. Press + to write one.'}</div>`;
}
