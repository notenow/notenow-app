// browser25.js - phone bottom bar on Tasks/Calendar/Timeline/Pages; + adds a task.
const { chromium, devices } = require('playwright');
let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ ...devices['Pixel 5'] })).newPage();
  const errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.goto('http://localhost:8765/'); await p.waitForSelector('.card');
  ok(!(await p.locator('.page-bar').isVisible()), 'no page bar on the note list');
  for (const v of ['tasks', 'calendar', 'timeline']) {
    await p.evaluate((v) => import('/js/state.js').then((m) => m.setState({ view: v })), v); await p.waitForTimeout(300);
    ok(await p.locator('.page-bar').isVisible(), `bar shows on ${v}`);
  }
  await p.evaluate(() => import('/js/state.js').then((m) => m.setState({ view: 'tasks' }))); await p.waitForTimeout(300);
  await p.tap('.page-bar [data-pb=menu]'); await p.waitForTimeout(400);
  ok(await p.locator('.panel-left').evaluate((e) => e.getBoundingClientRect().x >= -1 && e.getBoundingClientRect().width > 100), 'menu button opens the menu');
  await p.evaluate(() => import('/js/ui/layout.js').then((m) => m.closeDrawers && m.closeDrawers())); await p.waitForTimeout(300);
  await p.evaluate(() => import('/js/ui/new-task.js').then((m) => m.openNewTask('2026-12-20'))); await p.waitForTimeout(300);
  await p.fill('[data-f=text]', 'Buy paper'); await p.fill('[data-f=due]', '2026-12-24'); await p.tap('[data-a=save]'); await p.waitForTimeout(300);
  ok(await p.locator('text=Buy paper').count() > 0, 'new task shows up in Tasks');
  const body = await p.evaluate(() => import('/js/data/notes.js').then((m) => m.listNotes().find((n) => n.title === 'My tasks').body));
  ok(body.includes('@2026-12-20..2026-12-24'), 'start and due date are saved as a range');
  await p.tap('.page-bar [data-pb=add]'); await p.waitForTimeout(300);
  ok(await p.locator('[data-f=text]').count() === 1, '+ on Tasks opens the New task box');
  ok(errors.length === 0, 'no page errors ' + errors.join(';'));
  await b.close(); process.exit(failed ? 1 : 0);
})();
