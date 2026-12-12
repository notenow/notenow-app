// browser13.js - the Pages list is shared between devices through Drive (checked against the pretend Google).
const { chromium } = require('playwright');
const { install } = require('./fake-google.js');
let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1300, height: 800 } });
  const g = await install(ctx);
  await ctx.route('https://*.example.com/**', (r) => r.fulfill({ contentType: 'text/html', body: '<p>page</p>' }));
  const p = await ctx.newPage();
  const errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.goto('http://localhost:8765/?editor=textarea'); await p.waitForSelector('.card');
  const names = () => p.locator('[data-pages] [data-act=page] .np').allTextContents();
  const pagesFile = () => [...g.drive.files.values()].find((f) => f.name === '_pages.json');
  await p.click('[data-act=settings]'); await p.waitForSelector('.dlg'); await p.click('[data-a=signin]'); await p.waitForTimeout(2500);
  ok(!pagesFile(), 'no pages file while you have no pages');
  await p.click('[data-act=add-page]'); await p.waitForSelector('.dlg'); await p.fill('[data-name]', 'Sales'); await p.fill('[data-box]', 'https://a.example.com/r'); await p.click('[data-save]');
  await p.waitForTimeout(4500);
  const f = pagesFile();
  ok(f && JSON.parse(f.content).pages.length === 1 && JSON.parse(f.content).pages[0].name === 'Sales', 'adding a page uploads the list to Drive');
  ok(![...g.drive.files.values()].some((x) => x.name !== '_pages.json' && /_pages/.test(x.name)) && (await p.locator('.card-title:text("_pages")').count()) === 0, 'the pages file is not treated as a note');
  // another device changed the list (newer): it arrives here; unsafe addresses are dropped
  f.content = JSON.stringify({ version: 1, updated: Date.now() + 60000, pages: [{ id: 'x1', name: 'From tablet', url: 'https://r.example.com/a' }, { id: 'x2', name: 'Bad', url: 'javascript:alert(1)' }] });
  f.modifiedTime = new Date(Date.now() + 1000).toISOString();
  await p.click('[data-act=sync]'); await p.waitForTimeout(2500);
  ok((await names()).join() === 'From tablet', 'a newer list from another device arrives here (unsafe address dropped)');
  // a local change newer than Drive is sent up
  await p.click('[data-act=page]'); await p.waitForTimeout(300);
  await p.click('[data-d=edit]'); await p.waitForSelector('.dlg'); await p.fill('[data-name]', 'Renamed here'); await p.click('[data-save]');
  await p.waitForTimeout(4500);
  ok(JSON.parse(pagesFile().content).pages[0].name === 'Renamed here', 'a rename here is sent to Drive');
  ok(errors.length === 0, 'no page errors ' + errors.join('|'));
  await b.close(); process.exit(failed ? 1 : 0);
})();
