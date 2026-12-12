// dashboard-view.js - pages you add yourself, each an embedded web page (for example a Looker Studio
// report). They are listed in the left menu under "Pages" and you choose the name of each one.
// A page only loads when you open it, stays loaded while you use other pages and screens,
// and "Pause" removes it to free memory. At most MAX_LOADED pages stay loaded at once.
// The names and addresses are saved on this device only.
import { getSetting, setSetting } from '../data/settings.js';
import { embedUrl } from '../text/embed.js';
import { esc } from '../util/dom.js';
import { openDialog, askConfirm } from './dialog.js';
import { icon } from './icons.js';
import { openDrawer } from './layout.js';
import { state as appState, setState } from '../state.js';
import { on } from '../util/events.js';

const MAX_LOADED = 3;
let host, barEl, bodyEl;
const run = new Map();                       // tab id -> { paused, used }  (not saved)

const tabs = () => getSetting('dashTabs') || [];
const saveTabs = (t) => {
  setSetting('dashTabs', t); setSetting('dashUpdated', Math.max(Date.now(), (Number(getSetting('dashUpdated')) || 0) + 1));   // always newer than what we last saw
  if (getSetting('googleWasSignedIn')) import('../google/connect.js').then((m) => m.syncSoon());     // share the list with your other devices
};
const activeTab = () => { const t = tabs(); return t.find((x) => x.id === getSetting('dashActive')) || t[0] || null; };
const state = (id) => { if (!run.has(id)) run.set(id, { paused: false, used: 0 }); return run.get(id); };
const nameFromUrl = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return 'Page'; } };

export function mountDashboard() {
  if (!host) {
    host = document.getElementById('dash');
    host.innerHTML = '<div class="dash-bar"></div><div class="dash-body"></div>';
    on('state', (p) => { if (appState.view === 'dashboard' && p && 'dashPage' in p) render(); });
    barEl = host.querySelector('.dash-bar'); bodyEl = host.querySelector('.dash-body');
    host.addEventListener('click', onClick);
  }
  const old = getSetting('dashboardUrl');                      // the one-page version: becomes the first tab
  if (old && !tabs().length) { saveTabs([{ id: newId(), name: nameFromUrl(old), url: old }]); }
  if (old) setSetting('dashboardUrl', '');
  render();
}

const newId = () => 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

function render() { renderBar(); renderBody(); }

function renderBar() {
  const cur = activeTab();
  const st = cur ? state(cur.id) : null;
  barEl.innerHTML = `<button class="icon-btn only-small" data-act="drawer-left" aria-label="Open menu">${icon('menu')}</button>
    <h1>${cur ? esc(cur.name) : 'Pages'}</h1><span style="flex:1"></span>
    ${cur ? `<span class="dash-tools">
      ${st.paused ? `<button class="btn small" data-d="play">Launch</button>` : `<button class="btn small" data-d="reload">${icon('refresh', 15)} Reload</button><button class="btn small" data-d="pause">Pause</button>`}
      <a class="btn small" href="${esc(cur.url)}" target="_blank" rel="noopener noreferrer">Open in new tab</a>
      <button class="btn small" data-d="edit">Rename / edit</button></span>` : ''}`;
}

// Shows the active page (making its frame the first time) and hides the others.
function renderBody() {
  const cur = activeTab();
  let empty = bodyEl.querySelector('.dash-empty');
  if (!cur) {
    for (const p of bodyEl.querySelectorAll('.dash-pane')) p.remove();
    if (!empty) { bodyEl.insertAdjacentHTML('beforeend', `<div class="dash-empty empty-main"><h2>Add a page</h2>
      <p class="muted">Paste the embed code or the link of a report or page (for example from Looker Studio). It appears in the left menu under Pages, and you can rename it. Pages only load when you open them.</p>
      <button class="btn primary" data-d="add">Add a page</button></div>`); }
    return;
  }
  if (empty) empty.remove();
  const live = new Set(tabs().map((t) => t.id));
  for (const p of bodyEl.querySelectorAll('.dash-pane')) if (!live.has(p.dataset.pane)) p.remove();
  const st = state(cur.id); st.used = Date.now();
  let pane = bodyEl.querySelector(`.dash-pane[data-pane="${cur.id}"]`);
  if (!pane) { pane = document.createElement('div'); pane.className = 'dash-pane'; pane.dataset.pane = cur.id; bodyEl.appendChild(pane); }
  fill(pane, cur);
  for (const p of bodyEl.querySelectorAll('.dash-pane')) p.hidden = p !== pane;
  limitLoaded(cur.id);
}

