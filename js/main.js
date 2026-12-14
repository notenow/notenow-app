// main.js - where the app starts.
import { loadNotes, listNotes, getNote } from './data/notes.js';
import { askPersistent } from './data/db.js';
import { setState } from './state.js';
import { takeSharedIn } from './ui/share-in.js';
import { toast } from './util/dom.js';
import { startApp } from './ui/app.js';
import { initGoogle } from './google/connect.js';
import { initShortcuts } from './ui/shortcuts.js';
import './ui/install.js';

async function boot() {
  await loadNotes();
  const first = [...listNotes()].sort((a, b) => b.updated - a.updated)[0];
  if (first) setState({ selectedId: first.id });
  const linked = new URLSearchParams(location.search).get('note');   // link from a Google Calendar event
  if (linked && getNote(linked)) setState({ selectedId: linked });
  const shared = takeSharedIn();         // something was shared to NoteNow from another app
  if (shared) setState({ selectedId: shared.id, pane: 'editor' });
  startApp();
  initShortcuts();
  askPersistent();                       // ask the browser to keep our data safe
  initGoogle();                          // does nothing unless you signed in before
  if ('serviceWorker' in navigator) {
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').catch(() => {});
    // a new version was installed in the background: tell the user once
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) toast('NoteNow was updated. Reload the page to use the new version.', 8000); });
  }
}
boot();
