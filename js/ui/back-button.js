// back-button.js - the phone's Back button / swipe goes one step back inside the app instead of leaving it.
// Each "layer" on the screen (a page other than notes, the open note on a phone, a side menu, a dialog)
// gets one browser history step. Pressing Back closes the top layer.
import { state, setState } from '../state.js';
import { getNote } from '../data/notes.js';
import { on } from '../util/events.js';
import { isSelecting, exitSelect } from './note-gestures.js';
import { closeDrawers } from './layout.js';

const trail = [];   // notes we came from by following a [[link]] (Back returns to them)
let linkTarget = null, goingBack = false;
export function followLink(fromId, toId) { if (fromId && toId && state.view === 'notes' && fromId !== toId) { trail.push(fromId); linkTarget = toId; } }
// The on-screen back arrow (phone): previous note if we followed a link, otherwise the list.
export function goBack() { if (!popTrail()) setState({ pane: 'list' }); }
function popTrail() {
  while (trail.length && !getNote(trail[trail.length - 1])) trail.pop();     // a note that was deleted meanwhile
  if (!trail.length) return false;
  goingBack = true; setState({ selectedId: trail.pop() }); goingBack = false;
  return true;
}

let depth = 0;      // history steps we have added
let ignore = 0;     // Back presses we caused ourselves (when a layer closed by itself)

const dialogs = () => document.querySelectorAll('#dialogs .dlg-back');
const isPhone = () => document.body.classList.contains('is-phone');

function level() {
  return (state.view !== 'notes' ? 1 : 0) + (isPhone() && state.pane === 'editor' && state.view === 'notes' ? 1 : 0) + (state.drawer ? 1 : 0) + (isSelecting() ? 1 : 0) + trail.length + dialogs().length;
}

function sync() {
  const want = level();
  if (want > depth) { for (let i = depth; i < want; i++) history.pushState({ nn: i + 1 }, ''); depth = want; }
  else if (want < depth) { ignore += depth - want; history.go(-(depth - want)); depth = want; }
}

function closeTop() {
  const d = dialogs();
  if (d.length) { const x = d[d.length - 1].querySelector('[data-close]'); return x && x.click(); }
  if (state.drawer) return closeDrawers();
  if (isSelecting()) return exitSelect();
  if (popTrail()) return;
  if (isPhone() && state.pane === 'editor' && state.view === 'notes') return setState({ pane: 'list' });
  if (state.view !== 'notes') return setState({ view: 'notes' });
}

export function initBackButton() {
  on('state', (p) => {
    if (p && 'selectedId' in p && !goingBack && state.selectedId !== linkTarget) trail.length = 0;   // picking a note from a list starts fresh
    sync();
  });
  on('dialog', sync); on('select', sync);
  window.addEventListener('popstate', () => {
    if (ignore > 0) { ignore--; return; }
    depth = Math.max(0, depth - 1);
    closeTop();
    sync();
  });
  sync();
}
