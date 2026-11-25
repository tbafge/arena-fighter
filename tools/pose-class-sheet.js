// Male idle poses x every class weapon. Usage: node tools/pose-class-sheet.js out.png [poseIds=0,1,2,3] [classes]
const { chromium } = require('playwright');
const G = process.env.G || 'MALE', OUT = process.argv[2], IDS = (process.argv[3] || '0,1,2,3').split(',').map(Number), CL = process.argv[4] ? process.argv[4].split(',') : null;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 2000, height: 1400 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').join(__dirname, '../index.html') + '?desktop'); await p.waitForTimeout(500);
  await p.evaluate(([IDS, CL, G]) => {
    window.requestAnimationFrame = () => 0;
    document.body.innerHTML = '<canvas id="fc" width="2000" height="1400"></canvas>';
    const c = document.getElementById('fc').getContext('2d'); c.fillStyle = '#211b33'; c.fillRect(0, 0, 2000, 1400);
    ART_UPGRADE.hairV2 = true; ART_UPGRADE.bodyV2Male = true; ART_UPGRADE.hairV2Female = true; ART_UPGRADE.bodyV2Female = true; simHuman[0] = true;
    const classes = CL || CLASSES.map(k => k.id);
    const cw = 2000 / classes.length, rh = 1400 / IDS.length, s = rh / 150;
    IDS.forEach((id, row) => classes.forEach((cls, col) => {
      const cfg = Object.assign({}, fighterConfigs[0], { classId: cls, gender: G, outfitId: G === 'MALE' ? 2 : 1, hairId: G === 'MALE' ? 7 : 1, poseId: id, weaponSkin: 0, hairColor: '#2a2135', skinColor: '#e8c2a4' });
      const f = new Fighter(0, cfg); f.facing = Math.PI * 0.12; f.blinkTimer = 100; f.animTime = 40; f.hairSway = 0.1;
      for (let k = 0; k < 90; k++) { f.animTime++; updateSmoothRigKinematics(f, 'IDLE'); }
      const fy = rh * row + rh - 70; c.strokeStyle = 'rgba(253,230,138,0.35)'; c.beginPath(); c.moveTo(cw * col + 10, fy); c.lineTo(cw * col + cw - 10, fy); c.stroke();
      drawDonghuaFighter(c, f, cw * col + cw * 0.45, fy, s, false);
      if (row === 0) { c.font = '700 13px sans-serif'; c.fillStyle = '#fde68a'; c.textAlign = 'center'; c.fillText(cls, cw * col + cw / 2, 14); }
      if (col === 0) { c.font = '700 13px sans-serif'; c.fillStyle = '#a5b4fc'; c.textAlign = 'left'; c.fillText(id ? IDLE_POSES[id].name : 'Default', 4, rh * row + 30); }
    }));
  }, [IDS, CL, G]);
  await p.screenshot({ path: OUT }); console.log('errors', errs); await b.close();
})();
