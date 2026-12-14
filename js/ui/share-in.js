// share-in.js - "Share to NoteNow" from other Android apps. The phone opens NoteNow with ?title=&text=&url= and we make a note.
import { createNote } from '../data/notes.js';

// Turn what was shared into a note's title and text.
export function sharedToNote({ title = '', text = '', url = '' }) {
  title = title.trim(); text = text.trim(); url = url.trim();
  const host = (() => { try { return new URL(url || text).hostname.replace(/^www\./, ''); } catch (e) { return ''; } })();
  const firstLine = text.split('\n').find((l) => l.trim()) || '';
  const name = (title || (firstLine && !/^https?:\/\//.test(firstLine) ? firstLine : '') || host || 'Shared note').slice(0, 70);
  const parts = [text];
  if (url && !text.includes(url)) parts.push(url);
  return { title: name, body: parts.filter(Boolean).join('\n\n') + '\n' };
}

// Called once when the app starts. Returns the new note, or null when nothing was shared.
export function takeSharedIn(search = location.search) {
  const q = new URLSearchParams(search);
  const title = q.get('title') || '', text = q.get('text') || '', url = q.get('url') || '';
  if (!title && !text && !url) return null;
  const s = sharedToNote({ title, text, url });
  const note = createNote({ title: s.title, folder: 'Shared', body: s.body });
  history.replaceState(null, '', location.pathname);             // so a reload does not add it twice
  return note;
}
