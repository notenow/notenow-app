// browser31.js - a task can have a time and a reminder; the Google event is built the right way (no real Google used).
const { chromium, devices } = require('playwright');
let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ ...devices['Pixel 5'] })).newPage();
  const errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.goto('http://localhost:8765/'); await p.waitForSelector('.card');
  const body = () => p.evaluate(() => import('/js/data/notes.js').then((m) => (m.listNotes().find((n) => n.title === 'My tasks') || {}).body || ''));
  await p.evaluate(() => import('/js/ui/new-task.js').then((m) => m.openNewTask('2099-03-05')));
  const before = await p.locator('[data-f=remind] option').allTextContents();
  ok(before.some((t) => /day before/.test(t)) && !before.some((t) => /At the time/.test(t)), 'no time: reminder choices are day-before ones');
  await p.fill('[data-f=text]', 'Call Sam'); await p.fill('[data-f=time]', '14:30');
  const after = await p.locator('[data-f=remind] option').allTextContents();
  ok(after.some((t) => /At the time/.test(t)), 'with a time: "At the time" appears');
  await p.selectOption('[data-f=remind]', '10'); await p.tap('[data-a=save]'); await p.waitForTimeout(300);
  ok((await body()).includes('- [ ] Call Sam @2099-03-05 14:30 +remind:10 +cal'), 'saved line has time, reminder and calendar');
  // editing the task keeps them
  await p.evaluate(() => import('/js/data/notes.js').then((m) => { const n = m.listNotes().find((x) => x.title === 'My tasks'); return import('/js/ui/task-editor.js').then((t) => t.openTaskEditor({ noteId: n.id, line: n.body.split('\n').findIndex((l) => l.includes('Call Sam')) })); }));
  ok((await p.inputValue('[data-f=time]')) === '14:30' && (await p.inputValue('[data-f=remind]')) === '10', 'edit box shows the time and reminder');
  await p.fill('[data-f=time]', ''); await p.tap('[data-a=save]'); await p.waitForTimeout(300);
  const line = (await body()).split('\n').find((l) => l.includes('Call Sam'));
  ok(!/\d\d:\d\d/.test(line.replace('2099-03-05', '')), 'clearing the time removes it: ' + line);
  const ev = await p.evaluate(() => import('/js/google/calendar.js').then((m) => [
    m.eventBody({ text: 'A', start: '2099-03-05', due: '2099-03-05', time: '14:30', remind: '10' }, 'n1'),
    m.eventBody({ text: 'B', start: '2099-03-05', due: '2099-03-06', time: '', remind: '' }, 'n1'),
    m.eventBody({ text: 'C', start: '2099-03-05', due: '2099-03-05', time: '23:30', remind: '0' }, 'n1')]));
  ok(ev[0].start.dateTime === '2099-03-05T14:30:00' && ev[0].end.dateTime === '2099-03-05T15:30:00' && ev[0].reminders.overrides[0].minutes === 10, 'timed event is one hour with a 10 minute popup');
  ok(ev[1].start.date === '2099-03-05' && ev[1].end.date === '2099-03-07' && ev[1].reminders.useDefault === true, 'all-day event keeps the default reminder');
  ok(ev[2].end.dateTime === '2099-03-06T00:30:00', 'a late event ends after midnight correctly');
  ok(errors.length === 0, 'no page errors ' + errors.join(';'));
  await b.close(); process.exit(failed ? 1 : 0);
})();
