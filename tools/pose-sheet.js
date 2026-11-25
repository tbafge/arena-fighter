// Idle pose sheet: default + the 3 gacha poses of a gender. Usage: node tools/pose-sheet.js out.png MALE [class=KENSEI]
const { chromium } = require('playwright');
const OUT = process.argv[2], G = process.argv[3] || 'MALE', CLS = process.argv[4] || 'KENSEI';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1600, height: 760 }, deviceScaleFactor: 1 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').join(__dirname, '../index.html') + '?desktop'); await p.waitForTimeout(500);
  await p.evaluate(([G, CLS]) => {
    window.requestAnimationFrame = () => 0;
    document.body.innerHTML = '<canvas id="fc" width="1600" height="760"></canvas>';
    const c = document.getElementById('fc').getContext('2d'); c.fillStyle = '#211b33'; c.fillRect(0, 0, 1600, 760);
    ART_UPGRADE.hairV2 = true; ART_UPGRADE.bodyV2Male = true; ART_UPGRADE.hairV2Female = true; ART_UPGRADE.bodyV2Female = true;
    simHuman[0] = true;
    const ids = [0].concat(Object.keys(IDLE_POSES).map(Number).filter(i => IDLE_POSES[i].gender === G));
    ids.forEach((id, i) => {
      const cfg = Object.assign({}, fighterConfigs[0], { classId: CLS, gender: G, outfitId: G === 'MALE' ? 2 : 0, hairId: G === 'MALE' ? 7 : 1, poseId: id, hairColor: '#2a2135', skinColor: '#e8c2a4' });
      const f = new Fighter(0, cfg); f.facing = Math.PI * 0.12; f.blinkTimer = 100; f.animTime = 40; f.hairSway = 0.1;
      for (let k = 0; k < 90; k++) { f.animTime++; updateSmoothRigKinematics(f, 'IDLE'); }
      c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(200 + i * 400, 690, 90, 18, 0, 0, Math.PI * 2); c.fill();
      drawDonghuaFighter(c, f, 200 + i * 400, 690, 4.0, false);
      c.font = '800 20px sans-serif'; c.fillStyle = '#fde68a'; c.textAlign = 'center'; c.fillText(id ? IDLE_POSES[id].name : 'Default', 200 + i * 400, 30);
    });
  }, [G, CLS]);
  await p.screenshot({ path: OUT }); console.log('errors', errs); await b.close();
})();
