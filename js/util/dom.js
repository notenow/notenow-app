// dom.js - small helpers used everywhere.
// esc: make user text safe to put inside HTML.
export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
export function debounce(fn, ms) {
  let t;
  const wrapped = (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
  wrapped.flush = (...a) => { clearTimeout(t); fn(...a); };
  wrapped.cancel = () => clearTimeout(t);
  return wrapped;
}
export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
// action = {label, run} adds a button to the message (used for Undo)
export function toast(msg, ms = 2600, action) {
  const el = document.getElementById('toast');
  el.textContent = msg; el.hidden = false;
  if (action) {
    const b = document.createElement('button'); b.className = 'toast-btn'; b.textContent = action.label;
    b.onclick = () => { el.hidden = true; clearTimeout(toast.t); action.run(); };
    el.appendChild(b);
  }
  clearTimeout(toast.t);
  toast.t = setTimeout(() => { el.hidden = true; }, ms);
}
export function download(filename, blob) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

// Puts a pop-up next to a button: below it if there is room (in the part of the screen the keyboard leaves free), otherwise above it.
export function placeNear(pop, anchor) {
  const vv = window.visualViewport, top0 = vv ? vv.offsetTop : 0, h = vv ? vv.height : window.innerHeight;
  const r = anchor.getBoundingClientRect(), ph = pop.offsetHeight, pw = pop.offsetWidth;
  let top = r.bottom + 6;
  if (top + ph > top0 + h - 8) top = r.top - ph - 6;
  pop.style.top = `${Math.max(top0 + 8, top)}px`;
  pop.style.left = `${Math.max(8, Math.min(r.left, window.innerWidth - pw - 8))}px`;
}
