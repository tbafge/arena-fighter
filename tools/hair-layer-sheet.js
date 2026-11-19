// All hairstyles of one gender (after the shoulder-line split of the front hair). usage: node tools/hair-layer-sheet.js FEMALE|MALE out
const { chromium } = require('playwright');
(async () => {
  const g = process.argv[2] || 'FEMALE';
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1600, height: 420 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html') + '?desktop'); await p.waitForTimeout(600);
  await p.evaluate((g) => {
    window.requestAnimationFrame = () => 0; renderArenaAndScene = function () {};
    [...document.body.children].forEach(el => { if (el.id !== 'gameCanvas') el.style.display = 'none'; });
    const c = document.getElementById('gameCanvas'); c.width = 1600; c.height = 420; const ctx = c.getContext('2d');
    ctx.fillStyle = '#1d1430'; ctx.fillRect(0, 0, 1600, 420);
    gameState = 'FORGE'; forgePose = 'IDLE';
    HAIRSTYLES[g].forEach((h, i) => {
      const f = new Fighter(0, Object.assign({}, fighterConfigs[g === 'FEMALE' ? 1 : 0], { gender: g, hairId: h.id, outfitId: 1, classId: 'KENSEI', hairColor: '#e11d48' }));
      f.facing = 0.15; for (let k = 0; k < 20; k++) updateSmoothRigKinematics(f, 'IDLE');
      drawDonghuaFighter(ctx, f, 80 + i * 158, 390, 2.3, false);
      ctx.fillStyle = '#cbd5e1'; ctx.font = '700 11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(h.name, 80 + i * 158, 412);
    });
  }, g);
  await p.screenshot({ path: `tools/out/${process.argv[3] || 'hairs'}.png` });
  console.log('errors', errs); await b.close();
})();
