// Gunner pistol hold in non-shooting poses (both genders, 3 weapon styles). usage: node tools/gunner-hold.js out.png
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1600, height: 760 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(400);
  const data = await p.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    const W = 1600, H = 760;
    const c = document.createElement('canvas'); c.width = W; c.height = H; const ctx = c.getContext('2d');
    ctx.fillStyle = '#2a2238'; ctx.fillRect(0, 0, W, H);
    const poses = ['IDLE', 'MOVE', 'DASH', 'PARRY', 'IDLE', 'MOVE', 'ATTACK2', 'HITSTUN'];
    [0, 1].forEach(row => poses.forEach((ps, i) => {
      const cfg = Object.assign({}, fighterConfigs[row], { classId: 'GUNNER', gender: row ? 'FEMALE' : 'MALE', weaponSkin: i % 3 });
      const f = new Fighter(0, cfg); f.animTime = 37; f.blinkTimer = 100; f.facing = 0.3;
      f.state = ps; f.stateDuration = 24; f.stateTimer = 9;
      for (let k = 0; k < 50; k++) { f.animTime++; updateSmoothRigKinematics(f, ps); }
      drawDonghuaFighter(ctx, f, 100 + i * 195, 340 + row * 370, 1.5, false);
      ctx.fillStyle = '#fff'; ctx.font = '12px sans-serif'; ctx.fillText(ps, 70 + i * 195, 30 + row * 370);
    }));
    return c.toDataURL('image/png');
  });
  require('fs').writeFileSync(process.argv[2], Buffer.from(data.split(',')[1], 'base64'));
  console.log('errors', errs); await b.close();
})();
