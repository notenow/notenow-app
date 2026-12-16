// left-panel.js - the left panel: search, main menu, folders, tags, sync status.
// Full width (220px) or a thin icon rail (64px) with pop-outs for folders and tags.
import { state, setState } from '../state.js';
import { on, onBusy } from '../util/events.js';
import { addPage, openPage, editPage } from './dashboard-view.js';
import { esc } from '../util/dom.js';
import { agoLabel } from '../util/dates.js';
import { getSetting, setSetting } from '../data/settings.js';
import { listNotes, createNote, openDailyNote } from '../data/notes.js';
import { folderCounts, tagCounts } from '../data/query.js';
import { icon } from './icons.js';
import { categoryCounts, colorVar } from '../data/categories.js';
import { openCategories } from './categories-dialog.js';
import { openTemplates } from './templates-dialog.js';
import { openTrash } from './trash-dialog.js';
import { openSettings } from './settings-dialog.js';
import { askText } from './dialog.js';
import { closeDrawers } from './layout.js';

let el, builtMode = null, popout = null, lastPage = { id: '', at: 0 };

const NAV = [
  { id: 'notes', label: 'All notes', icon: 'note' },
  { id: 'tasks', label: 'Tasks', icon: 'tasks' },
  { id: 'calendar', label: 'Calendar', icon: 'calendar' },
  { id: 'timeline', label: 'Timeline', icon: 'timeline' },
  { id: 'daily', label: 'Daily note', icon: 'sun' },
  { id: 'templates', label: 'Templates', icon: 'template' },
  { id: 'trash', label: 'Trash', icon: 'trash' },
];

export function mountLeftPanel(root) {
  el = root;
  el.addEventListener('click', onClick);
  el.addEventListener('input', (e) => {
    if (e.target.matches('[data-search]')) { setState({ search: e.target.value, view: 'notes' }); }
  });
  on('state', render); onBusy(['notes', 'settings'], render);
  setInterval(render, 60000);          // keeps "Synced 3 min ago" fresh
  render();
}

function isCollapsed() { return getSetting('leftCollapsed') && !document.body.classList.contains('is-small'); }

function render() {
  const mode = isCollapsed() ? 'rail' : 'full';
  if (mode !== builtMode) { builtMode = mode; el.innerHTML = mode === 'rail' ? railShell() : fullShell(); }
  if (mode === 'full') fillFull(); else fillRail();
}

const pageList = () => getSetting('dashTabs') || [];
const pageOn = (p) => state.view === 'dashboard' && (getSetting('dashActive') || (pageList()[0] || {}).id) === p.id;

function activeNav() {
  if (state.view !== 'notes') return state.view;
  return state.filter.kind === 'daily' ? 'daily' : 'notes';
}

