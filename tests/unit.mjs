// unit.mjs - quick checks of the text modules. Run: node tests/unit.mjs
import assert from 'node:assert/strict';
import { renderMarkdown } from '../js/text/markdown.js';
import { parseTaskLine, formatTaskLine, extractTasks, toggleTaskInBody } from '../js/text/tasks.js';
import { extractTags } from '../js/text/tags.js';
import { extractLinks, backlinksFor } from '../js/text/links.js';
import { extractOutline } from '../js/text/outline.js';

// markdown
assert.match(renderMarkdown('# Hi'), /<h1[^>]*>Hi<\/h1>/);
assert.match(renderMarkdown('<script>x</script>'), /&lt;script&gt;/);
assert.match(renderMarkdown('**b** and *i* and `c<d>`'), /<strong>b<\/strong> and <em>i<\/em> and <code>c&lt;d&gt;<\/code>/);
assert.match(renderMarkdown('see [[Other note]]'), /class="wikilink" data-title="Other note"/);
assert.match(renderMarkdown('- [ ] a @2026-12-14 +cal'), /task-cal/);
assert.match(renderMarkdown('- a\n  - b\n- c'), /<ul><li>a<ul><li>b<\/li><\/ul><\/li><li>c<\/li><\/ul>/);
assert.match(renderMarkdown('a | b\n--|--\n1 | 2'), /<table>/);
assert.doesNotMatch(renderMarkdown('[x](javascript:alert(1))'), /<a href="javascript/);
// tasks
const t = parseTaskLine('  - [x] Write copy @2026-12-14..2026-12-18 +cal:ab1');
assert.deepEqual([t.done, t.text, t.start, t.due, t.cal, t.eventId], [true, 'Write copy', '2026-12-14', '2026-12-18', true, 'ab1']);
assert.equal(formatTaskLine(t), '  - [x] Write copy @2026-12-14..2026-12-18 +cal:ab1');
assert.equal(parseTaskLine('- not a task'), null);
assert.equal(extractTasks({ id: 1, title: 'N', folder: '', body: 'x\n- [ ] a\n```\n- [ ] no\n```\n- [x] b' }).length, 2);
assert.equal(toggleTaskInBody('- [ ] a @2026-01-01', 0), '- [x] a @2026-01-01');
// tags, links, outline
assert.deepEqual(extractTags('hi #Ads and #zines/x, not # 1 or `#code` or http://a.b/#frag'), ['ads', 'zines/x']);
assert.deepEqual(extractLinks('[[A]] and [[B|bee]] and [[A]]'), ['A', 'B']);
const notes = [{ id: 1, title: 'A', body: '' }, { id: 2, title: 'B', body: 'x\n- see [[a]] now' }];
assert.equal(backlinksFor(notes, notes[0])[0].snippet, 'see a now');
assert.deepEqual(extractOutline('# T\ntext\n## S').map((o) => o.text), ['T', 'S']);
console.log('unit tests passed');

// calendar packing
import { packWeek } from '../js/calendar/pack.js';
const wk = '2026-12-07'; // a Monday
const it = (id, s, d) => ({ id, title: id, start: s, due: d });
let r = packWeek([it('a', '2026-12-07', '2026-12-11'), it('b', '2026-12-09', '2026-12-13'), it('c', '2026-12-08', '2026-12-10'), it('d', '2026-12-10', '2026-12-10')], wk, 3);
assert.deepEqual(r.segs.map((s) => [s.item.id, s.lane]), [['a', 0], ['c', 1], ['b', 2]]);
assert.deepEqual(r.hidden, [0, 0, 0, 1, 0, 0, 0]);          // d is hidden on Thursday -> "+1 more"
assert.equal(r.lanes, 3);
r = packWeek([it('x', '2026-11-30', '2026-12-08')], wk);
assert.deepEqual([r.segs[0].col0, r.segs[0].col1, r.segs[0].clipL, r.segs[0].clipR], [0, 1, true, false]);
assert.equal(packWeek([it('y', '2026-12-20', '2026-12-21')], wk).segs.length, 0);
console.log('calendar tests passed');

// zip export / import
import { makeZip, readZip, textOf } from '../js/data/zip.js';
import { exportZip, readNotesFromZip } from '../js/data/backup.js';
import { writeFileSync } from 'node:fs';
const z = await makeZip([{ name: 'a/一个笔记.md', data: 'hello '.repeat(50) }, { name: 'b.md', data: 'tiny' }]);
const back = await readZip(z);
assert.deepEqual(back.map((e) => e.name), ['a/一个笔记.md', 'b.md']);
assert.equal(textOf(await back[0].bytes()), 'hello '.repeat(50));
assert.equal(textOf(await back[1].bytes()), 'tiny');
const ns = [{ id: 'x1', title: 'Plan: A/B', folder: 'Ads', body: '# Plan\n- [ ] t @2026-12-14', created: 1, updated: 2 }, { id: 'x2', title: 'Plan: A/B', folder: 'Ads', body: 'dup', created: 1, updated: 2 }, { id: 'x3', title: 'Top', folder: '', body: '你好', created: 1, updated: 2 }];
const zb = await exportZip(ns);
writeFileSync(process.env.ZIP_OUT || '/tmp/notenow-test.zip', zb);
const imp = await readNotesFromZip(zb);
assert.equal(imp.length, 3);
assert.deepEqual(imp.map((n) => [n.title, n.folder, n.body]), ns.map((n) => [n.title, n.folder, n.body]));
console.log('zip tests passed');

// WhatsApp format
import { toWhatsApp } from '../js/text/whatsapp.js';
const wa = toWhatsApp('# Plan\nSome **bold** and *italic* and ~~gone~~ and `code`.\nSee [[Other|the other note]] and [site](https://a.b).\n\n- one\n  - nested\n1. first\n> quote\n- [ ] Call @2026-12-14..2026-12-18 +cal\n- [x] Done thing\n\n| A | B |\n|---|---|\n| 1 | 2 |\n\n```\n**not changed**\n```', { title: 'My note' });
assert.equal(wa, '*My note*\n\n*PLAN*\nSome *bold* and _italic_ and ~gone~ and `code`.\nSee the other note and site (https://a.b).\n\n• one\n  • nested\n1. first\n> quote\n⌛ Call (14 to 18 Dec)\n✅ Done thing\n\n`A` | `B`\n`1` | `2`\n\n```\n**not changed**\n```');
assert.equal(toWhatsApp('- [ ] x @2026-12-14', { dates: false }), '⌛ x');
assert.equal(toWhatsApp('**  spaced  **'), '*spaced*');
assert.equal(toWhatsApp('# big title\n## middle one\n### small title here\n#### deeper (note) of-it'), '*BIG TITLE*\n*middle one*\n*small title here*\n*deeper (note) of-it*');
console.log('whatsapp tests passed');

// dashboard embed address
import { embedUrl } from '../js/text/embed.js';
assert.equal(embedUrl('<iframe width="600" height="450" src="https://lookerstudio.google.com/embed/reporting/abc/page/1?x=1&amp;y=2" frameborder="0" allowfullscreen></iframe>'), 'https://lookerstudio.google.com/embed/reporting/abc/page/1?x=1&y=2');
assert.equal(embedUrl("  <iframe src='https://a.example.com/r'></iframe> "), 'https://a.example.com/r');
assert.equal(embedUrl('https://a.example.com/r?x=1'), 'https://a.example.com/r?x=1');
for (const bad of ['', 'hello', 'http://a.example.com', 'javascript:alert(1)', '<script>alert(1)</script>', '<iframe src="javascript:alert(1)"></iframe>', 'https://localhost', 'https://a.com x']) assert.equal(embedUrl(bad), '', bad);
console.log('embed tests passed');

// tables
import { makeTable, findTable, parseTable, formatTable, cellAt, addRow, addCol, deleteRow, deleteCol, tableFromPaste, splitRow, cellRange, textWidth } from '../js/text/table.js';
assert.equal(makeTable(2, 2), '| Column 1 | Column 2 |\n| -------- | -------- |\n|          |          |\n|          |          |');
assert.deepEqual(splitRow('| a | b \\| c |  '), ['a', 'b \\| c']);
assert.deepEqual(splitRow('a | b'), ['a', 'b']);
const L = ['text', '| A | B |', '|---|:-:|', '| 1 | 2 |', '', 'after'];
assert.deepEqual(findTable(L, 3), { start: 1, end: 4 });
assert.deepEqual(findTable(L, 2), { start: 1, end: 4 });
assert.equal(findTable(L, 0), null); assert.equal(findTable(L, 4), null);
assert.equal(findTable(['a | b', 'not a table'], 0), null);
const T = parseTable(L.slice(1, 4));
assert.deepEqual(T.cells, [['A', 'B'], ['1', '2']]); assert.deepEqual(T.aligns, ['', 'c']);
assert.equal(formatTable(T).lines.join('\n'), '| A   | B   |\n| --- | :-: |\n| 1   |  2  |');
assert.equal(cellAt('| A | B |', 1), 0); assert.equal(cellAt('| A | B |', 6), 1); assert.equal(cellAt('A | B', 4), 1);
assert.equal(addRow(T, 0).t.cells.length, 3); assert.equal(addRow(T, 0).row, 1);
assert.deepEqual(addCol(T, 0).t.cells[0], ['A', 'Column 2', 'B']);
assert.equal(deleteRow(T, 0).t.cells.length, 2);                       // the header row stays
assert.deepEqual(deleteCol(T, 0).t.cells, [['B'], ['2']]);
assert.equal(tableFromPaste('plain text'), null);
assert.equal(tableFromPaste('Name\tQty\nPens\t3\nInk\t"a\nb"'), '| Name | Qty |\n| ---- | --- |\n| Pens | 3   |\n| Ink  | a b |');
assert.equal(tableFromPaste('only\tone line'), null);
assert.equal(textWidth('ab中文'), 6);
const tc = formatTable({ cells: [['名字', 'x'], ['王', 'y']], aligns: ['', ''] });
assert.equal(tc.lines[0], '| 名字 | x   |'); assert.equal(tc.lines[2], '| 王   | y   |');
assert.deepEqual(cellRange(T, 1, 1), ['| A   | B   |\n| --- | :-: |\n| 1   |  '.length, '| A   | B   |\n| --- | :-: |\n| 1   |  2'.length]);   // centred text starts after its padding
assert.deepEqual(cellRange(T, 0, 0), [2, 3]);
console.log('table tests passed');

// photos in notes: text side
import { imageIdsIn, imageMarkdown } from '../js/data/images.js';
import { readImagesFromZip } from '../js/data/backup.js';
assert.deepEqual(imageIdsIn('a ![x](img:p1) b\n![y z](img:p-2_a) ![w](https://a.b/c.png)'), ['p1', 'p-2_a']);
assert.equal(imageMarkdown('p1', 'My [pic]'), '![My pic](img:p1)');
assert.equal(toWhatsApp('![cat](img:p1)\n![](img:p2)'), '📷 cat\n📷 Photo');
const zipBytes = await exportZip([{ title: 'N', folder: '', body: '![c](img:p1)', updated: 1, created: 1, id: 'n1' }], [{ id: 'p1', ext: 'jpg', bytes: new Uint8Array([255, 216, 1, 2, 3, 255, 217]) }]);
const imgs = await readImagesFromZip(zipBytes);
assert.equal(imgs.length, 1); assert.equal(imgs[0].id, 'p1'); assert.equal(imgs[0].type, 'image/jpeg');
assert.deepEqual([...await imgs[0].bytes()], [255, 216, 1, 2, 3, 255, 217]);
console.log('photo text tests passed');

// ---- lists on many lines
{
  const { toggleList } = await import('../js/text/lists.js');
  const eq = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) { console.log('FAIL', m, JSON.stringify(a)); process.exitCode = 1; } else console.log('ok  ', m); };
  eq(toggleList(['a', '', 'b'], 'bullet'), ['- a', '', '- b'], 'bullets on, blank kept');
  eq(toggleList(['- a', '- b'], 'bullet'), ['a', 'b'], 'bullets off');
  eq(toggleList(['- a', 'b'], 'bullet'), ['- a', '- b'], 'mixed -> all bullets');
  eq(toggleList(['a', 'b', 'c'], 'number'), ['1. a', '2. b', '3. c'], 'numbers on');
  eq(toggleList(['1. a', '2. b'], 'number'), ['a', 'b'], 'numbers off');
  eq(toggleList(['- a', '- b'], 'number'), ['1. a', '2. b'], 'bullet -> number');
  eq(toggleList(['- [x] a', '- [ ] b'], 'check'), ['a', 'b'], 'checks off');
  eq(toggleList(['- a', '- b'], 'check'), ['- [ ] a', '- [ ] b'], 'bullet -> check');
  eq(toggleList(['- [ ] a'], 'bullet'), ['- a'], 'check -> bullet');
  eq(toggleList(['  x'], 'bullet'), ['  - x'], 'indent kept');
}

