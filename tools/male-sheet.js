// usage: node male-sheet.js <prefix>   -> <prefix>-outfits.png, <prefix>-hair.png, <prefix>-match.png
const { chromium } = require('playwright');
const prefix = process.argv[2];
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1600, height: 700 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file:///home/user/arena-fighter/index.html');
  await p.waitForTimeout(400);
  if (process.env.ORIG) await p.evaluate(() => { ART_UPGRADE.maleHair = ART_UPGRADE.maleBody = ART_UPGRADE.katana = false; });
  const sheet = async (file, variants, scale, w, h, rowY) => {
    const orig = !!process.env.ORIG;
    await p.evaluate(([variants, scale, w, h, rowY, orig]) => {
      if (orig) { ART_UPGRADE.maleHair = ART_UPGRADE.maleBody = ART_UPGRADE.katana = false; }
      window.requestAnimationFrame = () => 0;
      Date.now = () => 1700000000000; // freeze time-based animation so before/after are comparable
      document.body.innerHTML = `<canvas id="fc" width="${w}" height="${h}" style="background:#2a2238"></canvas>`;
      const c = document.getElementById('fc').getContext('2d');
      const colW = w / variants.length;
      variants.forEach((v, i) => {
        const cfg = Object.assign({}, fighterConfigs[0], { classId: 'KENSEI', gender: 'MALE' }, v);
        const f = new Fighter(0, cfg);
        f.facing = Math.PI * 0.12; f.blinkTimer = 100; f.animTime = 40; f.hairSway = 0.1;
        for (let k = 0; k < 60; k++) updateSmoothRigKinematics(f, 'IDLE');
        drawDonghuaFighter(c, f, colW * (i + 0.5), rowY, scale, false);
      });
    }, [variants, scale, w, h, rowY, orig]);
    await p.setViewportSize({ width: w, height: h });
    await p.screenshot({ path: file });
  };
  const bright = { outfitColor: '#991b1b', underShirtColor: '#f8fafc', secondaryColor: '#1e3a8a', legwearColor: '#f8fafc', footwearColor: '#422006', hairColor: '#181524' };
  await sheet(prefix + '-outfits.png', [0,1,2,3,4,5,6,7].map(o => Object.assign({ outfitId: o, hairId: 0 }, bright)), 2.6, 1760, 330, 300);
  await sheet(prefix + '-hair.png', [0,1,2,3,4,5,6,7].map(hh => ({ outfitId: 0, hairId: hh, hairColor: ['#3b2a6b','#181524','#f5c542','#e11d48','#f8fafc','#38bdf8','#64748b','#fb923c'][hh] })), 4.2, 1760, 300, 470);
  await sheet(prefix + '-katana.png', [{ outfitId: 0, hairId: 0 }], 6, 700, 520, 760);
  await sheet(prefix + '-match.png', [0,2,3,5].map(o => ({ outfitId: o, hairId: o })), 1.35, 560, 170, 150);
  console.log('errors', errs);
  await b.close();
})();