function fullShell() {
  return `<div class="lp-top"><span class="wordmark"><span class="w1">Note</span><span class="w2">Now</span></span>
      <button class="icon-btn" data-act="collapse-left" aria-label="Collapse left panel">${icon('panelL')}</button></div>
    <label class="searchbox">${icon('search', 17)}<input type="search" data-search placeholder="Search notes" aria-label="Search notes"></label>
    <nav class="lp-nav" data-nav aria-label="Main"></nav>
    <div class="lp-pages"><div class="label lp-label">Pages<button class="mini" data-act="add-page" aria-label="Add a page">${icon('plus', 14)}</button></div><div data-pages></div></div>
    <div class="lp-scroll"><div><div class="label lp-label">Folders<button class="mini" data-act="new-folder" aria-label="New folder">${icon('plus', 14)}</button></div><div data-folders class="lp-folders"></div></div>
    <div><div class="label lp-label">Categories<button class="mini" data-act="manage-categories" aria-label="Add or change categories" title="Add or change categories">${icon('plus', 14)}</button></div><div data-cats class="lp-folders"></div></div>
    <div><div class="label lp-label">Tags</div><div data-tags class="lp-tags"></div></div></div>
    <div class="lp-foot"><span class="dot" data-dot></span><button data-act="sync" data-sync class="lp-sync" title="Sync now"></button>
      <button class="icon-btn" data-act="settings" aria-label="Settings">${icon('gear')}</button></div>`;
}
function fillFull() {
  const active = activeNav();
  el.querySelector('[data-nav]').innerHTML = NAV.map((n) =>
    `<button class="nav-item${active === n.id ? ' on' : ''}" data-act="nav" data-id="${n.id}">${icon(n.icon)}${n.label}</button>`).join('');
  el.querySelector('[data-pages]').innerHTML = pageList().map((p) =>
    `<button class="nav-item${pageOn(p) ? ' on' : ''}" data-act="page" data-id="${p.id}" title="${esc(p.name)} (double-click to rename)">${icon('chart')}<span class="np">${esc(p.name)}</span></button>`).join('')
    || '<div class="muted lp-empty">Add a web page or report</div>';
  const notes = listNotes();
  const folders = folderCounts(notes, getSetting('extraFolders'));
  el.querySelector('[data-folders]').innerHTML = folders.length ? folders.map(([f, c]) =>
    `<button class="folder-item${state.view === 'notes' && state.filter.kind === 'folder' && state.filter.value === f ? ' on' : ''}" data-act="folder" data-value="${esc(f)}">
      <span>${icon('folder', 16)}${esc(f)}</span><span class="muted">${c}</span></button>`).join('')
    : '<div class="muted lp-empty">No folders yet</div>';
  const cc = categoryCounts(notes), onCat = (v) => state.view === 'notes' && state.filter.kind === 'category' && state.filter.value === v;
  const catRow = (name, c, color, value) => `<button class="folder-item${onCat(value) ? ' on' : ''}" data-act="category" data-value="${esc(value)}"><span><span class="cat-dot" style="background:${color}"></span>${esc(name)}</span><span class="muted">${c}</span></button>`;
  el.querySelector('[data-cats]').innerHTML = cc.rows.map(([n, c, col]) => catRow(n, c, colorVar(col), n)).join('') + (cc.rows.length ? catRow('No category', cc.none, 'var(--border-strong)', '') : '');
  const tags = tagCounts(notes);
  el.querySelector('[data-tags]').innerHTML = tags.length ? tags.slice(0, 40).map(([t]) =>
    `<button class="chip${state.filter.kind === 'tag' && state.filter.value === t ? ' on' : ''}" data-act="tag" data-value="${esc(t)}">#${esc(t)}</button>`).join('')
    : '<div class="muted lp-empty">Type #tag in a note</div>';
  const s = el.querySelector('[data-search]'); if (s && s !== document.activeElement && s.value !== state.search) s.value = state.search;
  el.querySelector('[data-sync]').textContent = state.sync.status === 'ok' ? `Synced ${agoLabel(state.sync.at)}` : state.sync.text;
  el.querySelector('[data-dot]').className = `dot ${state.sync.status === 'ok' ? '' : state.sync.status === 'busy' ? 'busy' : state.sync.status === 'error' ? 'bad' : 'off'}`;
}

function railShell() {
  return `<div class="rail"><button class="icon-btn" data-act="expand-left" aria-label="Expand left panel">${icon('panelL')}</button>
    <button class="rail-btn" data-act="rail-search" aria-label="Search">${icon('search')}</button>
    <div data-nav class="rail-group"></div><div class="rail-sep"></div>
    <div data-pages class="rail-group"></div>
    <button class="rail-btn" data-act="pop-folders" aria-label="Folders">${icon('folder')}</button>
    <button class="rail-btn" data-act="pop-tags" aria-label="Tags">${icon('tag')}</button>
    <span class="dot rail-dot" data-dot title="Sync"></span>
    <button class="rail-btn" data-act="settings" aria-label="Settings">${icon('gear')}</button></div>`;
}
function fillRail() {
  const active = activeNav();
  el.querySelector('[data-nav]').innerHTML = NAV.map((n) =>
    `<button class="rail-btn${active === n.id ? ' on' : ''}" data-act="nav" data-id="${n.id}" aria-label="${n.label}" title="${n.label}">${icon(n.icon)}</button>`).join('');
  el.querySelector('[data-pages]').innerHTML = pageList().map((p) =>
    `<button class="rail-btn${pageOn(p) ? ' on' : ''}" data-act="page" data-id="${p.id}" aria-label="${esc(p.name)}" title="${esc(p.name)}"><span class="rail-letter">${esc([...p.name][0] || '?')}</span></button>`).join('')
    + `<button class="rail-btn" data-act="add-page" aria-label="Add a page" title="Add a page">${icon('plus')}</button>`;
  el.querySelector('[data-dot]').className = `dot rail-dot ${state.sync.status === 'ok' ? '' : state.sync.status === 'busy' ? 'busy' : state.sync.status === 'error' ? 'bad' : 'off'}`;
  el.querySelector('[data-dot]').title = state.sync.text;
}