// ---- headings
{
  const { toggleList } = await import('../js/text/lists.js');
  const eq = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) { console.log('FAIL', m, JSON.stringify(a)); process.exitCode = 1; } else console.log('ok  ', m); };
  eq(toggleList(['a', '', 'b'], 'h1'), ['# a', '', '# b'], 'h1 on');
  eq(toggleList(['# a'], 'h2'), ['## a'], 'h1 -> h2');
  eq(toggleList(['## a', '## b'], 'h2'), ['a', 'b'], 'same heading again -> paragraph');
  eq(toggleList(['### a', 'b'], 'p'), ['a', 'b'], 'paragraph');
}

// ---- underline
{
  const { renderMarkdown } = await import('../js/text/markdown.js');
  const { toWhatsApp } = await import('../js/text/whatsapp.js');
  const h = renderMarkdown('a <u>under</u> b');
  console.log(h.includes('<u>under</u>') ? 'ok   underline renders' : 'FAIL underline renders ' + h);
  if (!h.includes('<u>under</u>')) process.exitCode = 1;
  const w = toWhatsApp ? toWhatsApp('a <u>under</u> b') : '';
  console.log(w.includes('<u>') ? 'FAIL whatsapp keeps tags ' + w : 'ok   whatsapp drops underline tags');
  if (w.includes('<u>')) process.exitCode = 1;
}

