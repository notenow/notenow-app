// browser32.js - Phase 4: pinned notes, templates, and sharing into NoteNow.
const { chromium, devices } = require('playwright');
let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
(async () => {
  const b = await chromium.launch();
  const errors = [];
  // ---- share in (phone)
  let p = await (await b.newContext({ ...devices['Pixel 5'] })).newPage(); p.on('pageerror', (e) => errors.push(e.message));
  await p.goto('http://localhost:8765/?title=Cool%20article&text=Read%20this%20later&url=https%3A%2F%2Fexample.com%2Fa'); await p.waitForSelector('.cm-content, .editor-textarea');
  const shared = await p.evaluate(() => import('/js/data/notes.js').then((m) => m.listNotes().find((n) => n.title === 'Cool article')));
  ok(shared && shared.folder === 'Shared' && shared.body.includes('Read this later') && shared.body.includes('https://example.com/a'), 'shared text becomes a note in the Shared folder');
  ok(!(await p.evaluate(() => location.search)), 'the address is cleaned so a reload does not add it again');
  await p.waitForTimeout(600); await p.reload(); await p.waitForSelector('.card, .cm-content'); await p.waitForTimeout(500);
  ok((await p.evaluate(() => import('/js/data/notes.js').then((m) => m.listNotes().filter((n) => n.title.startsWith('Cool article')).length))) === 1, 'reload does not duplicate it');

  // ---- pins and templates (PC)
  p = await (await b.newContext({ viewport: { width: 1400, height: 900 } })).newPage(); p.on('pageerror', (e) => errors.push(e.message));
  await p.goto('http://localhost:8765/'); await p.waitForSelector('.card');
  const last = await p.locator('.card').last().getAttribute('data-id');
  await p.locator(`.card[data-id="${last}"]`).click(); await p.waitForSelector('[data-pin]');
  await p.check('[data-pin]'); await p.waitForTimeout(300);
  ok((await p.locator('.card').first().getAttribute('data-id')) === last, 'pinned note jumps to the top of the list');
  ok(await p.locator('.card').first().locator('.card-pin').count() === 1, 'pinned note shows a pin');
  await p.uncheck('[data-pin]'); await p.waitForTimeout(300);
  ok((await p.locator('.card').first().getAttribute('data-id')) !== last, 'unpinning puts it back');
  // select bar Pin
  await p.locator('.card').nth(2).click({ button: 'right' }); await p.waitForTimeout(200);
  await p.click('[data-selpin]'); await p.waitForTimeout(300);
  ok(await p.locator('.card-pin').count() === 1, 'Pin button in the selection bar pins the picked note');

  await p.click('.nav-item[data-id=templates]'); await p.waitForSelector('.tpl-use');
  ok((await p.locator('.tpl-use').count()) >= 4, 'templates box lists the starter templates');
  await p.locator('.tpl-use', { hasText: 'Meeting notes' }).click(); await p.waitForTimeout(400);
  const meeting = await p.evaluate(() => import('/js/data/notes.js').then((m) => m.listNotes().find((n) => n.title === 'Meeting notes')));
  ok(meeting && !meeting.body.includes('{{date}}') && meeting.body.includes('## Agenda'), 'using a template makes a note with the date filled in');
  await p.click('.nav-item[data-id=templates]'); await p.waitForSelector('.dlg-body [data-new]');
  await p.click('.dlg-body [data-new]'); await p.fill('[data-f=name]', 'My own'); await p.fill('[data-f=body]', 'Hello {{date}}'); await p.click('[data-save]'); await p.waitForTimeout(200);
  ok(await p.locator('.tpl-use', { hasText: 'My own' }).count() === 1, 'a new template can be added');
  ok(errors.length === 0, 'no page errors ' + errors.join(';'));
  await b.close(); process.exit(failed ? 1 : 0);
})();
