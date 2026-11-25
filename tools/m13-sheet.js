// Abyssal Dragon Sovereign close-up: aura over time + arm tattoo zoom.  Usage: node tools/m13-sheet.js out.png
const { chromium } = require('playwright');
const OUT = process.argv[2] || 'tools/out/m13.png';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').join(__dirname, '../index.html') + '?desktop'); await p.waitForTimeout(500);
  await p.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    const W = 1600, H = 900;
    document.body.innerHTML = `<canvas id="fc" width="${W}" height="${H}"></canvas>`;
    const c = document.getElementById('fc').getContext('2d');
    c.fillStyle = '#1b1530'; c.fillRect(0, 0, W, H);
    const mk = (facing, t) => {
      const cfg = Object.assign({}, fighterConfigs[0], { gender: 'MALE', name: 'X', classId: 'KENSEI', outfitId: 13, hairId: 8, weaponSkin: 0 }, GACHA_OUTFIT_PRESETS.M13,
        { hairColor: '#e5e7eb', skinColor: '#f1d5c3', eyeColor: '#c084fc' });
      const f = new Fighter(0, cfg); f.facing = facing; f.blinkTimer = 100; f.animTime = t; f.hairSway = 0.15;
      for (let k = 0; k < 80; k++) updateSmoothRigKinematics(f, 'IDLE'); return f;
    };
    [[180, 0, 1.12], [480, 70, 0.12], [780, 140, 0.5]].forEach(([x, t, fa]) => drawDonghuaFighter(c, mk(Math.PI * fa, t), x, 520, 2.6, false));
    c.save(); c.translate(1000, -1000); drawDonghuaFighter(c, mk(Math.PI * 1.12, 30), 260, 1980, 6.5, false); c.restore();
  });
  await p.screenshot({ path: OUT });
  console.log('errors', errs); await b.close();
})();