// ---- search snippet ----
{
  const { matchSnippet } = await import('../js/data/query.js');
  const m = matchSnippet('first line\nthe quick Brown fox jumps', 'brown');
  console.log(m && m.hit === 'Brown' && m.before === 'the quick ' && m.after === ' fox jumps' ? 'ok   search snippet' : 'FAIL search snippet');
  console.log(matchSnippet('nothing here', 'zzz') === null ? 'ok   no snippet when absent' : 'FAIL no snippet when absent');
  if (!(m && m.hit === 'Brown')) process.exitCode = 1;
}

// ---- repeating tasks and moving tasks
{
  const T = await import('../js/text/tasks.js');
  const D = await import('../js/util/dates.js');
  const t = T.parseTaskLine('- [ ] Pay rent @2099-01-31 ~monthly +cal');
  const a = t.repeat === 'monthly' && t.start === '2099-01-31' && T.formatTaskLine(t) === '- [ ] Pay rent @2099-01-31 ~monthly +cal';
  console.log(a ? 'ok   repeat parses and formats' : 'FAIL repeat parses and formats ' + T.formatTaskLine(t));
  const out = T.toggleTaskInBody('- [ ] Pay rent @2099-01-31 ~monthly', 0).split('\n');
  const b = out[0] === '- [x] Pay rent @2099-01-31 ~monthly' && out[1] === '- [ ] Pay rent @2099-02-28 ~monthly';
  console.log(b ? 'ok   ticking a repeating task adds the next one' : 'FAIL ticking repeat ' + out.join(' | '));
  const w = T.toggleTaskInBody('- [ ] Gym @2099-03-01..2099-03-02 ~weekly', 0).split('\n')[1];
  const c = w === '- [ ] Gym @2099-03-08..2099-03-09 ~weekly';
  console.log(c ? 'ok   a range keeps its length' : 'FAIL range repeat ' + w);
  const un = T.toggleTaskInBody('- [x] Gym ~weekly', 0);
  const d = un === '- [ ] Gym ~weekly';
  console.log(d ? 'ok   un-ticking adds nothing' : 'FAIL untick ' + un);
  const mv = T.moveTaskInBody('- [ ] A @2099-05-01..2099-05-03', 0, '2099-06-10');
  const e = mv === '- [ ] A @2099-06-10..2099-06-12';
  console.log(e ? 'ok   move keeps range length' : 'FAIL move ' + mv);
  const f = D.addMonths('2099-01-31', 1) === '2099-02-28';
  console.log(f ? 'ok   add months clamps' : 'FAIL addMonths');
  if (!(a && b && c && d && e && f)) process.exitCode = 1;
}

