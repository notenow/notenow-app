// browser11.js - Pages in the left menu: your own embedded pages, rename, load only when opened, stay loaded, Pause/Play, limit.
const { chromium } = require('playwright');
let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1300, height: 800 } });
  const hits = {};
  await ctx.route('https://*.example.com/**', (r) => { const h = new URL(r.request().url()).hostname; hits[h] = (hits[h] || 0) + 1; r.fulfill({ contentType: 'text/html', body: `<h1 id="x">${h}</h1>` }); });
  const total = () => Object.values(hits).reduce((a, n) => a + n, 0);
  const p = await ctx.newPage();
  const errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.goto('http://localhost:8765/?editor=textarea'); await p.waitForSelector('.card');
  const names = () => p.locator('[data-pages] [data-act=page] .np').allTextContents();
  const add = async (name, url) => { await p.click('[data-act=add-page]'); await p.waitForSelector('.dlg'); await p.fill('[data-name]', name); await p.fill('[data-box]', url); await p.click('[data-save]'); await p.waitForTimeout(300); };
  const frames = () => p.locator('#dash iframe').count();
  await p.waitForTimeout(300);
  ok(total() === 0 && (await p.textContent('.lp-pages')).includes('Pages'), 'a Pages section sits in the left menu, nothing loaded');
  // it sits between the main menu and Folders
  const ys = await p.evaluate(() => ['.lp-nav', '.lp-pages', '[data-folders]'].map((s) => document.querySelector(s).getBoundingClientRect().top));
  ok(ys[0] < ys[1] && ys[1] < ys[2], 'placed under Daily note and above Folders');
  await p.click('[data-act=add-page]'); await p.waitForSelector('.dlg');
  await p.fill('[data-box]', 'http://nope'); await p.click('[data-save]');
  ok((await p.textContent('[data-msg]')).includes('does not look like'), 'a bad address is refused with a plain message');
  await p.fill('[data-name]', 'Sales'); await p.fill('[data-box]', '<iframe width="600" src="https://a.example.com/r?x=1&amp;y=2"></iframe>'); await p.click('[data-save]');
  await p.waitForSelector('#dash iframe'); await p.waitForTimeout(300);
  ok((await names()).join() === 'Sales' && hits['a.example.com'] === 1 && await p.locator('#dash').isVisible(), 'page appears in the menu with your name and loads when opened');
  ok(await p.frameLocator('#dash iframe').locator('#x').isVisible(), 'the page shows inside NoteNow');
  ok((await p.textContent('#dash h1')) === 'Sales', 'its name is the screen title');
  await add('Stats', 'https://b.example.com/r');
  ok((await names()).join() === 'Sales,Stats' && hits['b.example.com'] === 1, 'second page added and loaded');
  await p.evaluate(() => { document.querySelector('.dash-pane:not([hidden]) iframe').dataset.mark = 'same'; });
  await p.click('[data-act=page]:has-text("Sales")');
  ok(hits['a.example.com'] === 1 && (await p.evaluate(() => document.querySelectorAll('.dash-pane:not([hidden])').length)) === 1, 'switching pages does not reload');
  await p.click('[data-act=page]:has-text("Stats")');
  ok((await p.evaluate(() => document.querySelector('.dash-pane:not([hidden]) iframe').dataset.mark)) === 'same', 'a loaded page is still there when you come back');
  await p.click('[data-act=nav][data-id=calendar]'); await p.waitForSelector('.cal-grid'); await p.click('[data-act=page]:has-text("Stats")');
  ok(total() === 2, 'other screens do not make it reload');
  // rename
  await p.click('[data-d=edit]'); await p.waitForSelector('.dlg'); await p.fill('[data-name]', 'Numbers'); await p.click('[data-save]');
  ok((await names()).join() === 'Sales,Numbers' && (await p.textContent('#dash h1')) === 'Numbers', 'a page can be renamed');
  await p.dblclick('[data-act=page]:has-text("Sales")'); await p.waitForSelector('.dlg'); await p.fill('[data-name]', 'Money'); await p.click('[data-save]');
  ok((await names()).join() === 'Money,Numbers', 'double-clicking a page in the menu renames it too');
  await p.dblclick('[data-act=page]:has-text("Numbers")'); await p.waitForSelector('.dlg'); await p.click('[data-left]'); await p.click('[data-cancel]');
  ok((await names()).join() === 'Numbers,Money', 'a page can be moved up');
  // pause / play
  await p.click('[data-act=page]:has-text("Numbers")'); await p.click('[data-d=pause]');
  ok((await frames()) === 1 && (await p.textContent('#dash')).includes('Paused'), 'Pause removes only this page');
  await p.click('[data-act=page]:has-text("Money")'); await p.click('[data-act=page]:has-text("Numbers")');
  ok((await p.textContent('#dash .dash-pane:not([hidden])')).includes('Paused'), 'still paused when you come back');
  const before = total(); await p.click('#dash [data-d=play] >> nth=0'); await p.waitForTimeout(300);
  ok(total() === before + 1, 'Launch loads it again');
  await add('C', 'https://c.example.com/r'); await add('D', 'https://d.example.com/r');
  ok((await frames()) === 3, 'at most 3 pages stay loaded (' + (await frames()) + ')');
  // restart
  await p.reload(); await p.waitForSelector('.card'); await p.waitForTimeout(500);
  const h0 = total();
  ok((await names()).length === 4 && h0 === total(), 'pages are remembered; nothing loads at start');
  await p.click('[data-act=page] >> nth=0'); await p.waitForSelector('#dash iframe'); await p.waitForTimeout(300);
  ok(total() === h0 + 1, 'only the page you open loads');
  // remove
  await p.click('[data-d=edit]'); await p.waitForSelector('.dlg'); await p.click('[data-remove]'); await p.waitForSelector('.dlg >> text=Please confirm'); await p.click('[data-yes]'); await p.waitForTimeout(300);
  ok((await names()).length === 3, 'a page can be removed');
  // collapsed menu and small screens
  await p.click('[data-act=collapse-left]'); await p.waitForTimeout(200);
  ok((await p.locator('.rail [data-act=page]').count()) === 3, 'collapsed menu shows each page as a letter button');
  await p.click('[data-act=expand-left]');
  for (const [w, h] of [[900, 700], [390, 760]]) {
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(200);
    const box = await p.locator('#dash .dash-pane:not([hidden]) iframe').boundingBox();
    ok(box && box.width > w * 0.9 && box.height > h * 0.5, `fills the screen at ${w}px wide`);
  }
  ok(errors.length === 0, 'no page errors ' + errors.join('|'));
  await b.close(); process.exit(failed ? 1 : 0);
})();
