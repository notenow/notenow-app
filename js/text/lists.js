// lists.js - turn lines into a bullet list, numbered list or checklist (and back), for one or many lines.
const RE = {
  check: /^(\s*)[-*+] \[[ xX]\] /,
  bullet: /^(\s*)[-*+] (?!\[[ xX]\] )/,
  number: /^(\s*)\d+[.)] /,
};
const ANY = /^(\s*)(?:[-*+] \[[ xX]\] |[-*+] |\d+[.)] )/;

// lines: array of text lines. kind: 'bullet' | 'number' | 'check'.
// If every non-empty line already is that kind, the marks come off; otherwise all of them get it.
export function toggleList(lines, kind) {
  if (kind === 'p' || /^h[1-6]$/.test(kind)) return setHeading(lines, kind);
  const real = lines.filter((l) => l.trim());
  if (!real.length) return lines.map((l) => (l === '' ? { bullet: '- ', number: '1. ', check: '- [ ] ' }[kind] : l));
  const allHave = real.every((l) => RE[kind].test(l));
  let n = 0;
  return lines.map((l) => {
    if (!l.trim()) return l;
    const indent = /^\s*/.exec(l)[0];
    const bare = l.replace(ANY, '$1');
    if (allHave) return bare;
    n++;
    return indent + ({ bullet: '- ', number: `${n}. `, check: '- [ ] ' }[kind]) + bare.slice(indent.length);
  });
}

// Make every line a heading ('h1'..'h6'), or a plain paragraph ('p'). Choosing the heading a line already is makes it a paragraph.
function setHeading(lines, kind) {
  const level = kind === 'p' ? 0 : +kind[1];
  const mark = (l) => /^(#{1,6}) /.exec(l);
  const real = lines.filter((l) => l.trim());
  const same = level && real.length && real.every((l) => { const m = mark(l); return m && m[1].length === level; });
  return lines.map((l) => {
    if (!l.trim()) return l;
    const bare = l.replace(/^#{1,6} /, '');
    return level && !same ? `${'#'.repeat(level)} ${bare}` : bare;
  });
}
