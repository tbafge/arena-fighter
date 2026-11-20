// All 10 gacha weapons held by a fighter.  Usage: node tools/gacha-weapons-sheet.js out.png
const { chromium } = require('playwright');
const OUT = process.argv[2] || 'tools/out/gacha-weapons.png';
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
    const classes = Object.keys(GACHA_WEAPONS);
    classes.forEach((cls, i) => {
      const x = 160 + (i % 5) * 320, y = i < 5 ? 400 : 830;
      const cfg = Object.assign({}, fighterConfigs[0], { classId: cls, weaponSkin: 3, outfitId: 9, gender: i % 2 ? 'FEMALE' : 'MALE', hairId: 1 });
      const f = new Fighter(0, cfg); f.facing = Math.PI * 0.15; f.blinkTimer = 100; f.animTime = 50 + i * 13;
      for (let k = 0; k < 60; k++) updateSmoothRigKinematics(f, 'IDLE');
      c.fillStyle = 'rgba(0,0,0,0.4)'; c.beginPath(); c.ellipse(x, y, 70, 13, 0, 0, Math.PI * 2); c.fill();
      drawDonghuaFighter(c, f, x, y, 2.8, false);
      c.font = '800 20px sans-serif'; c.fillStyle = GACHA_WEAPONS[cls][1]; c.textAlign = 'center'; c.fillText(GACHA_WEAPONS[cls][0], x, y + 40);
    });
  });
  await p.screenshot({ path: OUT });
  console.log('errors', errs); await b.close();
})();
