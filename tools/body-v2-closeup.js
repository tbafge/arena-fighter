// BODY V2 close-up: classic vs V2 torso / arms / neck at high zoom.  Usage: node tools/body-v2-closeup.js out.png [outfit=1] [hair=1]
const { chromium } = require('playwright');
const OUT = process.argv[2] || 'tools/out/body-v2-closeup.png';
const OUTFIT = +(process.argv[3] || 1), HAIR = +(process.argv[4] || 1);
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1600, height: 1000 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').join(__dirname, '../index.html') + '?desktop'); await p.waitForTimeout(500);
  await p.evaluate(([OUTFIT, HAIR]) => {
    window.requestAnimationFrame = () => 0;
    document.body.innerHTML = '<canvas id="fc" width="1600" height="1000"></canvas>';
    const c = document.getElementById('fc').getContext('2d');
    c.fillStyle = '#211b33'; c.fillRect(0, 0, 1600, 1000);
    const cfg = Object.assign({}, fighterConfigs[0], { classId: 'ONMYO', gender: 'MALE', outfitId: OUTFIT, hairId: HAIR, weaponSkin: 0,
      outfitColor: '#7f1d1d', underShirtColor: '#f8fafc', secondaryColor: '#1e293b', legwearColor: '#27272a', footwearColor: '#3f2a1d',
      trimColor: '#f59e0b', glowColor: '#fb923c', hairColor: '#1c1917', skinColor: '#e8c2a4', eyeColor: '#b45309' });
    const mk = (pose = 'IDLE') => { const f = new Fighter(0, cfg); f.facing = Math.PI * 0.12; f.blinkTimer = 100; f.animTime = 40; f.hairSway = 0.1; f.state = pose; f.stateTimer = 8; f.stateDuration = 20;
      for (let k = 0; k < 80; k++) updateSmoothRigKinematics(f, pose); return f; };
    ART_UPGRADE.bodyV2Male = false; drawDonghuaFighter(c, mk('ULTIMATE'), 330, 1000, 8.5, false);
    ART_UPGRADE.bodyV2Male = true; drawDonghuaFighter(c, mk('ULTIMATE'), 880, 1090, 8.5, false);
    drawDonghuaFighter(c, mk('IDLE'), 1360, 1090, 5.2, false);
    ART_UPGRADE.bodyV2Male = false;
    c.font = '800 26px sans-serif'; c.fillStyle = '#fde68a'; c.textAlign = 'center';
    c.fillText('CLASSIC', 330, 40); c.fillText('BODY V2', 880, 40); c.fillText('BODY V2 · idle', 1360, 40);
  }, [OUTFIT, HAIR]);
  await p.screenshot({ path: OUT });
  console.log('errors', errs); await b.close();
})();
