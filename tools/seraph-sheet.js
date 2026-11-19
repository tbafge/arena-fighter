// Seraph's Grace (female gacha outfit 12): poses / facings sheet. usage: node tools/seraph-sheet.js [out] [scale]
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1500, height: 620 }, deviceScaleFactor: +(process.argv[3] || 1) });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html') + '?desktop'); await p.waitForTimeout(600);
  if (process.argv[5] === 'male') await p.evaluate((o) => { window.__male = true; if (o) Object.assign(window, JSON.parse(o)); }, process.env.CFG || '');
  if (process.argv[4] === 'zoom') await p.evaluate((zp) => { window.__poses = (zp === 'atk') ? [['ATTACK', 0.15], ['AIR', 0.15]] : [['IDLE', 0.15], ['IDLE', Math.PI * 1.15]]; window.__S = 4.9; window.__step = 720; window.__x0 = 380; }, process.env.ZP || '');
  await p.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    renderArenaAndScene = function () {}; // keep the game loop from painting over the sheet
    [...document.body.children].forEach(el => { if (el.id !== 'gameCanvas') el.style.display = 'none'; });
    const c = document.getElementById('gameCanvas'); c.width = 1500; c.height = 620;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 620); g.addColorStop(0, '#2a1b4a'); g.addColorStop(1, '#120a22'); ctx.fillStyle = g; ctx.fillRect(0, 0, 1500, 620);
    const cfg = window.__male ? Object.assign({}, fighterConfigs[0], { gender: 'MALE', outfitId: 12, hairId: +(window.__hair || 6), classId: window.__cls || 'KENSEI', skinColor: window.__skin || '#d69c78', hairColor: window.__hairCol || '#181524', eyeColor: '#38bdf8' }, GACHA_OUTFIT_PRESETS.M12)
      : Object.assign({}, fighterConfigs[1], { gender: 'FEMALE', outfitId: 12, hairId: 1, classId: 'CLERIC', skinColor: '#ffefe8', hairColor: '#f8e7c4', eyeColor: '#38bdf8' }, GACHA_OUTFIT_PRESETS.F12);
    const poses = (window.__poses || [['IDLE', 0.15], ['IDLE', Math.PI * 1.15], ['MOVE', 0.15], ['ATTACK', 0.15], ['GUARD', 0.15], ['AIR', 0.15]]);
    poses.forEach(([pose, facing], i) => {
      const f = new Fighter(0, cfg); f.facing = facing; f.state = pose === 'AIR' ? 'AIR_ATTACK1' : (pose === 'ATTACK' ? 'ATTACK1' : pose); f.stateTimer = 6; f.animTime = 40 + i * 13;
      if (pose === 'AIR') f.z = 40;
      gameState = 'FORGE'; forgePose = pose === 'AIR' ? 'IDLE' : (pose === 'ATTACK' ? 'ATTACK' : (pose === 'GUARD' ? 'PARRY' : (pose === 'MOVE' ? 'STRIDE' : 'IDLE')));
      for (let k = 0; k < 30; k++) updateSmoothRigKinematics(f, forgePose);
      const S = window.__S || 3.3, step = window.__step || 248, x0 = window.__x0 || 130;
      drawDonghuaFighter(ctx, f, x0 + i * step, 560 - (pose === 'AIR' ? 40 : 0), S, false);
      ctx.fillStyle = '#cbd5e1'; ctx.font = '700 15px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(pose + (facing > 1 ? ' (left)' : ''), (window.__x0 || 130) + i * (window.__step || 248), 600);
    });
  });
  await p.screenshot({ path: `tools/out/${process.argv[2] || 'seraph'}.png` });
  console.log('errors', errs);
  await b.close();
})();
