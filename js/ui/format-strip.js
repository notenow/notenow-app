// format-strip.js - phones: the formatting strip sits just above the keyboard while you type.
// It shows when the note is being edited and hides when the keyboard closes.
function typing() {
  const a = document.activeElement;
  return !!a && (a.classList.contains('cm-content') || a.classList.contains('editor-textarea'));
}
function place() {
  const vv = window.visualViewport;
  const zoom = parseFloat(getComputedStyle(document.getElementById('shell') || document.body).zoom) || 1;
  const gap = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0;   // the height of the keyboard
  document.documentElement.style.setProperty('--kb', `${gap / zoom}px`);              // other bars at the bottom (the new-note bar) use this too
  const strip = document.querySelector('[data-fmtstrip]');
  if (strip) strip.style.bottom = `${gap / zoom}px`;
}
function update() {
  const on = typing() && window.innerWidth < 700;
  document.body.classList.toggle('fmt-open', on);
  place();
}
export function initFormatStrip() {
  document.addEventListener('focusin', () => setTimeout(update, 0));
  document.addEventListener('focusout', () => setTimeout(update, 50));
  if (window.visualViewport) { window.visualViewport.addEventListener('resize', place); window.visualViewport.addEventListener('scroll', place); }
  document.addEventListener('pointerdown', (e) => {
    // pressing a strip button must not close the keyboard
    if (e.target.closest('[data-fmtstrip]')) e.preventDefault();
  });
}
