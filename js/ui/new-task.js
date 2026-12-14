// new-task.js - the small box for adding a task from the Tasks or Calendar page.
// The task is added to a note called "My tasks" (made the first time), so it shows up in Tasks and Calendar.
import { openDialog } from './dialog.js';
import { esc } from '../util/dom.js';
import { listNotes, createNote, updateNote } from '../data/notes.js';
import { formatTaskLine, REPEATS } from '../text/tasks.js';
import { isYmd } from '../util/dates.js';
import { emit } from '../util/events.js';

const NOTE_TITLE = 'My tasks';

export function openNewTask(day = '') {
  const d = openDialog({ title: 'New task', html: `
    <label class="field"><span>Task</span><input type="text" data-f="text" placeholder="What needs doing?" autocomplete="off"></label>
    <div class="row2"><label class="field"><span>Start date</span><input type="date" data-f="start" value="${esc(day)}"></label>
    <label class="field"><span>Due date</span><input type="date" data-f="due"></label></div>
    <label class="field"><span>Repeat</span><select data-f="repeat"><option value="">Does not repeat</option>${REPEATS.map((r) => `<option value="${r}">${r[0].toUpperCase() + r.slice(1)}</option>`).join('')}</select></label>
    <p class="muted small">Leave the due date empty for a one-day task. Leave both empty for a task with no date.</p>
    <div class="dlg-actions"><span style="flex:1"></span><button class="btn" data-a="cancel">Cancel</button><button class="btn primary" data-a="save">Add</button></div>` });
  const text = d.el.querySelector('[data-f=text]');
  setTimeout(() => text.focus(), 60);
  const save = () => {
    const t = text.value.trim(); if (!t) return text.focus();
    let start = d.el.querySelector('[data-f=start]').value, due = d.el.querySelector('[data-f=due]').value;
    if (!isYmd(start) && isYmd(due)) start = due;          // only a due date: treat it as a one-day task
    if (!isYmd(start)) { start = ''; due = ''; }
    else if (!isYmd(due) || due < start) due = start;
    const line = formatTaskLine({ text: t, start, due, repeat: start ? d.el.querySelector('[data-f=repeat]').value : '' });
    const note = listNotes().find((n) => n.title === NOTE_TITLE);
    if (note) updateNote(note.id, { body: note.body.replace(/\n*$/, '\n') + line + '\n' });
    else createNote({ title: NOTE_TITLE, body: line + '\n' });
    emit('notes', { type: 'bodyfix' });
    d.close();
  };
  d.el.addEventListener('click', (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'cancel') d.close(); else if (a === 'save') save();
  });
  text.addEventListener('keydown', (e) => { if (e.key === 'Enter') save(); });
}
