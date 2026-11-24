// BODY V2 parts sheet: face close-up (classic FACE V2 vs FACE V3), expressions, and hand / foot close-ups.
// Usage: node tools/body-v2-parts.js out.png [outfit=1] [hair=1] [class=KENSEI]
const { chromium } = require('playwright');
const OUT = process.argv[2] || 'tools/out/body-v2-parts.png';
const OUTFIT = +(process.argv[3] || 1), HAIR = +(process.argv[4] || 1), CLS = process.argv[5] || 'KENSEI';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1800, height: 1000 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').join(__dirname, '../index.html') + '?desktop'); await p.waitForTimeout(500);
  await p.evaluate(([OUTFIT, HAIR, CLS]) => {
    window.requestAnimationFrame = () => 0;
    document.body.innerHTML = '<canvas id="fc" width="1800" height="1000"></canvas>';
    const C = document.getElementById('fc').getContext('2d');
    C.fillStyle = '#211b33'; C.fillRect(0, 0, 1800, 1000);
    const cfg = Object.assign({}, fighterConfigs[0], { classId: CLS, gender: 'MALE', outfitId: OUTFIT, hairId: HAIR, weaponSkin: 0,
      outfitColor: '#7f1d1d', underShirtColor: '#f8fafc', secondaryColor: '#1e293b', legwearColor: '#27272a', footwearColor: '#5b3a24',
      trimColor: '#f59e0b', glowColor: '#fb923c', hairColor: '#1c1917', skinColor: '#e8c2a4', eyeColor: '#b45309' });
    const mk = (pose = 'IDLE', blink = false) => { const f = new Fighter(0, cfg); f.facing = Math.PI * 0.12; f.blinkTimer = blink ? -1 : 100; f.animTime = 40; f.hairSway = 0.08;
      f.state = pose; f.stateTimer = 8; f.stateDuration = 20; for (let k = 0; k < 80; k++) updateSmoothRigKinematics(f, pose); return f; };
    // draw a fighter into a panel, scaled so that world point (wx, wy) lands at the panel centre
    const panel = (x, y, w, h, v2, pose, scale, wx, wy, title, blink) => {
      C.save(); C.beginPath(); C.rect(x, y, w, h); C.clip();
      C.fillStyle = '#2a2342'; C.fillRect(x, y, w, h);
      ART_UPGRADE.bodyV2Male = v2;
      drawDonghuaFighter(C, mk(pose, blink), x + w / 2 - wx * scale, y + h / 2 - wy * scale, scale, false);
      C.restore();
      C.strokeStyle = '#4b3f6b'; C.lineWidth = 2; C.strokeRect(x, y, w, h);
      C.font = '800 18px sans-serif'; C.fillStyle = '#fde68a'; C.textAlign = 'left'; C.fillText(title, x + 10, y + 24);
    };
    // faces (classic head centre ~(1, -74); V2 head is 0.8x and higher, so zoom more)
    panel(10, 10, 560, 600, false, 'IDLE', 17, 2, -72, 'CLASSIC FACE');
    panel(580, 10, 560, 600, true, 'IDLE', 21.25, 2, -85.6, 'FACE V3 (BODY V2)');
    // expressions (V3)
    panel(1150, 10, 315, 295, true, 'HURT', 8, 2, -80, 'hurt');
    panel(1475, 10, 315, 295, true, 'ATTACK2', 8, 4, -80, 'shout');
    panel(1150, 315, 315, 295, true, 'IDLE', 11, 2, -85.6, 'blink', true);
    panel(1475, 315, 315, 295, false, 'IDLE', 9, 2, -72, 'classic (same zoom)');
    // hands + feet (row 2): grip hand (Kensei), open casting hand (Onmyo), feet
    panel(10, 620, 440, 370, false, 'IDLE', 22, 4.2, -33, 'classic hand');
    panel(460, 620, 440, 370, true, 'IDLE', 22, 5, -45, 'V2 grip hand');
    cfg.classId = 'ONMYO';
    panel(910, 620, 440, 370, true, 'IDLE', 22, 6.5, -42, 'V2 open hand (Onmyo)');
    cfg.classId = CLS;
    panel(1360, 620, 430, 175, false, 'IDLE', 14, 0, 8, 'classic feet');
    panel(1360, 805, 430, 185, true, 'IDLE', 14, 0, 8, 'V2 feet');
    ART_UPGRADE.bodyV2Male = false;
  }, [OUTFIT, HAIR, CLS]);
  await p.screenshot({ path: OUT, clip: { x: 0, y: 0, width: 1800, height: 620 } });
  await p.screenshot({ path: OUT.replace(/\.png$/, '-hands-feet.png'), clip: { x: 0, y: 615, width: 1800, height: 380 } });
  console.log('errors', errs); await b.close();
})();
