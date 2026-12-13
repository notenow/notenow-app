// dialog.js - simple pop-up boxes: openDialog (any content), askConfirm, askText.
import { esc } from '../util/dom.js';
import { icon } from './icons.js';
import { emit } from '../util/events.js';

// Opens a box. `html` is the inside. Returns {el, close}. Pressing Esc or clicking outside closes it.
export function openDialog({ title, html, wide = false, onClose }) {
  const host = document.getElementById('dialogs');
  const back = document.createElement('div');
  back.className = 'dlg-back';
  back.innerHTML = `<div class="dlg${wide ? ' wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <div class="dlg-head"><h2>${esc(title)}</h2><button class="icon-btn" data-close aria-label="Close">${icon('close')}</button></div>
    <div class="dlg-body">${html}</div></div>`;
  host.appendChild(back);
  emit('dialog', { open: true });
  const close = () => { document.removeEventListener('keydown', onKey); back.remove(); emit('dialog', { open: false }); onClose && onClose(); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  back.addEventListener('mousedown', (e) => { if (e.target === back) close(); });
  back.querySelector('[data-close]').addEventListener('click', close);
  return { el: back.querySelector('.dlg-body'), close };
}

// Resolves true (OK) or false (cancel).
export function askConfirm(message, okLabel = 'OK', danger = false) {
  return new Promise((resolve) => {
    let answered = false;
    const d = openDialog({ title: 'Please confirm', html: `<p>${esc(message)}</p>
      <div class="dlg-actions"><button class="btn" data-no>Cancel</button><button class="btn ${danger ? 'danger' : 'primary'}" data-yes>${esc(okLabel)}</button></div>`,
      onClose: () => { if (!answered) resolve(false); } });
    d.el.querySelector('[data-yes]').onclick = () => { answered = true; d.close(); resolve(true); };
    d.el.querySelector('[data-no]').onclick = () => d.close();
    d.el.querySelector('[data-yes]').focus();
  });
}

// Resolves the typed text, or null if cancelled.
export function askText(title, label, value = '', okLabel = 'OK') {
  return new Promise((resolve) => {
    let answered = false;
    const d = openDialog({ title, html: `<label class="field"><span>${esc(label)}</span><input type="text" value="${esc(value)}"></label>
      <div class="dlg-actions"><button class="btn" data-no>Cancel</button><button class="btn primary" data-yes>${esc(okLabel)}</button></div>`,
      onClose: () => { if (!answered) resolve(null); } });
    const input = d.el.querySelector('input');
    const done = () => { answered = true; const v = input.value.trim(); d.close(); resolve(v || null); };
    d.el.querySelector('[data-yes]').onclick = done;
    d.el.querySelector('[data-no]').onclick = () => d.close();
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') done(); });
    input.focus(); input.select();
  });
}
