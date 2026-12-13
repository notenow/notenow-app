// more-menu.js - the "⋯" button on phones: share and the note's details panel.
import { placeNear } from '../util/dom.js';

let menu = null;
export function closeMoreMenu() { if (menu) { menu.remove(); menu = null; } }

// root = the editor area; each item presses the matching (hidden) button in the top bar.
export function openMoreMenu(anchor, root) {
  closeMoreMenu();
  menu = document.createElement('div');
  menu.className = 'attach-menu';
  menu.innerHTML = `<button class="pop-item" data-go="share">Share or copy (WhatsApp)</button><button class="pop-item" data-go="drawer-right">This note: folder, tags, dates</button>`;
  document.body.appendChild(menu);
  const r = anchor.getBoundingClientRect();
  menu.style.top = `${r.bottom + 6}px`; menu.style.left = `${Math.max(8, Math.min(r.right - menu.offsetWidth, window.innerWidth - menu.offsetWidth - 8))}px`;
  menu.addEventListener('pointerdown', (e) => e.stopPropagation());
  menu.addEventListener('click', (e) => {
    const k = e.target.closest('[data-go]');
    if (!k) return;
    closeMoreMenu();
    const real = root.querySelector(`.toolbar [data-act=${k.dataset.go}]`);
    if (real) real.click();
  });
  setTimeout(() => document.addEventListener('pointerdown', function off(e) { if (!menu || !menu.contains(e.target)) { closeMoreMenu(); document.removeEventListener('pointerdown', off); } }), 0);
}

// A small pick-one menu next to a button. items: [{ label, run }]
export function openChoiceMenu(anchor, items) {
  closeMoreMenu();
  menu = document.createElement('div');
  menu.className = 'attach-menu';
  menu.innerHTML = items.map((it, i) => `<button class="pop-item" data-i="${i}">${it.label}</button>`).join('');
  document.body.appendChild(menu);
  placeNear(menu, anchor);
  menu.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); });   // keep the cursor in the note
  menu.addEventListener('click', (e) => {
    const k = e.target.closest('[data-i]');
    if (!k) return;
    closeMoreMenu();
    items[+k.dataset.i].run();
  });
  setTimeout(() => document.addEventListener('pointerdown', function off(e) { if (!menu || !menu.contains(e.target)) { closeMoreMenu(); document.removeEventListener('pointerdown', off); } }), 0);
}
