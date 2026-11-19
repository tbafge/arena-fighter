// Title screen: splash ("Press any key"), menu after a key, phone, and Training -> quit -> title (trial panel gone)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const errs = [];
  const sc = +(process.argv[2] || 1);
  const open = async (vp) => {
    const p = await b.newPage({ viewport: vp, deviceScaleFactor: sc });
    p.on('pageerror', e => errs.push(e.message));
    await require('./withtw')(p);
    await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(1800);
    return p;
  };
  const p = await open({ width: 1440, height: 860 });
  await p.screenshot({ path: 'tools/out/title-splash.png' });
  const menuHiddenOnSplash = await p.evaluate(() => { const cs = getComputedStyle(document.querySelector('.title-menu')); return cs.opacity === '0' && cs.pointerEvents === 'none'; });
  await p.keyboard.press('Enter'); await p.waitForTimeout(1500);
  await p.screenshot({ path: 'tools/out/title-menu.png' });
  const after = await p.evaluate(() => ({ splash: titleSplash, menu: getComputedStyle(document.querySelector('.title-menu')).display, screen: uiScreen }));
  // Training -> quit to title
  const tr = await p.evaluate(() => {
    openSetup('TRAINING', 'CUSTOM', false); startMatch();
    for (let i = 0; i < 30; i++) updateGamePhysics();
    const shownInMatch = !document.getElementById('trialPanel').classList.contains('hidden');
    quitToTitle();
    const r = document.querySelector('.title-topbar').getBoundingClientRect();
    return { shownInMatch, hiddenOnTitle: document.getElementById('trialPanel').classList.contains('hidden'), topbarVisible: r.height > 0 && getComputedStyle(document.querySelector('.title-topbar')).display !== 'none', arena: currentArena };
  });
  await p.waitForTimeout(600);
  await p.screenshot({ path: 'tools/out/title-after-training.png' });
  console.log(JSON.stringify({ menuHiddenOnSplash, after, tr }), 'errors', errs);
  await b.close();
})();
