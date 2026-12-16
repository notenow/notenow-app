// notes.js - the list of notes in memory, saved to the browser's storage (db.js).
// Everything else asks this file to read or change notes. Sync (Google) also goes through here.
import * as db from './db.js';
import { emit } from '../util/events.js';
import { uid, debounce } from '../util/dom.js';
import { today, dayMonth, parseYmd } from '../util/dates.js';
import { getSetting, setSetting } from './settings.js';
import { sampleNotes } from './sample-notes.js';

let notes = [];
let trash = [];          // deleted notes kept on this device for 30 days: [{...note, deletedAt}]
let tombstones = [];     // Drive files to delete at the next sync: [{driveId}]
const TRASH_DAYS = 30;
const pending = new Set(); // ids waiting to be written to storage

export async function loadNotes() {
  notes = await db.allNotes();
  tombstones = (await db.metaGet('tombstones')) || [];
  trash = ((await db.metaGet('trash')) || []).filter((t) => Date.now() - t.deletedAt < TRASH_DAYS * 864e5);
  if (!notes.length && !getSetting('samplesLoaded')) await loadSamples();
  emit('notes', { type: 'loaded' });
}
async function loadSamples() {
  for (const n of sampleNotes(today())) { const note = makeNote(n); note.sample = true; notes.push(note); await db.putNote(note); }
  setSetting('samplesLoaded', true);
}
export async function clearSamples() {
  const gone = notes.filter((n) => n.sample && !n.driveId);
  for (const n of gone) await db.deleteNote(n.id);
  notes = notes.filter((n) => !gone.includes(n));
  emit('notes', { type: 'loaded' });
  return gone.length;
}

export const listNotes = () => notes;
export const getNote = (id) => notes.find((n) => n.id === id) || null;
export const getTombstones = () => tombstones;

function makeNote(p) {
  const now = Date.now();
  return { id: p.id || uid(), title: p.title || 'Untitled', folder: p.folder || '', body: p.body || '',
    created: p.created || now, updated: p.updated || now, driveId: p.driveId || '', remoteModified: p.remoteModified || '',
    dirty: p.dirty !== undefined ? p.dirty : true, sample: !!p.sample, pinned: !!p.pinned, category: p.category || '' };
}
// Titles must be different so [[links]] can find the right note.
export function uniqueTitle(base, exceptId) {
  let t = base.trim() || 'Untitled', n = 2;
  const taken = (x) => notes.some((o) => o.id !== exceptId && o.title.toLowerCase() === x.toLowerCase());
  while (taken(t)) t = `${base.trim() || 'Untitled'} ${n++}`;
  return t;
}
export function createNote(p = {}) {
  const note = makeNote({ ...p, title: uniqueTitle(p.title || 'Untitled') });
  notes.push(note);
  saveSoon(note.id); saveNow();
  emit('notes', { type: 'created', id: note.id });
  return note;
}
// patch can hold title, folder, body. Marks the note as changed (to be synced).
export function updateNote(id, patch) {
  const n = getNote(id);
  if (!n) return null;
  if (patch.title !== undefined) patch = { ...patch, title: uniqueTitle(patch.title, id) };
  Object.assign(n, patch, { updated: Date.now(), dirty: true, sample: false });
  saveSoon(id);
  emit('notes', { type: 'updated', id, patch });
  return n;
}
export function deleteNote(id) {
  const n = getNote(id);
  if (!n) return;
  notes = notes.filter((x) => x.id !== id);
  if (!n.sample) { trash.push({ ...n, deletedAt: Date.now() }); db.metaSet('trash', trash); }
  if (n.driveId) { tombstones.push({ driveId: n.driveId }); db.metaSet('tombstones', tombstones); }
  db.deleteNote(id);
  emit('notes', { type: 'deleted', id });
}
// ---- trash (this device only, 30 days) ----
export const listTrash = () => trash;
// Puts a deleted note back. It is uploaded again as a new file at the next sync.
export function restoreNote(id) {
  const t = trash.find((x) => x.id === id);
  if (!t) return null;
  trash = trash.filter((x) => x.id !== id); db.metaSet('trash', trash);
  const { deletedAt, ...rest } = t;
  const note = makeNote({ ...rest, title: uniqueTitle(rest.title), driveId: '', remoteModified: '', dirty: true });
  notes.push(note); saveSoon(note.id); saveNow();
  emit('notes', { type: 'created', id: note.id });
  return note;
}
export function emptyTrash() { trash = []; db.metaSet('trash', trash); emit('notes', { type: 'trash' }); }
export function forgetTrashed(id) { trash = trash.filter((x) => x.id !== id); db.metaSet('trash', trash); emit('notes', { type: 'trash' }); }

// Pin or unpin notes (pinned notes stay at the top of the list). Does not change the "edited" time.
export function setPinned(ids, pinned) {
  for (const id of ids) {
    const n = getNote(id); if (!n || !!n.pinned === pinned) continue;
    n.pinned = pinned; n.dirty = true; saveSoon(id);
    emit('notes', { type: 'updated', id, patch: { pinned } });
  }
}
// Give notes a category ('' = none). Like pinning, this does not change the "edited" time.
export function setCategory(ids, category) {
  for (const id of ids) {
    const n = getNote(id); if (!n || (n.category || '') === category) continue;
    n.category = category; n.dirty = true; saveSoon(id);
    emit('notes', { type: 'updated', id, patch: { category } });
  }
}
export function renameFolder(from, to) {
  for (const n of notes) if ((n.folder || '') === from) updateNote(n.id, { folder: to });
}

// ---- used by sync: change a note without marking it as "needs upload" ----
export function applySynced(p) {
  let n = p.id ? getNote(p.id) : null;
  if (!n) { n = makeNote({ ...p, dirty: false }); notes.push(n); }
  else Object.assign(n, p, { dirty: false });
  db.putNote(n);
  emit('notes', { type: 'synced', id: n.id });
  return n;
}
// After uploading: remember the Drive file. Stays "changed" if you typed while it was uploading.
export function markPushed(id, { driveId, remoteModified }, snapshotUpdated) {
  const n = getNote(id);
  if (!n) return;
  n.driveId = driveId; n.remoteModified = remoteModified;
  if (n.updated === snapshotUpdated) n.dirty = false;
  db.putNote(n);
  emit('notes', { type: 'synced', id });
}
export function clearTombstone(driveId) {
  tombstones = tombstones.filter((t) => t.driveId !== driveId);
  db.metaSet('tombstones', tombstones);
}

// ---- writing to storage (a moment after typing stops) ----
const saveNow = debounce(async () => {
  const ids = [...pending]; pending.clear();
  for (const id of ids) { const n = getNote(id); if (n) await db.putNote(n); }
}, 300);
function saveSoon(id) { pending.add(id); saveNow(); }
export function flushNow() { saveNow.flush(); }
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flushNow);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flushNow(); });
}

// ---- daily note ----
export function openDailyNote() {
  const d = today();
  const yearPart = parseYmd(d).getFullYear() === new Date().getFullYear() ? '' : ` ${parseYmd(d).getFullYear()}`;
  const title = `Daily note, ${dayMonth(d)}${yearPart}`;
  const found = notes.find((n) => n.title === title);
  return found || createNote({ title, body: '#daily\n\n## Tasks\n- [ ] \n\n## Notes\n' });
}
