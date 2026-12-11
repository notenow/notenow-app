// links.js - [[Wiki links]] and backlinks (which notes link to this one).
const WIKI_RE = /\[\[([^\]\n|]+)(?:\|([^\]\n]*))?\]\]/g;

export function normTitle(t) { return t.trim().toLowerCase(); }

// Titles linked from a body, e.g. ["Ad copy ideas", "Supplier call notes"].
export function extractLinks(body) {
  const out = new Set();
  for (const m of body.matchAll(WIKI_RE)) out.add(m[1].trim());
  return [...out];
}
export function findByTitle(notes, title) {
  const k = normTitle(title);
  return notes.find((n) => normTitle(n.title) === k) || null;
}
// Notes that link to `note`, each with the line that holds the link.
export function backlinksFor(notes, note) {
  const k = normTitle(note.title);
  const out = [];
  for (const other of notes) {
    if (other.id === note.id) continue;
    let snippet = null;
    for (const line of other.body.split('\n')) {
      const hit = [...line.matchAll(WIKI_RE)].some((m) => normTitle(m[1]) === k);
      if (hit) { snippet = line.replace(WIKI_RE, (_, a, b) => b || a).replace(/^[#>\-*\s[\]xX]+/, '').trim(); break; }
    }
    if (snippet !== null) out.push({ note: other, snippet });
  }
  return out;
}
export { WIKI_RE };
