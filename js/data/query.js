// query.js - which notes to show for the current folder / tag / search choice.
import { extractTags } from '../text/tags.js';

export function noteTags(n) { return extractTags(n.body); }

export function filterNotes(notes, filter, search) {
  let list = notes;
  if (filter.kind === 'folder') list = list.filter((n) => (n.folder || '') === filter.value);
  else if (filter.kind === 'tag') list = list.filter((n) => noteTags(n).includes(filter.value));
  else if (filter.kind === 'daily') list = list.filter((n) => noteTags(n).includes('daily'));
  const q = (search || '').trim().toLowerCase();
  if (q) list = list.filter((n) => n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q));
  return [...list].sort((a, b) => b.updated - a.updated);
}
export function folderCounts(notes, extra = []) {
  const map = new Map(extra.map((f) => [f, 0]));
  for (const n of notes) if (n.folder) map.set(n.folder, (map.get(n.folder) || 0) + 1);
  return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
}
export function tagCounts(notes) {
  const map = new Map();
  for (const n of notes) for (const t of noteTags(n)) map.set(t, (map.get(t) || 0) + 1);
  return [...map.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
export function snippetOf(body) {
  for (const line of body.split('\n')) {
    const t = line.replace(/#[\p{L}\p{N}_\/-]+/gu, ' ').replace(/@\d{4}-\d{2}-\d{2}(\.\.\d{4}-\d{2}-\d{2})?|\+cal(:\S+)?/g, '')
      .replace(/^[\s>\-*+#]*(\[[ xX]\])?[\s>\-*+]*/, '').replace(/\[\[|\]\]/g, '').replace(/[*_`]/g, '').trim();
    if (t) return t.slice(0, 110);
  }
  return '';
}
