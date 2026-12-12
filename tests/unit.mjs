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
