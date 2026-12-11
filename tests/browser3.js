// browser3.js - Stage 3 checks: CodeMirror editor, live view, timeline, zip export / import.
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.env.SHOTS || '/tmp/claude-0/s/080213823241/scratchpad/shots';
fs.mkdirSync(OUT, { recursive: true });
let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1400, height: 860 }, acceptDownloads: true });
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/gsi|accounts.google|ERR_/.test(m.text())) errors.push(m.text()); });
  await p.goto('http://localhost:8765/'); await p.waitForSelector('.card');

  // CodeMirror editor
  await p.waitForSelector('.cm-content');
  ok(await p.locator('.cm-h1, .cm-h2').count() >= 1, 'CodeMirror shows headings styled');
  ok(await p.locator('.cm-checkbox').count() >= 3, 'task lines show real checkboxes');
  ok(await p.locator('.cm-wikilink').count() >= 2, '[[links]] are coloured');
  ok(await p.locator('.cm-taskdate').count() >= 2, 'task dates are drawn as chips');
  await p.screenshot({ path: `${OUT}/s3-cm.png` });

  // tick a checkbox in the editor -> the note text changes (see it in preview)
  await p.locator('.cm-checkbox').nth(1).click();
  await p.click('[data-act=preview]');
  ok(await p.locator('.note-content input[type=checkbox]:checked').count() >= 2, 'ticking in the editor changes the note');
  await p.click('[data-act=preview]'); await p.waitForSelector('.cm-content');

  // typing + list continuation + IME-like text
  await p.click('[data-new]'); await p.waitForSelector('.note-title');
  await p.fill('.note-title', 'CM test'); await p.waitForTimeout(600);
  await p.click('.cm-content');
  await p.keyboard.type('# Big title\nSome **bold** text and 你好世界\n- one');
  await p.keyboard.press('Enter'); await p.keyboard.type('two');
  await p.waitForTimeout(300);
  ok((await p.locator('.cm-line').allInnerTexts()).join('|').includes('- two'), 'Enter continues a bullet list');

  // live view: symbols hidden on other lines
  await p.click('[data-act=live]'); await p.waitForTimeout(200);
  await p.keyboard.press('Control+End');
  const lines = await p.locator('.cm-line').allInnerTexts();
  ok(!lines[0].includes('#'), 'live view hides # on a line you are not on');
  ok(!lines[1].includes('**'), 'live view hides ** on a line you are not on');
  await p.click('.cm-line >> nth=1'); await p.waitForTimeout(100);
  ok((await p.locator('.cm-line').nth(1).innerText()).includes('**'), 'symbols come back on the line you edit');
  await p.screenshot({ path: `${OUT}/s3-live.png` });
  await p.click('[data-act=live]');

  // suggestions in CodeMirror
  await p.click('.cm-content'); await p.keyboard.press('Control+End'); await p.keyboard.type('\nsee [[Supp');
  await p.waitForSelector('.suggest button');
  await p.keyboard.press('Enter');
  ok((await p.locator('.cm-line').allInnerTexts()).join('|').includes('[[Supplier call notes]]'), 'suggestions work in CodeMirror');

  // timeline
  await p.click('[data-act=nav][data-id=timeline]'); await p.waitForSelector('.tl-row');
  ok(await p.locator('.tl-row').count() >= 8, 'timeline has one row per task');
  await p.screenshot({ path: `${OUT}/s3-timeline.png` });
  await p.click('[data-zoom="10"]'); await p.waitForTimeout(100);
  ok(await p.locator('.tl-row').count() >= 8, 'timeline zoom works');
  await p.click('[data-goto=month]'); await p.waitForSelector('.cal-grid');

  // export
  await p.click('[data-act=settings]'); await p.waitForSelector('.dlg');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-a=export]')]);
  const file = `${OUT}/export.zip`; await dl.saveAs(file);
  ok(fs.statSync(file).size > 500, 'export downloads a zip file');

  // import into a fresh browser profile
  const p2 = await (await b.newContext()).newPage();
  await p2.goto('http://localhost:8765/'); await p2.waitForSelector('.card');
  await p2.click('[data-act=settings]'); await p2.waitForSelector('.dlg');
  await p2.click('[data-a=samples]'); await p2.click('[data-yes]'); await p2.waitForTimeout(300);
  await p2.click('.dlg-head [data-close]');
  ok(await p2.locator('.card').count() === 0, 'clear sample data empties the list');
  await p2.click('[data-act=settings]'); await p2.waitForSelector('.dlg');
  const [chooser] = await Promise.all([p2.waitForEvent('filechooser'), p2.click('[data-a=import]')]);
  await chooser.setFiles(file); await p2.waitForTimeout(800);
  ok(await p2.locator('.card').count() >= 7, 'import brings the notes back');
  ok(await p2.locator('.lp-folders .folder-item').count() >= 3, 'imported folders appear');

  ok(errors.length === 0, 'no page errors ' + errors.join(' | '));
  await b.close();
  process.exit(failed ? 1 : 0);
})();
