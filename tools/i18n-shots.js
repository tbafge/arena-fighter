// Spanish screenshots of the main screens (layout check)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 860 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await require('./withtw')(p);
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html') + '?desktop'); await p.waitForTimeout(700);
  await p.evaluate(() => setGameLang('es')); await p.waitForTimeout(100);
  await p.screenshot({ path: 'tools/out/es-splash.png' });
  await p.keyboard.press('Enter'); await p.waitForTimeout(1400);
  const shot = async (name, fn, wait = 400) => { if (fn) await p.evaluate(fn); await p.waitForTimeout(wait); await p.screenshot({ path: `tools/out/es-${name}.png` }); };
  await shot('title');
  await shot('setup', () => openBattle(), 900);
  await shot('forge', () => { openForge(0, 'TITLE'); selectForgeSection('BUILD'); });
  await shot('shop', () => { pveCoins = 300; openShop(); }, 1200);
  await shot('gacha', () => { pveCoins = 300; openGacha(); });
  await shot('pve', () => openPve());
  await p.evaluate(() => { window.requestAnimationFrame = () => 0; COUNTDOWN_SECONDS = 0; gameMode = 'AI'; opponentSource = 'RANDOM'; is2v2 = false; startMatch();
    const me = fighters[0]; for (let t = 0; t < 400; t++) { updateGamePhysics(); const o = oppOf(me); mouse.worldX = o.x; mouse.worldY = o.y; updateAiBot(me, o); }
    renderArenaAndScene(canvas.getContext('2d'), canvas.width, canvas.height); });
  await shot('match', null, 100);
  console.log('errors', errs); await b.close();
})();
