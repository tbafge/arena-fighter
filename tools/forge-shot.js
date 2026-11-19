// Customize (Forge) screen screenshots. Usage: node tools/forge-shot.js <suffix>
const { chromium } = require('playwright');
const withTw = require('./withtw.js');
(async () => {
  const sfx = process.argv[2] || '';
  const b = await chromium.launch();
  for (const [w, h, tag] of [[1440, 860, 'desk'], [1180, 760, 'small'], [390, 844, 'phone']]) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await withTw(p);
    await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(500);
    await p.evaluate(() => openForge(0, 'TITLE'));
    await p.waitForTimeout(700);
    await p.screenshot({ path: `tools/out/forge-${tag}${sfx}.png` });
    if (typeof selectForgeSection !== 'undefined') {}
    const extra = await p.evaluate(() => typeof selectForgeSection === 'function');
    if (extra) for (const s of ['LOOK', 'COLORS']) {
      await p.evaluate(s => selectForgeSection(s), s); await p.waitForTimeout(200);
      await p.screenshot({ path: `tools/out/forge-${tag}-${s.toLowerCase()}${sfx}.png` });
    }
    console.log(tag, 'errors', errs);
    await p.close();
  }
  await b.close();
})();
