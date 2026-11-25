// Female BODY V2 review: classic vs V2 for a few outfits. Usage: node tools/female-v2-sheet.js out.png [outfits=0,1,2,3] [hairV2=0] [cls=KENSEI]
const { chromium } = require('playwright');
const OUT = process.argv[2], IDS = (process.argv[3] || '0,1,2,3').split(',').map(Number), HV2 = process.argv[4] === '1', CLS = process.argv[5] || 'KENSEI';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1800, height: 1000 }, deviceScaleFactor: 1 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').join(__dirname, '../index.html') + '?desktop'); await p.waitForTimeout(500);
  await p.evaluate(([IDS, HV2, CLS]) => {
    window.requestAnimationFrame = () => 0;
    document.body.innerHTML = '<canvas id="fc" width="1800" height="1000"></canvas>';
    const c = document.getElementById('fc').getContext('2d'); c.fillStyle = '#211b33'; c.fillRect(0, 0, 1800, 1000);
    ART_UPGRADE.hairV2 = HV2; ART_UPGRADE.hairV2Female = HV2;
    const cw = 1800 / IDS.length;
    IDS.forEach((id, i) => {
      const cfg = Object.assign({}, fighterConfigs[1], { classId: CLS, gender: 'FEMALE', outfitId: id, hairId: 1, weaponSkin: 0 });
      const mk = fa => { const f = new Fighter(1, cfg); f.facing = fa; f.blinkTimer = 100; f.animTime = 40; f.hairSway = 0.1; for (let k = 0; k < 80; k++) updateSmoothRigKinematics(f, 'IDLE'); return f; };
      ART_UPGRADE.bodyV2Female = false; drawDonghuaFighter(c, mk(Math.PI * 0.12), cw * i + cw * 0.3, 880, 4.1, false);
      ART_UPGRADE.bodyV2Female = true; drawDonghuaFighter(c, mk(Math.PI * 0.12), cw * i + cw * 0.72, 880, 4.1, false);
      c.font = '700 15px sans-serif'; c.fillStyle = '#fde68a'; c.textAlign = 'center'; c.fillText(`${id} · ${OUTFITS.FEMALE[id].name}  (classic | V2)`, cw * i + cw / 2, 20);
    });
    ART_UPGRADE.bodyV2Female = false;
  }, [IDS, HV2, CLS]);
  await p.screenshot({ path: OUT }); console.log('errors', errs); await b.close();
})();
