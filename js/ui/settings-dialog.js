// settings-dialog.js - Settings: Google account, sync, sample data, storage, theme.
import { openDialog, askConfirm } from './dialog.js';
import { esc, toast } from '../util/dom.js';
import { getSetting, setSetting } from '../data/settings.js';
import { clearSamples, listNotes } from '../data/notes.js';
import { isPersistent, askPersistent } from '../data/db.js';
import { state } from '../state.js';
import { APP_VERSION } from '../config.js';
import { signInAndSync, signOutAndForget, syncNow, googleUserLabel } from '../google/connect.js';
import { backupWording } from './backup-reminder.js';
import { agoLabel } from '../util/dates.js';
import { canInstall, installApp } from './install.js';

export async function openSettings() {
  const persistent = await isPersistent();
  const signed = !!getSetting('googleWasSignedIn');
  const d = openDialog({ title: 'Settings', html: `
    <section class="set"><h3>Google</h3>
      <p class="muted">${signed ? `Signed in${googleUserLabel() ? ' as ' + esc(googleUserLabel()) : ''}. Notes sync to the "NoteNow" folder in your Google Drive.` : 'Not signed in. Notes are saved only in this browser. Sign in to save them to Google Drive and use Calendar.'}</p>
      <p class="muted" data-status>${esc(state.sync.text)}${state.sync.at ? ' (' + agoLabel(state.sync.at) + ')' : ''}</p>
      <div class="dlg-actions left">${signed
        ? '<button class="btn" data-a="sync">Sync now</button><button class="btn danger" data-a="signout">Sign out</button>'
        : '<button class="btn primary" data-a="signin">Sign in with Google</button>'}</div></section>
    ${canInstall() ? '<section class="set"><h3>App</h3><div class="dlg-actions left"><button class="btn primary" data-a="install">Install NoteNow on this device</button></div></section>' : ''}
    <section class="set"><h3>Look</h3><div class="seg" role="group"><button data-theme="dark" class="${getSetting('theme') === 'dark' ? 'on' : ''}">Dark</button><button data-theme="light" class="${getSetting('theme') === 'light' ? 'on' : ''}">Light</button></div></section>
    <section class="set"><h3>This browser</h3>
      <p class="muted">${listNotes().length} notes saved here. Storage is ${persistent ? 'protected from automatic clean-up.' : 'not yet protected from automatic clean-up.'}</p>
      <div class="dlg-actions left">${persistent ? '' : '<button class="btn" data-a="persist">Protect my notes</button>'}
        <button class="btn" data-a="samples">Clear sample data</button></div></section>
    <section class="set"><h3>Backup</h3><p class="muted small">${esc(backupWording())}. A copy in Google Drive (Sign in, then Sync) is a second safety net.</p><div class="dlg-actions left"><button class="btn" data-a="export">Export all notes (zip)</button><button class="btn" data-a="import">Import notes (zip)</button><button class="btn" data-a="epub">Import EPUB book</button></div></section>
    <p class="muted small">NoteNow ${APP_VERSION}</p>` });
  d.el.addEventListener('click', async (e) => {
    const t = e.target.closest('button[data-theme]');
    if (t) { setSetting('theme', t.dataset.theme); d.el.querySelectorAll('button[data-theme]').forEach((b) => b.classList.toggle('on', b === t)); return; }
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'signin') { d.close(); signInAndSync(); }
    else if (a === 'signout') { d.close(); signOutAndForget(); }
    else if (a === 'sync') { d.close(); syncNow(true); }
    else if (a === 'install') { d.close(); (await installApp()) && toast('NoteNow is installed.'); }
    else if (a === 'persist') { toast((await askPersistent()) ? 'Your notes are now protected.' : 'The browser did not agree. Installing the app usually helps.'); d.close(); }
    else if (a === 'samples') { if (await askConfirm('Remove the example notes that came with the app? Your own notes are not touched.', 'Remove')) { toast(`${await clearSamples()} sample notes removed.`); } }
    else if (a === 'epub') { d.close(); (await import('./epub-import.js')).importEpub(); }
    else if (a === 'export' || a === 'import') { d.close(); const m = await import('./backup-ui.js'); a === 'export' ? m.exportAll() : m.importZip(); }
  });
}
