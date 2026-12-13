// browser20.js - EPUB import: a small book is opened and turned into markdown notes.
const { chromium } = require('playwright');
let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1200, height: 800 } })).newPage();
  const errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.goto('http://localhost:8765/?editor=textarea'); await p.waitForSelector('.card');
  // build a tiny book inside the page
  const bytes = await p.evaluate(async () => {
    const { makeZip } = await import('/js/data/zip.js');
    const x = (b) => `<?xml version="1.0" encoding="utf-8"?><html xmlns="http://www.w3.org/1999/xhtml"><head><title>t</title></head><body>${b}</body></html>`;
    const png = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='), (c) => c.charCodeAt(0));
    const z = await makeZip([
      { name: 'mimetype', data: 'application/epub+zip' },
      { name: 'META-INF/container.xml', data: '<?xml version="1.0"?><container xmlns="urn:oasis:names:tc:opendocument:xmlns:container" version="1.0"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>' },
      { name: 'OEBPS/content.opf', data: '<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Test Book</dc:title><dc:creator>A. Writer</dc:creator></metadata><manifest><item id="n" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/><item id="c1" href="text/ch1.xhtml" media-type="application/xhtml+xml"/><item id="c2" href="text/ch2.xhtml" media-type="application/xhtml+xml"/><item id="i1" href="img/p.png" media-type="image/png"/></manifest><spine><itemref idref="c1"/><itemref idref="c2"/></spine></package>' },
      { name: 'OEBPS/nav.xhtml', data: x('<nav><ol><li><a href="text/ch1.xhtml">The Start</a></li><li><a href="text/ch2.xhtml">The End</a></li></ol></nav>') },
      { name: 'OEBPS/text/ch1.xhtml', data: x('<h1>Chapter One</h1><p>Hello <strong>bold</strong> and <em>soft</em> words with a <a href="https://example.com">link</a>.</p><ul><li>one</li><li>two<ul><li>deep</li></ul></li></ul><img src="../img/p.png" alt="pic"/>') },
      { name: 'OEBPS/text/ch2.xhtml', data: x('<h2>Part Two</h2><blockquote><p>Quote here</p></blockquote><table><tr><th>A</th><th>B</th></tr><tr><td>1</td><td>2</td></tr></table><ol><li>first</li><li>second</li></ol>') },
      { name: 'OEBPS/img/p.png', data: png },
    ]);
    return Array.from(z);
  });
  const res = await p.evaluate(async (arr) => {
    const { readEpub } = await import('/js/data/epub.js');
    const r = await readEpub(new Uint8Array(arr).buffer, { pictures: false });
    return r;
  }, bytes);
  ok(res.title === 'Test Book' && res.author === 'A. Writer', 'title and author read');
  ok(res.chapters.length === 2 && res.chapters[0].title === 'The Start', 'two chapters, names from the contents list');
  const c1 = res.chapters[0].md, c2 = res.chapters[1].md;
  ok(c1.includes('# Chapter One') && c1.includes('**bold**') && c1.includes('*soft*') && c1.includes('[link](https://example.com)'), 'headings, bold, italic, links');
  ok(c1.includes('- one') && c1.includes('  - deep'), 'nested bullet list');
  ok(!c1.includes('!['), 'no picture when pictures are off');
  ok(c2.includes('> Quote here') && c2.includes('| A | B |') && c2.includes('| --- | --- |') && c2.includes('1. first'), 'quote, table, numbered list');
  // pictures on
  const withPic = await p.evaluate(async (arr) => {
    const { readEpub } = await import('/js/data/epub.js');
    const r = await readEpub(new Uint8Array(arr).buffer, { pictures: true, saveImage: async (im) => `![${im.alt}](img:TEST-${im.name})` });
    return r.chapters[0].md;
  }, bytes);
  ok(withPic.includes('![pic](img:TEST-p.png)'), 'pictures kept when asked');
  // through the screen
  await p.click('[data-act=nav][data-id=settings], .left-footer [data-act=settings]').catch(() => {});
  await p.evaluate(async (arr) => { window.__epub = new File([new Uint8Array(arr)], 'test.epub', { type: 'application/epub+zip' }); }, bytes);
  const chooser = p.waitForEvent('filechooser');
  await p.evaluate(async () => { (await import('/js/ui/epub-import.js')).importEpub(); });
  await (await chooser).setFiles({ name: 'test.epub', mimeType: 'application/epub+zip', buffer: Buffer.from(bytes) });
  await p.waitForSelector('.dlg [data-a=go]');
  await p.click('.dlg [data-a=go]');
  await p.waitForTimeout(1200);
  const titles = await p.evaluate(async () => (await import('/js/data/notes.js')).listNotes().filter((n) => n.folder === 'Test Book').map((n) => n.title));
  ok(titles.length === 2 && titles.some((t) => /The Start/.test(t)), `one note per chapter in a "Test Book" folder (${titles.join(' | ')})`);
  ok(errors.length === 0, 'no page errors ' + errors.join(';'));
  await b.close(); process.exit(failed ? 1 : 0);
})();
