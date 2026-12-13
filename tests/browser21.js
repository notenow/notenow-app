// browser21.js - hold to pick several notes and delete them; swipe left on a note to delete it.
const { chromium, devices } = require('playwright');
let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['Pixel 5'] });
  const p = await ctx.newPage();
  const errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.goto('http://localhost:8765/?editor=textarea'); await p.waitForSelector('.card'); await p.waitForTimeout(600);
  const cdp = await ctx.newCDPSession(p);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  const centre = async (i) => { const bb = await p.locator('.card').nth(i).boundingBox(); return { x: bb.x + bb.width / 2, y: bb.y + bb.height / 2 }; };
  const count = () => p.locator('.card').count();
  const n0 = await count();

  // hold -> pick mode
  let c = await centre(0);
  await touch('touchStart', c.x, c.y); await p.waitForTimeout(800); await touch('touchEnd');
  await p.waitForTimeout(200);
  ok(await p.locator('.panel-list.selecting, #list.selecting').count() > 0, 'holding a note starts pick mode');
  ok(await p.locator('.card.picked').count() === 1, 'the held note is picked');
  ok(await p.locator('.panel-main').isHidden(), 'holding did not open the note');
  // tap two more
  await p.tap('.card >> nth=1'); await p.tap('.card >> nth=2'); await p.waitForTimeout(150);
  ok(await p.locator('.card.picked').count() === 3, 'tapping picks more notes');
  await p.tap('.card >> nth=1'); await p.waitForTimeout(100);
  ok(await p.locator('.card.picked').count() === 2, 'tapping again un-picks');
  // back gesture leaves pick mode
  await p.goBack(); await p.waitForTimeout(300);
  ok(await p.locator('.card.picked').count() === 0 && await p.locator('.selecting').count() === 0, 'Back leaves pick mode');
  // pick and delete
  c = await centre(0);
  await touch('touchStart', c.x, c.y); await p.waitForTimeout(800); await touch('touchEnd'); await p.waitForTimeout(200);
  await p.tap('.card >> nth=1'); await p.waitForTimeout(100);
  await p.tap('[data-seldelete]'); await p.waitForSelector('.dlg [data-yes]');
  await p.tap('.dlg [data-yes]'); await p.waitForTimeout(400);
  ok(await count() === n0 - 2, `two picked notes deleted (${n0} -> ${await count()})`);
  ok(await p.locator('.selecting').count() === 0, 'pick mode ends after deleting');
  // swipe left -> Delete button -> delete
  const n1 = await count();
  c = await centre(0);
  await touch('touchStart', c.x + 100, c.y);
  for (let i = 1; i <= 8; i++) { await touch('touchMove', c.x + 100 - i * 20, c.y); await p.waitForTimeout(16); }
  await touch('touchEnd'); await p.waitForTimeout(400);
  ok(await p.locator('[data-wrap].open').count() === 1, 'swiping left uncovers the Delete button');
  ok(await p.locator('.panel-main').isHidden(), 'the swipe did not open the note');
  await p.tap('[data-wrap].open [data-del]'); await p.waitForSelector('.dlg [data-yes]');
  await p.tap('.dlg [data-yes]'); await p.waitForTimeout(400);
  ok(await count() === n1 - 1, 'swipe + Delete removes the note');
  ok(errors.length === 0, 'no page errors ' + errors.join(';'));
  await b.close(); process.exit(failed ? 1 : 0);
})();
