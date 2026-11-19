// Renders the extra outfits (ids 8..11, male & female). usage: node tools/new-outfits-sheet.js <prefix>
//  -> <prefix>-male.png, <prefix>-female.png (idle, large), <prefix>-action.png (all 8 in action poses),
//     <prefix>-colors.png (the same outfits in a second palette)
const { chromium } = require('playwright');
const prefix = process.argv[2] || 'tools/out/newfits';
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1600, height: 700 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html'));
  await p.waitForTimeout(400);
  const sheet = async (file, variants, scale, w, h, rowY, pose) => {
    await p.evaluate(([variants, scale, w, h, rowY, pose]) => {
      window.requestAnimationFrame = () => 0;
      Date.now = () => 1700000000000;
      document.body.innerHTML = `<canvas id="fc" width="${w}" height="${h}" style="background:#2a2238"></canvas>`;
      const c = document.getElementById('fc').getContext('2d');
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3a3150'); g.addColorStop(1, '#221b30');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      const colW = w / variants.length;
      variants.forEach((v, i) => {
        const base = v.gender === 'FEMALE' ? fighterConfigs[1] : fighterConfigs[0];
        const cfg = Object.assign({}, base, v);
        const f = new Fighter(0, cfg);
        f.facing = Math.PI * 0.12; f.blinkTimer = 100; f.animTime = 40; f.hairSway = 0.1;
        const ps = v.pose || pose || 'IDLE';
        f.state = ps; f.stateDuration = 24; f.stateTimer = 9;
        for (let k = 0; k < 60; k++) updateSmoothRigKinematics(f, ps);
        drawDonghuaFighter(c, f, colW * (i + 0.5), rowY, scale, false);
        c.fillStyle = '#e2e8f0'; c.font = '700 13px sans-serif'; c.textAlign = 'center';
        const list = OUTFITS[cfg.gender];
        if (v.label !== false) c.fillText(list[cfg.outfitId].name, colW * (i + 0.5), h - 10);
      });
    }, [variants, scale, w, h, rowY, pose]);
    await p.setViewportSize({ width: w, height: h });
    await p.screenshot({ path: file });
  };
  const M = [
    { outfitId: 8, classId: 'TITAN', outfitColor: '#8b8f9a', underShirtColor: '#e5e7eb', secondaryColor: '#7f1d1d', legwearColor: '#3f2a20', footwearColor: '#1c1412', glowColor: '#ef4444', trimColor: '#f5c542', hairId: 3 },
    { outfitId: 9, classId: 'KENSEI', outfitColor: '#4b5563', underShirtColor: '#e7e2d6', secondaryColor: '#1f2937', legwearColor: '#d6d0c2', footwearColor: '#2b2118', glowColor: '#0ea5e9', trimColor: '#c8a46a', hairId: 0 },
    { outfitId: 10, classId: 'GUNNER', outfitColor: '#1e3a8a', underShirtColor: '#f8fafc', secondaryColor: '#111827', legwearColor: '#111827', footwearColor: '#0b0b10', glowColor: '#dc2626', trimColor: '#f5c542', hairId: 2 },
    { outfitId: 11, classId: 'WHIPPER', outfitColor: '#7f1d1d', underShirtColor: '#f8fafc', secondaryColor: '#0f172a', legwearColor: '#f8fafc', footwearColor: '#0b0b10', glowColor: '#eab308', trimColor: '#f5c542', hairId: 1 }
  ].map(v => Object.assign({ gender: 'MALE' }, v));
  const F = [
    { outfitId: 8, classId: 'MIKO', outfitColor: '#a1a1aa', underShirtColor: '#f8fafc', secondaryColor: '#7f1d1d', legwearColor: '#1f1b2e', footwearColor: '#1c1412', glowColor: '#dc2626', trimColor: '#f5c542', hairId: 2 },
    { outfitId: 9, classId: 'ONMYO', outfitColor: '#f9a8d4', underShirtColor: '#ffffff', secondaryColor: '#fce7f3', legwearColor: '#fce7f3', footwearColor: '#be185d', glowColor: '#a78bfa', trimColor: '#f5c542', hairId: 1, hairColor: '#1b1424' },
    { outfitId: 10, classId: 'MAGE', outfitColor: '#1e293b', underShirtColor: '#f8fafc', secondaryColor: '#7f1d1d', legwearColor: '#111827', footwearColor: '#0b0b10', glowColor: '#38bdf8', trimColor: '#f5c542', hairId: 4, hairColor: '#e2e8f0' },
    { outfitId: 11, classId: 'CLERIC', outfitColor: '#0f766e', underShirtColor: '#f8fafc', secondaryColor: '#111827', legwearColor: '#f8fafc', footwearColor: '#0b0b10', glowColor: '#f472b6', trimColor: '#f5c542', hairId: 3, hairColor: '#111018' }
  ].map(v => Object.assign({ gender: 'FEMALE' }, v));
  await sheet(prefix + '-male.png', M, 3.0, 1600, 640, 560);
  await sheet(prefix + '-female.png', F, 3.0, 1600, 640, 560);
  await sheet(prefix + '-action.png', M.concat(F).map((v, i) => Object.assign({}, v, { pose: ['ATTACK2', 'HEAVY_LAUNCH', 'ATTACK3', 'DASH'][i % 4], label: false })), 1.9, 1600, 420, 360);
  const alt = ['#14532d', '#312e81', '#3f3f46', '#1e293b'];
  await sheet(prefix + '-colors.png', M.concat(F).map((v, i) => Object.assign({}, v, { outfitColor: alt[i % 4], secondaryColor: ['#854d0e', '#0f172a', '#9f1239', '#334155'][i % 4], glowColor: ['#22d3ee', '#f97316', '#a3e635', '#e879f9'][i % 4], label: false })), 1.9, 1600, 420, 360);
  console.log('errors', errs);
  await b.close();
})();
