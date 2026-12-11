// resizer.js - draggable lines between the columns. Drag to resize, double-click to reset,
// or focus a line and use the left/right arrow keys. Widths are remembered.
import { getSetting, setSetting } from '../data/settings.js';

// key: [panel element id, smallest, largest, CSS name, default, direction]
const COLS = {
  left: ['left', 180, 420, '--left-user', 220, 1],      // line on the panel's right edge
  list: ['list', 220, 560, '--list-user', 280, 1],
  right: ['right', 200, 520, '--right-user', 250, -1],  // line on the panel's left edge
};

// Screen-size setting (gear in the top bar): measurements on screen are bigger than the CSS pixels we set.
const zoom = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ui-zoom')) || 1;

export function initResizers() {
  const app = document.getElementById('app');
  const saved = { ...(getSetting('panelWidths') || {}) };
  const clamp = (k, v) => Math.max(COLS[k][1], Math.min(COLS[k][2], Math.round(v)));
  const set = (k, v) => app.style.setProperty(COLS[k][3], `${v}px`);
  for (const k of Object.keys(COLS)) if (saved[k]) set(k, clamp(k, saved[k]));

  for (const [k, [id, , , , def, dir]] of Object.entries(COLS)) {
    const panel = document.getElementById(id);
    const h = document.createElement('div');
    h.className = `resizer ${dir > 0 ? 'edge-right' : 'edge-left'}`;
    h.setAttribute('role', 'separator'); h.setAttribute('aria-orientation', 'vertical'); h.tabIndex = 0;
    h.setAttribute('aria-label', `Resize the ${k === 'list' ? 'note list' : k + ' panel'} (drag, or use the arrow keys)`);
    h.title = 'Drag to resize. Double-click to reset.';
    // the line lives in #app (panels redraw their insides), placed over the panel's edge
    app.appendChild(h);
    const place = () => {
      const r = panel.getBoundingClientRect(), a = app.getBoundingClientRect();
      const hide = r.width < 60 || getComputedStyle(panel).display === 'none';
      h.style.display = hide ? 'none' : '';
      h.style.left = `${((dir > 0 ? r.right : r.left) - a.left) / zoom() - 4}px`;
    };
    new ResizeObserver(place).observe(panel); new ResizeObserver(place).observe(app);
    place();
    const width = () => panel.getBoundingClientRect().width / zoom();
    const save = (v) => { saved[k] = v; setSetting('panelWidths', { ...saved }); };

    h.addEventListener('pointerdown', (e) => {
      e.preventDefault(); h.setPointerCapture(e.pointerId); h.classList.add('drag');
      document.body.classList.add('resizing');
      const x0 = e.clientX, w0 = width();
      const move = (ev) => set(k, clamp(k, w0 + (ev.clientX - x0) / zoom() * dir));
      const up = () => {
        h.classList.remove('drag'); h.classList.add('rest'); h.blur(); document.body.classList.remove('resizing');
        h.removeEventListener('pointermove', move); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up);
        save(clamp(k, width()));
      };
      h.addEventListener('pointermove', move); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
    });
    h.addEventListener('pointerleave', () => h.classList.remove('rest'));
    h.addEventListener('dblclick', () => { app.style.removeProperty(COLS[k][3]); delete saved[k]; setSetting('panelWidths', { ...saved }); });
    h.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      const step = (e.key === 'ArrowRight' ? 1 : -1) * dir * (e.shiftKey ? 48 : 16);
      const v = clamp(k, width() + step); set(k, v); save(v);
    });
  }
}
