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
