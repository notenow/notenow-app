// dashboard-view.js - a page you set up yourself (for example a Looker Studio report), shown inside NoteNow.
// It only loads after you open the Dashboard screen, stays loaded while you use other screens,
// and "Pause" removes it again to free memory. The address is yours, saved on this device only.
import { getSetting, setSetting } from '../data/settings.js';
import { embedUrl } from '../text/embed.js';
import { esc } from '../util/dom.js';
import { openDialog } from './dialog.js';
import { icon } from './icons.js';

let host, paused = false;

export function mountDashboard() {
  host = host || document.getElementById('dash');
  if (!host.dataset.bound) { host.dataset.bound = '1'; host.addEventListener('click', onClick); }
  if (host.querySelector('iframe') && getSetting('dashboardUrl') && !paused) return;   // already loaded: leave it alone
  render();
}

const bar = (url, extra = '') => `<div class="dash-bar"><button class="icon-btn only-small" data-act="drawer-left" aria-label="Open menu">${icon('menu')}</button>
  <h1>Dashboard</h1><span style="flex:1"></span>${extra}
  <button class="btn small" data-d="edit">${url ? 'Edit' : 'Add'}</button></div>`;

function render() {
  const url = getSetting('dashboardUrl');
  if (!url) {
    host.innerHTML = bar('') + `<div class="empty-main"><h2>Add your dashboard</h2>
      <p class="muted">Paste the embed code or the link of a report (for example from Looker Studio). It stays on this device and only loads when you open this screen.</p>
      <button class="btn primary" data-d="edit">Add your dashboard</button></div>`;
    return;
  }
  if (paused) {
    host.innerHTML = bar(url) + `<div class="empty-main"><h2>Paused</h2><p class="muted">The dashboard is not running, so it is not using memory.</p>
      <button class="btn primary" data-d="play">Play</button></div>`;
    return;
  }
  host.innerHTML = bar(url, `<button class="btn small" data-d="reload">${icon('refresh', 15)} Reload</button>
      <a class="btn small" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Open in new tab</a>
      <button class="btn small" data-d="pause">Pause</button>`)
    + `<iframe class="dash-frame" title="Dashboard" src="${esc(url)}" loading="lazy" allowfullscreen
        sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms"></iframe>`;
}

function onClick(e) {
  const b = e.target.closest('[data-d]');
  if (!b) return;
  const a = b.dataset.d;
  if (a === 'pause') { paused = true; render(); }
  else if (a === 'play') { paused = false; render(); }
  else if (a === 'reload') { const f = host.querySelector('iframe'); if (f) f.src = getSetting('dashboardUrl'); }
  else if (a === 'edit') editDialog();
}

function editDialog() {
  const d = openDialog({ title: 'Your dashboard', html: `<label class="field"><span>Embed code or link</span>
      <textarea class="share-text" rows="5" data-box placeholder="Paste the embed code or the https:// link here">${esc(getSetting('dashboardUrl'))}</textarea></label>
    <p class="muted" data-msg>Only add dashboards you trust. Leave it empty and press Save to remove it.</p>
    <div class="dlg-actions"><button class="btn" data-cancel>Cancel</button><button class="btn primary" data-save>Save</button></div>` });
  const box = d.el.querySelector('[data-box]'), msg = d.el.querySelector('[data-msg]');
  box.focus();
  d.el.querySelector('[data-cancel]').onclick = d.close;
  d.el.querySelector('[data-save]').onclick = () => {
    if (!box.value.trim()) { setSetting('dashboardUrl', ''); host.innerHTML = ''; paused = false; d.close(); return render(); }
    const url = embedUrl(box.value);
    if (!url) { msg.textContent = 'That does not look like a web address. It must start with https://'; msg.style.color = 'var(--danger)'; return; }
    setSetting('dashboardUrl', url); paused = false; host.innerHTML = ''; d.close(); render();
  };
}
