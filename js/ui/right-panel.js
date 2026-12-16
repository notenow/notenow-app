// right-panel.js - the right panel. In the notes view it is "This note": outline, linked-from, tasks here, details.
// In calendar views it shows the selected day (that part lives in day-panel.js).
import { state, setState } from '../state.js';
import { on } from '../util/events.js';
import { tidyChecklists } from '../text/lists.js';
import { emit } from '../util/events.js';
import { getCategories, addCategory } from '../data/categories.js';
import { esc, toast } from '../util/dom.js';
import { getSetting, setSetting } from '../data/settings.js';
import { getNote, listNotes, updateNote, deleteNote, restoreNote, setPinned, setCategory } from '../data/notes.js';
import { folderCounts } from '../data/query.js';
import { extractOutline } from '../text/outline.js';
import { followLink } from './back-button.js';
import { backlinksFor } from '../text/links.js';
import { extractTasks } from '../text/tasks.js';
import { icon } from './icons.js';
import { askConfirm, askText } from './dialog.js';
import { scrollToHeading } from './editor-view.js';
import { renderDayPanel } from './day-panel.js';
import { closeDrawers } from './layout.js';

let el, builtCollapsed = null;
export function mountRightPanel(root) {
  el = root;
  el.addEventListener('click', onClick);
  el.addEventListener('change', onChange);
  ['state', 'notes', 'settings', 'gcal'].forEach((n) => on(n, () => schedule()));
  render();
}
let timer;
function schedule() { clearTimeout(timer); timer = setTimeout(render, 120); }   // typing should not redraw every key

function collapsed() { return getSetting('rightCollapsed') && !document.body.classList.contains('is-small'); }

function render() {
  if (collapsed()) return renderStrip();
  if (state.view !== 'notes') return renderDay();
  const n = getNote(state.selectedId);
  if (!n) { el.innerHTML = head('This note') + '<div class="rp-body muted">Nothing selected.</div>'; return; }
  const outline = extractOutline(n.body);
  const backs = backlinksFor(listNotes(), n);
  const tasks = extractTasks(n);
  const open = tasks.filter((t) => !t.done).length, onCal = tasks.filter((t) => t.cal).length;
  const tidy = tidyChecklists(n.body);
  const folders = folderCounts(listNotes(), getSetting('extraFolders')).map(([f]) => f);
  el.innerHTML = head('This note') + `<div class="rp-body">
    <section><div class="label">Outline</div>${outline.length ? `<div class="rp-list">${outline.map((o) =>
      `<button class="rp-link" style="padding-left:${(o.level - 1) * 10}px" data-act="heading" data-line="${o.line}">${esc(o.text)}</button>`).join('')}</div>` : '<div class="muted">No headings yet</div>'}</section>
    <section><div class="label">${backs.length ? `Linked from ${backs.length} note${backs.length > 1 ? 's' : ''}` : 'Linked from'}</div>${backs.length ? `<div class="rp-list gap">${backs.map((b) =>
      `<button class="rp-back" data-act="open" data-id="${b.note.id}"><span>${esc(b.note.title)}</span><small>${esc(b.snippet)}</small></button>`).join('')}</div>` : '<div class="muted">No other note links here. Type [[ in a note to link.</div>'}</section>
    ${tidy.changed ? `<section><div class="label">Tidy up</div><div class="rp-text">${tidy.changed} checkbox${tidy.changed === 1 ? ' has' : 'es have'} its text on the next line.</div><button class="btn small" data-act="tidy">Move the text beside the box${tidy.changed === 1 ? '' : 'es'}</button></section>` : ''}
    <section><div class="label">Tasks here</div><div class="rp-text">${tasks.length ? `${open} open, ${onCal} on calendar` : 'No tasks. Start a line with - [ ]'}</div></section>
    <section><div class="label">Details</div>
      <label class="field small"><span>Folder</span><select data-folder><option value="">No folder</option>${folders.map((f) => `<option${f === n.folder ? ' selected' : ''}>${esc(f)}</option>`).join('')}<option value="__new">New folder…</option></select></label>
      <label class="field small"><span>Category</span><select data-category><option value="">No category</option>${getCategories().map((c) => `<option${c.name === n.category ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}<option value="__new">New category…</option></select></label>
      <label class="check"><input type="checkbox" data-pin${n.pinned ? ' checked' : ''}> Pin to the top of the list</label>
      <button class="btn danger rp-del" data-act="delete">${icon('trash', 16)}Delete note</button></section></div>`;
}

function head(title) {
  return `<div class="rp-head"><span class="rp-title">${title}</span>
    <button class="icon-btn only-big" data-act="collapse-right" aria-label="Collapse right panel">${icon('panelR')}</button>
    <button class="icon-btn only-small" data-act="close-drawer" aria-label="Close">${icon('close')}</button></div>`;
}
function renderStrip() {
  const n = getNote(state.selectedId);
  const backs = n && state.view === 'notes' ? backlinksFor(listNotes(), n).length : 0;
  el.innerHTML = `<div class="strip"><button class="icon-btn" data-act="expand-right" aria-label="Expand right panel">${icon('panelL')}</button>
    ${state.view === 'notes' ? `<button class="rail-btn badge-host" data-act="expand-right" aria-label="Links" title="Links">${icon('link')}${backs ? `<span class="badge">${backs}</span>` : ''}</button>` : ''}</div>`;
}
function renderDay() {
  el.innerHTML = head(state.view === 'timeline' ? 'Details' : 'Selected day') + `<div class="rp-body" data-day></div>`;
  renderDayPanel(el.querySelector('[data-day]'));
}

async function onClick(e) {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const a = b.dataset.act;
  if (a === 'collapse-right') setSetting('rightCollapsed', true);
  else if (a === 'expand-right') setSetting('rightCollapsed', false);
  else if (a === 'close-drawer') closeDrawers();
  else if (a === 'heading') { scrollToHeading(+b.dataset.line); closeDrawers(); }
  else if (a === 'open') { followLink(state.selectedId, b.dataset.id); setState({ selectedId: b.dataset.id }); closeDrawers(); }
  else if (a === 'tidy') {
    const n = getNote(state.selectedId); if (!n) return;
    const t = tidyChecklists(n.body);
    if (t.changed) { updateNote(n.id, { body: t.body }); emit('notes', { type: 'bodyfix', id: n.id }); toast(`Fixed ${t.changed} checkbox${t.changed === 1 ? '' : 'es'}.`); }
  } else if (a === 'delete') {
    const n = getNote(state.selectedId);
    if (n && await askConfirm(`Delete "${n.title}"? It will also move to the Drive trash after the next sync.`, 'Delete', true)) {
      deleteNote(n.id);
      toast('Note deleted.', 6000, { label: 'Undo', run: () => { const r = restoreNote(n.id); r && setState({ selectedId: r.id }); } });
      const next = listNotes().sort((x, y) => y.updated - x.updated)[0];
      setState({ selectedId: next ? next.id : null });
    }
  }
}
async function onChange(e) {
  if (e.target.matches('[data-category]')) {
    let v = e.target.value;
    if (v === '__new') { v = addCategory((await askText('New category', 'Category name', '', 'Create')) || ''); }
    setCategory([state.selectedId], v); return;
  }
  if (e.target.matches('[data-pin]')) { setPinned([state.selectedId], e.target.checked); return; }
  if (!e.target.matches('[data-folder]')) return;
  const n = getNote(state.selectedId);
  if (!n) return;
  let v = e.target.value;
  if (v === '__new') { v = await askText('New folder', 'Folder name'); if (!v) return render(); }
  updateNote(n.id, { folder: v });
}
