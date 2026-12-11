// conflict-dialog.js - "which version do you want to keep?" when a note changed in two places.
import { openDialog } from './dialog.js';
import { esc } from '../util/dom.js';

// Resolves 'local' or 'remote'. The version you do not keep is saved as a copy.
export function askConflict(note, remoteText) {
  return new Promise((resolve) => {
    let done = false;
    const cut = (s) => esc(s.slice(0, 600)) + (s.length > 600 ? '…' : '');
    const d = openDialog({ title: 'Which version do you want to keep?', wide: true, html: `
      <p>"${esc(note.title)}" was changed here and also in Google Drive. The version you do not keep is saved as a copy, so nothing is lost.</p>
      <div class="two-col"><div><h4>On this device</h4><pre class="conf">${cut(note.body)}</pre><button class="btn primary" data-k="local">Keep this device's version</button></div>
      <div><h4>In Google Drive</h4><pre class="conf">${cut(remoteText)}</pre><button class="btn primary" data-k="remote">Keep the Drive version</button></div></div>`,
      onClose: () => { if (!done) resolve('local'); } });
    d.el.addEventListener('click', (e) => { const k = e.target.closest('[data-k]'); if (k) { done = true; d.close(); resolve(k.dataset.k); } });
  });
}
