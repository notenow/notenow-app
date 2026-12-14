// day-panel.js - the right panel in calendar views: everything on the selected day.
import { state, setState } from '../state.js';
import { esc } from '../util/dom.js';
import { longDate, today, rangeLabel } from '../util/dates.js';
import { taskItems, itemsOnDay } from '../calendar/items.js';
import { googleEvents } from '../google/calendar-events.js';
import { getNote, updateNote, createNote, listNotes } from '../data/notes.js';
import { toggleTaskInBody } from '../text/tasks.js';
import { openTaskEditor } from './task-editor.js';
import { askText } from './dialog.js';
import { closeDrawers } from './layout.js';

let host;
export function renderDayPanel(el) {
  host = el;
  const day = state.selectedDay || today();
  const tasks = itemsOnDay(taskItems(), day);
  const events = itemsOnDay(googleEvents(), day);
  el.innerHTML = `<div><div class="dp-date">${esc(longDate(day))}</div>
    <div class="muted">${tasks.length} task${tasks.length === 1 ? '' : 's'} · ${events.length} event${events.length === 1 ? '' : 's'}</div></div>
    <section><div class="label">Tasks</div>${tasks.length ? tasks.map((t) => `
      <div class="dp-row"><input type="checkbox" data-toggle="${t.key}"${t.done ? ' checked' : ''} aria-label="Done">
        <div class="dp-main"><button class="dp-title${t.done ? ' done' : ''}" data-open="${t.noteId}">${esc(t.title)}</button>
          <div class="dp-sub"><span>${esc(t.noteTitle)}</span><button class="chip small-chip" data-edit="${t.key}">${esc(rangeLabel(t.start, t.due))}${t.time ? ' ' + esc(t.time) : ''}</button>${t.cal ? `<span class="task-cal">${t.eventId ? 'On calendar' : 'Waiting'}</span>` : ''}</div></div></div>`).join('') : '<div class="muted">Nothing planned.</div>'}
      <button class="btn dp-add" data-add>Add a task for this day</button></section>
    <section><div class="label">Google Calendar</div>${events.length ? events.map((e) => `<div class="dp-event"><span>${esc(e.title)}</span><small>${e.allDay ? 'All day' : esc(e.time)}</small></div>`).join('') : '<div class="muted">No events (or not signed in).</div>'}</section>`;
  if (!el._wired) {
    el._wired = true;
    el.addEventListener('click', onClick);
    el.addEventListener('change', onChange);
  }
}
const find = (key) => taskItems().find((t) => t.key === key);
function onChange(e) {
  const k = e.target.dataset.toggle; if (!k) return;
  const t = find(k); const n = t && getNote(t.noteId);
  if (n) updateNote(n.id, { body: toggleTaskInBody(n.body, t.line) });
}
async function onClick(e) {
  const open = e.target.closest('[data-open]');
  if (open) { setState({ view: 'notes', selectedId: open.dataset.open, preview: false }); closeDrawers(); return; }
  const ed = e.target.closest('[data-edit]');
  if (ed) { const t = find(ed.dataset.edit); t && openTaskEditor({ noteId: t.noteId, line: t.line }); return; }
  if (e.target.closest('[data-add]')) {
    const title = await askText('New task', 'What needs doing?'); if (!title) return;
    const day = state.selectedDay || today();
    let inbox = listNotes().find((n) => n.title === 'Task inbox') || createNote({ title: 'Task inbox', body: '# Task inbox\n\nTasks added from the calendar.\n\n' });
    updateNote(inbox.id, { body: `${inbox.body.replace(/\n*$/, '\n')}- [ ] ${title} @${day}\n` });
  }
}
