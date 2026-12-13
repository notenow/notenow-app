// browser16.js - the backup reminder: shows after a week, goes away after a backup or "later".
const { chromium } = require('playwright');
let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1200, height: 800 }, acceptDownloads: true });
  const p = await ctx.newPage();
  const errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.goto('http://localhost:8765/?editor=textarea'); await p.waitForSelector('.card');
  ok(await p.locator('[data-backup]').isHidden(), 'no reminder on the first day');
  await p.evaluate(() => { const k = 'notenow.settings'; const s = JSON.parse(localStorage.getItem(k) || '{}'); s.firstSeen = Date.now() - 9 * 86400000; localStorage.setItem(k, JSON.stringify(s)); });
  await p.reload(); await p.waitForSelector('.card');
  ok(await p.locator('[data-backup]').isVisible(), 'reminder shows after 9 days without a backup');
  ok((await p.locator('[data-backup] [data-text]').innerText()).includes('No backup yet'), 'it says no backup yet');
  await p.click('[data-backup] [data-later]');
  ok(await p.locator('[data-backup]').isHidden(), '"later" hides it');
  await p.evaluate(() => { const k = 'notenow.settings'; const s = JSON.parse(localStorage.getItem(k)); s.backupSnooze = 0; localStorage.setItem(k, JSON.stringify(s)); });
  await p.reload(); await p.waitForSelector('.card');
  const dl = p.waitForEvent('download');
  await p.click('[data-backup] [data-go]');
  await dl;
  await p.waitForTimeout(300);
  ok(await p.locator('[data-backup]').isHidden(), 'backing up hides it');
  ok(errors.length === 0, 'no page errors ' + errors.join(';'));
  await b.close(); process.exit(failed ? 1 : 0);
})();
