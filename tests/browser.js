// browser.js - opens the app in a test browser and checks the main things. Run: node tests/browser.js
// Needs the app served at http://localhost:8765/ (python3 -m http.server 8765) and Playwright.
const { chromium } = require('playwright');
const OUT = process.env.SHOTS || '/tmp/claude-0/s/080213823241/scratchpad/shots';
require('fs').mkdirSync(OUT, { recursive: true });
let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1400, height: 800 } });
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/gsi|accounts.google|ERR_/.test(m.text())) errors.push(m.text()); });
  await p.goto('http://localhost:8765/?editor=textarea'); await p.waitForSelector('.card');
  ok((await p.locator('.card').count()) === 6, 'six sample notes listed');
  await p.screenshot({ path: `${OUT}/s1-main.png` });

  // search
  await p.fill('[data-search]', 'halftone');
  ok((await p.locator('.card').count()) === 1, 'search narrows the list');
  await p.fill('[data-search]', '');

  // new note, type, preview
  await p.click('[data-new]'); await p.waitForSelector('.note-title');
  await p.fill('.note-title', 'Test note'); await p.waitForTimeout(700);
  await p.click('.editor-textarea'); await p.keyboard.type('Hello **world** #testing\n- [ ] a task');
  await p.keyboard.press('Enter'); await p.keyboard.type('second');
  ok((await p.inputValue('.editor-textarea')).endsWith('- [ ] a task\n- [ ] second'), 'Enter continues a checklist');
  await p.click('[data-act=preview]');
  ok((await p.locator('.note-content strong').innerText()) === 'world', 'preview renders bold');
  await p.locator('.note-content input[type=checkbox]').first().check();
  await p.click('[data-act=preview]');
  ok((await p.inputValue('.editor-textarea')).includes('- [x] a task'), 'ticking in preview changes the text');
  ok((await p.locator('.lp-tags .chip', { hasText: '#testing' }).count()) === 1, 'new tag shows in left panel');

  // survive reload (local storage)
  await p.waitForTimeout(600); await p.reload(); await p.waitForSelector('.card');
  ok((await p.locator('.card-title', { hasText: 'Test note' }).count()) === 1, 'note kept after reload');

  // collapse panels
  await p.click('[data-act=collapse-left]'); await p.click('[data-act=collapse-right]');
  await p.waitForTimeout(100);
  ok((await p.locator('.rail').count()) === 1, 'left panel collapses to a rail');
  await p.click('[data-act=pop-folders]');
  ok((await p.locator('.popout .pop-item').count()) >= 4, 'folders pop-out opens');
  await p.screenshot({ path: `${OUT}/s1-collapsed.png` });
  await p.keyboard.press('Escape'); await p.mouse.click(700, 400);

  // settings
  await p.click('[data-act=settings]'); await p.waitForSelector('.dlg');
  ok((await p.locator('.dlg').count()) === 1, 'settings opens');
  await p.screenshot({ path: `${OUT}/s1-settings.png` });
  ok(errors.length === 0, 'no page errors ' + errors.join(' | '));
  await b.close();
  process.exit(failed ? 1 : 0);
})();
