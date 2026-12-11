// shortcuts.js - keyboard shortcuts for PC: Ctrl+K (or Cmd+K) jumps to search.
import { setSetting } from '../data/settings.js';
import { openDrawer } from './layout.js';

export function initShortcuts() {
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (document.body.classList.contains('is-small')) openDrawer('left'); else setSetting('leftCollapsed', false);
      setTimeout(() => { const s = document.querySelector('[data-search]'); s && s.focus(); }, 60);
    }
  });
}
