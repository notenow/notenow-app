// browser18.js - Edit/Preview keeps the place in the note.
const { chromium } = require('playwright');
let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
(async () => {
  const b = await chromium.launch();
  for (const q of ['?editor=textarea', '']) {
    const p = await (await b.newContext({ viewport: { width: 700, height: 500 } })).newPage();
    await p.goto('http://localhost:8765/' + q); await p.waitForSelector('.card');
    await p.click('.card >> nth=0'); await p.waitForSelector(q ? '.editor-textarea' : '.cm-content'); await p.waitForTimeout(1200);
    const long = Array.from({ length: 120 }, (_, i) => `Line ${i} text`).join('\n\n');
    await p.evaluate((t) => { const ta = document.querySelector('.editor-textarea'); if (ta) { ta.value = t; ta.dispatchEvent(new Event('input')); } }, long);
    if (!q) { await p.click('.cm-content'); await p.keyboard.press('Control+A'); await p.keyboard.insertText(long); }
    await p.waitForTimeout(500);
    await p.evaluate(() => { const s = document.querySelector('.write-scroll'); s.scrollTop = (s.scrollHeight - s.clientHeight) * 0.5; });
    await p.click('[data-act=preview]'); await p.waitForSelector('.note-content'); await p.waitForTimeout(900);
    const r1 = await p.evaluate(() => { const s = document.querySelector('.write-scroll'); return s.scrollTop / (s.scrollHeight - s.clientHeight); });
    ok(r1 > 0.35 && r1 < 0.65, `${q || 'cm'}: Preview keeps the place (${r1.toFixed(2)})`);
    await p.click('[data-act=preview]'); await p.waitForTimeout(1500);
    const r2 = await p.evaluate(() => { const s = document.querySelector('.write-scroll'); return s.scrollTop / (s.scrollHeight - s.clientHeight); });
    ok(r2 > 0.35 && r2 < 0.65, `${q || 'cm'}: Edit keeps the place (${r2.toFixed(2)})`);
  }
  await b.close(); process.exit(failed ? 1 : 0);
})();
