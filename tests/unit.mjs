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
