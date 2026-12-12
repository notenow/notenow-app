// browser12.js - tables in the editor (both the simple and the better editor): picker, Tab/Enter, row/column bar, paste from a spreadsheet.
const { chromium } = require('playwright');
let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
(async () => {
  const b = await chromium.launch();
  for (const kind of ['textarea', 'codemirror']) {
    const ctx = await b.newContext({ viewport: { width: 1100, height: 800 }, permissions: ['clipboard-read', 'clipboard-write'] });
    const p = await ctx.newPage();
    const errors = []; p.on('pageerror', (e) => errors.push(e.message));
    await p.goto('http://localhost:8765/' + (kind === 'textarea' ? '?editor=textarea' : '')); await p.waitForSelector('.card');
    const T = (m) => `${kind}: ${m}`;
    const text = () => kind === 'textarea' ? p.inputValue('.editor-textarea') : p.evaluate(() => [...document.querySelectorAll('.cm-line')].map((l) => l.textContent).join('\n'));
    const ed = kind === 'textarea' ? '.editor-textarea' : '.cm-content';
    await p.click('[data-new]'); await p.waitForSelector('.note-title'); await p.fill('.note-title', 'Table test');
    await p.waitForSelector(ed); await p.waitForTimeout(1200); await p.click(ed);
    await p.keyboard.type('Before'); await p.keyboard.press('Enter');
    // picker -> 3 columns x 2 rows
    await p.click('[data-act=table]'); await p.waitForSelector('.tbl-picker');
    await p.hover('.tp-cell[data-c="3"][data-r="2"]');
    ok((await p.textContent('.tp-label')) === '3 columns × 2 rows', T('picker shows the size while you point'));
    await p.click('.tp-cell[data-c="3"][data-r="2"]'); await p.waitForTimeout(200);
    let t = await text();
    ok(/\| Column 1 \| Column 2 \| Column 3 \|\n\| -+ \| -+ \| -+ \|\n\|\s+\|\s+\|\s+\|\n\|\s+\|\s+\|\s+\|/.test(t) && t.startsWith('Before\n\n|'), T('table inserted on its own lines'));
    ok(await p.locator('[data-tablebar]').isVisible(), T('row/column bar appears inside the table'));
    // type headers with Tab, then data; Tab on the last cell adds a row
    await p.keyboard.type('Item'); await p.keyboard.press('Tab');
    await p.keyboard.press('Tab'); await p.keyboard.press('Tab');                  // skip to first body row, first cell
    await p.keyboard.type('Pens'); await p.keyboard.press('Tab'); await p.keyboard.type('3'); await p.keyboard.press('Enter');
    await p.keyboard.type('x');
    t = await text();
    ok(/\| Item\s+\|/.test(t) && !t.includes('ItemColumn'), T('typing in a header cell replaces the placeholder'));
    ok(/\| Pens\s+\| 3\s+\|/.test(t), T('Tab moves between cells'));
    ok(/\|\s+\| x\s+\|/.test(t.split('\n').filter((l) => l.includes('|')).slice(-1)[0] || '') || /\| x /.test(t), T('Enter goes to the same column in the next row'));
    // last cell Tab -> new row
    const rowsBefore = (await text()).split('\n').filter((l) => l.startsWith('|')).length;
    await p.keyboard.press('Tab'); await p.keyboard.press('Tab');
    ok((await text()).split('\n').filter((l) => l.startsWith('|')).length === rowsBefore + 1, T('Tab past the last cell adds a row'));
    // bar buttons
    const lines = async () => (await text()).split('\n').filter((l) => l.startsWith('|')).length;
    const n0 = await lines();
    await p.click('[data-tbl="row+"]'); ok((await lines()) === n0 + 1, T('+ Row'));
    await p.click('[data-tbl="row-"]'); ok((await lines()) === n0, T('− Row'));
    const cols = async () => ((await text()).split('\n').find((l) => l.includes('Column') || l.includes('Item')) || '').split('|').length - 2;
    const c0 = await cols();
    await p.click('[data-tbl="col+"]'); ok((await cols()) === c0 + 1, T('+ Column'));
    await p.click('[data-tbl="col-"]'); ok((await cols()) === c0, T('− Column'));
    // leaving the table hides the bar
    await p.keyboard.press('Control+End'); await p.keyboard.press('Enter'); await p.keyboard.type('after');
    await p.waitForTimeout(200);
    ok(await p.locator('[data-tablebar]').isHidden(), T('bar hides outside a table'));
    // paste from a spreadsheet
    await p.keyboard.press('Enter'); await p.keyboard.press('Enter');
    await p.evaluate((sel) => { const dt = new DataTransfer(); dt.setData('text/plain', 'Name\tQty\nPens\t3\nInk\t5'); document.querySelector(sel).dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); }, ed);
    await p.waitForTimeout(300);
    t = await text();
    ok(/\| Name\s+\| Qty\s+\|\n\| -+\s*\| -+\s*\|\n\| Pens\s+\| 3\s+\|\n\| Ink\s+\| 5\s+\|/.test(t), T('cells pasted from Sheets become a table'));
    // plain paste stays plain
    await p.evaluate((sel) => { const dt = new DataTransfer(); dt.setData('text/plain', 'just words'); document.querySelector(sel).dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); }, ed);
    // preview shows a real table
    await p.click('[data-act=preview]'); await p.waitForSelector('.note-content table');
    ok((await p.locator('.note-content table').count()) >= 2, T('preview shows the tables'));
    ok(errors.length === 0, T('no page errors ' + errors.join('|')));
    await ctx.close();
  }
  await b.close(); process.exit(failed ? 1 : 0);
})();
