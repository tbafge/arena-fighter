// Close-up of the back corner where the two facade rows meet (day + night)
const { chromium } = require('playwright');
const withTw = require('./withtw.js');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 900, height: 600 } });
  await withTw(p);
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(500);
  for (const t of ['NIGHT', 'DAY']) {
    await p.evaluate((t) => {
      window.requestAnimationFrame = () => 0;
      arenaTime.CITY = t; setArena('CITY'); gameState = 'MENU';
      menuPreviewCamera = { x: -210, y: -800, zoom: 1.5 };
      renderArenaAndScene(canvas.getContext('2d'), canvas.width, canvas.height);
      return canvas.toDataURL('image/png');
    }, t).then(u => require('fs').writeFileSync(`tools/out/city-corner-${t.toLowerCase()}.png`, Buffer.from(u.split(',')[1], 'base64')));
  }
  await b.close();
})();
