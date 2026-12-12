// browser14.js - the note list can be hidden on tablet (portrait) and PC.
const { chromium } = require('playwright');
let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 800, height: 1100 }, hasTouch: true })).newPage();
  const errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.goto('http://localhost:8765/?editor=textarea'); await p.waitForSelector('.card');
  const w = (s) => p.evaluate((x) => Math.round(document.querySelector(x).getBoundingClientRect().width), s);
  const listW = await w('#list'), mainW = await w('#main');
  ok(listW > 200 && mainW + listW >= 780, `tablet portrait shows the list (${listW}px) next to the note (${mainW}px)`);
  await p.tap('#list [data-act=toggle-list]'); await p.waitForTimeout(300);
  ok(await p.locator('#list').isHidden() && (await w('#main')) >= 780, 'the list collapses and the note gets the full width');
  await p.reload(); await p.waitForSelector('#main .toolbar');
  ok(await p.locator('#list').isHidden(), 'it stays collapsed after a reload');
  await p.tap('#main [data-act=toggle-list]'); await p.waitForTimeout(300);
  ok(await p.locator('#list').isVisible(), 'the editor button brings the list back');
  await p.tap('#list [data-act=toggle-list]'); await p.waitForTimeout(200);
  await p.evaluate(() => document.querySelector('[data-act=drawer-left]:not([hidden])').click());   // open the menu drawer
  await p.waitForTimeout(300);
  await p.click('[data-act=folder] >> nth=0'); await p.waitForTimeout(300);
  ok(await p.locator('#list').isVisible(), 'choosing a folder shows the list again');
  await p.setViewportSize({ width: 390, height: 780 }); await p.waitForTimeout(300);
  ok((await p.locator('.not-phone:visible').count()) === 0, 'the buttons are not shown on a phone');
  await p.setViewportSize({ width: 1400, height: 800 }); await p.waitForTimeout(300);
  await p.click('#list [data-act=toggle-list]'); await p.waitForTimeout(300);
  ok(await p.locator('#list').isHidden() && (await w('#main')) > 700, 'works on a PC screen too');
  ok(errors.length === 0, 'no page errors ' + errors.join('|'));
  await b.close(); process.exit(failed ? 1 : 0);
})();
