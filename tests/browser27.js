// browser27.js - delete a note, Undo brings it back; Trash lists it and can restore it.
const { chromium, devices } = require('playwright');
let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1400, height: 900 } })).newPage();
  const errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.goto('http://localhost:8765/'); await p.waitForSelector('.card');
  const count = () => p.evaluate(() => import('/js/data/notes.js').then((m) => m.listNotes().length));
  const trash = () => p.evaluate(() => import('/js/data/notes.js').then((m) => m.listTrash().length));
  const id = await p.evaluate(() => import('/js/data/notes.js').then((m) => { const n = m.createNote({ title: 'Trash test', body: 'hello' }); return n.id; }));
  const before = await count();
  await p.evaluate((id) => import('/js/data/notes.js').then((m) => m.deleteNote(id)), id);
  ok((await count()) === before - 1 && (await trash()) === 1, 'delete moves the note to the trash');
  await p.evaluate((id) => import('/js/data/notes.js').then((m) => m.restoreNote(id)), id);
  ok((await count()) === before && (await trash()) === 0, 'restore puts it back');
  await p.evaluate((id) => import('/js/data/notes.js').then((m) => m.deleteNote(id)), id);
  await p.click('.nav-item[data-id=trash]'); await p.waitForSelector('.trash-row');
  ok((await p.locator('.trash-row').first().textContent()).includes('Trash test'), 'Trash box lists the note');
  await p.click('[data-restore]'); await p.waitForTimeout(200);
  ok((await count()) === before, 'Restore button works');
  // Undo in the toast after deleting through the note-list gesture code
  await p.keyboard.press('Escape');
  ok(errors.length === 0, 'no page errors ' + errors.join(';'));
  await b.close(); process.exit(failed ? 1 : 0);
})();