// ---- due notice wording
{
  const { dueWording } = await import('../js/ui/due-notice.js').catch(() => ({}));
  if (dueWording) {
    const a = dueWording({ today: 2, overdue: 1 }) === '2 due today · 1 overdue' && dueWording({ today: 0, overdue: 0 }) === '' && dueWording({ today: 0, overdue: 3 }) === '3 overdue';
    console.log(a ? 'ok   due notice wording' : 'FAIL due notice wording');
    if (!a) process.exitCode = 1;
  } else console.log('skip due notice wording (needs the browser)');
}

// ---- time and reminder on a task
{
  const T = await import('../js/text/tasks.js');
  const line = '- [ ] Call Sam @2099-02-03 14:30 ~weekly +remind:10 +cal:abc';
  const t = T.parseTaskLine(line);
  const a = t.text === 'Call Sam' && t.start === '2099-02-03' && t.time === '14:30' && t.remind === '10' && t.repeat === 'weekly' && t.eventId === 'abc';
  console.log(a ? 'ok   time and reminder parse' : 'FAIL time/reminder parse ' + JSON.stringify(t));
  const b = T.formatTaskLine(t) === line;
  console.log(b ? 'ok   time and reminder format back' : 'FAIL format back ' + T.formatTaskLine(t));
  const r = T.parseTaskLine('- [ ] Range @2099-02-03..2099-02-05 09:00');
  const c = r.start === '2099-02-03' && r.due === '2099-02-05' && r.time === '09:00';
  console.log(c ? 'ok   range with a time' : 'FAIL range time ' + JSON.stringify(r));
  const n = T.parseTaskLine('- [ ] Plain @2099-02-03');
  const d = n.time === '' && n.remind === '' && T.formatTaskLine(n) === '- [ ] Plain @2099-02-03';
  console.log(d ? 'ok   no time stays plain' : 'FAIL plain ' + JSON.stringify(n));
  const z = T.parseTaskLine('- [ ] Zero @2099-02-03 08:00 +remind:0 +cal');
  const e = z.remind === '0' && T.formatTaskLine(z) === '- [ ] Zero @2099-02-03 08:00 +remind:0 +cal';
  console.log(e ? 'ok   remind at the time (0) kept' : 'FAIL remind 0 ' + T.formatTaskLine(z));
  if (!(a && b && c && d && e)) process.exitCode = 1;
}

