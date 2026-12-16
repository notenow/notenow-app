// browser37.js - the tags box under the title: chips, add with suggestions, remove.
const { chromium, devices } = require('playwright');
let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1400, height: 900 } })).newPage();
  const errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.goto('http://localhost:8765/?editor=textarea'); await p.waitForSelector('.card');
  const id = await p.evaluate(() => import('/js/data/notes.js').then((m) => m.createNote({ title: 'Tag test', body: 'Some text' }).id));
  await p.evaluate((id) => import('/js/state.js').then((m) => m.setState({ selectedId: id, preview: false })), id); await p.waitForSelector('.tag-input');
  const body = () => p.evaluate((id) => import('/js/data/notes.js').then((m) => m.getNote(id).body), id);
  await p.click('.tag-input'); await p.keyboard.type('ad');
  const sug = await p.locator('.tag-sugg button').allTextContents();
  ok(sug.some((t) => t.includes('#ads')), 'typing "ad" suggests the existing tag #ads: ' + JSON.stringify(sug));
  await p.locator('.tag-sugg button', { hasText: '#ads' }).click(); await p.waitForTimeout(300);
  ok((await body()) === '#ads\n\nSome text', 'picking a suggestion writes the tag on the first line');
  ok((await p.locator('.tag-chip').allTextContents()).join('').includes('#ads'), 'a chip appears');
  ok((await p.inputValue('.editor-textarea')).startsWith('#ads'), 'the editor shows the new first line');
  await p.click('.tag-input'); await p.keyboard.type('Brand-New'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  ok((await body()) === '#ads #brand-new\n\nSome text', 'a brand new tag is cleaned and added to the same line');
  await p.click('.tag-chip:has-text("#ads") button'); await p.waitForTimeout(300);
  ok((await body()) === '#brand-new\n\nSome text', 'the x removes a tag');
  await p.click('.tag-chip button'); await p.waitForTimeout(300);
  ok((await body()) === 'Some text', 'removing the last tag removes the tag line');
  // a tag typed in the text shows as a dashed chip with no x
  await p.evaluate((id) => import('/js/data/notes.js').then((m) => m.updateNote(id, { body: 'hello #inline word' })), id); await p.waitForTimeout(300);
  ok(await p.locator('.tag-chip.typed').count() === 1 && await p.locator('.tag-chip.typed button').count() === 0, 'a tag typed in the text shows without an x');
  // preview mode
  await p.evaluate((id) => import('/js/state.js').then((m) => m.setState({ preview: true })), id); await p.waitForSelector('.note-content');
  await p.click('.tag-input'); await p.keyboard.type('zeta'); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  ok((await p.locator('.note-content').textContent()).includes('zeta'), 'in Preview the new tag shows in the text at once');
  // phone
  const ph = await (await b.newContext(devices['Pixel 5'])).newPage(); ph.on('pageerror', (e) => errors.push(e.message));
  await ph.goto('http://localhost:8765/?editor=textarea'); await ph.waitForSelector('.card');
  await ph.locator('.card').first().click(); await ph.waitForSelector('.tag-input');
  const fits = await ph.evaluate(() => { const r = document.querySelector('.note-tags').getBoundingClientRect(); return r.right <= innerWidth + 1; });
  ok(fits, 'phone: tags row fits the screen');
  ok(errors.length === 0, 'no page errors ' + errors.join(';'));
  await b.close(); process.exit(failed ? 1 : 0);
})();
