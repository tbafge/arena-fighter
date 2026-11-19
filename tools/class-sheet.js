const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1760, height: 600 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file:///home/user/arena-fighter/index.html');
  await p.waitForTimeout(300);
  await p.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    document.body.innerHTML = '<canvas id="fc" width="1760" height="600" style="background:#2a2238"></canvas>';
    const c = document.getElementById('fc').getContext('2d');
    const classes = ['KENSEI', 'ONMYO', 'TITAN', 'MIKO', 'MAGE', 'CLERIC', 'WHIPPER', 'GUNNER'];
    classes.forEach((cls, i) => {
      for (const row of [0, 1]) {
        const cfg = Object.assign({}, fighterConfigs[i % 2], { classId: cls });
        const f = new Fighter(0, cfg);
        f.facing = Math.PI * 0.12; f.blinkTimer = 100; f.animTime = 50;
        if (row === 1) {
          f.state = 'ATTACK2'; f.stateTimer = 9; f.stateDuration = 21; f.gunAim = f.facing;
          f.activeSlash = { classId: cls, step: 2, arc: 2.1, dir: -1, radius: f.classObj.range, life: 6, maxLife: 12, heavy: false };
          for (let k = 0; k < 30; k++) updateSmoothRigKinematics(f, 'ATTACK2');
        } else {
          for (let k = 0; k < 30; k++) updateSmoothRigKinematics(f, 'IDLE');
        }
        drawDonghuaFighter(c, f, 110 + i * 220, 260 + row * 300, 1.9, false);
      }
    });
  });
  await p.screenshot({ path: process.argv[2] });
  console.log('errors', errs); await b.close();
})();
