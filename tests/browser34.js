// browser34.js - when Google says the sign-in key is no good (401), sync gets a new one itself instead of failing.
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
  const errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.goto('http://localhost:8765/?editor=textarea'); await p.waitForSelector('.card');
  await p.click('[data-new]'); await p.waitForSelector('.note-title'); await p.fill('.note-title', 'Key test'); await sleep(p, 600);
  await p.click('.editor-textarea'); await p.keyboard.type('one'); await sleep(p, 500);
  await p.click('[data-act=settings]'); await p.waitForSelector('.dlg'); await p.click('[data-a=signin]'); await sleep(p, 2500);
  const body = () => { const f = [...g.drive.files.values()].find((x) => x.name === 'Key test.md'); return f && f.content; };
  ok(body() === 'one', 'first sync works');
  await p.keyboard.press('Escape');
  await p.click('.editor-textarea'); await p.keyboard.type(' two'); await sleep(p, 500);
  g.flags.reject401 = 1;                                  // Google refuses the next call once
  await p.click('[data-act=sync]'); await sleep(p, 2500);
  ok(body() === 'one two', 'after one refusal the sync still finishes (new key fetched)');
  ok((await p.innerText('.lp-sync')).startsWith('Synced'), 'status says Synced, not failed');
  // the key runs out and quiet renewal is refused (like on Eric's PC): pressing Sync must open the pop-up straight away
  await p.evaluate(() => import('/js/google/auth.js').then((m) => { m.revoke(); window.__quietFails = true; window.__gsiPrompts.length = 0; }));
  await p.click('.editor-textarea'); await p.keyboard.type(' three'); await sleep(p, 500);
  await p.click('[data-act=sync]'); await sleep(p, 2500);
  const prompts = await p.evaluate(() => window.__gsiPrompts);
  ok(body() === 'one two three' && (await p.innerText('.lp-sync')).startsWith('Synced'), 'Sync now works after the key ran out (no popup_failed_to_open)');
  ok(prompts[0] === '', 'it asked for the pop-up first, using the tap: ' + JSON.stringify(prompts));
  ok(errors.length === 0, 'no page errors ' + errors.join(';'));
  await b.close(); process.exit(failed ? 1 : 0);
})();
