// backup-reminder.js - a gentle line in the top bar when it has been a week since the last zip backup.
import { getSetting, setSetting } from '../data/settings.js';
import { listNotes } from '../data/notes.js';
import { on } from '../util/events.js';

const DAY = 86400000, EVERY = 7;

// Days since the last backup (or since the app was first used, if never backed up).
export function backupAgeDays(now = Date.now()) {
  const since = getSetting('lastBackup') || getSetting('firstSeen') || now;
  return Math.floor((now - since) / DAY);
}
export function backupWording(now = Date.now()) {
  const last = getSetting('lastBackup');
  const d = backupAgeDays(now);
  return last ? `Last backup ${d} days ago` : 'No backup yet';
}
export function backupDue(now = Date.now()) {
  if (!listNotes().length) return false;
  if (now < (getSetting('backupSnooze') || 0)) return false;
  return backupAgeDays(now) >= EVERY;
}

export function mountBackupReminder(host) {
  if (!getSetting('firstSeen')) setSetting('firstSeen', Date.now());
  host.innerHTML = `<span data-text></span><button class="tb-bk-go" data-go>Back up now</button><button class="tb-bk-x" data-later aria-label="Remind me tomorrow" title="Remind me tomorrow">×</button>`;
  const text = host.querySelector('[data-text]');
  const refresh = () => { const due = backupDue(); host.hidden = !due; if (due) text.textContent = backupWording(); };
  host.querySelector('[data-go]').addEventListener('click', async () => { const m = await import('./backup-ui.js'); m.exportAll(); });
  host.querySelector('[data-later]').addEventListener('click', () => { setSetting('backupSnooze', Date.now() + DAY); refresh(); });
  on('settings', refresh); on('notes', refresh);
  setInterval(refresh, 3600000);
  refresh();
}
