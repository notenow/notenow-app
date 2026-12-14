// calendar.js - talks to Google Calendar (events only). Needs testing by Eric with real Google.
// Events made by NoteNow hold just a link back to the note, never the task's notes.
import { getToken } from './auth.js';
import { GOOGLE, APP_URL } from '../config.js';
import { addDays } from '../util/dates.js';

const BASE = `https://www.googleapis.com/calendar/v3/calendars/${GOOGLE.calendarId}/events`;

async function call(url, opts = {}) {
  const token = await getToken(false);
  const res = await fetch(url, { ...opts, headers: { ...(opts.headers || {}), Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } });
  if (!res.ok && res.status !== 404 && res.status !== 410) { const e = new Error(`Google Calendar said ${res.status}`); e.status = res.status; throw e; }
  return res;
}
export const linkToNote = (noteId) => `${APP_URL}?note=${encodeURIComponent(noteId)}`;

// local date-time text "2026-12-14T14:30:00" one hour after the given date + time
function plusHour(date, time) {
  let [h, m] = time.split(':').map(Number); h += 1;
  const d = h >= 24 ? addDays(date, 1) : date; h %= 24;
  return `${d}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`;
}
const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
function when(task) {
  if (!task.time) return { start: { date: task.start, dateTime: null }, end: { date: addDays(task.due || task.start, 1), dateTime: null } };   // all-day events end the day after
  return { start: { dateTime: `${task.start}T${task.time}:00`, timeZone: zone(), date: null }, end: { dateTime: plusHour(task.due || task.start, task.time), timeZone: zone(), date: null } };
}
export function eventBody(task, noteId) {
  const hasRemind = task.remind !== undefined && task.remind !== '';
  return {
    summary: task.text,
    description: `Open in NoteNow: ${linkToNote(noteId)}`,
    ...when(task),
    reminders: hasRemind ? { useDefault: false, overrides: [{ method: 'popup', minutes: Number(task.remind) }] } : { useDefault: true },
    source: { title: 'NoteNow', url: linkToNote(noteId) },
    extendedProperties: { private: { notenow: '1', noteId } },
    transparency: task.time ? 'opaque' : 'transparent',
  };
}
export async function createEvent(task, noteId) {
  const r = await call(BASE, { method: 'POST', body: JSON.stringify(eventBody(task, noteId)) });
  return (await r.json()).id;
}
export async function updateEvent(eventId, task, noteId) {
  const r = await call(`${BASE}/${encodeURIComponent(eventId)}`, { method: 'PATCH', body: JSON.stringify(eventBody(task, noteId)) });
  return r.status !== 404 && r.status !== 410;
}
export async function deleteEvent(eventId) { await call(`${BASE}/${encodeURIComponent(eventId)}`, { method: 'DELETE' }); }

// Events between two dates (inclusive), without the ones NoteNow made itself.
// Returns [{key, kind:'event', title, start, due, allDay}]
export async function listEvents(startYmd, endYmd) {
  const url = `${BASE}?singleEvents=true&orderBy=startTime&maxResults=250&timeMin=${encodeURIComponent(startYmd + 'T00:00:00Z')}&timeMax=${encodeURIComponent(addDays(endYmd, 1) + 'T00:00:00Z')}&fields=items(id,summary,start,end,extendedProperties)`;
  const j = await (await call(url)).json();
  return (j.items || []).filter((e) => !(e.extendedProperties && e.extendedProperties.private && e.extendedProperties.private.notenow))
    .map((e) => {
      const allDay = !!e.start.date;
      const start = allDay ? e.start.date : e.start.dateTime.slice(0, 10);
      let due = allDay ? addDays(e.end.date, -1) : e.end.dateTime.slice(0, 10);
      if (due < start) due = start;
      return { key: `ev:${e.id}`, kind: 'event', title: e.summary || '(no title)', start, due, allDay, time: allDay ? '' : e.start.dateTime.slice(11, 16) };
    });
}
