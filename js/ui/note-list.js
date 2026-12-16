// note-list.js - the second column: a list of notes for the chosen folder / tag / search.
import { state, setState } from '../state.js';
import { on, onBusy } from '../util/events.js';
import { esc } from '../util/dom.js';
import { listDate } from '../util/dates.js';
import { listNotes, createNote } from '../data/notes.js';
import { filterNotes, noteTags, snippetOf, matchSnippet } from '../data/query.js';
import { icon } from './icons.js';
import { closeDrawers, openDrawer } from './layout.js';
import { colorOf, colorVar } from '../data/categories.js';
import { openTemplates } from './templates-dialog.js';
import { openFolderDropdown } from './folder-dropdown.js';
import { initNoteGestures, clickCard, afterRender } from './note-gestures.js';

let el;
export function mountNoteList(root) {
  el = root;
  el.innerHTML = `<div class="nl-head"><button class="icon-btn only-phone nl-topmenu" data-act="drawer-top" aria-label="Open menu">${icon('menu')}</button><button class="icon-btn only-small" data-act="drawer-left" aria-label="Open menu">${icon('menu')}</button><h2><button class="nl-title-btn" data-act="pick-folder" data-title aria-haspopup="true" title="Jump to a folder or search"></button></h2><button class="icon-btn not-phone" data-act="toggle-list" aria-label="Hide the note list" title="Hide the note list">${icon('panelL')}</button><input class="nl-compose" data-compose placeholder="What's the note about?" enterkeyhint="done" autocomplete="off" aria-label="Title for a new note"><button class="icon-btn accent" data-new aria-label="New note">${icon('plus', 18, 2.2)}</button></div>
    <div class="nl-selbar"><button class="btn ibtn" data-selcancel title="Cancel" aria-label="Cancel">${icon('close')}</button><span class="nl-selcount" data-selcount></span><button class="btn ibtn" data-selall title="Pick all" aria-label="Pick all">${icon('checkAll')}</button><button class="btn ibtn" data-selpin title="Pin to the top" aria-label="Pin to the top">${icon('pin')}</button><button class="btn ibtn" data-selcat title="Category" aria-label="Category">${icon('tag')}</button><button class="btn ibtn" data-selgroup title="Group" aria-label="Group">${icon('folder')}</button><button class="btn ibtn" data-selexport title="Save as PDF or Word" aria-label="Save as PDF or Word">${icon('fileDown')}</button><button class="btn ibtn danger" data-seldelete title="Delete" aria-label="Delete">${icon('trash')}</button></div>
    <div class="nl-items" data-items></div>`;
  watchPlus(el);
  initNoteGestures(el, () => visibleNotes().map((n) => n.id));
  el.addEventListener('click', (e) => {
    if (e.target.closest('[data-act=drawer-left],[data-act=drawer-top]')) return openDrawer('left');
    if (e.target.closest('[data-act=pick-folder]')) return openFolderDropdown(e.target.closest('[data-act=pick-folder]'));
    if (e.target.closest('[data-new]') && plusHeld) { plusHeld = false; return; }     // a long press opened Templates, not a new note
    if (e.target.closest('[data-new]')) { const box = el.querySelector('[data-compose]'); const t = box.value.trim(); box.value = ''; box.blur(); return newNote(t); }
    const card = e.target.closest('[data-id]');
    if (card && clickCard(card, e)) return;
    if (card) { setState({ selectedId: card.dataset.id, pane: 'editor' }); closeDrawers(); }
  });
  el.querySelector('[data-compose]').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); el.querySelector('[data-new]').click(); } });
  on('state', render); onBusy(['notes'], render);
  render();
}

export function visibleNotes() { return filterNotes(listNotes(), state.filter, state.search); }

function heading() {
  if (state.search.trim()) return 'Search results';
  const f = state.filter;
  return f.kind === 'category' ? (f.value || 'No category') : f.kind === 'folder' ? f.value : f.kind === 'tag' ? `#${f.value}` : f.kind === 'daily' ? 'Daily notes' : 'All notes';
}
// holding the + button (or right-click) opens the templates
let plusHeld = false, plusTimer = 0;
function watchPlus(el) {
  const plus = el.querySelector('[data-new]');
  plus.addEventListener('pointerdown', (e) => { if (e.button) return; plusHeld = false; clearTimeout(plusTimer); plusTimer = setTimeout(() => { plusHeld = true; openTemplates(); }, 600); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => plus.addEventListener(ev, () => clearTimeout(plusTimer)));
  plus.addEventListener('contextmenu', (e) => { e.preventDefault(); openTemplates(); });
}
function newNote(title = '') {
  const folder = state.filter.kind === 'folder' ? state.filter.value : '';
  const body = state.filter.kind === 'tag' ? `#${state.filter.value}\n\n` : '';
  const n = createNote({ title: title || 'Untitled', folder, body });
  setState({ selectedId: n.id, preview: false, search: '', view: 'notes', pane: 'editor' });
  closeDrawers();
  // no title typed: the title is selected so you can name it; a title was typed: go straight into the writing area
  let tries = 0;
  const focusIt = () => {
    const target = title ? document.querySelector('.cm-content, .editor-textarea') : document.querySelector('.note-title');
    if (target) { target.focus(); if (!title) target.select(); } else if (tries++ < 20) setTimeout(focusIt, 60);
  };
  setTimeout(focusIt, 50);
}

// normal preview, or (while searching) the line that has the word, with the word highlighted
function snipHtml(n) {
  const m = matchSnippet(n.body, state.search);
  return m ? `${esc(m.before)}<mark>${esc(m.hit)}</mark>${esc(m.after)}` : esc(snippetOf(n.body));
}
function render() {
  if (state.view !== 'notes') return;
  el.querySelector('[data-title]').textContent = heading();
  const notes = visibleNotes();
  el.querySelector('[data-items]').innerHTML = notes.length ? notes.map((n) => {
    const tags = noteTags(n).slice(0, 2).map((t) => `#${esc(t)}`).join(' ');
    return `<div class="card-wrap" data-wrap><button class="card-del" data-del aria-label="Delete this note">Delete</button><article class="card${n.id === state.selectedId ? ' on' : ''}" data-id="${n.id}" tabindex="0">
      <span class="card-pick" aria-hidden="true"></span><div class="card-title">${n.pinned ? `<span class="card-pin" title="Pinned">${icon('pin', 14)}</span>` : ''}${esc(n.title)}</div><div class="card-snip">${snipHtml(n)}</div>
      <div class="card-foot"><span>${n.category ? `<span class="cat-chip"><i style="background:${colorVar(colorOf(n.category))}"></i>${esc(n.category)}</span> ` : ''}${tags}</span><span>${listDate(n.updated)}</span></div></article></div>`;
  }).join('') : `<div class="nl-empty muted">${state.search ? 'No notes match.' : 'No notes here yet. Press + to write one.'}</div>`;
  afterRender();
}
