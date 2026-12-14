// calendar-sync.js - makes Google Calendar match the tasks marked "Add to calendar" (+cal).
// Idea: look at all tasks, compare with what we sent last time, then create / update / delete events.
// After creating an event, its id is written into the task line as +cal:ID. Needs testing with real Google.
import { listNotes, getNote, updateNote } from '../data/notes.js';
import { metaGet, metaSet } from '../data/db.js';
import { extractTasks, formatTaskLine, parseTaskLine } from '../text/tasks.js';
import { createEvent, updateEvent, deleteEvent } from './calendar.js';
import { emit } from '../util/events.js';

const hashOf = (t) => `${t.text}|${t.start}|${t.due || t.start}|${t.time || ''}|${t.remind ?? ''}`;   // ticking "done" does not change the event

export async function reconcileCalendar() {
  const known = (await metaGet('calEvents')) || {};      // eventId -> {hash, noteId}
  const wanted = new Map();                               // eventId -> true (still used)
  let changed = 0;
  for (const n of [...listNotes()]) {
    for (const t of extractTasks(n)) {
      if (!t.cal || !t.start || n.sample) continue;
      const h = hashOf(t);
      if (!t.eventId) {
        const id = await createEvent(t, n.id);
        if (await writeBackId(n.id, t, id)) { known[id] = { hash: h, noteId: n.id }; wanted.set(id, true); changed++; }
        else await deleteEvent(id).catch(() => {});       // the line changed meanwhile: undo, try again next time
      } else {
        wanted.set(t.eventId, true);
        if (!known[t.eventId] || known[t.eventId].hash !== h) {
          const ok = await updateEvent(t.eventId, t, n.id);
          if (ok) { known[t.eventId] = { hash: h, noteId: n.id }; changed++; }
          else await recreate(n.id, t, known, wanted);    // event was deleted in Google: make it again
        }
      }
    }
  }
  for (const id of Object.keys(known)) {                  // tasks removed or "Add to calendar" unticked
    if (!wanted.has(id)) { await deleteEvent(id).catch(() => {}); delete known[id]; changed++; }
  }
  await metaSet('calEvents', known);
  return changed;
}

async function recreate(noteId, t, known, wanted) {
  const id = await createEvent(t, noteId);
  if (await writeBackId(noteId, t, id)) { known[id] = { hash: hashOf(t), noteId }; wanted.set(id, true); delete known[t.eventId]; }
}

// Put "+cal:ID" into the task's line, re-finding the line in the newest text. Returns true if done.
async function writeBackId(noteId, task, eventId) {
  const n = getNote(noteId);
  if (!n) return false;
  const lines = n.body.split('\n');
  const same = (l) => { const p = parseTaskLine(l); return p && p.cal && p.text === task.text && p.start === task.start && p.time === task.time && p.remind === task.remind && (p.due || p.start) === (task.due || task.start) && p.eventId === task.eventId; };
  let at = lines[task.line] !== undefined && same(lines[task.line]) ? task.line : lines.findIndex(same);
  if (at < 0) return false;
  const p = parseTaskLine(lines[at]); p.eventId = eventId;
  lines[at] = formatTaskLine(p);
  updateNote(noteId, { body: lines.join('\n') });
  emit('notes', { type: 'bodyfix', id: noteId });
  return true;
}
