// browser23.js - phone: the "Write a new note…" bar makes a note with the typed title.
const { chromium, devices } = require('playwright');
let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ ...devices['Pixel 5'] })).newPage();
  const errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.goto('http://localhost:8765/?editor=textarea'); await p.waitForSelector('.card');
  await p.tap('[data-compose]'); await p.keyboard.type('My fresh idea'); await p.keyboard.press('Enter');
  await p.waitForSelector('.note-title'); await p.waitForTimeout(500);
  ok((await p.inputValue('.note-title')) === 'My fresh idea', 'Enter makes a note with the typed title');
  ok(await p.evaluate(() => document.activeElement && document.activeElement.classList.contains('editor-textarea')), 'the cursor is in the writing area');
  await p.tap('[data-act=back]'); await p.waitForSelector('.card');
  ok(await p.inputValue('[data-compose]') === '', 'the box is empty again');
  await p.tap('[data-compose]'); await p.keyboard.type('Second'); await p.tap('[data-new]');
  await p.waitForSelector('.note-title'); await p.waitForTimeout(300);
  ok((await p.inputValue('.note-title')) === 'Second', 'the + button also uses the typed title');
  await p.tap('[data-act=back]'); await p.waitForSelector('.card');
  await p.tap('[data-new]'); await p.waitForSelector('.note-title'); await p.waitForTimeout(300);
  ok(/^Untitled/.test(await p.inputValue('.note-title')), 'empty box: + makes an "Untitled" note');
  ok(errors.length === 0, 'no page errors ' + errors.join(';'));
  await b.close(); process.exit(failed ? 1 : 0);
})();
