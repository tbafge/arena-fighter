// usage: node face-shot.js out.png
const { chromium } = require('playwright');
const out = process.argv[2];
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1500, height: 520 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file:///home/user/arena-fighter/index.html');
  await p.waitForTimeout(400);
  await p.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    document.body.innerHTML = '<canvas id="fc" width="1500" height="520" style="background:#2a2238"></canvas>';
    const c = document.getElementById('fc').getContext('2d');
    const variants = [
      { gender: 'MALE', hairId: 0, outfitId: 0 }, { gender: 'MALE', hairId: 2, outfitId: 3 }, { gender: 'MALE', hairId: 5, outfitId: 5 },
      { gender: 'MALE', hairId: 7, outfitId: 2 }, { gender: 'FEMALE', hairId: 2, outfitId: 1 }
    ];
    variants.forEach((v, i) => {
      const cfg = Object.assign({}, fighterConfigs[v.gender === 'MALE' ? 0 : 1], v, { classId: 'KENSEI' });
      const f = new Fighter(0, cfg);
      f.facing = Math.PI * 0.12; f.blinkTimer = 100;
      for (let k = 0; k < 40; k++) updateSmoothRigKinematics(f, 'IDLE');
      drawDonghuaFighter(c, f, 150 + i * 300, 760, 6.2, false);
    });
  });
  await p.screenshot({ path: out });
  console.log('errors', errs);
  await b.close();
})();
