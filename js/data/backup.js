// backup.js - turns notes into a zip (one .md file per note, folders as real folders) and back.
// Pure logic: the buttons and file pickers are in ui/backup-ui.js.
import { makeZip, readZip, textOf } from './zip.js';

const META = '_notenow.json';
const safe = (s) => s.replace(/[\\/:*?"<>|]/g, '-').trim() || 'Untitled';

// images: [{ id, ext, bytes }] - the photos the notes use, saved as _images/ID.ext
export async function exportZip(notes, images = []) {
  const used = new Set(), files = [], meta = [];
  for (const n of notes) {
    const dir = (n.folder || '').split('/').filter((x) => x.trim()).map(safe).join('/');
    let path = `${dir ? dir + '/' : ''}${safe(n.title)}.md`, k = 2;
    while (used.has(path.toLowerCase())) path = `${dir ? dir + '/' : ''}${safe(n.title)} (${k++}).md`;
    used.add(path.toLowerCase());
    files.push({ name: path, data: n.body, date: new Date(n.updated) });
    meta.push({ path, id: n.id, title: n.title, folder: n.folder || '', category: n.category || '', created: n.created, updated: n.updated });
  }
  for (const im of images) files.push({ name: `_images/${im.id}.${im.ext}`, data: im.bytes });
  files.push({ name: META, data: JSON.stringify({ app: 'NoteNow', version: 1, exported: new Date().toISOString(), notes: meta }, null, 1) });
  return makeZip(files);
}

// Photos inside a zip: [{ id, type, bytes() }]
export async function readImagesFromZip(buffer) {
  const types = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml' };
  return (await readZip(buffer)).flatMap((e) => { const m = /^_images\/([\w-]+)\.(\w+)$/.exec(e.name); return m && types[m[2].toLowerCase()] ? [{ id: m[1], type: types[m[2].toLowerCase()], bytes: () => e.bytes() }] : []; });
}

// Returns [{title, folder, body, id?, created?, updated?}]
export async function readNotesFromZip(buffer) {
  const entries = await readZip(buffer);
  const metaEntry = entries.find((e) => e.name === META);
  const byPath = new Map();
  if (metaEntry) { try { for (const m of JSON.parse(textOf(await metaEntry.bytes())).notes) byPath.set(m.path, m); } catch (e) { /* ignore a broken index */ } }
  const out = [];
  for (const e of entries) {
    if (!/\.(md|markdown|txt)$/i.test(e.name) || /(^|\/)(__MACOSX|\.)/.test(e.name)) continue;
    const parts = e.name.split('/');
    const file = parts.pop().replace(/\.(md|markdown|txt)$/i, '');
    const m = byPath.get(e.name);
    out.push({ title: m ? m.title : file, folder: m ? m.folder : parts.join('/'), category: m ? m.category || '' : '', body: textOf(await e.bytes()), id: m && m.id, created: m && m.created, updated: m && m.updated });
  }
  return out;
}
