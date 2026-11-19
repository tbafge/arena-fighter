// Close-ups of Shrine + Forest props (day + night). usage: node tools/props-shot.js <suffix>
const { chromium } = require('playwright');
(async () => {
  const sfx = process.argv[2] || '';
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 700 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(500);
  const views = {
    SHRINE: [[0, 40, 1.25, 'pillars'], [-150, -560, 1.2, 'lanterns'], [700, 30, 1.2, 'braziers']],
    FOREST: [[-120, -110, 1.25, 'west'], [140, 110, 1.25, 'east'], [300, -420, 1.0, 'edge']]
  };
  for (const arena in views) for (const tod of ['DAY', 'NIGHT']) for (const [x, y, z, tag] of views[arena]) {
    const url = await p.evaluate(([arena, tod, x, y, z]) => {
      window.requestAnimationFrame = () => 0; Date.now = () => 1700000000000;
      arenaTime[arena] = tod; setArena(arena); gameState = 'MENU';
      menuPreviewCamera = { x, y, zoom: z };
      renderArenaAndScene(canvas.getContext('2d'), canvas.width, canvas.height);
      return canvas.toDataURL('image/png');
    }, [arena, tod, x, y, z]);
    require('fs').writeFileSync(`tools/out/props-${arena.toLowerCase()}-${tag}-${tod.toLowerCase()}${sfx}.png`, Buffer.from(url.split(',')[1], 'base64'));
  }
  console.log('errors', errs); await b.close();
})();
