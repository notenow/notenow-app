// browser5.js - offline check: after one visit, the app must open with the network switched off.
const { chromium } = require('playwright');
let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1200, height: 800 } });
  const p = await ctx.newPage();
  await p.goto('http://localhost:8765/'); await p.waitForSelector('.card'); await p.waitForSelector('.cm-content');
  await p.evaluate(() => navigator.serviceWorker.ready);
  await p.waitForTimeout(1500);                       // let the service worker keep its copies
  await p.reload(); await p.waitForSelector('.card'); await p.waitForTimeout(1500);
  await ctx.setOffline(true);
  await p.reload(); await p.waitForSelector('.card', { timeout: 8000 });
  ok(await p.locator('.card').count() >= 6, 'offline: app opens and shows saved notes');
  await p.waitForSelector('.cm-content', { timeout: 8000 });
  ok(true, 'offline: editor loads');
  await p.click('[data-new]'); await p.fill('.note-title', 'Written offline'); await p.waitForTimeout(700);
  ok(await p.locator('.card-title', { hasText: 'Written offline' }).count() === 1, 'offline: can write a note');
  const manifest = await p.evaluate(() => fetch('manifest.webmanifest').then((r) => r.json()));
  ok(manifest.icons.length >= 3 && manifest.display === 'standalone', 'manifest is installable');
  await b.close();
  process.exit(failed ? 1 : 0);
})();
