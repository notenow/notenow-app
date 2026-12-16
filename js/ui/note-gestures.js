// note-gestures.js - the note list: hold a note to pick several (then delete them), and swipe a note left to delete it.
import { state, setState } from '../state.js';
import { emit, on } from '../util/events.js';
import { toast, esc } from '../util/dom.js';
import { getCategories, addCategory, colorVar } from '../data/categories.js';
import { exportPdf, exportWord } from '../data/export-doc.js';
import { askConfirm, askText } from './dialog.js';
import { openChoiceMenu } from './more-menu.js';
import { deleteNote, getNote, listNotes, updateNote, restoreNote, setPinned, setCategory } from '../data/notes.js';
import { folderCounts } from '../data/query.js';
import { getSetting } from '../data/settings.js';

const W = 88;                 // width of the Delete button that a swipe uncovers
const HOLD_MS = 500;
const picked = new Set();
let selecting = false, el, getIds;
let start = null, holdTimer = null, justHeld = false, justSwiped = false, openWrap = null;

export const isSelecting = () => selecting;
export function exitSelect() { if (!selecting) return; selecting = false; picked.clear(); paint(); emit('select', {}); }

function paint() {
  if (!el) return;
  el.classList.toggle('selecting', selecting);
  el.querySelectorAll('.card').forEach((c) => c.classList.toggle('picked', picked.has(c.dataset.id)));
  const n = picked.size;
  const count = el.querySelector("[data-selcount]"), del = el.querySelector("[data-seldelete]"), grp = el.querySelector("[data-selgroup]");
  if (grp) grp.disabled = !picked.size;
  const pin = el.querySelector('[data-selpin]');
  if (pin) {
    const allPinned = !!picked.size && [...picked].every((id) => (getNote(id) || {}).pinned);
    pin.disabled = !picked.size; pin.classList.toggle('on', allPinned);
    pin.title = pin.ariaLabel = allPinned ? 'Unpin' : 'Pin to the top';
  }
  const exp = el.querySelector('[data-selexport]'); if (exp) exp.disabled = !picked.size;
  const cat = el.querySelector('[data-selcat]'); if (cat) cat.disabled = !picked.size;
  const all = el.querySelector('[data-selall]'), ids = getIds ? getIds() : [];
  if (all) all.title = all.ariaLabel = ids.length && ids.every((id) => picked.has(id)) ? 'Pick none' : 'Pick all';
  if (count) count.innerHTML = n ? `<b>${n}</b><span class="sel-word"> selected</span>` : '<span class="sel-word">Tap notes to pick</span>';
  if (del) del.disabled = !n;
}
function enter(id) {
  closeSwipe();
  selecting = true; picked.clear(); picked.add(id); paint(); emit('select', {});
  if (navigator.vibrate) navigator.vibrate(15);
}
function toggle(id) { if (picked.has(id)) picked.delete(id); else picked.add(id); paint(); }

function closeSwipe() {
  if (!openWrap) return;
  openWrap.classList.remove('open');
  const c = openWrap.querySelector('.card'); if (c) c.style.transform = '';
  openWrap = null;
}

// Called by the list after it draws: forget picks for notes that are no longer shown.
export function afterRender() {
  openWrap = null;
  const ids = new Set(getIds());
  for (const id of [...picked]) if (!ids.has(id)) picked.delete(id);
  paint();
}

// Returns true when the tap was used here (picking, closing a swipe) and the note should not open.
export function clickCard(card, e) {
  if (justHeld || justSwiped) { justHeld = justSwiped = false; return true; }
  if (selecting) { toggle(card.dataset.id); return true; }
  if (e.ctrlKey || e.metaKey || e.shiftKey) { enter(card.dataset.id); return true; }
  if (openWrap) { closeSwipe(); return true; }
  return false;
}

async function deleteIds(ids) {
  const titles = ids.map((id) => (getNote(id) || {}).title).filter(Boolean);
  if (!titles.length) return;
  const msg = ids.length === 1 ? `Delete "${titles[0]}"? It will also move to the Drive trash after the next sync.` : `Delete ${ids.length} notes? They will also move to the Drive trash after the next sync.`;
  if (!(await askConfirm(msg, 'Delete', true))) return;
  const open = ids.includes(state.selectedId);
  ids.forEach((id) => deleteNote(id));
  exitSelect();
  if (open) setState({ selectedId: null });
  toast(ids.length === 1 ? 'Note deleted.' : `${ids.length} notes deleted.`, 6000, { label: 'Undo', run: () => { ids.forEach((id) => restoreNote(id)); } });
}

