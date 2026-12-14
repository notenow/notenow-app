// trash-dialog.js - the Trash: notes deleted in the last 30 days (kept on this device only). Restore or remove for good.
import { openDialog, askConfirm } from './dialog.js';
import { esc } from '../util/dom.js';
import { listTrash, restoreNote, forgetTrashed, emptyTrash } from '../data/notes.js';
import { agoLabel } from '../util/dates.js';

export function openTrash() {
  const d = openDialog({ title: 'Trash', html: '<div data-body></div>' });
  const body = d.el.querySelector('[data-body]');
  const draw = () => {
    const items = [...listTrash()].sort((a, b) => b.deletedAt - a.deletedAt);
    body.innerHTML = items.length
      ? `<p class="muted small">Deleted notes stay here for 30 days, on this device only.</p>
         <div class="trash-list">${items.map((t) => `<div class="trash-row"><div class="trash-t"><b>${esc(t.title)}</b><span class="muted small">deleted ${esc(agoLabel(t.deletedAt))}</span></div>
           <button class="btn small" data-restore="${esc(t.id)}">Restore</button><button class="btn small danger" data-forget="${esc(t.id)}">Remove</button></div>`).join('')}</div>
         <div class="dlg-actions"><button class="btn danger" data-empty>Empty the Trash</button></div>`
      : '<p class="muted">The Trash is empty.</p>';
  };
  draw();
  body.addEventListener('click', async (e) => {
    const r = e.target.closest('[data-restore]'), f = e.target.closest('[data-forget]');
    if (r) { restoreNote(r.dataset.restore); draw(); }
    else if (f) { forgetTrashed(f.dataset.forget); draw(); }
    else if (e.target.closest('[data-empty]') && await askConfirm('Remove everything in the Trash for good?', 'Empty the Trash', true)) { emptyTrash(); draw(); }
  });
}
