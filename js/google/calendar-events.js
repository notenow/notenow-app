// calendar-events.js - keeps a short-lived copy of your Google Calendar events for the months on screen.
import { listEvents } from './calendar.js';
import { getSetting } from '../data/settings.js';
import { emit } from '../util/events.js';
import { hasValidToken } from './auth.js';

const cache = new Map();
const loading = new Set();      // ranges being fetched right now         // "start|end" -> events
let current = [];

export const googleEvents = () => current;

// Ask for events in a date range (does nothing when not signed in or offline).
export async function loadEventsFor(start, end) {
  // Only when Google already let us in: asking again quietly can make Google's little window flash.
  if (!getSetting('googleWasSignedIn') || !navigator.onLine || !hasValidToken()) return;
  const k = `${start}|${end}`;
  if (loading.has(k)) return;
  loading.add(k);
  try {
    if (!cache.has(k) || Date.now() - cache.get(k).at > 120000) cache.set(k, { at: Date.now(), events: await listEvents(start, end) });
    const next = cache.get(k).events;
    // Only redraw when the events really changed. Redrawing asks for events again, so always
    // announcing them made the calendar redraw forever and freeze.
    if (next !== current) { current = next; emit('gcal', {}); }
  } catch (e) { console.warn('calendar events not loaded', e); }
  finally { loading.delete(k); }
}
export function forgetEvents() { cache.clear(); current = []; emit('gcal', {}); }
