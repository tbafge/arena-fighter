// Face before/after sheet. usage: node tools/face-ab.js <prefix> [MALE|FEMALE]
//  -> <prefix>-close.png (big heads: top row = before, bottom = after), <prefix>-game.png (in-game size, before | after)
const { chromium } = require('playwright');
const prefix = process.argv[2] || 'tools/out/face';
const gender = process.argv[3] || 'MALE';
const flag = gender === 'MALE' ? 'faceV2Male' : 'faceV2Female';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(400);
  const shot = async (file, w, h, fn) => {
    await p.evaluate(([w, h, fn, gender, flag]) => {
      window.requestAnimationFrame = () => 0; Date.now = () => 1700000000000;
      document.body.innerHTML = `<canvas id="fc" width="${w}" height="${h}"></canvas>`;
      const c = document.getElementById('fc').getContext('2d');
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3a3150'); g.addColorStop(1, '#221b30');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      const mk = (v, on) => {
        ART_UPGRADE[flag] = on;
        const cfg = Object.assign({}, fighterConfigs[gender === 'MALE' ? 0 : 1], { gender, classId: 'KENSEI' }, v);
        const f = new Fighter(0, cfg); f.facing = Math.PI * 0.12; f.blinkTimer = v.blink ? 0 : 100; f.animTime = 40;
        const ps = v.pose || 'IDLE'; f.state = ps; f.stateDuration = 24; f.stateTimer = 9;
        for (let k = 0; k < 50; k++) updateSmoothRigKinematics(f, ps);
        return f;
      };
      new Function('c', 'mk', 'w', 'h', fn)(c, mk, w, h);
      ART_UPGRADE[flag] = true;
    }, [w, h, fn, gender, flag]);
    await p.setViewportSize({ width: w, height: h });
    await p.screenshot({ path: file });
  };
  const V = gender === 'MALE'
    ? [{ hairId: 0, outfitId: 0, eyeColor: '#38bdf8' }, { hairId: 2, outfitId: 3, eyeColor: '#f59e0b', hairColor: '#e8d27a' }, { hairId: 5, outfitId: 5, eyeColor: '#22c55e', hairColor: '#7c2d12' },
       { hairId: 1, outfitId: 2, blink: true, eyeColor: '#a78bfa' }, { hairId: 3, outfitId: 0, pose: 'ATTACK2', eyeColor: '#38bdf8' }, { hairId: 4, outfitId: 4, eyeColor: '#ef4444' }]
    : [{ hairId: 0, outfitId: 0 }, { hairId: 2, outfitId: 1 }, { hairId: 5, outfitId: 5 }, { hairId: 1, outfitId: 2, blink: true }, { hairId: 3, outfitId: 3, pose: 'ATTACK2' }, { hairId: 4, outfitId: 6 }];
  await shot(prefix + '-close.png', 1500, 860, `
    const V = ${JSON.stringify(V)};
    V.forEach((v, i) => [false, true].forEach((on, r) => {
      c.save(); c.beginPath(); c.rect(i * 250, r * 430, 250, 430); c.clip();
      drawDonghuaFighter(c, mk(v, on), 125 + i * 250, r * 430 + 860, 8.2, false); c.restore();
      c.fillStyle = '#fff'; c.font = '700 15px sans-serif'; c.fillText(on ? 'AFTER' : 'BEFORE', i * 250 + 10, r * 430 + 22);
    }));`);
  await shot(prefix + '-game.png', 1400, 330, `
    const V = ${JSON.stringify(V)};
    V.forEach((v, i) => [false, true].forEach((on, r) => drawDonghuaFighter(c, mk(v, on), 60 + i * 230 + r * 110, 300, 1.35, false)));
    c.fillStyle = '#fff'; c.font = '700 13px sans-serif'; c.fillText('each pair: before (left) / after (right), in-game size', 10, 20);`);
  console.log('errors', errs); await b.close();
})();
