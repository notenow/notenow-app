// browser19.js - pressing a list button with just a cursor keeps the cursor (typing carries on, nothing is replaced).
const { chromium, devices } = require('playwright');
let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
(async () => {
  const b = await chromium.launch();
  for (const ed of ['', '?editor=textarea']) {
    const p = await (await b.newContext({ ...devices['Pixel 5'] })).newPage();
    await p.goto('http://localhost:8765/' + ed); await p.waitForSelector('.card');
    await p.tap('.card >> nth=0'); await p.waitForTimeout(1000);
    const sel = ed ? '.editor-textarea' : '.cm-content';
    await p.tap(sel); await p.keyboard.press('Control+A'); await p.keyboard.insertText('first');
    await p.tap('[data-fmtstrip] [data-fmt=bullet]'); await p.waitForTimeout(150);
    await p.keyboard.type(' more');
    const t = await p.evaluate((s) => document.querySelector(s).value ?? document.querySelector(s).innerText, sel);
    ok(t === '- first more', `${ed || 'cm'}: typing after the bullet button keeps the text (${JSON.stringify(t)})`);
  }
  await b.close(); process.exit(failed ? 1 : 0);
})();
