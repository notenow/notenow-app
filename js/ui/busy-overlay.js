// busy-overlay.js - a "please wait" cover shown while you sign in or press Sync.
// Background syncs only show the small status in the left panel, not this cover.
import { state } from '../state.js';
import { on } from '../util/events.js';
import { esc } from '../util/dom.js';

let box, hideTimer;
export function mountBusyOverlay() {
  box = document.createElement('div');
  box.className = 'busy'; box.hidden = true; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite');
  document.body.appendChild(box);
  on('state', (p) => { if (p && 'sync' in p) update(); });
}
function update() {
  const s = state.sync;
  const show = s.status === 'busy' && s.overlay;
  clearTimeout(hideTimer);
  box.hidden = !show;
  if (!show) return;
  box.innerHTML = `<div class="busy-card"><span class="busy-spin"></span><div>${esc(s.text)}</div><small>Please wait a moment</small></div>`;
  hideTimer = setTimeout(() => { box.hidden = true; }, 60000);     // never trap the screen if something hangs
}
