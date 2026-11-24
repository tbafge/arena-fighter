// BODY V2 review sheet: classic vs new body for one male look, several poses / facings, plus a zoomed close-up.
// Usage: node tools/body-v2-sheet.js out.png [outfitId=1] [hairId=1]
const { chromium } = require('playwright');
const OUT = process.argv[2] || 'tools/out/body-v2.png';
const OUTFIT = +(process.argv[3] || 1), HAIR = +(process.argv[4] || 1);
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1800, height: 1000 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').join(__dirname, '../index.html') + '?desktop'); await p.waitForTimeout(500);
  await p.evaluate(([OUTFIT, HAIR]) => {
    window.requestAnimationFrame = () => 0;
    const W = 1800, H = 1000;
    document.body.innerHTML = `<canvas id="fc" width="${W}" height="${H}"></canvas>`;
    const c = document.getElementById('fc').getContext('2d');
    const bg = c.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#2b2442'); bg.addColorStop(1, '#14101f');
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    const cfg = Object.assign({}, fighterConfigs[0], { classId: 'KENSEI', gender: 'MALE', outfitId: OUTFIT, hairId: HAIR, weaponSkin: 0,
      outfitColor: '#7f1d1d', underShirtColor: '#f8fafc', secondaryColor: '#1e293b', legwearColor: '#27272a', footwearColor: '#3f2a1d',
      trimColor: '#f59e0b', glowColor: '#fb923c', hairColor: '#1c1917', skinColor: '#e8c2a4', eyeColor: '#b45309' });
    const mk = (pose, facing, t = 40, st = 6) => { const f = new Fighter(0, cfg); f.facing = facing; f.blinkTimer = 100; f.animTime = t; f.hairSway = 0.12;
      f.state = pose; f.stateTimer = st; f.stateDuration = 20;
      for (let k = 0; k < 80; k++) updateSmoothRigKinematics(f, pose); return f; };
    const label = (t, x, y, sz = 20, col = '#fde68a') => { c.font = `800 ${sz}px sans-serif`; c.fillStyle = col; c.textAlign = 'center'; c.fillText(t, x, y); };
    const floor = (x, y, w = 70) => { c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(x, y, w, w * 0.2, 0, 0, Math.PI * 2); c.fill(); };
    const draw = (v2, pose, facing, x, y, s, t) => { ART_UPGRADE.bodyV2Male = v2; floor(x, y, 22 * s); drawDonghuaFighter(c, mk(pose, facing, t), x, y, s, false); };
    // big before / after (front 3/4)
    draw(false, 'IDLE', Math.PI * 0.12, 190, 900, 4.4); label('CLASSIC', 190, 60);
    draw(true, 'IDLE', Math.PI * 0.12, 560, 900, 4.4); label('BODY V2', 560, 60);
    // pose strip (V2): back 3/4, run, attack, launch, guard, game size
    const poses = [['IDLE', Math.PI * 1.12, 'back'], ['MOVE', Math.PI * 0.12, 'run'], ['ATTACK2', Math.PI * 0.12, 'attack'], ['HEAVY_LAUNCH', Math.PI * 0.12, 'launch'], ['GUARD', Math.PI * 0.12, 'guard']];
    poses.forEach(([pose, fa, name], i) => { const x = 880 + i * 190; draw(true, pose, fa, x, 470, 2.3, 30 + i * 7); label(name, x, 500, 16, '#cbd5e1'); });
    // in-game size (scale ~1.1) classic vs V2 side by side
    label('in-game size', 1300, 600, 16, '#cbd5e1');
    draw(false, 'IDLE', Math.PI * 0.12, 1180, 760, 1.15); draw(true, 'IDLE', Math.PI * 0.12, 1260, 760, 1.15);
    draw(false, 'MOVE', Math.PI * 0.12, 1360, 760, 1.15, 33); draw(true, 'MOVE', Math.PI * 0.12, 1440, 760, 1.15, 33);
    label('classic / V2', 1310, 800, 14, '#94a3b8');
    ART_UPGRADE.bodyV2Male = false;
  }, [OUTFIT, HAIR]);
  await p.screenshot({ path: OUT });
  console.log('errors', errs); await b.close();
})();
