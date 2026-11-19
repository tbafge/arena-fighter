// Wastelands day + night: empty arena overview and a 1v1 in progress
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 860 }, deviceScaleFactor: +(process.argv[2] || 1) });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  await require('./withtw')(p);
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html') + '?desktop'); await p.waitForTimeout(700);
  for (const tod of ['DAY', 'NIGHT']) {
    await p.evaluate((tod) => { window.requestAnimationFrame = () => 0; hideAllScreens(); currentArena = 'WASTELAND'; arenaTime.WASTELAND = tod; gameState = 'MENU';
      menuPreviewCamera = { x: 0, y: -40, zoom: Math.min(canvas.width / 1500, canvas.height / 860) * 0.95 };
      renderArenaAndScene(canvas.getContext('2d'), canvas.width, canvas.height); menuPreviewCamera = null; }, tod);
    await p.screenshot({ path: `tools/out/waste-${tod.toLowerCase()}.png` });
    await p.evaluate((tod) => { COUNTDOWN_SECONDS = 0; gameMode = 'AI'; opponentSource = 'RANDOM'; is2v2 = false; setArena('WASTELAND'); arenaTime.WASTELAND = tod; startMatch();
      const me = fighters[0]; for (let t = 0; t < 360; t++) { updateGamePhysics(); const o = oppOf(me); mouse.worldX = o.x; mouse.worldY = o.y; updateAiBot(me, o); }
      const bn = document.getElementById('centerBanner'); if (bn) bn.style.visibility = 'hidden';
      for (let i = 0; i < 20; i++) renderArenaAndScene(canvas.getContext('2d'), canvas.width, canvas.height); }, tod);
    await p.screenshot({ path: `tools/out/waste-${tod.toLowerCase()}-fight.png` });
  }
  console.log('errors', errs); await b.close();
})();
