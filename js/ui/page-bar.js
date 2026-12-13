// page-bar.js - phone only: the bottom bar (menu | page name | +) on Tasks, Calendar, Timeline and Pages.
// The + adds a task on Tasks and Calendar, and a new note on Timeline and Pages.
import { state, setState } from '../state.js';
import { on } from '../util/events.js';
import { createNote } from '../data/notes.js';
import { icon } from './icons.js';
import { openDrawer } from './layout.js';
import { openNewTask } from './new-task.js';

const NAMES = { tasks: 'Tasks', calendar: 'Calendar', timeline: 'Timeline', dashboard: 'Pages' };

export function initPageBar() {
  const bar = document.createElement('div');
  bar.className = 'page-bar'; bar.hidden = true;
  bar.innerHTML = `<button class="icon-btn" data-pb="menu" aria-label="Open menu">${icon('menu')}</button><span class="pb-title" data-pb-title></span><button class="icon-btn accent" data-pb="add" aria-label="Add">${icon('plus', 18, 2.2)}</button>`;
  document.getElementById('shell').appendChild(bar);
  const refresh = () => {
    const show = !!NAMES[state.view];
    bar.hidden = !show;
    document.body.classList.toggle('has-page-bar', show);
    if (show) bar.querySelector('[data-pb-title]').textContent = NAMES[state.view];
  };
  on('state', refresh); refresh();
  bar.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pb]'); if (!b) return;
    if (b.dataset.pb === 'menu') return openDrawer('left');
    if (state.view === 'tasks') openNewTask('');
    else if (state.view === 'calendar') openNewTask(state.selectedDay || '');
    else {
      const n = createNote({ title: 'Untitled', body: '' });
      setState({ selectedId: n.id, preview: false, search: '', view: 'notes', pane: 'editor' });
    }
  });
}
