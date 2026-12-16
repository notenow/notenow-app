// sync.js - keeps the local notes and the Drive folder the same. One .md file per note,
// plus _index.json (titles, tags, links, tasks). Needs testing by Eric with real Google.
// Safe rules: never delete local data because of a doubt; conflicts ask the user and keep a copy.
import { listNotes, getNote, createNote, applySynced, markPushed, getTombstones, clearTombstone } from '../data/notes.js';
import { ensureFolder, listFiles, downloadText, saveFile, trashFile } from './drive.js';
import { noteTags } from '../data/query.js';
import { extractLinks } from '../text/links.js';
import { extractTasks } from '../text/tasks.js';
import { syncPages, PAGES_FILE } from './pages-sync.js';
import { syncImages, isImageFile } from './image-sync.js';

const INDEX = '_index.json';
const fileName = (title) => `${title.replace(/[\\/:*?"<>|]/g, '-').trim() || 'Untitled'}.md`;
const titleOf = (name) => name.replace(/\.md$/i, '');
const props = (n) => ({ noteId: n.id, folder: (n.folder || '').slice(0, 80), pinned: n.pinned ? '1' : '0', category: (n.category || '').slice(0, 40) });

// askConflict(note, remoteText) must answer 'local' or 'remote'.
export async function runSync({ askConflict }) {
  const folderId = await ensureFolder();
  const files = await listFiles(folderId);
  const indexFile = files.find((f) => f.name === INDEX);
  const remote = new Map(files.filter((f) => f.name !== INDEX && f.name !== PAGES_FILE && !isImageFile(f) && f.mimeType !== 'application/vnd.google-apps.folder').map((f) => [f.id, f]));
  const stats = { pushed: 0, pulled: 0, conflicts: 0, removed: 0 };

  for (const t of [...getTombstones()]) {                // notes deleted here -> Drive trash
    if (remote.has(t.driveId)) await trashFile(t.driveId).catch(() => {});
    remote.delete(t.driveId); clearTombstone(t.driveId); stats.removed++;
  }

  async function push(n) {
    const snap = n.updated;
    const f = await saveFile({ id: n.driveId || undefined, folderId, name: fileName(n.title), content: n.body, appProperties: props(n) });
    markPushed(n.id, { driveId: f.id, remoteModified: f.modifiedTime }, snap);
    stats.pushed++;
  }
  async function pull(f, localId) {
    const text = await downloadText(f.id);
    const local = localId ? getNote(localId) : null;
    const title = local && fileName(local.title) === f.name ? local.title : titleOf(f.name);
    const remoteId = f.appProperties && f.appProperties.noteId;
    applySynced({ id: localId || (remoteId && !getNote(remoteId) ? remoteId : undefined), title, folder: (f.appProperties && f.appProperties.folder) || '',
      pinned: !!(f.appProperties && f.appProperties.pinned === '1'), category: (f.appProperties && f.appProperties.category) || '', body: text, driveId: f.id, remoteModified: f.modifiedTime, updated: Date.parse(f.modifiedTime) || Date.now() });
    stats.pulled++;
  }

  for (const n of [...listNotes()]) {
    if (n.sample) continue;                              // example notes are not uploaded until you edit them
    const f = n.driveId ? remote.get(n.driveId) : null;
    if (n.driveId && !f) { n.driveId = ''; n.remoteModified = ''; n.dirty = true; }   // gone from Drive: upload again, never lose it
    if (!n.driveId) { await push(n); continue; }
    remote.delete(n.driveId);
    const changedThere = f.modifiedTime !== n.remoteModified;
    if (n.dirty && changedThere) {
      stats.conflicts++;
      const text = await downloadText(f.id);
      if (text === n.body) { markPushed(n.id, { driveId: f.id, remoteModified: f.modifiedTime }, n.updated); continue; }
      const keep = await askConflict(n, text);
      if (keep === 'local') {
        createNote({ title: `${titleOf(f.name)} (Drive copy)`, folder: n.folder, body: text });
        await push(n);
      } else {
        createNote({ title: `${n.title} (copy from this device)`, folder: n.folder, body: n.body });
        await pull(f, n.id);
      }
    } else if (n.dirty) await push(n);
    else if (changedThere) await pull(f, n.id);
  }
  for (const f of remote.values()) await pull(f, null);   // notes made on another device
  for (const n of [...listNotes()]) if (!n.sample && !n.driveId) await push(n);   // copies made above

  try { const im = await syncImages(folderId, files); stats.photos = im.sent + im.got; } catch (e) { console.warn('photos not synced', e); }
  try { await syncPages(folderId, files); } catch (e) { console.warn('pages not synced', e); }   // the Pages list

  if (stats.pushed || stats.pulled || stats.removed || !indexFile) await writeIndex(folderId, indexFile);   // only when something changed
  return stats;
}

async function writeIndex(folderId, existing) {
  const notes = listNotes().filter((n) => n.driveId).map((n) => ({
    id: n.id, file: fileName(n.title), title: n.title, folder: n.folder, category: n.category || '', tags: noteTags(n), links: extractLinks(n.body),
    tasks: extractTasks(n).map((t) => ({ text: t.text, done: t.done, start: t.start, due: t.due, cal: t.cal })), updated: n.updated,
  }));
  await saveFile({ id: existing && existing.id, folderId, name: INDEX, mime: 'application/json', content: JSON.stringify({ version: 1, notes }, null, 1) });
}
