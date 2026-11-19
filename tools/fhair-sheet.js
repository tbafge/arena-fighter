// All 10 female hairstyles, big heads (2 rows x 5) + a 3/4 back-ish view row. usage: node tools/fhair-sheet.js out.png [MALE]
const { chromium } = require('playwright');
(async () => {
  const gender = process.argv[3] || 'FEMALE';
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1500, height: 1000 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(400);
  await p.evaluate((gender) => {
    window.requestAnimationFrame = () => 0; Date.now = () => 1700000000000;
    document.body.innerHTML = '<canvas id="fc" width="1500" height="1000"></canvas>';
    const c = document.getElementById('fc').getContext('2d');
    const g = c.createLinearGradient(0, 0, 0, 1000); g.addColorStop(0, '#3a3150'); g.addColorStop(1, '#221b30'); c.fillStyle = g; c.fillRect(0, 0, 1500, 1000);
    const cols = ['#f472b6', '#1b1424', '#e8d27a', '#7c2d12', '#e2e8f0', '#38bdf8', '#a3e635', '#7c3aed', '#f97316', '#111827'];
    for (let i = 0; i < 10; i++) {
      const cfg = Object.assign({}, fighterConfigs[gender === 'MALE' ? 0 : 1], { gender, hairId: i, outfitId: 0, classId: 'KENSEI', hairColor: cols[i] });
      const f = new Fighter(0, cfg); f.facing = Math.PI * 0.12; f.blinkTimer = 100; f.animTime = 40;
      for (let k = 0; k < 50; k++) updateSmoothRigKinematics(f, 'IDLE');
      const x = (i % 5) * 300, y = Math.floor(i / 5) * 500;
      c.save(); c.beginPath(); c.rect(x, y, 300, 500); c.clip();
      drawDonghuaFighter(c, f, x + 150, y + 1010, 8.6, false); c.restore();
      c.fillStyle = '#fff'; c.font = '700 14px sans-serif'; c.fillText('#' + i + ' ' + HAIRSTYLES[gender][i].name, x + 8, y + 18);
    }
  }, gender);
  await p.screenshot({ path: process.argv[2] });
  console.log('errors', errs); await b.close();
})();
