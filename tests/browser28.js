// browser28.js - while searching, each card shows the line with the word, highlighted.
const { chromium } = require('playwright');
let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1400, height: 900 } })).newPage();
  const errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.goto('http://localhost:8765/'); await p.waitForSelector('.card');
  await p.evaluate(() => import('/js/data/notes.js').then((m) => m.createNote({ title: 'Needle note', body: 'intro line\nsomewhere deep inside is the zebrafish word here' })));
  await p.fill('[data-search]', 'zebrafish'); await p.waitForTimeout(300);
  ok((await p.locator('.card-snip mark').first().textContent()) === 'zebrafish', 'the searched word is highlighted');
  ok((await p.locator('.card-snip').first().textContent()).includes('somewhere deep'), 'the card shows the matching line');
  await p.fill('[data-search]', ''); await p.waitForTimeout(300);
  ok(await p.locator('.card-snip mark').count() === 0, 'no highlight when not searching');
  ok(errors.length === 0, 'no page errors ' + errors.join(';'));
  await b.close(); process.exit(failed ? 1 : 0);
})();
