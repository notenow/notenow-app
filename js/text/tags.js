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
