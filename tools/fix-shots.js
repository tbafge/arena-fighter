// Close-ups: Shrine back-left corner (sakura tree + lantern + brazier) and the Forest world-tree. usage: node tools/fix-shots.js <suffix>
const { chromium } = require('playwright');
(async () => {
  const sfx = process.argv[2] || '';
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 900, height: 600 } });
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(400);
  const shots = [['SHRINE', 'DAY', -725, -500, 90, 2.0, 'shrine-corner'], ['SHRINE', 'NIGHT', -725, -500, 90, 2.0, 'shrine-corner-n'],
                 ['FOREST', 'DAY', -495, -495, 160, 1.3, 'forest-tree'], ['FOREST', 'NIGHT', -495, -495, 160, 1.3, 'forest-tree-n']];
  for (const [arena, tod, x, y, z, zoom, tag] of shots) {
    const u = await p.evaluate(([arena, tod, x, y, z, zoom]) => { window.requestAnimationFrame = () => 0; Date.now = () => 1700000000000;
      arenaTime[arena] = tod; setArena(arena); gameState = 'MENU';
      const i = toIso(x, y, z); menuPreviewCamera = { x: i.isoX, y: i.isoY, zoom };
      renderArenaAndScene(canvas.getContext('2d'), canvas.width, canvas.height); return canvas.toDataURL(); }, [arena, tod, x, y, z, zoom]);
    require('fs').writeFileSync(`tools/out/fix-${tag}${sfx}.png`, Buffer.from(u.split(',')[1], 'base64'));
  }
  await b.close();
})();