// ---- share into NoteNow, templates
{
  const { sharedToNote } = await import('../js/ui/share-in.js');
  const a = sharedToNote({ title: 'Nice page', text: 'Look at this', url: 'https://example.com/x' });
  const b = sharedToNote({ text: 'https://www.example.com/page' });
  const c = sharedToNote({ text: 'Remember the milk\nand eggs' });
  const ok1 = a.title === 'Nice page' && a.body === 'Look at this\n\nhttps://example.com/x\n';
  const ok2 = b.title === 'example.com' && b.body === 'https://www.example.com/page\n';
  const ok3 = c.title === 'Remember the milk';
  console.log(ok1 && ok2 && ok3 ? 'ok   share-in makes titles and bodies' : 'FAIL share-in ' + JSON.stringify([a, b, c]));
  if (!(ok1 && ok2 && ok3)) process.exitCode = 1;
}

// ---- checkbox with its text on the next line
{
  const { tidyChecklists } = await import('../js/text/lists.js');
  const { renderMarkdown } = await import('../js/text/markdown.js');
  const src = '- [x]\n\nExclusive **offer**, 30% off\n\n- [ ]\nSecond\nline\n\n## Next\n- [ ]\n- [ ] real';
  const t = tidyChecklists(src);
  const a = t.changed === 2 && t.body === '- [x] Exclusive **offer**, 30% off\n\n- [ ] Second line\n\n## Next\n- [ ]\n- [ ] real';
  console.log(a ? 'ok   tidy checklists joins text onto its box' : 'FAIL tidy ' + JSON.stringify(t));
  const h = renderMarkdown('- [x]\n\nExclusive text here\n\nplain paragraph');
  const b = /<span class="task-text">Exclusive text here<\/span>/.test(h) && h.includes('<p>plain paragraph</p>');
  console.log(b ? 'ok   preview puts the text beside the box' : 'FAIL preview ' + h);
  const h2 = renderMarkdown('- [ ]\n- [ ] real');
  const c = !h2.includes('real</span></label></li>') || h2.includes('<span class="task-text"></span>');
  console.log(c ? 'ok   an empty box followed by another item is left alone' : 'FAIL left alone ' + h2);
  if (!(a && b && c)) process.exitCode = 1;
}

