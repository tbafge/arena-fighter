// Sheet of the wave-2 gacha outfits (M13 / F13), several facings + a walk pose.  Usage: node tools/gacha2-sheet.js out.png
const { chromium } = require('playwright');
const OUT = process.argv[2] || 'tools/out/gacha2.png';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').join(__dirname, '../index.html') + '?desktop'); await p.waitForTimeout(500);
  await p.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    const W = 1600, H = 900;
    document.body.innerHTML = `<canvas id="fc" width="${W}" height="${H}"></canvas>`;
    const c = document.getElementById('fc').getContext('2d');
    const bg = c.createRadialGradient(W / 2, H * 0.45, 80, W / 2, H * 0.5, 900); bg.addColorStop(0, '#2d2350'); bg.addColorStop(1, '#0c0916');
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    const mk = (g, oid, cls, hair, pose, facing, t) => {
      const cfg = Object.assign({}, fighterConfigs[0], { gender: g, name: 'X', classId: cls, outfitId: oid, hairId: hair, weaponSkin: 0 }, GACHA_OUTFIT_PRESETS[(g === 'MALE' ? 'M' : 'F') + oid],
        g === 'MALE' ? { hairColor: '#e5e7eb', skinColor: '#f1d5c3', eyeColor: '#c084fc' } : { hairColor: '#f1f5f9', skinColor: '#fdeee6', eyeColor: '#60a5fa' });
      const f = new Fighter(0, cfg); f.facing = facing; f.blinkTimer = 100; f.animTime = t; f.hairSway = 0.15;
      for (let k = 0; k < 80; k++) updateSmoothRigKinematics(f, pose); return f;
    };
    const floor = (x, y) => { c.fillStyle = 'rgba(0,0,0,0.4)'; c.beginPath(); c.ellipse(x, y, 80, 15, 0, 0, Math.PI * 2); c.fill(); };
    const label = (t, x, y, sz, col) => { c.font = `800 ${sz}px sans-serif`; c.fillStyle = col; c.textAlign = 'center'; c.fillText(t, x, y); };
    const G = 790, S = 3.0;
    [[200, 'MALE', 13, 'KENSEI', 8, 'IDLE', Math.PI * 1.12], [500, 'MALE', 13, 'TITAN', 8, 'IDLE', Math.PI * 0.12], [790, 'MALE', 13, 'KENSEI', 8, 'RUN', Math.PI * 1.0],
     [1050, 'FEMALE', 13, 'FAN', 4, 'IDLE', Math.PI * 1.12], [1330, 'FEMALE', 13, 'MAGE', 4, 'IDLE', Math.PI * 0.12]].forEach(([x, g, o, cls, h, pose, fa]) => {
      floor(x, G); drawDonghuaFighter(c, mk(g, o, cls, h, pose, fa, 60), x, G, S, false);
    });
    label('ABYSSAL DRAGON SOVEREIGN', 500, 70, 30, '#d8b4fe');
    label('STARFALL ORACLE', 1190, 70, 30, '#bfdbfe');
  });
  await p.screenshot({ path: OUT });
  console.log('errors', errs); await b.close();
})();
