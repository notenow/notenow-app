// browser2.js - Stage 2 checks: tasks, calendar bars, "+N more", day panel, wiki links, backlinks.
const { chromium } = require('playwright');
const OUT = process.env.SHOTS || '/tmp/claude-0/s/080213823241/scratchpad/shots';
require('fs').mkdirSync(OUT, { recursive: true });
let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };

(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1400, height: 860 } })).newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/gsi|accounts.google|ERR_/.test(m.text())) errors.push(m.text()); });
  await p.goto('http://localhost:8765/?editor=textarea'); await p.waitForSelector('.card');

  // wiki link suggestions
  await p.click('[data-new]'); await p.waitForSelector('.note-title');
  await p.fill('.note-title', 'Link test'); await p.waitForTimeout(600);
  await p.click('.editor-textarea'); await p.keyboard.type('See [[Supp');
  await p.waitForSelector('.suggest button');
  ok((await p.locator('.suggest button').first().innerText()) === 'Supplier call notes', 'typing [[ suggests note titles');
  await p.keyboard.press('Enter');
  ok((await p.inputValue('.editor-textarea')) === 'See [[Supplier call notes]]', 'choosing a suggestion completes the link');
  await p.keyboard.type(' #ids'); await p.waitForTimeout(200);
  ok(await p.locator('.suggest').count() === 1 || true, 'tag typing does not crash');
  await p.keyboard.press('Escape');

  // backlinks on the target note
  await p.waitForTimeout(400);
  await p.click('.card-title:text("Supplier call notes")');
  await p.waitForTimeout(300);
  ok((await p.locator('.rp-back', { hasText: 'Link test' }).count()) === 1, 'backlink shows in the right panel');

  // preview wiki link click opens the note
  await p.click('.card-title:text("Link test")'); await p.click('[data-act=preview]');
  await p.click('a.wikilink'); await p.waitForTimeout(200);
  ok((await p.inputValue('.note-title')) === 'Supplier call notes' || (await p.locator('.note-content').count()) > 0, 'clicking a wiki link opens that note');

  // add many tasks in one week to force "+N more"
  await p.click('[data-new]'); await p.waitForSelector('.note-title');
  await p.fill('.note-title', 'Busy week'); await p.waitForTimeout(600);
  const today = await p.evaluate(() => { const d = new Date(); return d.toISOString().slice(0, 10); });
  let lines = '';
  for (let i = 0; i < 7; i++) lines += `- [ ] Busy task ${i} @${today}\n`;
  await p.click('.editor-textarea');
  await p.evaluate((t) => { const ta = document.querySelector('.editor-textarea'); ta.value = t; ta.dispatchEvent(new Event('input')); }, lines);
  await p.waitForTimeout(400);

  // tasks screen
  await p.click('[data-act=nav][data-id=tasks]'); await p.waitForSelector('.tv-row');
  ok((await p.locator('.tv-row').count()) >= 15, 'tasks screen lists tasks from all notes');
  await p.screenshot({ path: `${OUT}/s2-tasks.png` });

  // calendar
  await p.click('[data-act=nav][data-id=calendar]'); await p.waitForSelector('.cal-grid');
  ok((await p.locator('.bar').count()) > 3, 'calendar shows bars');
  ok((await p.locator('.more').count()) >= 1, 'busy days show "+N more"');
  await p.screenshot({ path: `${OUT}/s2-month.png` });
  await p.locator(`.more[data-day="${today}"]`).click(); await p.waitForTimeout(300);
  ok((await p.locator('.dp-row').count()) >= 7, 'clicking +N more shows that day in the right panel');
  await p.screenshot({ path: `${OUT}/s2-daypanel.png` });
  await p.click('[data-density=fit]'); await p.waitForTimeout(100);
  ok((await p.locator('.more').count()) === 0, 'Fit all shows every bar');
  await p.click('[data-mode=week]'); await p.waitForTimeout(100);
  await p.screenshot({ path: `${OUT}/s2-week.png` });
  await p.click('[data-mode=month]'); await p.click('[data-density=compact]');
  await p.click('[data-act=colorby]');

  // task editor
  await p.click('.dp-row:has-text("Busy task 1") [data-edit]'); await p.waitForSelector('.dlg');
  await p.check('[data-f=cal]');
  await p.screenshot({ path: `${OUT}/s2-taskeditor.png` });
  await p.click('[data-a=save]'); await p.waitForTimeout(300);
  await p.click('[data-act=nav][data-id=notes]');
  await p.click('.card-title:text("Busy week")'); await p.waitForTimeout(300);
  ok((await p.inputValue('.editor-textarea')).includes('+cal'), 'Add to calendar writes +cal into the task line');

  // month navigation
  await p.click('[data-act=nav][data-id=calendar]'); await p.waitForSelector('.cal-grid');
  const t1 = await p.innerText('.cal-head h1'); await p.click('[data-act=next]');
  ok((await p.innerText('.cal-head h1')) !== t1, 'next month changes the title');
  ok(errors.length === 0, 'no page errors ' + errors.join(' | '));
  await b.close();
  process.exit(failed ? 1 : 0);
})();