// ---- tags box: the tag line
{
  const T = await import('../js/text/tags.js');
  const a = T.addTagToBody('Hello world', 'Work') === '#work\n\nHello world';
  const b = T.addTagToBody('#work\n\nHello', 'ads') === '#work #ads\n\nHello';
  const c = T.addTagToBody('#work\n\nHello', 'WORK') === '#work\n\nHello';
  const d = T.addTagToBody('text #inline here', 'inline') === 'text #inline here';
  const e = T.removeTagFromBody('#work #ads\n\nHello', 'work');
  const f = T.removeTagFromBody('#work\n\nHello', 'work');
  const g = T.removeTagFromBody('text #inline', 'inline');
  const h = T.cleanTag('  #My New Tag!  ') === 'my-new-tag' && T.cleanTag('123') === '' && T.cleanTag('') === '';
  const i = JSON.stringify(T.tagLineTags('#a #b/c\n\nx #z')) === '["a","b/c"]' && T.tagLineTags('# Heading\n#x').length === 0;
  const ok = a && b && c && d && e.body === '#ads\n\nHello' && e.removed && f.body === 'Hello' && f.removed && !g.removed && g.body === 'text #inline' && h && i;
  console.log(ok ? 'ok   tag line helpers' : 'FAIL tag line helpers ' + JSON.stringify([a, b, c, d, e, f, g, h, i]));
  if (!ok) process.exitCode = 1;
}
