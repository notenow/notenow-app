// tasks-view.js - every task from every note in one list, grouped by when it is due.
import { state, setState } from '../state.js';
import { on } from '../util/events.js';
import { esc } from '../util/dom.js';
import { today, addDays, rangeLabel, startOfWeek } from '../util/dates.js';
import { taskItems, undatedTasks } from '../calendar/items.js';
import { getNote, updateNote } from '../data/notes.js';
import { toggleTaskInBody, moveTaskInBody } from '../text/tasks.js';
import { openTaskEditor } from './task-editor.js';
import { icon } from './icons.js';
import { openDrawer } from './layout.js';
import { openChoiceMenu } from './more-menu.js';

let el, bound = false, showDone = false;
export function mountTasksView(root) {
  el = root;
  if (!bound) { bound = true; on('notes', () => { if (state.view === 'tasks') render(); }); }
  el.onclick = onClick; el.onchange = onChange;
  render();
}
const all = () => [...taskItems(), ...undatedTasks()];

function groups() {
  const t = today(), soon = addDays(t, 7);
  const open = all().filter((x) => !x.done).sort((a, b) => (a.due || '9') .localeCompare(b.due || '9') || a.title.localeCompare(b.title));
  return [
    ['Overdue', open.filter((x) => x.due && x.due < t)],
    ['Today', open.filter((x) => x.due && x.start <= t && x.due >= t)],
    ['Next 7 days', open.filter((x) => x.start > t && x.start <= soon)],
    ['Later', open.filter((x) => x.start > soon)],
    ['No date', open.filter((x) => !x.start)],
  ];
}
function row(x) {
  return `<div class="tv-row"><input type="checkbox" data-toggle="${esc(x.key)}"${x.done ? ' checked' : ''} aria-label="Done">
    <div class="tv-main"><button class="dp-title${x.done ? ' done' : ''}" data-open="${x.noteId}" data-line="${x.line}">${esc(x.title)}</button><span class="muted">${esc(x.noteTitle)}${x.repeat ? ` · ↻ ${x.repeat}` : ''}</span></div>
    <button class="chip small-chip" data-edit="${esc(x.key)}">${x.start ? esc(rangeLabel(x.start, x.due)) + (x.time ? ' ' + esc(x.time) : '') : '+ date'}</button>
    ${x.done ? '' : `<button class="chip small-chip" data-move="${esc(x.key)}" aria-label="Move to another day" title="Move to another day">Move ▾</button>`}
    <span class="task-cal">${x.cal ? (x.eventId ? 'On calendar' : 'Waiting') : ''}</span></div>`;
}
function render() {
  const g = groups().filter(([, l]) => l.length);
  const done = all().filter((x) => x.done);
  el.innerHTML = `<div class="cal-head"><button class="icon-btn only-small" data-act="drawer-left" aria-label="Open menu">${icon('menu')}</button><h1>Tasks</h1><span class="muted">${all().filter((x) => !x.done).length} open</span></div>
    <div class="tv">${g.length ? g.map(([name, list]) => `<section><div class="label">${name} · ${list.length}</div>${list.map(row).join('')}</section>`).join('') : '<div class="muted">No open tasks. Write a line like <code>- [ ] Call the printer @2026-12-20</code> in any note.</div>'}
    ${done.length ? `<section><button class="label linkish" data-act="done">${showDone ? 'Hide' : 'Show'} done · ${done.length}</button>${showDone ? done.map(row).join('') : ''}</section>` : ''}</div>`;
}
const find = (k) => all().find((x) => x.key === k);
function onChange(e) {
  const k = e.target.dataset.toggle; const x = k && find(k); const n = x && getNote(x.noteId);
  if (n) updateNote(n.id, { body: toggleTaskInBody(n.body, x.line) });
}
function onClick(e) {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.act === 'drawer-left') return openDrawer('left');
  if (b.dataset.act === 'done') { showDone = !showDone; return render(); }
  if (b.dataset.open) return setState({ view: 'notes', selectedId: b.dataset.open, preview: false });
  if (b.dataset.move) {
    const x = find(b.dataset.move); if (!x) return;
    const t = today(), go = (d) => { const n = getNote(x.noteId); n && updateNote(n.id, { body: moveTaskInBody(n.body, x.line, d) }); };
    return openChoiceMenu(b, [
      { label: 'Today', run: () => go(t) },
      { label: 'Tomorrow', run: () => go(addDays(t, 1)) },
      { label: 'Next Monday', run: () => go(addDays(startOfWeek(t), 7)) },
      { label: 'In one week', run: () => go(addDays(t, 7)) },
      { label: 'Pick a date…', run: () => openTaskEditor({ noteId: x.noteId, line: x.line }) },
    ]);
  }
  if (b.dataset.edit) { const x = find(b.dataset.edit); x && openTaskEditor({ noteId: x.noteId, line: x.line }); }
}