// Put the picked notes into a group (a folder in the left menu), an existing one or a new one.
function moveTo(ids, folder) {
  ids.forEach((id) => updateNote(id, { folder }));
  exitSelect();
  toast(folder ? `${ids.length} note${ids.length === 1 ? '' : 's'} grouped into “${folder}”.` : `${ids.length} note${ids.length === 1 ? '' : 's'} taken out of their group.`);
}
function categoryMenu(anchor) {
  const ids = [...picked];
  if (!ids.length) return toast('Pick some notes first.');
  const put = (c) => { setCategory(ids, c); exitSelect(); toast(c ? `${ids.length} note${ids.length === 1 ? '' : 's'} set to “${c}”.` : 'Category taken off.'); };
  openChoiceMenu(anchor, [
    ...getCategories().map((c) => ({ label: `<span class="cat-chip"><i style="background:${colorVar(c.color)}"></i>${esc(c.name)}</span>`, run: () => put(c.name) })),
    { label: 'No category', run: () => put('') },
    { label: '＋ New category…', run: async () => { const name = addCategory((await askText('New category', 'Category name', '', 'Create')) || ''); if (name) put(name); } },
  ]);
}
function exportMenu(anchor) {
  const notes = [...picked].map((id) => getNote(id)).filter(Boolean);
  if (!notes.length) return toast('Pick some notes first.');
  openChoiceMenu(anchor, [
    { label: notes.length > 1 ? 'Save these as one PDF…' : 'Save as PDF…', run: () => exportPdf(notes) },
    { label: notes.length > 1 ? 'Save these as one Word file' : 'Save as Word file', run: async () => { await exportWord(notes); toast('Saved. Open it from your downloads.', 3000); } },
  ]);
}
function groupMenu(anchor) {
  const ids = [...picked];
  if (!ids.length) return toast('Pick some notes first.');
  const groups = folderCounts(listNotes(), getSetting('extraFolders')).map(([f]) => f).filter(Boolean);
  openChoiceMenu(anchor, [
    { label: '＋ New group…', run: async () => { const name = await askText('New group', 'Group name', '', 'Create'); if (name) moveTo(ids, name.slice(0, 80)); } },
    ...groups.map((f) => ({ label: `Group into “${esc(f)}”`, run: () => moveTo(ids, f) })),
    { label: 'Take out of its group', run: () => moveTo(ids, '') },
  ]);
}

export function initNoteGestures(root, idsFn) {
  el = root; getIds = idsFn;
  el.addEventListener('click', (e) => {
    if (e.target.closest('[data-selcancel]')) return exitSelect();
    if (e.target.closest('[data-selall]')) { const ids = getIds(); const all = ids.every((id) => picked.has(id)); picked.clear(); if (!all) ids.forEach((id) => picked.add(id)); return paint(); }
    if (e.target.closest('[data-selpin]')) {
      const ids = [...picked]; if (!ids.length) return toast('Pick some notes first.');
      const pin = ids.some((id) => !(getNote(id) || {}).pinned);        // any not pinned: pin them all, else unpin
      setPinned(ids, pin); exitSelect(); return toast(pin ? 'Pinned to the top.' : 'Unpinned.');
    }
    if (e.target.closest('[data-selcat]')) return categoryMenu(e.target.closest('[data-selcat]'));
    if (e.target.closest('[data-selexport]')) return exportMenu(e.target.closest('[data-selexport]'));
    if (e.target.closest('[data-selgroup]')) return groupMenu(e.target.closest('[data-selgroup]'));
    if (e.target.closest('[data-seldelete]')) return void deleteIds([...picked]);
    const del = e.target.closest('[data-del]');
    if (del) return void deleteIds([del.closest('[data-wrap]').querySelector('.card').dataset.id]);
  });
  el.addEventListener('contextmenu', (e) => { const c = e.target.closest('.card'); if (c) { e.preventDefault(); if (!selecting) enter(c.dataset.id); } });

  el.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    const card = e.target.closest('.card');
    if (!card) return;
    const wrap = card.closest('[data-wrap]');
    start = { x: e.clientX, y: e.clientY, card, wrap, id: card.dataset.id, swiping: false, moved: false, base: wrap.classList.contains('open') ? -W : 0, at: 0, type: e.pointerType };
    if (openWrap && openWrap !== wrap) closeSwipe();
    clearTimeout(holdTimer);
    if (!selecting && e.pointerType !== 'mouse') holdTimer = setTimeout(() => { if (start && !start.moved && !start.swiping) { enter(start.id); justHeld = true; setTimeout(() => { justHeld = false; }, 600); } }, HOLD_MS);
  });
  el.addEventListener('pointermove', (e) => {
    if (!start) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (!start.swiping && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
      start.moved = true; clearTimeout(holdTimer);
      if (!selecting && start.type !== 'mouse' && Math.abs(dx) > Math.abs(dy) * 1.5) { start.swiping = true; start.wrap.classList.add('swiping'); try { start.card.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } }
    }
    if (start.swiping) {
      start.at = Math.max(-W, Math.min(0, start.base + dx));
      start.card.style.transition = 'none'; start.card.style.transform = `translateX(${start.at}px)`;
    }
  });
  const end = () => {
    clearTimeout(holdTimer);
    const s = start; start = null;
    if (!s || !s.swiping) return;
    const open = s.at < -W / 2;
    s.card.style.transition = '';
    s.wrap.classList.remove('swiping');
    s.wrap.classList.toggle('open', open);
    s.card.style.transform = open ? `translateX(${-W}px)` : '';
    openWrap = open ? s.wrap : null;
    justSwiped = true; setTimeout(() => { justSwiped = false; }, 350);
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', () => { clearTimeout(holdTimer); if (start && start.swiping) end(); else start = null; });

  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && selecting) exitSelect(); });
  on('state', (p) => { if (p && ('filter' in p || 'search' in p || 'view' in p)) exitSelect(); });
}
