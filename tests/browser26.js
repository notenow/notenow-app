// browser26.js - hover or hold on a calendar bar shows its full text above it.
const { chromium, devices } = require('playwright');
let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
(async () => {
  const b = await chromium.launch();
  const errors = [];
  // PC: hover
  let p = await (await b.newContext({ viewport: { width: 1400, height: 900 } })).newPage(); p.on('pageerror', (e) => errors.push(e.message));
  await p.goto('http://localhost:8765/'); await p.waitForSelector('.card');
  await p.evaluate(() => import('/js/state.js').then((m) => m.setState({ view: 'calendar' }))); await p.waitForSelector('.cal-grid .bar');
  const bar = p.locator('.cal-grid .bar').first(); const text = (await bar.textContent()).trim();
  await bar.hover(); await p.waitForTimeout(150);
  ok((await p.locator('.bar-tip').textContent()) === text, 'hover shows the full text');
  await p.mouse.move(5, 5); await p.waitForTimeout(150);
  ok(await p.locator('.bar-tip').count() === 0, 'moving away hides it');
  // phone: hold
  p = await (await b.newContext({ ...devices['Pixel 5'] })).newPage(); p.on('pageerror', (e) => errors.push(e.message));
  await p.goto('http://localhost:8765/'); await p.waitForSelector('.card');
  await p.evaluate(() => import('/js/state.js').then((m) => m.setState({ view: 'calendar' }))); await p.waitForSelector('.cal-grid .bar');
  const box = await p.locator('.cal-grid .bar').first().boundingBox();
  const cdp = await p.context().newCDPSession(p);
  const pt = [{ x: box.x + 10, y: box.y + box.height / 2 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt });
  await p.waitForTimeout(700);
  ok(await p.locator('.bar-tip').count() === 1, 'holding shows the full text');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await p.waitForTimeout(200);
  ok(errors.length === 0, 'no page errors ' + errors.join(';'));
  await b.close(); process.exit(failed ? 1 : 0);
})();
