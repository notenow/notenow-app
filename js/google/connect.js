// connect.js - the buttons-and-status glue between the screen and Google (sign in, sync, schedule).
// The screen only calls these functions. Needs testing by Eric with real Google.
import { getSetting, setSetting } from '../data/settings.js';
import { listNotes } from '../data/notes.js';
import { setState, state } from '../state.js';
import { on, emit, syncing } from '../util/events.js';
import { toast } from '../util/dom.js';
import { getToken, revoke, signInInteractive, hasValidToken } from './auth.js';
import { runSync } from './sync.js';
import { whoAmI } from './drive.js';
import { askConflict } from '../ui/conflict-dialog.js';
import { reconcileCalendar } from './calendar-sync.js';
import { forgetEvents } from './calendar-events.js';

let running = false, lastRun = 0;

export function googleUserLabel() { return getSetting('googleEmail') || ''; }

// overlay=true shows the full-screen "please wait" cover (only when you pressed something).
function status(s, text, overlay = false) { setState({ sync: { status: s, text, overlay: s === 'busy' && overlay, at: s === 'ok' ? Date.now() : state.sync.at } }); }

export async function signInAndSync() {
  try {
    status('busy', 'Signing in to Google…', true);
    await signInInteractive();
    setSetting('googleWasSignedIn', true);
    const mail = await whoAmI(); if (mail) setSetting('googleEmail', mail);
    await syncNow(true);
  } catch (e) { status('error', 'Sign-in did not finish'); toast(`Google sign-in: ${e.message}`); }
}
export function signOutAndForget() {
  revoke(); forgetEvents(); setSetting('googleWasSignedIn', false); setSetting('googleEmail', '');
  status('local', 'Local only'); toast('Signed out. Your notes stay in this browser.');
}

// manual=true: the user pressed a button, so Google's pop-up may open if needed.
// Asking Google for a new key quietly makes its little window flash, so background syncs only
// do that once when the app opens (allowQuiet). After that they wait until you press Sync.
export async function syncNow(manual = false, allowQuiet = false) {
  if (!getSetting('googleWasSignedIn')) return;
  if (running) { if (manual) status('busy', 'Syncing your notes…', true); return; }   // already syncing: just show the cover
  if (!navigator.onLine) return status('offline', 'Offline: saved on this device');
  if (!manual && !allowQuiet && !hasValidToken()) return status('idle', 'Tap to sync');
  running = true; syncing.on = true; status('busy', manual ? 'Syncing your notes…' : 'Syncing…', manual);
  try {
    await getToken(manual);
    const r = await runSync({ askConflict });
    const calChanges = await reconcileCalendar().catch((e) => { console.warn('calendar sync failed', e); return 0; });   // tasks -> Google Calendar
    if (calChanges) await runSync({ askConflict }).catch(() => {});                                                     // upload the +cal:ID changes
    lastRun = Date.now();
    status('ok', `Synced just now`);
    if (manual) toast(`Synced: ${r.pushed} sent, ${r.pulled} received${r.conflicts ? `, ${r.conflicts} to check` : ''}`);
  } catch (e) {
    if (e.code === 'needs-signin' || e.status === 401) status('idle', 'Tap to sign in again');
    else { status('error', `Sync failed${e.message ? ` (${String(e.message).slice(0, 60)})` : ''}. Will retry.`); if (manual) toast(`Sync problem: ${e.message}`); console.warn('sync failed', e); }
  } finally { running = false; syncing.on = false; emit('notes', { type: 'syncdone' }); }
}

let soon;
// Sync in a moment (used after a task date or the calendar checkbox changes).
export function syncSoon() { clearTimeout(soon); soon = setTimeout(() => syncNow(false), 1500); }

// Start automatic syncing: now, when the window is shown again, after edits, and every 5 minutes.
export function initGoogle() {
  if (!getSetting('googleWasSignedIn')) return;
  status('idle', 'Connecting…');
  syncNow(false, true);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - lastRun > 60000) syncNow(false); });
  window.addEventListener('online', () => syncNow(false));
  setInterval(() => { if (!document.hidden) syncNow(false); }, 5 * 60000);
  let t;
  on('notes', (i) => { if (i && ['updated', 'created', 'deleted'].includes(i.type)) { clearTimeout(t); t = setTimeout(() => syncNow(false), 8000); } });
}
export const hasUnsynced = () => listNotes().some((n) => n.dirty && !n.sample);