function closePopout() { if (popout) { popout.remove(); popout = null; } }
function showPopout(kind, anchor) {
  closePopout();
  const notes = listNotes();
  const items = kind === 'folders'
    ? folderCounts(notes, getSetting('extraFolders')).map(([f, c]) => `<button class="pop-item" data-act="folder" data-value="${esc(f)}">${icon('folder', 16)}${esc(f)}<span class="muted">${c}</span></button>`)
    : tagCounts(notes).map(([t, c]) => `<button class="pop-item" data-act="tag" data-value="${esc(t)}">#${esc(t)}<span class="muted">${c}</span></button>`);
  popout = document.createElement('div');
  popout.className = 'popout';
  popout.innerHTML = `<div class="label">${kind === 'folders' ? 'Folders' : 'Tags'}</div>${items.join('') || '<div class="muted">Nothing yet</div>'}`;
  const r = anchor.getBoundingClientRect();
  popout.style.left = `${r.right + 8}px`; popout.style.top = `${Math.max(8, r.top)}px`;
  document.body.appendChild(popout);
  popout.addEventListener('click', (e) => { onClick(e); closePopout(); });
  setTimeout(() => document.addEventListener('click', function off(e) { if (!popout || !popout.contains(e.target)) { closePopout(); document.removeEventListener('click', off); } }), 0);
}

async function onClick(e) {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const act = b.dataset.act;
  if (act !== 'page') lastPage = { id: '', at: 0 };
  if (act === 'collapse-left') setSetting('leftCollapsed', true);
  else if (act === 'expand-left') setSetting('leftCollapsed', false);
  else if (act === 'rail-search') { setSetting('leftCollapsed', false); setTimeout(() => { const s = el.querySelector('[data-search]'); s && s.focus(); }, 30); }
  else if (act === 'pop-folders') showPopout('folders', b);
  else if (act === 'pop-tags') showPopout('tags', b);
  else if (act === 'sync') { const g = await import('../google/connect.js'); getSetting('googleWasSignedIn') ? g.syncNow(true) : openSettings(); }
  else if (act === 'settings') { closeDrawers(); openSettings(); }
  else if (act === 'nav') {
    const id = b.dataset.id;
    if (id === 'templates') { closeDrawers(); return openTemplates(); }
    if (id === 'trash') { closeDrawers(); return openTrash(); }
    if (id === 'daily') { const n = openDailyNote(); setState({ view: 'notes', filter: { kind: 'daily' }, search: '', selectedId: n.id }); }
    else if (id === 'notes') setState({ view: 'notes', filter: { kind: 'all' }, search: '' });
    else setState({ view: id });
    closeDrawers();
  } else if (act === 'add-page') { addPage(); }
  else if (act === 'page') {
    // a quick second tap on the same page = rename (the menu redraws on the first tap, so a plain double-click event would be lost)
    const again = lastPage.id === b.dataset.id && Date.now() - lastPage.at < 450;
    lastPage = { id: b.dataset.id, at: again ? 0 : Date.now() };
    if (again) return editPage(b.dataset.id);
    openPage(b.dataset.id); closeDrawers();
  }
  else if (act === 'folder') { setState({ view: 'notes', filter: { kind: 'folder', value: b.dataset.value }, search: '' }); closeDrawers(); }
  else if (act === 'category') { setState({ view: 'notes', filter: { kind: 'category', value: b.dataset.value }, search: '' }); closeDrawers(); }
  else if (act === 'manage-categories') { closeDrawers(); openCategories(); }
  else if (act === 'tag') { setState({ view: 'notes', filter: { kind: 'tag', value: b.dataset.value }, search: '' }); closeDrawers(); }
  else if (act === 'new-folder') {
    const name = await askText('New folder', 'Folder name');
    if (name) { const f = getSetting('extraFolders'); if (!f.includes(name)) setSetting('extraFolders', [...f, name]); setState({ view: 'notes', filter: { kind: 'folder', value: name } }); }
  }
}
