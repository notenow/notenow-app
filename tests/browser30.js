// browser30.js - the top bar says how many tasks are due today or overdue; tapping it opens Tasks.
const { chromium, devices } = require('playwright');
let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
(async () => {
  const b = await chromium.launch();
  for (const [name, ctx] of [['PC', { viewport: { width: 1400, height: 900 } }], ['phone', devices['Pixel 5']]]) {
    const p = await (await b.newContext(ctx)).newPage();
    const errors = []; p.on('pageerror', (e) => errors.push(e.message));
    await p.goto('http://localhost:8765/'); await p.waitForSelector('.card');
    await p.evaluate(() => Promise.all([import('/js/data/notes.js'), import('/js/util/dates.js')]).then(([m, d]) => { const t = d.today(); m.createNote({ title: 'Due test', body: `- [ ] A @${t}\n- [ ] B @${d.addDays(t, -3)}\n- [ ] C @${d.addDays(t, 5)}\n- [x] D @${t}` }); }));
    await p.waitForTimeout(400);
    const txt = (await p.locator('[data-due]').textContent()).trim();
    ok(/due today/.test(txt) && /overdue/.test(txt), `${name}: top bar says "${txt}"`);
    await p.locator('[data-due]').click(); await p.waitForTimeout(300);
    ok(await p.locator('.tv').count() === 1, `${name}: tapping it opens Tasks`);
    ok(errors.length === 0, `${name}: no page errors ` + errors.join(';'));
  }
  await b.close(); process.exit(failed ? 1 : 0);
})();
