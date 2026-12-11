// layout.js - panel collapsing, phone/tablet drawers and the screen-size class on <body>.
import { getSetting } from '../data/settings.js';
import { state, setState } from '../state.js';
import { on } from '../util/events.js';

const app = () => document.getElementById('app');

export function initLayout() {
  const apply = () => {
    const small = window.matchMedia('(max-width: 1023px)').matches;
    document.body.classList.toggle('is-small', small);
    const a = app();
    a.classList.toggle('left-collapsed', getSetting('leftCollapsed'));
    a.classList.toggle('right-collapsed', getSetting('rightCollapsed'));
    a.classList.toggle('view-wide', state.view !== 'notes');
    a.dataset.drawer = state.drawer || '';
    document.getElementById('scrim').hidden = !state.drawer;
    document.documentElement.dataset.theme = getSetting('theme');
  };
  ['state', 'settings'].forEach((n) => on(n, apply));
  window.addEventListener('resize', apply);
  document.getElementById('scrim').addEventListener('click', closeDrawers);
  apply();
}
export function openDrawer(which) { setState({ drawer: which }); }
export function closeDrawers() { if (state.drawer) setState({ drawer: null }); }
