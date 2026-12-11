// main.js - where the app starts.
import { loadNotes, listNotes, getNote } from './data/notes.js';
import { askPersistent } from './data/db.js';
import { setState } from './state.js';
import { startApp } from './ui/app.js';
import { initGoogle } from './google/connect.js';

async function boot() {
  await loadNotes();
  const first = [...listNotes()].sort((a, b) => b.updated - a.updated)[0];
  if (first) setState({ selectedId: first.id });
  const linked = new URLSearchParams(location.search).get('note');   // link from a Google Calendar event
  if (linked && getNote(linked)) setState({ selectedId: linked });
  startApp();
  askPersistent();                       // ask the browser to keep our data safe
  initGoogle();                          // does nothing unless you signed in before
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
boot();
