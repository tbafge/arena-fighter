// Weapon styles sheet. usage: node tools/weapon-skins-sheet.js <prefix>
//  -> <prefix>-closeup.png (each weapon alone, 3 styles), <prefix>-held-1.png / -held-2.png (in hand, idle),
//     <prefix>-action.png (attack poses, whip/pistol extended)
const { chromium } = require('playwright');
const prefix = process.argv[2] || 'tools/out/wskins';
const CL = (process.argv[3] || 'KENSEI,TITAN,ONMYO,MIKO,MAGE,CLERIC,WHIPPER,GUNNER,REAPER,FAN').split(',');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1500, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html'));
  await p.waitForTimeout(400);
  const setup = async (w, h) => p.evaluate(([w, h]) => {
    window.requestAnimationFrame = () => 0; Date.now = () => 1700000000000;
    document.body.innerHTML = `<canvas id="fc" width="${w}" height="${h}"></canvas>`;
    const c = document.getElementById('fc').getContext('2d');
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3a3150'); g.addColorStop(1, '#221b30');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  }, [w, h]);
  // close-ups
  {
    const RH = { MIKO: 190, MAGE: 120, REAPER: 170, FAN: 150 }; const rowY = []; let yy = 70; CL.forEach(c => { const h = RH[c] || 118; rowY.push(yy + (h - 118) / 2); yy += h; }); const W = 1500, H = yy;
    await setup(W, H);
    await p.evaluate(([CL, W, rowY]) => {
      const c = document.getElementById('fc').getContext('2d');
      c.fillStyle = '#e2e8f0'; c.font = '700 16px sans-serif'; c.textAlign = 'center';
      CL.forEach((cls, row) => {
        WEAPON_SKIN_NAMES[cls].forEach((nm, k) => {
          const cx = 210 + k * 430, cy = rowY[row];
          c.save(); c.translate(cx - (cls === 'GUNNER' ? 60 : cls === 'ONMYO' || cls === 'CLERIC' ? 70 : 140), cy); c.scale(cls === 'GUNNER' ? 5 : 3, cls === 'GUNNER' ? 5 : 3);
          const slash = cls === 'WHIPPER' ? { classId: 'WHIPPER', life: 9, maxLife: 18 } : null;
          _weaponSkin = k;
          drawClassWeapon(c, cls, '#f5c542', '#38bdf8', 40, '#0b0710', slash);
          _weaponSkin = 0;
          c.restore();
          c.fillStyle = '#e2e8f0'; c.fillText(nm + (k === 0 ? ' (default)' : ''), cx, cy + (cls === 'MIKO' ? 88 : 52));
        });
      });
    }, [CL, W, rowY]);
    await p.setViewportSize({ width: W, height: H });
    await p.screenshot({ path: prefix + '-closeup.png' });
  }
  const held = async (file, classes, pose, scale, colH, label) => {
    const W = 1500, H = classes.length * colH;
    await setup(W, H);
    await p.evaluate(([classes, pose, scale, colH, label]) => {
      const c = document.getElementById('fc').getContext('2d');
      classes.forEach((cls, row) => {
        for (let k = 0; k < 3; k++) {
          const cfg = Object.assign({}, fighterConfigs[row % 2], { classId: cls, weaponSkin: k, glowColor: '#38bdf8', trimColor: '#f5c542' });
          const f = new Fighter(0, cfg);
          f.facing = Math.PI * 0.12; f.blinkTimer = 100; f.animTime = 40;
          f.state = pose; f.stateDuration = 24; f.stateTimer = 9;
          if (pose !== 'IDLE') f.activeSlash = { classId: cls, step: 1, arc: 2.6, dir: 1, radius: f.classObj.range, life: 10, maxLife: 18 };
          for (let i = 0; i < 60; i++) updateSmoothRigKinematics(f, pose);
          drawDonghuaFighter(c, f, 250 + k * 500, row * colH + colH - 30, scale, false);
          if (label) { c.fillStyle = '#e2e8f0'; c.font = '700 14px sans-serif'; c.textAlign = 'center'; c.fillText(WEAPON_SKIN_NAMES[cls][k], 250 + k * 500 + 150, row * colH + 40); }
        }
      });
    }, [classes, pose, scale, colH, label]);
    await p.setViewportSize({ width: W, height: H });
    await p.screenshot({ path: file });
  };
  await held(prefix + '-held-1.png', CL.slice(0, 4), 'IDLE', 2.2, 330, true);
  if (CL.length > 4) await held(prefix + '-held-2.png', CL.slice(4), 'IDLE', 2.2, 330, true);
  await held(prefix + '-action.png', CL, 'ATTACK2', 1.4, 220, false);
  console.log('errors', errs);
  await b.close();
})();
