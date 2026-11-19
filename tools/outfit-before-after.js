// Before/after of the outfit upgrade layer (ART_UPGRADE.outfitsV2) for one gender.
// usage: node tools/outfit-before-after.js MALE|FEMALE 0,1,2 out.png [scale]
const { chromium } = require('playwright');
(async () => {
  const [gender, idsArg, out, scaleArg] = process.argv.slice(2);
  const ids = idsArg.split(',').map(Number), scale = Number(scaleArg) || 3.6;
  const b = await chromium.launch(); const W = 380 * ids.length, H = 520;
  const p = await b.newPage({ viewport: { width: W, height: H * 2 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(300);
  if (process.env.BRIGHT) await p.evaluate(() => { window.__BRIGHT = true; });
  await p.evaluate(([gender, ids, scale, W, H]) => {
    window.requestAnimationFrame = () => 0; Date.now = () => 1700000000000;
    document.body.style.margin = 0;
    document.body.innerHTML = `<canvas id="fc" width="${W}" height="${H * 2}"></canvas>`;
    const c = document.getElementById('fc').getContext('2d');
    c.fillStyle = '#2e2640'; c.fillRect(0, 0, W, H * 2);
    c.fillStyle = '#3a3150'; c.fillRect(0, H, W, H);
    [false, true].forEach((on, row) => {
      ART_UPGRADE.outfitsV2 = on;
      ids.forEach((id, i) => {
        const base = gender === 'MALE' ? fighterConfigs[0] : fighterConfigs[1];
        const bright = { outfitColor: '#991b1b', underShirtColor: '#f8fafc', secondaryColor: '#1e3a8a', legwearColor: '#f8fafc', footwearColor: '#422006', glowColor: '#38bdf8', trimColor: '#f5c542' };
        const cfg = Object.assign({}, base, window.__BRIGHT ? bright : {}, { gender, outfitId: id, classId: 'KENSEI', hairId: gender === 'MALE' ? 0 : 1 });
        const f = new Fighter(0, cfg); f.facing = 0.4; f.blinkTimer = 100; f.animTime = 40; f.hairSway = 0.1; f.state = 'IDLE';
        for (let k = 0; k < 60; k++) updateSmoothRigKinematics(f, 'IDLE');
        drawDonghuaFighter(c, f, 380 * i + 170, H * row + H - 75, scale, false);
        c.fillStyle = '#e2e8f0'; c.font = '700 14px sans-serif'; c.textAlign = 'left';
        c.fillText((on ? 'AFTER · ' : 'BEFORE · ') + OUTFITS[gender][id].name, 380 * i + 10, H * row + 20);
      });
    });
  }, [gender, ids, scale, W, H]);
  await p.screenshot({ path: out });
  console.log(errs.length ? errs : 'ok'); await b.close();
})();
