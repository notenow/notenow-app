// browser15.js - photos and .md documents in a note: picker, paste, preview, Drive copy, getting it back on another device.
const { chromium } = require('playwright');
const { install } = require('./fake-google.js');
let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1200, height: 800 } });
  const g = await install(ctx);
  const p = await ctx.newPage();
  const errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.goto('http://localhost:8765/?editor=textarea'); await p.waitForSelector('.card');
  // a big picture made in the page
  const b64 = await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 2400; c.height = 1200; const x = c.getContext('2d'); x.fillStyle = '#c33'; x.fillRect(0, 0, 2400, 1200); x.fillStyle = '#fff'; x.fillRect(100, 100, 800, 400); return c.toDataURL('image/png').split(',')[1]; });
  const png = Buffer.from(b64, 'base64');
  await p.click('[data-new]'); await p.waitForSelector('.editor-textarea'); await p.fill('.note-title', 'Photo note'); await p.click('.editor-textarea');
  const text = () => p.inputValue('.editor-textarea');
  await p.keyboard.type('Intro');
  // photo through the picker
  await p.click('[data-act=attach]');
  const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('.attach-menu [data-k=photo]')]);
  ok(await fc.isMultiple(), 'the photo picker allows several pictures');
  await fc.setFiles({ name: 'cat photo.png', mimeType: 'image/png', buffer: png });
  await p.waitForFunction(() => /img:p/.test(document.querySelector('.editor-textarea').value));
  let t = await text();
  ok(/Intro\n\n!\[cat photo\]\(img:p[\w-]+\)\n\n$/.test(t), 'the photo is written into the note on its own lines');
  // a document
  await p.click('[data-act=attach]');
  const [fc2] = await Promise.all([p.waitForEvent('filechooser'), p.click('.attach-menu [data-k=md]')]);
  await fc2.setFiles({ name: 'doc.md', mimeType: 'text/markdown', buffer: Buffer.from('# From a file\n\nhello **there**') });
  await p.waitForFunction(() => /From a file/.test(document.querySelector('.editor-textarea').value));
  t = await text();
  ok(/\)\n\n# From a file\n\nhello \*\*there\*\*\n\n$/.test(t), 'a .md document is inserted into the note');
  // pasted picture
  await p.evaluate((b) => { const f = new File([Uint8Array.from(atob(b), (c) => c.charCodeAt(0))], 'shot.png', { type: 'image/png' }); const dt = new DataTransfer(); dt.items.add(f); document.querySelector('.editor-textarea').dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); }, b64);
  await p.waitForFunction(() => /\(img:p[\w-]+\)[\s\S]*\(img:p[\w-]+\)/.test(document.querySelector('.editor-textarea').value));
  ok(((await text()).match(/\(img:p/g) || []).length === 2, 'a pasted picture is added too');
  // preview shows it, shrunk
  await p.click('[data-act=preview]'); await p.waitForSelector('.note-content img[src^="blob:"]');
  const dims = await p.evaluate(() => { const i = document.querySelector('.note-content img'); return [i.naturalWidth, i.naturalHeight]; });
  ok(dims[0] > 0 && dims[0] <= 1600 && Math.abs(dims[0] / dims[1] - 2) < 0.02, `preview shows the photo, shrunk to ${dims.join('×')}`);
  ok((await p.locator('.note-content h1:text("From a file")').count()) === 1, 'the inserted document shows as a heading');
  // sync to Drive
  await p.click('[data-act=settings]'); await p.waitForSelector('.dlg'); await p.click('[data-a=signin]'); await p.waitForTimeout(3500);
  const imgs = [...g.drive.files.values()].filter((f) => /^image\//.test(f.mime));
  ok(imgs.length === 2 && imgs.every((f) => /^img-p[\w-]+\.jpg$/.test(f.name) && f.content.length > 200 && f.content[0] === 0xff && f.content[1] === 0xd8), 'the photos are copied to Drive as JPEG files');
  ok((await p.locator('.card-title:text-matches("img-")').count()) === 0, 'photo files do not show up as notes');
  // "another device": forget the local copies, then sync
  await p.evaluate(() => new Promise((res) => { const r = indexedDB.open('notenow'); r.onsuccess = () => { const tx = r.result.transaction('images', 'readwrite'); tx.objectStore('images').clear(); tx.oncomplete = res; }; }));
  await p.reload(); await p.waitForSelector('.card');
  await p.waitForTimeout(3000);                                         // the app syncs when it opens
  await p.click('.card-title:text("Photo note")'); await p.click('[data-act=preview]');
  await p.waitForSelector('.note-content img[src^="blob:"]', { timeout: 8000 }).catch(() => {});
  const again = await p.evaluate(() => { const i = document.querySelector('.note-content img'); return i.naturalWidth; });
  ok(again > 0, 'photos missing on this device come back from Drive');
  ok(errors.length === 0, 'no page errors ' + errors.join('|'));
  await b.close(); process.exit(failed ? 1 : 0);
})();
