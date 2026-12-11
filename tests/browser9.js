// browser9.js - top bar: build number, refresh button, gear with screen size.
const { chromium } = require('playwright');
let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1400, height: 860 } })).newPage();
  const errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.goto('http://localhost:8765/?editor=textarea'); await p.waitForSelector('.card');
  const sw = await (await p.request.get('http://localhost:8765/sw.js')).text();
  const ver = /const VERSION = '([0-9a-f]+)'/.exec(sw)[1];
  ok((await p.textContent('.tb-build')).trim() === 'build ' + ver.slice(0, 7), 'build number shown and matches the app version');
  const h = () => p.evaluate(() => Math.round(document.getElementById('shell').getBoundingClientRect().height));
  ok(Math.abs((await h()) - 860) <= 1, 'app fills the screen at 100%');
  await p.click('[data-gear]'); ok(await p.locator('.tb-pop').isVisible(), 'gear opens the display box');
  for (let i = 0; i < 5; i++) await p.click('[data-plus]');
  ok((await p.textContent('[data-val]')) === '125%', 'plus raises the screen size to 125%');
  const lw = await p.evaluate(() => Math.round(document.getElementById('left').getBoundingClientRect().width));
  ok(lw > 260 && lw < 290, 'the app really is bigger (left panel ' + lw + 'px)');
  ok(Math.abs((await h()) - 860) <= 2, 'still fills the screen at 125%');
  await p.keyboard.press('Escape'); ok(await p.locator('.tb-pop').isHidden(), 'Escape closes the box');
  await p.reload(); await p.waitForSelector('.card');
  ok((await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--ui-zoom').trim())) === '1.25', 'size is remembered after reload');
  // dragging a column line still works while zoomed
  const r = await p.locator('.resizer.edge-right >> nth=0').boundingBox();
  const before = await p.evaluate(() => document.getElementById('left').getBoundingClientRect().width);
  await p.mouse.move(r.x + r.width / 2, r.y + 300); await p.mouse.down(); await p.mouse.move(r.x + r.width / 2 + 50, r.y + 300, { steps: 5 }); await p.mouse.up();
  const after = await p.evaluate(() => document.getElementById('left').getBoundingClientRect().width);
  ok(Math.abs(after - before - 50) <= 3, 'column drag follows the mouse while zoomed (' + Math.round(after - before) + 'px)');
  await p.click('[data-gear]'); await p.click('[data-reset]'); ok((await p.textContent('[data-val]')) === '100%', 'Reset goes back to 100%');
  await p.keyboard.press('Escape');
  await p.evaluate(() => window.__x = 1);
  await Promise.all([p.waitForNavigation(), p.click('[data-refresh]')]);
  await p.waitForSelector('.card');
  ok((await p.evaluate(() => window.__x)) === undefined, 'refresh button reloads the page');
  ok(errors.length === 0, 'no page errors ' + errors.join('|'));
  await b.close(); process.exit(failed ? 1 : 0);
})();
