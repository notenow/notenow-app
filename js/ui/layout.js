// layout.js - panel collapsing, phone/tablet drawers and the screen-size class on <body>.
import { getSetting } from '../data/settings.js';
import { state, setState } from '../state.js';
import { on, emit } from '../util/events.js';

const app = () => document.getElementById('app');

export function initLayout() {
  const apply = () => {
    const small = window.matchMedia('(max-width: 1023px)').matches;
    document.body.classList.toggle('is-small', small);
    document.body.classList.toggle('is-phone', window.matchMedia('(max-width: 699px)').matches);
    const a = app();
    a.classList.toggle('left-collapsed', getSetting('leftCollapsed') && !small);   // drawers are never "collapsed"
    a.classList.toggle('right-collapsed', getSetting('rightCollapsed') && !small);
    a.dataset.pane = state.pane;
    a.dataset.view = state.view;
    a.classList.toggle('view-wide', state.view !== 'notes');
    a.dataset.drawer = state.drawer || '';
    document.getElementById('scrim').hidden = !state.drawer;
    document.documentElement.dataset.theme = getSetting('theme');
    const meta = document.querySelector('meta[name=theme-color]');
    if (meta) meta.content = getSetting('theme') === 'light' ? '#f4efe6' : '#151310';
  };
  ['state', 'settings'].forEach((n) => on(n, apply));
  window.addEventListener('resize', () => { apply(); emit('settings', { key: 'resize' }); });   // panels redraw for the new size
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDrawers(); });
  document.getElementById('scrim').addEventListener('click', closeDrawers);
  apply();
}
export function openDrawer(which) { setState({ drawer: which }); }
export function closeDrawers() { if (state.drawer) setState({ drawer: null }); }
