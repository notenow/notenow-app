// browser8.js - draggable column lines.
const { chromium } = require('playwright');
let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1400, height: 860 } })).newPage();
  const errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.goto('http://localhost:8765/?editor=textarea'); await p.waitForSelector('.card');
  const w = (id) => p.evaluate((i) => Math.round(document.getElementById(i).getBoundingClientRect().width), id);
  const drag = async (sel, dx) => { const r = await p.locator(sel).boundingBox(); const x = r.x + r.width / 2, y = r.y + 300; await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + dx / 2, y, { steps: 4 }); await p.mouse.move(x + dx, y, { steps: 4 }); await p.mouse.up(); };
  const l0 = await w('left'), n0 = await w('list'), r0 = await w('right');
  await drag('.resizer.edge-right >> nth=0', 60); ok((await w('left')) === l0 + 60, 'left panel line drags wider');
  await drag('.resizer.edge-right >> nth=1', -40); ok((await w('list')) === n0 - 40, 'note list line drags narrower');
  await drag('.resizer.edge-left', -80); ok((await w('right')) === r0 + 80, 'right panel line drags wider (leftwards)');
  await drag('.resizer.edge-right >> nth=0', -500); ok((await w('left')) === 180, 'a column cannot be made too small');
  await drag('.resizer.edge-right >> nth=0', 60); const l1 = await w('left');
  await p.reload(); await p.waitForSelector('.card');
  ok((await w('left')) === l1 && (await w('right')) === r0 + 80, 'widths are remembered after reload');
  await p.locator('.resizer.edge-left').dblclick(); ok((await w('right')) === r0, 'double-click resets a column');
  await p.locator('.resizer.edge-right >> nth=1').focus(); await p.keyboard.press('ArrowRight');
  ok((await w('list')) === n0 - 40 + 16, 'arrow keys resize too');
  await p.click('[data-act=nav][data-id=calendar]'); await p.waitForSelector('.cal-grid');
  await drag('.resizer.edge-left', -50); ok((await w('right')) > r0, 'works in the calendar view too');
  await p.click('[data-act=collapse-right]'); await p.waitForTimeout(300); ok((await p.locator('.resizer.edge-left').isHidden()), 'no line when a panel is collapsed');
  ok(errors.length === 0, 'no page errors ' + errors.join('|'));
  await b.close(); process.exit(failed ? 1 : 0);
})();
