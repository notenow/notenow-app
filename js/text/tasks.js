// tasks.js - tasks are checklist lines inside notes:
//   - [ ] Write ad copy @2026-12-14            (one date)
//   - [ ] Set the budget @2026-12-14..2026-12-18   (start..due)
//   - [ ] Review results @2026-12-18 +cal           (also on Google Calendar)
//   - [ ] Review results @2026-12-18 +cal:abc123    (+cal with the calendar event id)
//   - [ ] Call Sam @2026-12-14 14:30 +cal +remind:10   (a time; reminder 10 minutes before, through Google Calendar)
//   - [ ] Book the stall @2026-12-10 +group:Shopee_Dec   (belongs to the campaign/event "Shopee Dec")
//   - [ ] Pay rent @2026-12-01 ~monthly             (repeats: ticking it adds the next one; daily/weekly/monthly/yearly)
import { isYmd, addDays, addMonths, daysBetween, today } from '../util/dates.js';

const LINE_RE = /^(\s*)([-*+])\s+\[([ xX])\]\s?(.*)$/;
const DATE_RE = /(?:^|\s)@(\d{4}-\d{2}-\d{2})(?:\.\.(\d{4}-\d{2}-\d{2}))?(?:\s+([01]\d|2[0-3]):([0-5]\d))?(?=\s|$)/;
const GROUP_RE = /(?:^|\s)\+group:(\S+)(?=\s|$)/;
const REMIND_RE = /(?:^|\s)\+remind:(\d{1,5})(?=\s|$)/;
const REPEAT_RE = /(?:^|\s)~(daily|weekly|monthly|yearly)(?=\s|$)/;
export const REPEATS = ['daily', 'weekly', 'monthly', 'yearly'];
const CAL_RE = /(?:^|\s)\+cal(?::([A-Za-z0-9_-]+))?(?=\s|$)/;

export function isTaskLine(line) { return LINE_RE.test(line); }

// Turn one line into a task object, or null if it is not a task.
export function parseTaskLine(line) {
  const m = LINE_RE.exec(line);
  if (!m) return null;
  let rest = m[4];
  let start = '', due = '', cal = false, eventId = '', time = '';
  const d = DATE_RE.exec(rest);
  if (d && isYmd(d[1])) {
    if (d[2] && isYmd(d[2])) { start = d[1]; due = d[2]; if (start > due) [start, due] = [due, start]; }
    else { start = d[1]; due = d[1]; }
    if (d[3] !== undefined) time = `${d[3]}:${d[4]}`;
    rest = rest.replace(DATE_RE, ' ');
  }
  let repeat = '';
  const r = REPEAT_RE.exec(rest);
  if (r) { repeat = r[1]; rest = rest.replace(REPEAT_RE, ' '); }
  let group = '';
  const g = GROUP_RE.exec(rest);
  if (g) { group = g[1].replace(/_/g, ' '); rest = rest.replace(GROUP_RE, ' '); }
  let remind = '';
  const rm = REMIND_RE.exec(rest);
  if (rm) { remind = rm[1]; rest = rest.replace(REMIND_RE, ' '); }
  const c = CAL_RE.exec(rest);
  if (c) { cal = true; eventId = c[1] || ''; rest = rest.replace(CAL_RE, ' '); }
  return { indent: m[1], marker: m[2], done: m[3] !== ' ', text: rest.replace(/\s+/g, ' ').trim(), start, due, time: start ? time : '', repeat, remind, group, cal, eventId };
}

// Build the line back from a task object.
export function formatTaskLine(t) {
  let s = `${t.indent || ''}${t.marker || '-'} [${t.done ? 'x' : ' '}] ${t.text}`;
  if (t.start) s += (t.due && t.due !== t.start ? ` @${t.start}..${t.due}` : ` @${t.start}`) + (t.time ? ` ${t.time}` : '');
  if (t.repeat) s += ` ~${t.repeat}`;
  if (t.group) s += ` +group:${cleanGroup(t.group).replace(/ /g, '_')}`;
  if (t.remind !== undefined && t.remind !== '' && t.start) s += ` +remind:${t.remind}`;
  if (t.cal) s += t.eventId ? ` +cal:${t.eventId}` : ' +cal';
  return s;
}

// All tasks in a note body. line = line number (0-based).
export function extractTasks(note) {
  const out = [];
  let inFence = false;
  note.body.split('\n').forEach((line, i) => {
    if (/^\s*```/.test(line)) { inFence = !inFence; return; }
    if (inFence) return;
    const t = parseTaskLine(line);
    if (t) out.push({ ...t, line: i, noteId: note.id, noteTitle: note.title, folder: note.folder || '' });
  });
  return out;
}

// Replace one line of a note body.
export function replaceLine(body, lineNo, newLine) {
  const lines = body.split('\n');
  if (lineNo < 0 || lineNo >= lines.length) return body;
  lines[lineNo] = newLine;
  return lines.join('\n');
}
export function toggleTaskInBody(body, lineNo) {
  const lines = body.split('\n');
  const t = parseTaskLine(lines[lineNo] || '');
  if (!t) return body;
  t.done = !t.done;
  lines[lineNo] = formatTaskLine(t);
  if (t.done && t.repeat) lines.splice(lineNo + 1, 0, formatTaskLine(nextRepeat(t)));   // a repeating task: add the next one below
  return lines.join('\n');
}

// The next copy of a repeating task: not done, dates moved on (past today if it was finished late).
export function nextRepeat(t) {
  const step = (d) => t.repeat === 'daily' ? addDays(d, 1) : t.repeat === 'weekly' ? addDays(d, 7) : t.repeat === 'monthly' ? addMonths(d, 1) : addMonths(d, 12);
  const next = { ...t, done: false, eventId: '' };
  if (!t.start) return next;
  const len = daysBetween(t.start, t.due || t.start);
  let s = step(t.start), n = 0;
  while (s < today() && n++ < 800) s = step(s);
  next.start = s; next.due = addDays(s, len);
  return next;
}

// Move a task so it starts on newStart; a range keeps its length.
export function moveTaskInBody(body, lineNo, newStart) {
  const lines = body.split('\n');
  const t = parseTaskLine(lines[lineNo] || '');
  if (!t) return body;
  const len = t.start ? daysBetween(t.start, t.due || t.start) : 0;
  t.start = newStart; t.due = addDays(newStart, len);
  lines[lineNo] = formatTaskLine(t);
  return lines.join('\n');
}

// A campaign / event name: one line, no "+" or "_", not too long.
export function cleanGroup(name) { return String(name || '').replace(/[+_\n\r\t]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40); }
