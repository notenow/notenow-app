// browser29.js - Tasks page: Move menu changes the date; ticking a repeating task adds the next one; Repeat in the New task box.
const { chromium, devices } = require('playwright');
let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ ...devices['Pixel 5'] })).newPage();
  const errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.goto('http://localhost:8765/'); await p.waitForSelector('.card');
  const body = () => p.evaluate(() => import('/js/data/notes.js').then((m) => (m.listNotes().find((n) => n.title === 'My tasks') || {}).body || ''));
  await p.evaluate(() => import('/js/ui/new-task.js').then((m) => m.openNewTask('2099-01-10')));
  await p.fill('[data-f=text]', 'Water plants'); await p.selectOption('[data-f=repeat]', 'weekly'); await p.tap('[data-a=save]'); await p.waitForTimeout(300);
  ok((await body()).includes('- [ ] Water plants @2099-01-10 ~weekly'), 'New task box saves a repeating task');
  await p.evaluate(() => import('/js/state.js').then((m) => m.setState({ view: 'tasks' }))); await p.waitForSelector('.tv-row');
  const row = p.locator('.tv-row', { hasText: 'Water plants' });
  ok((await row.textContent()).includes('weekly'), 'row shows it repeats');
  await row.locator('[data-move]').tap(); await p.waitForSelector('.attach-menu');
  await p.locator('.attach-menu .pop-item', { hasText: 'Tomorrow' }).tap(); await p.waitForTimeout(300);
  ok(!(await body()).includes('@2099-01-10'), 'Move > Tomorrow changes the date');
  await p.locator('.tv-row', { hasText: 'Water plants' }).locator('input[type=checkbox]').tap(); await p.waitForTimeout(300);
  const lines = (await body()).split('\n').filter((l) => l.includes('Water plants'));
  ok(lines.length === 2 && lines[0].startsWith('- [x]') && lines[1].startsWith('- [ ]') && lines[1].includes('~weekly'), 'ticking adds the next one');
  ok(errors.length === 0, 'no page errors ' + errors.join(';'));
  await b.close(); process.exit(failed ? 1 : 0);
})();
