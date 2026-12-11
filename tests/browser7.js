// browser7.js - the Share / copy for WhatsApp box.
const { chromium } = require('playwright');
let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1400, height: 860 }, permissions: ['clipboard-read', 'clipboard-write'] });
  await ctx.route('https://wa.me/**', (r) => r.fulfill({ body: 'pretend WhatsApp' }));
  const p = await ctx.newPage();
  const errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.goto('http://localhost:8765/'); await p.waitForSelector('.cm-content');
  await p.click('[data-act=share]'); await p.waitForSelector('.share-text');
  const text = await p.inputValue('.share-text');
  ok(text.startsWith('*Shopee campaign plan*'), 'title is on top in bold');
  ok(text.includes('☐ Write ad copy') && text.includes('☑ Pick products to promote'), 'checklist becomes ☐ and ☑');
  ok(!text.includes('[[') && !text.includes('## ') && !text.includes('+cal'), 'wiki links, headings and +cal are gone');
  await p.screenshot({ path: (process.env.SHOTS || '/tmp/claude-0/s/080213823241/scratchpad/shots') + '/s5-share.png' });
  await p.uncheck('[data-o=title]');
  ok(!(await p.inputValue('.share-text')).startsWith('*Shopee'), 'title option works');
  await p.click('[data-a=copy]');
  ok((await p.evaluate(() => navigator.clipboard.readText())).includes('☐ Write ad copy'), 'Copy puts the text on the clipboard');
  const [popup] = await Promise.all([ctx.waitForEvent('page'), p.click('[data-a=wa]')]); await popup.waitForLoadState();
  ok(popup.url().startsWith('https://wa.me/?text='), 'Open WhatsApp uses a wa.me link');
  ok(errors.length === 0, 'no page errors ' + errors.join('|'));
  await b.close(); process.exit(failed ? 1 : 0);
})();
