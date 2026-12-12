// browser11.js - Dashboard: your own embed, loads only when opened, stays loaded, Pause/Play.
const { chromium } = require('playwright');
let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1300, height: 800 } });
  let hits = 0;
  await ctx.route('https://dash.example.com/**', (r) => { hits++; r.fulfill({ contentType: 'text/html', body: '<h1 id="x">my dashboard</h1>' }); });
  const p = await ctx.newPage();
  const errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.goto('http://localhost:8765/?editor=textarea'); await p.waitForSelector('.card');
  const nav = (id) => p.click(`[data-act=nav][data-id=${id}]`);
  await p.waitForTimeout(500);
  ok(hits === 0 && (await p.locator('#dash iframe').count()) === 0, 'nothing loads before you open the Dashboard');
  await nav('dashboard');
  ok(await p.locator('#dash').isVisible() && (await p.textContent('#dash')).includes('Add your dashboard'), 'empty Dashboard asks you to add one');
  await p.click('#dash .empty-main [data-d=edit]'); await p.waitForSelector('.dlg');
  await p.fill('[data-box]', 'http://nope'); await p.click('[data-save]');
  ok((await p.textContent('[data-msg]')).includes('does not look like'), 'a bad address is refused with a plain message');
  await p.fill('[data-box]', '<iframe width="600" src="https://dash.example.com/report?a=1&amp;b=2" frameborder="0"></iframe>'); await p.click('[data-save]');
  await p.waitForSelector('#dash iframe');
  await p.waitForTimeout(400);
  ok(hits === 1, 'it loads once you have added it');
  ok(await p.frameLocator('#dash iframe').locator('#x').isVisible(), 'the page shows inside NoteNow');
  await p.evaluate(() => { document.querySelector('#dash iframe').dataset.mark = 'same'; });
  await nav('calendar'); await p.waitForSelector('.cal-grid');
  ok(await p.locator('#dash').isHidden(), 'other screens hide it');
  await nav('dashboard');
  ok((await p.evaluate(() => document.querySelector('#dash iframe').dataset.mark)) === 'same' && hits === 1, 'coming back finds it still loaded, no reload');
  await p.click('[data-d=pause]');
  ok((await p.locator('#dash iframe').count()) === 0 && (await p.textContent('#dash')).includes('Paused'), 'Pause removes it');
  await nav('calendar'); await nav('dashboard');
  ok((await p.locator('#dash iframe').count()) === 0, 'still paused when you come back');
  await p.click('[data-d=play]'); await p.waitForSelector('#dash iframe'); await p.waitForTimeout(300);
  ok(hits === 2, 'Play loads it again');
  await p.reload(); await p.waitForSelector('.card'); await p.waitForTimeout(500);
  ok(hits === 2, 'after a restart it does not load until you open it');
  await nav('dashboard'); await p.waitForSelector('#dash iframe');
  ok(true, 'address was remembered');
  await p.click('[data-d=edit] >> nth=0'); await p.waitForSelector('.dlg'); await p.fill('[data-box]', ''); await p.click('[data-save]');
  ok((await p.locator('#dash iframe').count()) === 0 && (await p.textContent('#dash')).includes('Add your dashboard'), 'saving empty removes it');
  // tablet / phone sizes: it still fills the screen
  for (const [w, h] of [[900, 700], [390, 760]]) {
    await p.setViewportSize({ width: w, height: h });
    await p.click('#dash .empty-main [data-d=edit]'); await p.waitForSelector('.dlg'); await p.fill('[data-box]', 'https://dash.example.com/r'); await p.click('[data-save]'); await p.waitForSelector('#dash iframe');
    const box = await p.locator('#dash iframe').boundingBox();
    ok(box.width > w * 0.9 && box.height > h * 0.6, `fills the screen at ${w}px wide (${Math.round(box.width)}x${Math.round(box.height)})`);
    await p.click('[data-d=edit] >> nth=0'); await p.waitForSelector('.dlg'); await p.fill('[data-box]', ''); await p.click('[data-save]');
  }
  ok(errors.length === 0, 'no page errors ' + errors.join('|'));
  await b.close(); process.exit(failed ? 1 : 0);
})();
