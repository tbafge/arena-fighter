// Phones / tablets see "Desktop only"; desktop + console browsers get the game
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); const out = {}; const errs = [];
  const url = 'file://' + require('path').resolve(__dirname, '..', 'index.html');
  const check = async (name, opts, shot) => {
    const ctx = await b.newContext(opts); const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(name + ': ' + e.message));
    await require('./withtw')(p);
    await p.goto(url); await p.waitForTimeout(900);
    out[name] = await p.evaluate(() => ({ why: document.getElementById('unsupportedScreen').dataset.reason, gate: document.getElementById('unsupportedScreen').classList.contains('on'), title: !document.getElementById('titleScreen').classList.contains('hidden') }));
    if (shot) await p.screenshot({ path: `tools/out/${shot}.png` });
    await ctx.close();
  };
  await check('iPhone', devices['iPhone 13'], 'gate-phone');
  await check('iPad', devices['iPad Pro 11']);
  await check('Android tablet', devices['Galaxy Tab S4']);
  await check('desktop', { viewport: { width: 1440, height: 860 } });
  await check('desktop narrow window', { viewport: { width: 440, height: 956 } }, 'gate-window');
  await check('desktop iPad-size portrait', { viewport: { width: 1032, height: 1376 } });
  await check('xbox', { viewport: { width: 1920, height: 1080 }, userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; Xbox; Xbox One) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36 Edge/120.0' });
  // resize: a desktop window shrunk below the minimum gets the screen, and it goes away when widened
  { const ctx = await b.newContext({ viewport: { width: 1400, height: 860 } }); const p = await ctx.newPage(); await require('./withtw')(p); await p.goto(url); await p.waitForTimeout(700);
    await p.setViewportSize({ width: 600, height: 860 }); await p.waitForTimeout(200);
    const small = await p.evaluate(() => document.getElementById('unsupportedScreen').classList.contains('on'));
    await p.setViewportSize({ width: 1400, height: 860 }); await p.waitForTimeout(200);
    const big = await p.evaluate(() => document.getElementById('unsupportedScreen').classList.contains('on'));
    out.resize = { small, big }; await ctx.close(); }
  // a page that loaded tiny starts the game once the window is made big
  { const ctx = await b.newContext({ viewport: { width: 500, height: 800 } }); const p = await ctx.newPage(); await require('./withtw')(p); await p.goto(url); await p.waitForTimeout(700);
    await p.setViewportSize({ width: 1400, height: 860 }); await p.waitForTimeout(600);
    out.lateStart = await p.evaluate(() => ({ gate: document.getElementById('unsupportedScreen').classList.contains('on'), started: gateStarted, screen: uiScreen }));
    await ctx.close(); }
  console.log(JSON.stringify(out));
  const ok = out.resize.small && !out.resize.big && !out.lateStart.gate && out.lateStart.started && out.iPhone.gate && out.iPad.gate && out['Android tablet'].gate && !out.desktop.gate && out.desktop.title && !out.xbox.gate && out['desktop narrow window'].gate && out['desktop iPad-size portrait'].gate;
  console.log(ok ? 'PASS' : 'FAIL', 'errors', errs);
  await b.close();
})();