// Puts the frame (or the "paused" message) into a pane, unless it is already right.
function fill(pane, t) {
  const want = state(t.id).paused ? 'paused' : t.url;
  if (pane.dataset.shows === want) return;
  pane.dataset.shows = want;
  pane.innerHTML = state(t.id).paused
    ? `<div class="empty-main"><h2>Paused</h2><p class="muted">“${esc(t.name)}” is not running, so it is not using memory.</p><button class="btn primary" data-d="play">Launch</button></div>`
    : `<iframe class="dash-frame" title="${esc(t.name)}" src="${esc(t.url)}" allowfullscreen
        sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms"></iframe>`;
}

// Keeps memory in check: more than MAX_LOADED loaded pages -> pause the one used longest ago.
function limitLoaded(keepId) {
  const loaded = [...bodyEl.querySelectorAll('.dash-pane')].filter((p) => p.querySelector('iframe') && p.dataset.pane !== keepId);
  let extra = loaded.length + 1 - MAX_LOADED;
  loaded.sort((a, b) => state(a.dataset.pane).used - state(b.dataset.pane).used);
  for (const p of loaded) {
    if (extra-- <= 0) break;
    state(p.dataset.pane).paused = true;
    const t = tabs().find((x) => x.id === p.dataset.pane); if (t) fill(p, t);
  }
}

function onClick(e) {
  if (e.target.closest('[data-act=drawer-left]')) return openDrawer('left');
  const b = e.target.closest('[data-d]');
  if (!b) return;
  const cur = activeTab(), a = b.dataset.d;
  if (a === 'add') return editDialog(null);
  if (!cur) return;
  if (a === 'edit') return editDialog(cur.id);
  if (a === 'pause') { state(cur.id).paused = true; render(); }
  else if (a === 'play') { state(cur.id).paused = false; render(); }
  else if (a === 'reload') { const f = bodyEl.querySelector(`.dash-pane[data-pane="${cur.id}"] iframe`); if (f) f.src = cur.url; }
}

// Used by the left menu.
export function addPage() { editDialog(null); }
export function editPage(id) { editDialog(id); }
export function openPage(id) { setSetting('dashActive', id); setState({ view: 'dashboard', dashPage: id }); }

function editDialog(id) {
  const t = id ? tabs().find((x) => x.id === id) : null;
  const d = openDialog({ title: t ? 'Edit page' : 'Add a page', html: `<label class="field"><span>Tab name</span><input type="text" data-name value="${esc(t ? t.name : '')}" placeholder="For example: Sales"></label>
    <label class="field"><span>Embed code or link</span>
      <textarea class="share-text" rows="4" data-box placeholder="Paste the embed code or the https:// link here">${esc(t ? t.url : '')}</textarea></label>
    <p class="muted" data-msg>Only add pages you trust.</p>
    <div class="dlg-actions">${t ? '<button class="btn danger" data-remove>Remove</button><button class="btn" data-left aria-label="Move left">← Move</button><button class="btn" data-right aria-label="Move right">Move →</button>' : ''}
      <span style="flex:1"></span><button class="btn" data-cancel>Cancel</button><button class="btn primary" data-save>Save</button></div>` });
  const q = (s) => d.el.querySelector(s), box = q('[data-box]'), name = q('[data-name]'), msg = q('[data-msg]');
  (t ? name : box).focus();
  q('[data-cancel]').onclick = d.close;
  q('[data-save]').onclick = () => {
    const url = embedUrl(box.value);
    if (!url) { msg.textContent = 'That does not look like a web address. It must start with https://'; msg.style.color = 'var(--danger)'; return; }
    const label = name.value.trim() || nameFromUrl(url);
    const list = tabs();
    if (t) { Object.assign(list.find((x) => x.id === t.id), { name: label, url }); }
    else { const n = { id: newId(), name: label, url }; list.push(n); setSetting('dashActive', n.id); }
    saveTabs(list); d.close();
    if (!t) openPage(list[list.length - 1].id); else if (appState.view === 'dashboard') render();
  };
  if (t) {
    q('[data-remove]').onclick = async () => {
      if (!(await askConfirm(`Remove “${t.name}”? Only the tab goes away, not the page itself.`, 'Remove', true))) return;
      saveTabs(tabs().filter((x) => x.id !== t.id)); run.delete(t.id); d.close();
      if (!tabs().length) setState({ view: 'notes' }); else if (appState.view === 'dashboard') { setSetting('dashActive', tabs()[0].id); render(); }
    };
    const move = (dir) => { const list = tabs(), i = list.findIndex((x) => x.id === t.id), j = i + dir; if (j < 0 || j >= list.length) return; [list[i], list[j]] = [list[j], list[i]]; saveTabs(list); };
    q('[data-left]').onclick = () => move(-1); q('[data-right]').onclick = () => move(1);
  }
}
