// browser35.js - Category on notes: starter list, assign one / many, filter, rename, remove.
const { chromium, devices } = require('playwright');
let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
(async () => {
  const b = await chromium.launch();
  const errors = [];
  const p = await (await b.newContext({ viewport: { width: 1400, height: 900 } })).newPage(); p.on('pageerror', (e) => errors.push(e.message));
  await p.goto('http://localhost:8765/'); await p.waitForSelector('.card');
  const cats = () => p.evaluate(() => import('/js/data/categories.js').then((m) => m.getCategories().map((c) => c.name)));
  const catOf = (title) => p.evaluate((t) => import('/js/data/notes.js').then((m) => m.listNotes().find((n) => n.title === t).category), title);
  ok(JSON.stringify(await cats()) === JSON.stringify(['Work', 'Family', 'Hobby', 'Community', 'Personal']), 'starter categories are Work, Family, Hobby, Community, Personal');
  ok(await p.locator('[data-cats] .folder-item').count() === 6, 'left menu lists them plus "No category"');
  // one note via the details panel
  await p.locator('.card').first().click(); await p.waitForSelector('[data-category]');
  const title = await p.locator('.note-title').inputValue();
  await p.selectOption('[data-category]', 'Work'); await p.waitForTimeout(300);
  ok((await catOf(title)) === 'Work', 'details panel sets one category');
  ok(await p.locator('.card.on .cat-chip').count() === 1, 'the card shows the category');
  // many notes via the picking bar
  await p.locator('.card').nth(1).click({ button: 'right' }); await p.waitForTimeout(200);
  await p.locator('.card').nth(2).click(); await p.waitForTimeout(100);
  await p.click('[data-selcat]'); await p.waitForSelector('.attach-menu');
  await p.locator('.attach-menu .pop-item', { hasText: 'Family' }).click(); await p.waitForTimeout(300);
  const fam = await p.evaluate(() => import('/js/data/notes.js').then((m) => m.listNotes().filter((n) => n.category === 'Family').length));
  ok(fam === 2, 'picking bar sets a category on several notes');
  // filter
  await p.click('[data-cats] [data-value=Family]'); await p.waitForTimeout(300);
  ok(await p.locator('.card').count() === 2 && (await p.textContent('[data-title]')).includes('Family'), 'clicking a category shows only its notes');
  await p.click('[data-cats] [data-value=""]'); await p.waitForTimeout(300);
  ok((await p.textContent('[data-title]')).includes('No category'), '"No category" filter works');
  // manage dialog: add, rename, remove
  await p.click('[data-act=manage-categories]'); await p.waitForSelector('.cat-row');
  await p.fill('[data-new-name]', 'Charity'); await p.click('[data-add]'); await p.waitForTimeout(200);
  ok((await cats()).includes('Charity'), 'a new category can be added');
  await p.fill('.cat-row[data-name=Charity] [data-rename]', 'Community help'); await p.press('.cat-row[data-name=Charity] [data-rename]', 'Enter'); await p.waitForTimeout(300);
  ok((await cats()).includes('Community help') && !(await cats()).includes('Charity'), 'a category can be renamed');
  await p.click('.cat-row[data-name=Family] [data-remove]'); await p.click('[data-yes]'); await p.waitForTimeout(300);
  ok(!(await cats()).includes('Family') && (await p.evaluate(() => import('/js/data/notes.js').then((m) => m.listNotes().filter((n) => n.category === 'Family').length))) === 0, 'removing a category makes its notes uncategorised (not deleted)');
  // phone bar still fits
  const ph = await (await b.newContext(devices['Pixel 5'])).newPage(); ph.on('pageerror', (e) => errors.push(e.message));
  await ph.goto('http://localhost:8765/'); await ph.waitForSelector('.card');
  await ph.locator('.card').first().click({ button: 'right' }); await ph.waitForTimeout(300);
  const w = await ph.evaluate(() => { const bar = document.querySelector('.nl-selbar'); return bar.scrollWidth <= bar.clientWidth + 1; });
  ok(w, 'phone picking bar fits all icons');
  ok(errors.length === 0, 'no page errors ' + errors.join(';'));
  await b.close(); process.exit(failed ? 1 : 0);
})();
