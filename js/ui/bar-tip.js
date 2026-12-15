// bar-tip.js - shows the full text of a calendar/timeline bar (or the name of a picking-bar icon) in a small label above it.
// PC: hover. Touch: hold the bar for half a second (a normal tap still works as before).
let tip, timer, startX = 0, startY = 0, swallow = false, hideTimer;

function textOf(bar) {
  if (bar.title) { bar.dataset.tip = bar.title; bar.removeAttribute('title'); }   // stops the plain browser tooltip doubling up
  return bar.dataset.tip || bar.textContent.trim();
}
function show(bar) {
  const t = textOf(bar); if (!t) return;
  hide();
  tip = document.createElement('div');
  tip.className = 'bar-tip'; tip.textContent = t;
  document.body.appendChild(tip);
  const r = bar.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
  const left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2));
  const top = r.top - h - 8 < 8 ? r.bottom + 8 : r.top - h - 8;      // no room above: show below
  tip.style.left = left + 'px'; tip.style.top = top + 'px';
}
function hide() { clearTimeout(hideTimer); if (tip) { tip.remove(); tip = null; } }

export function initBarTip() {
  const barOf = (e) => e.target.closest && e.target.closest('.bar, .nl-selbar .ibtn');
  document.addEventListener('mouseover', (e) => { const b = barOf(e); if (b) show(b); });
  document.addEventListener('mouseout', (e) => { if (barOf(e)) hide(); });
  document.addEventListener('touchstart', (e) => {
    hide();
    const b = barOf(e); if (!b) return;
    const t = e.touches[0]; startX = t.clientX; startY = t.clientY;
    timer = setTimeout(() => { swallow = true; show(b); hideTimer = setTimeout(hide, 3000); }, 450);
  }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    const t = e.touches[0];
    if (Math.abs(t.clientX - startX) > 8 || Math.abs(t.clientY - startY) > 8) clearTimeout(timer);
  }, { passive: true });
  const stop = () => clearTimeout(timer);
  document.addEventListener('touchend', stop); document.addEventListener('touchcancel', stop);
  document.addEventListener('click', (e) => { if (swallow) { swallow = false; e.stopPropagation(); e.preventDefault(); } }, true);   // a hold is not a tap
  document.addEventListener('contextmenu', (e) => { if (barOf(e)) e.preventDefault(); });
  document.addEventListener('scroll', hide, true);
}
