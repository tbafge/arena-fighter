// City arena screenshots: day / night match view + wide overview
const { chromium } = require('playwright');
const withTw = require('./withtw.js');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 760 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await withTw(p);
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(500);
  for (const t of ['NIGHT', 'DAY']) {
    await p.evaluate((t) => {
      window.requestAnimationFrame = () => 0;
      gameMode = 'AI'; arenaTime.CITY = t; setArena('CITY'); startMatch();
      for (let i = 0; i < 240; i++) updateGamePhysics();
      fighters[0].x = -330; fighters[0].y = -160; fighters[1].x = 60; fighters[1].y = -300;
      for (let i = 0; i < 40; i++) renderArenaAndScene(canvas.getContext('2d'), canvas.width, canvas.height);
    }, t);
    await p.screenshot({ path: `tools/out/city-${t.toLowerCase()}.png` });
    await p.evaluate(() => {
      menuPreviewCamera = { x: -60, y: 0, zoom: 0.5 }; gameState = 'MENU';
      renderArenaAndScene(canvas.getContext('2d'), canvas.width, canvas.height);
      menuPreviewCamera = null;
    });
    await p.screenshot({ path: `tools/out/city-wide-${t.toLowerCase()}.png` });
  }
  console.log('errors', errs);
  await b.close();
})();
