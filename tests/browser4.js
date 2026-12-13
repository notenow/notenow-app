// browser4.js - Stage 4 checks: phone and tablet layouts, drawers, light theme.
const { chromium, devices } = require('playwright');
const OUT = process.env.SHOTS || '/tmp/claude-0/s/080213823241/scratchpad/shots';
require('fs').mkdirSync(OUT, { recursive: true });
let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const noOverflow = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

(async () => {
  const b = await chromium.launch();
  const errors = [];
  const watch = (p) => { p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/gsi|accounts.google|ERR_/.test(m.text())) errors.push(m.text()); }); };

  // ---- phone ----
  const phone = await (await b.newContext({ ...devices['Pixel 7'] })).newPage(); watch(phone);
  await phone.goto('http://localhost:8765/'); await phone.waitForSelector('.card');
  ok(await phone.locator('.panel-main').isHidden(), 'phone: starts on the note list');
  ok(await noOverflow(phone), 'phone: list fits the screen width');
  await phone.screenshot({ path: `${OUT}/s4-phone-list.png` });
  await phone.tap('[data-act=drawer-left]'); await phone.waitForTimeout(400);
  ok(await phone.locator('.panel-left').isVisible(), 'phone: menu opens the left drawer');
  await phone.screenshot({ path: `${OUT}/s4-phone-drawer.png` });
  await phone.tap('#scrim', { position: { x: 380, y: 400 } }); await phone.waitForTimeout(400);
  await phone.tap('.card >> nth=0'); await phone.waitForSelector('.cm-content');
  ok(await phone.locator('.panel-list').isHidden(), 'phone: tapping a note opens the full-screen editor');
  ok(await noOverflow(phone), 'phone: editor fits the screen width');
  const h = await phone.evaluate(() => Math.min(...[...document.querySelectorAll('.toolbar button')].filter((x) => x.offsetParent).map((x) => x.getBoundingClientRect().height)));
  ok(h >= 40, `phone: toolbar buttons at least 40px high (${h})`);
  await phone.screenshot({ path: `${OUT}/s4-phone-editor.png` });
  await phone.tap('[data-act=more]'); await phone.tap('[data-go=drawer-right]'); await phone.waitForTimeout(400);
  ok(await phone.locator('.panel-right').isVisible(), 'phone: right drawer opens');
  await phone.screenshot({ path: `${OUT}/s4-phone-right.png` });
  await phone.tap('[data-act=close-drawer]'); await phone.waitForTimeout(400);
  await phone.tap('[data-act=back]');
  ok(await phone.locator('.panel-main').isHidden(), 'phone: back returns to the list');
  await phone.tap('[data-act=drawer-left]'); await phone.waitForTimeout(300);
  await phone.tap('[data-act=nav][data-id=calendar]'); await phone.waitForSelector('.cal-grid'); await phone.waitForTimeout(600);
  ok(await noOverflow(phone), 'phone: calendar fits the screen width');
  await phone.screenshot({ path: `${OUT}/s4-phone-calendar.png` });
  await phone.tap('.wk:last-child .day >> nth=2'); await phone.waitForTimeout(400);
  ok(await phone.locator('.panel-right').isVisible(), 'phone: tapping a day opens the day drawer');
  await phone.screenshot({ path: `${OUT}/s4-phone-day.png` });

  // ---- tablet ----
  const tab = await (await b.newContext({ viewport: { width: 800, height: 1100 }, hasTouch: true })).newPage(); watch(tab);
  await tab.goto('http://localhost:8765/'); await tab.waitForSelector('.card');
  ok(await tab.locator('.panel-list').isVisible() && await tab.locator('.panel-main').isVisible(), 'tablet: list and editor side by side');
  ok(await noOverflow(tab), 'tablet: fits the screen width');
  await tab.screenshot({ path: `${OUT}/s4-tablet.png` });

  // ---- light theme on desktop ----
  const d = await (await b.newContext({ viewport: { width: 1400, height: 860 } })).newPage(); watch(d);
  await d.goto('http://localhost:8765/'); await d.waitForSelector('.card');
  await d.click('[data-act=settings]'); await d.waitForSelector('.dlg'); await d.click('button[data-theme=light]');
  await d.click('.dlg-head [data-close]'); await d.waitForTimeout(200);
  ok((await d.evaluate(() => getComputedStyle(document.body).backgroundColor)) !== 'rgb(14, 13, 12)', 'light theme changes the background');
  await d.screenshot({ path: `${OUT}/s4-light-notes.png` });
  await d.click('[data-act=nav][data-id=calendar]'); await d.waitForSelector('.cal-grid'); await d.waitForTimeout(300);
  await d.screenshot({ path: `${OUT}/s4-light-calendar.png` });
  await d.keyboard.press('Control+k'); await d.waitForTimeout(250);
  ok(await d.evaluate(() => document.activeElement && document.activeElement.hasAttribute('data-search')), 'Ctrl+K focuses search');
  ok(errors.length === 0, 'no page errors ' + errors.join(' | '));
  await b.close();
  process.exit(failed ? 1 : 0);
})();
