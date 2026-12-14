// due-notice.js - a small button in the top bar: "2 due today · 1 overdue". Tap it to open Tasks.
import { state, setState } from '../state.js';
import { on } from '../util/events.js';
import { today } from '../util/dates.js';
import { taskItems } from '../calendar/items.js';

// counts of open tasks that are due today or already late
export function dueCounts(t = today()) {
  const open = taskItems().filter((x) => !x.done);
  return { today: open.filter((x) => x.start <= t && x.due >= t).length, overdue: open.filter((x) => x.due < t).length };
}
export function dueWording(c) {
  const parts = [];
  if (c.today) parts.push(`${c.today} due today`);
  if (c.overdue) parts.push(`${c.overdue} overdue`);
  return parts.join(' · ');
}

export function mountDueNotice(host) {
  const refresh = () => {
    const c = dueCounts(), text = dueWording(c);
    host.hidden = !text; host.textContent = text;
    host.classList.toggle('late', c.overdue > 0);
  };
  host.addEventListener('click', () => setState({ view: 'tasks' }));
  on('notes', refresh); on('settings', refresh);
  setInterval(refresh, 600000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  refresh();
}
