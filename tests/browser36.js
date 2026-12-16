// browser36.js - a checkbox whose text sits on the next line: preview shows them together; Tidy up fixes the note text.
const { chromium, devices } = require('playwright');
let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ ...devices['Galaxy Tab S4 landscape'] || { viewport: { width: 1100, height: 800 } } })).newPage();
  const errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.goto('http://localhost:8765/?editor=textarea'); await p.waitForSelector('.card');
  const id = await p.evaluate(() => import('/js/data/notes.js').then((m) => m.createNote({ title: 'Perks', body: '## Perks\n- [x]\n\nExclusive Member Discounts : Enjoy **ALL YEAR LONG**\n\n- [x]\n\nEarly Access on Deals\n' }).id));
  await p.evaluate((id) => import('/js/state.js').then((m) => m.setState({ selectedId: id, preview: true })), id); await p.waitForSelector('.note-content .task');
  const rows = await p.locator('.note-content .task').evaluateAll((els) => els.map((e) => e.textContent.trim()));
  ok(rows.length === 2 && rows[0].startsWith('Exclusive Member') && rows[1].startsWith('Early Access'), 'preview: each checkbox shows its text beside it');
  ok(await p.locator('.note-content p').count() === 0, 'no leftover paragraphs below the boxes');
  await p.evaluate(() => import('/js/state.js').then((m) => m.setState({ preview: false }))); await p.waitForTimeout(300);
  await p.waitForSelector('[data-act=tidy]');
  await p.click('[data-act=tidy]'); await p.waitForTimeout(400);
  const body = await p.evaluate((id) => import('/js/data/notes.js').then((m) => m.getNote(id).body), id);
  ok(body === '## Perks\n- [x] Exclusive Member Discounts : Enjoy **ALL YEAR LONG**\n\n- [x] Early Access on Deals\n', 'Tidy up joins the text onto the boxes in the note');
  ok((await p.inputValue('.editor-textarea')).includes('- [x] Early Access on Deals'), 'the editor shows the fixed text');
  ok(await p.locator('[data-act=tidy]').count() === 0, 'the Tidy up button goes away');
  ok(errors.length === 0, 'no page errors ' + errors.join(';'));
  await b.close(); process.exit(failed ? 1 : 0);
})();
