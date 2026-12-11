// make-icons.js - makes the PNG app icons from the SVG ones. Run: node tools/make-icons.js
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch();
  const dir = path.join(__dirname, '..', 'icons');
  for (const [src, size, out] of [['icon.svg', 192, 'icon-192.png'], ['icon.svg', 512, 'icon-512.png'], ['icon-maskable.svg', 512, 'icon-maskable-512.png']]) {
    const p = await b.newPage({ viewport: { width: size, height: size } });
    await p.setContent(`<body style="margin:0">${fs.readFileSync(path.join(dir, src), 'utf8').replace('<svg', `<svg width="${size}" height="${size}"`)}</body>`);
    await p.screenshot({ path: path.join(dir, out) });
  }
  await b.close();
})();
