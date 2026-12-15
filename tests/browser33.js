// browser33.js - export a note (and several notes) to a Word file and a print page.
const { chromium, devices } = require('playwright');
let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1400, height: 900 }, acceptDownloads: true })).newPage();
  const errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.goto('http://localhost:8765/'); await p.waitForSelector('.card');
  const html = await p.evaluate(() => import('/js/data/export-doc.js').then((m) => m.buildDocHtml([
    { title: 'First & best', body: '# Head\n\nSome **bold** text #tag\n\n- [x] done @2026-12-20 09:00\n- [ ] open\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n![Pic](img:nope)' },
    { title: 'Second', body: 'Plain' }], { word: true })));
  ok(html.includes('First &amp; best') && html.includes('<strong>bold</strong>') && html.includes('<table'), 'title, bold text and table come through');
  ok(html.includes('☑ ') && html.includes('☐ ') && !html.includes('<input'), 'ticks become ☑ and ☐');
  ok(!html.includes('<button') && !html.includes('data-img'), 'no buttons or app-only parts left');
  ok(html.includes('xmlns:w=') && (html.match(/class="doc-title/g) || []).length === 2, 'Word header present and both notes included');
  // real download
  await p.locator('.card').first().click(); await p.click('[data-act=share]'); await p.waitForSelector('[data-a=word]');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-a=word]')]);
  ok(/\.doc$/.test(dl.suggestedFilename()), 'Word file downloads: ' + dl.suggestedFilename());
  // print page: make print a no-op and check the iframe got the document
  await p.evaluate(() => { window.__printed = 0; const o = HTMLIFrameElement.prototype.__lookupGetter__('contentWindow'); });
  const printed = await p.evaluate(async () => {
    let doc = '';
    const orig = Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype, 'contentWindow');
    Object.defineProperty(HTMLIFrameElement.prototype, 'contentWindow', { configurable: true, get() { const w = orig.get.call(this); if (w && !w.__patched) { w.__patched = true; w.print = () => { doc = w.document.body.innerText; }; } return w; } });
    await (await import('/js/data/export-doc.js')).exportPdf([{ title: 'Print me', body: 'hello world' }]);
    await new Promise((r) => setTimeout(r, 600));
    return doc;
  });
  ok(printed.includes('Print me') && printed.includes('hello world'), 'PDF route opens the print box with the note');
  // picking bar: icon buttons, export menu
  await p.evaluate(() => document.querySelectorAll('#dialogs [data-close]').forEach((b) => b.click())); await p.waitForTimeout(200);
  await p.locator('.card').nth(1).click({ button: 'right' }); await p.waitForTimeout(200);
  ok((await p.locator('.nl-selbar [data-selcancel]').textContent()).trim() === '' && await p.locator('.nl-selbar svg').count() >= 6, 'picking bar buttons are icons');
  await p.click('[data-selexport]'); await p.waitForSelector('.attach-menu');
  ok((await p.locator('.attach-menu .pop-item').allTextContents()).some((t) => /PDF/.test(t)) && (await p.locator('.attach-menu .pop-item').allTextContents()).some((t) => /Word/.test(t)), 'export icon opens PDF / Word choices');
  await p.click('[data-selcount]');
  await p.hover('[data-selpin]'); await p.waitForTimeout(200);
  ok((await p.locator('.bar-tip').textContent()).includes('Pin'), 'hovering an icon shows its name');
  ok(errors.length === 0, 'no page errors ' + errors.join(';'));
  await b.close(); process.exit(failed ? 1 : 0);
})();
