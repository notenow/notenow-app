// items.js - turns tasks (and Google events) into things the calendar can draw.
import { listNotes } from '../data/notes.js';
import { extractTasks } from '../text/tasks.js';
import { today, addDays } from '../util/dates.js';

const PALETTE = ['gold', 'orange', 'blue', 'green', 'rose'];

// Every task that has a date. Items: {key, kind:'task', noteId, line, title, start, due, done, cal, eventId, folder}
export function taskItems() {
  const out = [];
  for (const n of listNotes()) {
    for (const t of extractTasks(n)) {
      if (!t.start) continue;
      out.push({ key: `${n.id}:${t.line}`, kind: 'task', noteId: n.id, noteTitle: n.title, line: t.line, title: t.text || '(no title)',
        start: t.start, due: t.due || t.start, done: t.done, repeat: t.repeat, group: t.group, time: t.time, remind: t.remind, cal: t.cal, eventId: t.eventId, folder: n.folder || '' });
    }
  }
  return out;
}
// Tasks with no date at all (shown in the Tasks screen).
export function undatedTasks() {
  const out = [];
  for (const n of listNotes()) for (const t of extractTasks(n)) if (!t.start) out.push({ key: `${n.id}:${t.line}`, kind: 'task', noteId: n.id, noteTitle: n.title, line: t.line, title: t.text || '(no title)', done: t.done, repeat: t.repeat, group: t.group, folder: n.folder || '', start: '', due: '' });
  return out;
}

// Which colour name (gold/orange/blue/green/rose) a bar gets.
export function colorOf(item, mode) {
  if (mode === 'status') {
    const t = today();
    if (item.done) return 'green';
    if (item.due < t) return 'rose';
    if (item.start <= t && item.due >= t) return item.start === item.due ? 'gold' : 'orange';
    return 'blue';
  }
  let h = 0; for (const ch of item.folder || '') h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return item.folder ? PALETTE[h % PALETTE.length] : 'orange';
}
export function itemsOnDay(items, day) { return items.filter((i) => i.start <= day && i.due >= day); }
export function rangeOf(startYmd, days) { return [startYmd, addDays(startYmd, days - 1)]; }

// Every campaign / event name used on any task, A to Z.
export function taskGroupNames() {
  const set = new Set();
  for (const n of listNotes()) for (const t of extractTasks(n)) if (t.group) set.add(t.group);
  return [...set].sort((a, b) => a.localeCompare(b));
}
