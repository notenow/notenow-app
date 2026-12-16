// categories.js - the Category label on a note (one per note, or none). The list of categories is kept in settings:
// [{name, color}]. A note carries just the name, so it syncs with the note; a name that arrives from another device
// and is not in the list yet is added to the list on the fly.
import { getSetting, setSetting } from './settings.js';
import { listNotes, setCategory } from './notes.js';

export const COLORS = ['blue', 'rose', 'green', 'gold', 'purple', 'orange', 'teal'];
const STARTERS = [
  { name: 'Work', color: 'blue' }, { name: 'Family', color: 'rose' }, { name: 'Hobby', color: 'green' },
  { name: 'Community', color: 'gold' }, { name: 'Personal', color: 'purple' },
];
const hashColor = (name) => COLORS[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];

const saved = () => getSetting('categories') || STARTERS;

// The list in the order you keep it, plus any category names that notes use but the list lacks.
export function getCategories() {
  const list = saved().map((c) => ({ ...c }));
  for (const n of listNotes()) if (n.category && !list.some((c) => c.name === n.category)) list.push({ name: n.category, color: hashColor(n.category) });
  return list;
}
export const colorOf = (name) => (getCategories().find((c) => c.name === name) || { color: 'grey' }).color;
export const colorVar = (color) => (color === 'grey' ? 'var(--text-muted)' : `var(--bar-${color})`);

// [[name, count, color], ...] in list order, and how many notes have none
export function categoryCounts(notes = listNotes()) {
  const cats = getCategories();
  return { rows: cats.map((c) => [c.name, notes.filter((n) => n.category === c.name).length, c.color]), none: notes.filter((n) => !n.category).length };
}

const clean = (s) => String(s || '').trim().replace(/\s+/g, ' ').slice(0, 40);
export function addCategory(name, color) {
  name = clean(name); if (!name) return '';
  const list = getCategories();
  const have = list.find((c) => c.name.toLowerCase() === name.toLowerCase());
  if (have) return have.name;
  setSetting('categories', [...list, { name, color: color || hashColor(name) }]);
  return name;
}
export function removeCategory(name) {
  setCategory(listNotes().filter((n) => n.category === name).map((n) => n.id), '');
  setSetting('categories', getCategories().filter((c) => c.name !== name));
}
export function renameCategory(from, to) {
  to = clean(to); if (!to || to === from) return from;
  if (getCategories().some((c) => c.name.toLowerCase() === to.toLowerCase() && c.name !== from)) return from;       // name already used
  setCategory(listNotes().filter((n) => n.category === from).map((n) => n.id), to);
  setSetting('categories', getCategories().map((c) => (c.name === from ? { ...c, name: to } : c)));
  return to;
}
export function recolorCategory(name, color) {
  setSetting('categories', getCategories().map((c) => (c.name === name ? { ...c, color } : c)));
}
