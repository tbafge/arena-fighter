// Close-up of the Shrine's rear torii gate + sakura trees (day + night). Usage: node tools/shrine-landmarks.js [suffix]
const { chromium } = require('playwright');
const withTw = require('./withtw.js');
(async () => {
  const sfx = process.argv[2] || '';
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1100, height: 650 } });
  await withTw(p);
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(500);
  for (const t of ['DAY', 'NIGHT']) {
    const url = await p.evaluate((t) => {
      window.requestAnimationFrame = () => 0;
      arenaTime.SHRINE = t; setArena('SHRINE'); gameState = 'MENU';
      menuPreviewCamera = { x: 560, y: -330, zoom: 0.8 };
      renderArenaAndScene(canvas.getContext('2d'), canvas.width, canvas.height);
      return canvas.toDataURL('image/png');
    }, t);
    require('fs').writeFileSync(`tools/out/shrine-lm-${t.toLowerCase()}${sfx}.png`, Buffer.from(url.split(',')[1], 'base64'));
  }
  await b.close();
})();
