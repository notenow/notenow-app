// browser22.js - pick several notes and put them into a new group, then into an existing one.
const { chromium } = require('playwright');
let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1200, height: 800 } })).newPage();
  const errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.goto('http://localhost:8765/?editor=textarea'); await p.waitForSelector('.card');
  const folderOf = (i) => p.evaluate(async (k) => { const m = await import('/js/data/notes.js'); return m.listNotes().sort((a, c) => c.updated - a.updated)[k].folder; }, i);
  await p.locator('.card').nth(0).click({ button: 'right' });
  await p.locator('.card').nth(1).click();
  ok(await p.locator('.card.picked').count() === 2, 'two notes picked');
  await p.click('[data-selgroup]');
  const items = await p.locator('.attach-menu .pop-item').allInnerTexts();
  ok(items[0].includes('New group') && items.some((t) => /Take out/.test(t)), `menu offers New group and Take out (${items.length} items)`);
  await p.click('.attach-menu .pop-item >> nth=0');
  await p.waitForSelector('.dlg input'); await p.fill('.dlg input', 'My bundle'); await p.click('.dlg [data-yes]');
  await p.waitForTimeout(300);
  const grouped = await p.evaluate(async () => (await import('/js/data/notes.js')).listNotes().filter((n) => n.folder === 'My bundle').length);
  ok(grouped === 2, 'both notes are now in the group "My bundle"');
  ok(await p.locator('.selecting').count() === 0, 'pick mode ended');
  ok((await p.locator('.left-panel, #left').innerText()).includes('My bundle'), 'the group shows in the left menu');
  // an existing group
  await p.locator('.card').last().click({ button: 'right' });
  await p.click('[data-selgroup]');
  await p.locator('.attach-menu .pop-item', { hasText: 'My bundle' }).click(); await p.waitForTimeout(300);
  const g3 = await p.evaluate(async () => (await import('/js/data/notes.js')).listNotes().filter((n) => n.folder === 'My bundle').length);
  ok(g3 === 3, 'a third note joined the existing group');
  ok(errors.length === 0, 'no page errors ' + errors.join(';'));
  await b.close(); process.exit(failed ? 1 : 0);
})();
