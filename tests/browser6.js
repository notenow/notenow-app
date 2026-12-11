// browser6.js - Google sync, conflicts and Calendar, checked against a pretend Google (tests/fake-google.js).
const { chromium } = require('playwright');
const { install } = require('./fake-google.js');
let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const sleep = (p, ms) => p.waitForTimeout(ms);

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1400, height: 860 } });
  const g = await install(ctx);
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) errors.push(m.text()); });
  await p.goto('http://localhost:8765/?editor=textarea'); await p.waitForSelector('.card');
  const syncClick = async () => { await p.click('[data-act=sync]'); await sleep(p, 1500); };
  const bodyOf = (name) => { const f = [...g.drive.files.values()].find((x) => x.name === name); return f && f.content; };

  // a note of my own, then sign in
  await p.click('[data-new]'); await p.waitForSelector('.note-title');
  await p.fill('.note-title', 'Sync me'); await sleep(p, 600);
  await p.click('.editor-textarea'); await p.keyboard.type('first text #sync');
  await sleep(p, 500);
  await p.click('[data-act=settings]'); await p.waitForSelector('.dlg');
  await p.click('[data-a=signin]'); await sleep(p, 2500);
  ok(bodyOf('Sync me.md') === 'first text #sync', 'sign in + sync uploads my note as a .md file');
  ok([...g.drive.files.values()].some((f) => f.name === '_index.json'), 'an index file is written');
  ok(![...g.drive.files.values()].some((f) => /Shopee/.test(f.name)), 'sample notes are not uploaded');
  ok((await p.innerText('.lp-sync')).startsWith('Synced'), 'status says Synced');

  // change on another device -> comes here
  const f = [...g.drive.files.values()].find((x) => x.name === 'Sync me.md');
  f.content = 'changed elsewhere #sync'; f.modifiedTime = new Date(Date.UTC(2026, 11, 12)).toISOString();
  await syncClick();
  await p.click('.card-title:text("Sync me")'); await sleep(p, 300);
  ok((await p.inputValue('.editor-textarea')) === 'changed elsewhere #sync', 'a change made elsewhere arrives here');

  // a brand-new file made on another device
  g.drive.files.set('other1', { id: 'other1', name: 'From phone.md', mime: 'text/markdown', content: 'hello from the phone', appProperties: { noteId: 'phone-note', folder: 'Personal' }, modifiedTime: new Date(Date.UTC(2026, 11, 12, 1)).toISOString() });
  await syncClick();
  ok(await p.locator('.card-title', { hasText: 'From phone' }).count() === 1, 'a note made on another device appears');

  // conflict: change here AND there
  await p.click('.card-title:text("Sync me")'); await sleep(p, 200);
  await p.click('.editor-textarea'); await p.keyboard.press('Control+End'); await p.keyboard.type(' LOCAL');
  await sleep(p, 500);
  const f2 = [...g.drive.files.values()].find((x) => x.name === 'Sync me.md');
  f2.content = 'REMOTE version'; f2.modifiedTime = new Date(Date.UTC(2026, 11, 13)).toISOString();
  await p.click('[data-act=sync]'); await p.waitForSelector('.dlg.wide', { timeout: 8000 });
  ok(true, 'both sides changed: the "which version" box opens');
  await p.click('[data-k=local]'); await sleep(p, 1500);
  ok(bodyOf('Sync me.md') === 'changed elsewhere #sync LOCAL', 'keeping the device version updates Drive');
  ok(await p.locator('.card-title', { hasText: 'Sync me (Drive copy)' }).count() === 1, 'the other version is saved as a copy');
  await sleep(p, 500); await syncClick();
  ok(bodyOf('Sync me (Drive copy).md') === 'REMOTE version', 'the copy is uploaded too');

  // delete -> Drive trash
  await p.click('.card-title:text("Sync me (Drive copy)")'); await sleep(p, 200);
  await p.click('[data-act=delete]'); await p.click('[data-yes]'); await sleep(p, 300);
  await syncClick();
  ok([...g.drive.files.values()].find((x) => x.name === 'Sync me (Drive copy).md').trashed === true, 'deleting a note trashes its Drive file');

  // calendar: task with +cal
  await p.click('[data-new]'); await p.waitForSelector('.note-title');
  await p.fill('.note-title', 'Cal test'); await sleep(p, 600);
  await p.click('.editor-textarea'); await p.keyboard.type('- [ ] Call printer @2026-12-14..2026-12-16 +cal');
  await sleep(p, 500); await syncClick();
  const ev = [...g.cal.events.values()][0];
  ok(ev && ev.summary === 'Call printer' && ev.start.date === '2026-12-14' && ev.end.date === '2026-12-17', 'Add to calendar makes an all-day event (end day is exclusive)');
  ok(ev && ev.description.includes('?note='), 'the event holds a link back to the note');
  ok(ev && JSON.stringify(ev).indexOf('Call printer @') < 0, 'the event does not hold task notes or markdown');
  await p.click('.card-title:text("Cal test")'); await sleep(p, 300);
  ok(/\+cal:ev\d+/.test(await p.inputValue('.editor-textarea')), 'the event id is written into the task line');
  // tick done: event unchanged
  const calls = g.cal.calls.length;
  await p.click('[data-act=preview]'); await p.locator('.note-content input[type=checkbox]').check(); await sleep(p, 300); await syncClick();
  ok(g.cal.calls.length === calls, 'ticking a task done leaves the calendar event unchanged');
  await p.click('[data-act=preview]');
  // change date -> patch
  await p.click('[data-act=nav][data-id=tasks]'); await p.click('[data-act=done]'); await p.click('.tv-row:has-text("Call printer") [data-edit]'); await p.waitForSelector('.dlg');
  await p.fill('[data-f=due]', '2026-12-18'); await p.click('[data-a=save]'); await sleep(p, 2800);
  ok([...g.cal.events.values()][0].end.date === '2026-12-19', 'changing the due date updates the event');
  // untick calendar -> delete
  await p.click('.tv-row:has-text("Call printer") [data-edit]'); await p.waitForSelector('.dlg'); await p.uncheck('[data-f=cal]'); await p.click('[data-a=save]'); await sleep(p, 2800);
  ok(g.cal.events.size === 0, 'unticking Add to calendar removes the event');

  // Google events shown (outlined) in calendar view
  await p.click('[data-act=nav][data-id=calendar]'); await p.waitForSelector('.cal-grid'); await p.click('[data-density=fit]'); await sleep(p, 1200);
  ok(await p.locator('.bar.ev', { hasText: 'Dentist' }).count() === 1, 'Google Calendar events show outlined in the calendar');
  // the calendar must settle: it used to redraw forever when Google events were loaded
  const redraws = await p.evaluate(() => new Promise((res) => { let n = 0; const o = new MutationObserver((r) => { n += r.length; }); o.observe(document.getElementById('main'), { childList: true, subtree: true }); document.querySelector('[data-act=nav][data-id=timeline]').click(); setTimeout(() => { o.disconnect(); res(n); }, 1500); }));
  ok(redraws < 400, 'switching to the timeline does not keep redrawing (' + redraws + ' changes in 1.5s)');

  // sign out keeps notes
  await p.click('[data-act=settings]'); await p.waitForSelector('.dlg');
  await p.click('[data-a=signout]'); await sleep(p, 400);
  ok(await p.locator('.card').count() >= 3, 'signing out keeps the notes in this browser');
  ok(errors.length === 0, 'no page errors ' + errors.join(' | '));
  await b.close();
  process.exit(failed ? 1 : 0);
})();
