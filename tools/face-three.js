// Male faces side by side: LIVE (original) / REFERENCE (V2) / ALT (12s). usage: node tools/face-three.js out.png
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1500, height: 1290 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(400);
  await p.evaluate(() => {
    window.requestAnimationFrame = () => 0; Date.now = () => 1700000000000;
    document.body.innerHTML = '<canvas id="fc" width="1500" height="1290"></canvas>';
    const c = document.getElementById('fc').getContext('2d');
    const g = c.createLinearGradient(0, 0, 0, 1290); g.addColorStop(0, '#3a3150'); g.addColorStop(1, '#221b30'); c.fillStyle = g; c.fillRect(0, 0, 1500, 1290);
    const V = [{ hairId: 0, outfitId: 0, eyeColor: '#38bdf8' }, { hairId: 2, outfitId: 3, eyeColor: '#f59e0b', hairColor: '#e8d27a' }, { hairId: 5, outfitId: 5, eyeColor: '#22c55e', hairColor: '#7c2d12' },
               { hairId: 1, outfitId: 1, eyeColor: '#a78bfa', hairColor: '#e11d48' }, { hairId: 3, outfitId: 0, pose: 'ATTACK2', eyeColor: '#38bdf8' }, { hairId: 3, outfitId: 1, pose: 'HITSTUN', eyeColor: '#38bdf8' }];
    const rows = [['LIVE (original)', s => { ART_UPGRADE.faceV2Male = false; ART_UPGRADE.maleFaceStyle = 'v2'; }],
                  ['YOUR REFERENCE (V2)', s => { ART_UPGRADE.faceV2Male = true; ART_UPGRADE.maleFaceStyle = 'v2'; }],
                  ["MY TAKE (heroic)", s => { ART_UPGRADE.faceV2Male = true; ART_UPGRADE.maleFaceStyle = 'alt'; }]];
    rows.forEach(([label, set], r) => V.forEach((v, i) => {
      set();
      const cfg = Object.assign({}, fighterConfigs[0], { gender: 'MALE', classId: 'KENSEI' }, v);
      const f = new Fighter(0, cfg); f.facing = Math.PI * 0.12; f.blinkTimer = 100; f.animTime = 40;
      const ps = v.pose || 'IDLE'; f.state = ps; f.stateDuration = 24; f.stateTimer = 9;
      for (let k = 0; k < 50; k++) updateSmoothRigKinematics(f, ps);
      c.save(); c.beginPath(); c.rect(i * 250, r * 430, 250, 430); c.clip();
      drawDonghuaFighter(c, f, 125 + i * 250 + (ps === 'HITSTUN' ? 90 : 0), r * 430 + 860, 8.2, false); c.restore();
      if (i === 0) { c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillRect(0, r * 430, 250, 28); c.fillStyle = '#fde68a'; c.font = '800 15px sans-serif'; c.fillText(label, 10, r * 430 + 19); }
    }));
    ART_UPGRADE.faceV2Male = true; ART_UPGRADE.maleFaceStyle = 'v2';
  });
  await p.screenshot({ path: process.argv[2] });
  console.log('errors', errs); await b.close();
})();
