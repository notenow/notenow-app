// browser24.js - the list title opens a drop-down: pick a folder, or search.
const { chromium, devices } = require('playwright');
let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ ...devices['Pixel 5'] })).newPage();
  const errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.goto('http://localhost:8765/?editor=textarea'); await p.waitForSelector('.card');
  const total = await p.locator('.card').count();
  await p.tap('[data-act=pick-folder]'); await p.waitForSelector('.folder-dd');
  const rows = await p.locator('.dd-row').allInnerTexts();
  ok(rows.some((t) => /All notes/.test(t)) && rows.some((t) => /Ads/.test(t)), `drop-down lists All notes and folders (${rows.length} rows)`);
  await p.fill('.folder-dd [data-q]', 'ads');
  ok((await p.locator('.dd-row').count()) >= 2, 'typing filters the folder list and offers a search');
  await p.keyboard.press('Control+A'); await p.keyboard.type('');
  await p.fill('.folder-dd [data-q]', '');
  await p.locator('.dd-row', { hasText: 'Ads' }).first().tap(); await p.waitForTimeout(300);
  ok(await p.locator('.folder-dd').count() === 0, 'choosing closes the drop-down');
  ok((await p.locator('.card').count()) < total && (await p.textContent('[data-title]')).includes('Ads'), 'the list shows only that folder and the title says so');
  await p.tap('[data-act=pick-folder]'); await p.fill('.folder-dd [data-q]', 'zine'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  ok((await p.textContent('[data-title]')).includes('Search') && (await p.locator('.card').count()) >= 1, 'Enter searches the notes');
  ok(errors.length === 0, 'no page errors ' + errors.join(';'));
  await b.close(); process.exit(failed ? 1 : 0);
})();
