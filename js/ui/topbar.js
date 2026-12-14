// topbar.js - the thin bar at the very top: build number, refresh button, and the gear for screen size.
import { BUILD } from '../build.js';
import { getSetting, setSetting } from '../data/settings.js';
import { mountDueNotice } from './due-notice.js';
import { mountBackupReminder } from './backup-reminder.js';
import { icon } from './icons.js';

const MIN = 75, MAX = 175, STEP = 5;
const clampZoom = (v) => Math.max(MIN, Math.min(MAX, Math.round(Number(v) / STEP) * STEP || 100));

// Applies the saved screen size right away (also called before the app draws).
export function applyZoom() {
  document.documentElement.style.setProperty('--ui-zoom', String(clampZoom(getSetting('uiZoom')) / 100));
}

// Reload and pick up the newest version. Notes live in the browser's storage, so nothing is lost.
async function refreshApp(btn) {
  btn.disabled = true; btn.classList.add('spin');
  try {
    const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : null;
    if (reg) {
      await reg.update();
      const w = reg.installing || reg.waiting;
      if (w && w.state !== 'activated') await new Promise((done) => { w.addEventListener('statechange', () => w.state === 'activated' && done()); setTimeout(done, 5000); });
    }
  } catch (e) { /* offline: just reload */ }
  location.reload();
}

export function mountTopbar(el) {
  applyZoom();
  el.innerHTML = `<span class="tb-name">NoteNow</span><span class="tb-build" title="Build number: changes whenever the app is updated">build ${BUILD}</span>
    <span class="tb-gap"></span>
    <button class="tb-due" data-due hidden title="Open your tasks"></button>
    <span class="tb-backup" data-backup hidden></span>
    <button class="icon-btn tb-btn" data-refresh title="Reload the app to get the newest version (your notes are kept)" aria-label="Reload the app">${icon('refresh', 16)}</button>
    <div class="tb-gear"><button class="icon-btn tb-btn" data-gear title="Display settings" aria-label="Display settings" aria-expanded="false">${icon('gear', 16)}</button>
      <div class="tb-pop" role="dialog" aria-label="Display settings" hidden>
        <div class="tb-pop-title">Display</div>
        <div class="tb-row"><span>Screen size</span><span data-val></span></div>
        <div class="tb-ctl"><button class="tb-step" data-minus aria-label="Smaller">−</button><input type="range" min="${MIN}" max="${MAX}" step="${STEP}" aria-label="Screen size" data-range><button class="tb-step" data-plus aria-label="Larger">+</button></div>
        <div class="tb-foot"><span>Saved on this device</span><button class="tb-reset" data-reset>Reset</button></div>
      </div></div>`;
  mountDueNotice(el.querySelector('[data-due]'));
  mountBackupReminder(el.querySelector('[data-backup]'));
  const pop = el.querySelector('.tb-pop'), gear = el.querySelector('[data-gear]'), range = el.querySelector('[data-range]'), val = el.querySelector('[data-val]');
  const show = () => { const z = clampZoom(getSetting('uiZoom')); range.value = z; val.textContent = z + '%'; el.querySelector('[data-minus]').disabled = z <= MIN; el.querySelector('[data-plus]').disabled = z >= MAX; el.querySelector('[data-reset]').disabled = z === 100; };
  const setZoom = (v) => { setSetting('uiZoom', clampZoom(v)); applyZoom(); show(); };
  const open = (o) => { pop.hidden = !o; gear.setAttribute('aria-expanded', String(o)); };
  show();
  el.querySelector('[data-refresh]').addEventListener('click', (e) => refreshApp(e.currentTarget));
  gear.addEventListener('click', () => open(pop.hidden));
  range.addEventListener('input', () => setZoom(range.value));
  el.querySelector('[data-minus]').addEventListener('click', () => setZoom(clampZoom(getSetting('uiZoom')) - STEP));
  el.querySelector('[data-plus]').addEventListener('click', () => setZoom(clampZoom(getSetting('uiZoom')) + STEP));
  el.querySelector('[data-reset]').addEventListener('click', () => setZoom(100));
  document.addEventListener('pointerdown', (e) => { if (!pop.hidden && !el.querySelector('.tb-gear').contains(e.target)) open(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !pop.hidden) open(false); });
}
