// Pose probe: render a fighter in IDLE with rig overrides. Usage: node tools/pose-probe.js out.png MALE '[{"armFront_shoulder":1}, ...]' [class]
const { chromium } = require('playwright');
const OUT = process.argv[2], G = process.argv[3] || 'MALE', SETS = JSON.parse(process.argv[4] || '[{}]'), CLS = process.argv[5] || 'KENSEI';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1800, height: 700 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').join(__dirname, '../index.html') + '?desktop'); await p.waitForTimeout(500);
  await p.evaluate(([G, SETS, CLS]) => {
    window.requestAnimationFrame = () => 0;
    document.body.innerHTML = '<canvas id="fc" width="1800" height="700"></canvas>';
    const c = document.getElementById('fc').getContext('2d'); c.fillStyle = '#211b33'; c.fillRect(0, 0, 1800, 700);
    ART_UPGRADE.hairV2 = true; ART_UPGRADE.bodyV2Male = true;
    const n = SETS.length, cw = 1800 / n;
    SETS.forEach((ov, i) => {
      const cfg = Object.assign({}, fighterConfigs[0], { classId: CLS, gender: G, outfitId: G === 'MALE' ? 1 : 1, hairId: G === 'MALE' ? 7 : 1, hairColor: '#2a2135', skinColor: '#e8c2a4' });
      const f = new Fighter(0, cfg); f.facing = Math.PI * 0.12; f.blinkTimer = 100; f.animTime = 40; f.hairSway = 0.1;
      for (let k = 0; k < 80; k++) updateSmoothRigKinematics(f, 'IDLE');
      Object.assign(f.rig, ov);
      drawDonghuaFighter(c, f, cw * i + cw / 2, 640, Math.min(5, cw / 60), false);
      c.font = '600 11px sans-serif'; c.fillStyle = '#fde68a'; c.textAlign = 'left'; c.fillText(JSON.stringify(ov).slice(0, 60), cw * i + 4, 14);
    });
  }, [G, SETS, CLS]);
  await p.screenshot({ path: OUT }); console.log('errors', errs); await b.close();
})();
