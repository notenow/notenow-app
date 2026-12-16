// tags.js - finds #tags in note text (ignores code).
const TAG_RE = /(^|[\s(])#((?=[\p{L}\p{N}_\/-]*\p{L})[\p{L}\p{N}_\/-]+)/gu;

export function stripCode(body) {
  return body.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '');
}
// Returns unique tags without the # sign, lowercase.
export function extractTags(body) {
  const out = new Set();
  for (const m of stripCode(body).matchAll(TAG_RE)) out.add(m[2].toLowerCase());
  return [...out];
}
export { TAG_RE };

// ---- the tag line: tags added from the tags box live on the first line of the note, like "#ads #weekly" ----
const TAG_CHARS = '[\\p{L}\\p{N}_\\/-]';
const TAG_LINE = new RegExp(`^\\s*(#${TAG_CHARS}+\\s*)+$`, 'u');
export const isTagLine = (line) => TAG_LINE.test(line || '');

// What the person typed -> a usable tag (no #, no spaces, needs a letter), or '' if it cannot be one.
export function cleanTag(s) {
  const t = String(s || '').trim().replace(/^#+/, '').replace(/\s+/g, '-').replace(new RegExp(`[^\\p{L}\\p{N}_\\/-]`, 'gu'), '').toLowerCase().slice(0, 40);
  return /\p{L}/u.test(t) ? t : '';
}
// Tags written on the first line (the ones the tags box can remove).
export function tagLineTags(body) {
  const first = String(body || '').split('\n')[0];
  return isTagLine(first) ? [...first.matchAll(new RegExp(`#(${TAG_CHARS}+)`, 'gu'))].map((m) => m[1].toLowerCase()) : [];
}
export function addTagToBody(body, tag) {
  tag = cleanTag(tag);
  body = String(body || '');
  if (!tag || extractTags(body).includes(tag)) return body;
  const lines = body.split('\n');
  if (isTagLine(lines[0])) { lines[0] = `${lines[0].trimEnd()} #${tag}`; return lines.join('\n'); }
  return `#${tag}\n${body ? '\n' + body : ''}`;
}
// Takes a tag off the first line. Tags typed inside the text are left alone (returns removed:false).
export function removeTagFromBody(body, tag) {
  const lines = String(body || '').split('\n');
  if (!isTagLine(lines[0])) return { body, removed: false };
  const kept = [...lines[0].matchAll(new RegExp(`#(${TAG_CHARS}+)`, 'gu'))].map((m) => m[1]).filter((t) => t.toLowerCase() !== tag.toLowerCase());
  if (kept.length === tagLineTags(body).length) return { body, removed: false };
  if (kept.length) lines[0] = kept.map((t) => `#${t}`).join(' ');
  else { lines.shift(); if (lines[0] !== undefined && !lines[0].trim()) lines.shift(); }     // the line is empty now: drop it and the blank line after it
  return { body: lines.join('\n'), removed: true };
}
