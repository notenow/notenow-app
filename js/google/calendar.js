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

function body(task, noteId) {
  return {
    summary: task.text,
    description: `Open in NoteNow: ${linkToNote(noteId)}`,
    start: { date: task.start },
    end: { date: addDays(task.due || task.start, 1) },        // all-day events end the day after
    source: { title: 'NoteNow', url: linkToNote(noteId) },
    extendedProperties: { private: { notenow: '1', noteId } },
    transparency: 'transparent',
  };
}
export async function createEvent(task, noteId) {
  const r = await call(BASE, { method: 'POST', body: JSON.stringify(body(task, noteId)) });
  return (await r.json()).id;
}
export async function updateEvent(eventId, task, noteId) {
  const r = await call(`${BASE}/${encodeURIComponent(eventId)}`, { method: 'PATCH', body: JSON.stringify(body(task, noteId)) });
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
