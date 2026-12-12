// browser10.js - signing in to Google while the calendar / timeline is open must not freeze the page.
const { chromium } = require('playwright');
const { install } = require('./fake-google.js');
let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
(async () => {
  const b = await chromium.launch();
  for (const view of ['calendar', 'timeline']) {
    const ctx = await b.newContext({ viewport: { width: 1000, height: 800 } });   // tablet-ish
    await install(ctx);
    const p = await ctx.newPage();
    const errors = []; p.on('pageerror', (e) => errors.push(e.message));
    await p.goto('http://localhost:8765/?editor=textarea'); await p.waitForSelector('.card');
    await p.evaluate(() => { document.querySelector('[data-act=sync], [data-act=settings]'); });
    await p.evaluate((v) => document.querySelector(`[data-act=nav][data-id=${v}]`)?.click(), view);
    await p.waitForTimeout(500);
    await p.evaluate(() => { window.__n = 0; new MutationObserver((r) => { window.__n += r.length; }).observe(document.getElementById('main'), { childList: true, subtree: true }); });
    // open the settings box (from the menu button on a tablet) and sign in
    await p.locator('[data-act=drawer-left]:visible').first().click();
    await p.waitForTimeout(300);
    await p.click('[data-act=settings]'); await p.waitForSelector('.dlg');
    await p.click('[data-a=signin]');
    const sawOverlay = await p.waitForSelector('.busy:not([hidden])', { timeout: 3000 }).then(() => true, () => false);
    await p.waitForTimeout(3000);
    const alive = await Promise.race([p.evaluate(() => 'ok'), new Promise((r) => setTimeout(() => r('frozen'), 3000))]);
    const n = await p.evaluate(() => window.__n);
    ok(sawOverlay, `${view}: a please-wait cover shows while signing in`);
    ok(await p.locator('.busy').isHidden(), `${view}: the cover goes away when done`);
    ok(alive === 'ok', `${view}: page still answers after sign-in`);
    ok(n < 600, `${view}: not redrawing endlessly after sign-in (${n} changes)`);
    ok(errors.length === 0, `${view}: no page errors ${errors.join('|')}`);
    // pressing Sync afterwards also shows the cover (even if the sync is quick)
    await p.waitForTimeout(1200);
    await p.evaluate(() => document.querySelector('[data-act=sync]').click());
    const again = await p.waitForSelector('.busy:not([hidden])', { timeout: 3000 }).then(() => true, () => false);
    ok(again, `${view}: pressing Sync shows the cover`);
    await ctx.close();
  }
  await b.close(); process.exit(failed ? 1 : 0);
})();
