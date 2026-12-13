// app.js - builds the screen: connects each panel to its place and shows the right view in the middle.
import { state, setState } from '../state.js';
import { on } from '../util/events.js';
import { initLayout } from './layout.js';
import { mountLeftPanel } from './left-panel.js';
import { mountNoteList } from './note-list.js';
import { mountEditorView, initEditorEvents } from './editor-view.js';
import { initFormatStrip } from './format-strip.js';
import { initBarTip } from './bar-tip.js';
import { initPageBar } from './page-bar.js';
import { initBackButton, goBack } from './back-button.js';
import { mountRightPanel } from './right-panel.js';
import { renderPlaceholder } from './placeholder-view.js';
import { openDrawer } from './layout.js';
import { mountCalendarView } from './calendar-view.js';
import { mountTasksView } from './tasks-view.js';
import { mountTimelineView } from './timeline-view.js';
import { initResizers } from './resizer.js';
import { mountTopbar } from './topbar.js';
import { mountBusyOverlay } from './busy-overlay.js';
import { mountDashboard } from './dashboard-view.js';

const views = { calendar: mountCalendarView, tasks: mountTasksView, timeline: mountTimelineView };  // screens other than the notes view

export function startApp() {
  const main = document.getElementById('main');
  mountLeftPanel(document.getElementById('left'));
  mountNoteList(document.getElementById('list'));
  mountRightPanel(document.getElementById('right'));
  initEditorEvents(main);
  initFormatStrip();
  initBackButton();
  initPageBar();
  initBarTip();
  mountEditorView(main);
  initLayout();
  mountTopbar(document.getElementById('topbar'));
  mountBusyOverlay();
  initResizers();

  // phone: choosing a note opens the editor; choosing a folder/search/menu item shows the list
  on('state', (p) => {
    if (!p || !document.body.classList.contains('is-phone')) return;
    if ('selectedId' in p && p.selectedId && state.pane !== 'editor') setState({ pane: 'editor' });
    else if (('filter' in p || 'search' in p || ('view' in p && state.view === 'notes')) && !('selectedId' in p) && state.pane !== 'list') setState({ pane: 'list' });
  });
  main.addEventListener('click', (e) => { if (e.target.closest('[data-act="back"]')) goBack(); });

  let shown = 'notes';
  on('state', () => {
    if (state.view === shown) return;
    shown = state.view;
    if (shown === 'notes') { main.innerHTML = ''; mountEditorView(main); return; }
    main.innerHTML = '';
    if (shown === 'dashboard') return mountDashboard();     // lives in its own #dash box so it stays loaded
    if (views[shown]) views[shown](main); else renderPlaceholder(main, shown[0].toUpperCase() + shown.slice(1));
  });
  main.addEventListener('click', (e) => { if (e.target.closest('[data-act="drawer-left"]')) openDrawer('left'); });
}
