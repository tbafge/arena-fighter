// Grid of male outfits on BODY V2 (front 3/4, large, 2x). Usage: node tools/outfit-v2-grid.js out.png [ids] [class=GUNNER]
const { chromium } = require('playwright');
const OUT = process.argv[2] || 'tools/out/outfit-grid.png';
const IDS = process.argv[3] ? process.argv[3].split(',').map(Number) : null, CLS = process.argv[4] || 'GUNNER', ZOOM = process.argv[5] || 'full';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1800, height: 1100 }, deviceScaleFactor: 2 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').join(__dirname, '../index.html') + '?desktop'); await p.waitForTimeout(500);
  await p.evaluate(([IDS, CLS, ZOOM]) => {
    window.requestAnimationFrame = () => 0;
    document.body.innerHTML = '<canvas id="fc" width="1800" height="1100"></canvas>';
    const c = document.getElementById('fc').getContext('2d');
    c.fillStyle = '#211b33'; c.fillRect(0, 0, 1800, 1100);
    ART_UPGRADE.hairV2 = true; ART_UPGRADE.bodyV2Male = true;
    const ids = IDS || OUTFITS.MALE.map(o => o.id);
    const cols = Math.min(ZOOM === 'full' ? 5 : 4, ids.length), rows = Math.ceil(ids.length / cols), cw = 1800 / cols, ch = 1100 / rows, s = ZOOM === 'full' ? ch / 102 : (ZOOM === 'legs' ? ch / 50 : ch / 44);
    ids.forEach((id, i) => {
      const x = (i % cols) * cw, y = Math.floor(i / cols) * ch;
      const cfg = Object.assign({}, fighterConfigs[0], { classId: CLS, gender: 'MALE', outfitId: id, hairId: 7, weaponSkin: 0,
        outfitColor: '#7f1d1d', underShirtColor: '#f8fafc', secondaryColor: '#1e293b', legwearColor: '#27272a', footwearColor: '#3f2a1d',
        trimColor: '#f59e0b', glowColor: '#fb923c', hairColor: '#2a2135', skinColor: '#e8c2a4', eyeColor: '#b45309' });
      if (typeof GACHA_OUTFIT_PRESETS !== 'undefined' && GACHA_OUTFIT_PRESETS['M' + id]) Object.assign(cfg, GACHA_OUTFIT_PRESETS['M' + id]);
      const f = new Fighter(0, cfg); f.facing = Math.PI * 0.12; f.blinkTimer = 100; f.animTime = 40; f.hairSway = 0.12; for (let k = 0; k < 80; k++) updateSmoothRigKinematics(f, 'IDLE');
      c.save(); c.beginPath(); c.rect(x, y, cw, ch); c.clip();
      if (ZOOM === 'torso') drawDonghuaFighter(c, f, x + cw * 0.5, y + ch * 0.5 + 62 * s, s, false); else if (ZOOM === 'legs') drawDonghuaFighter(c, f, x + cw * 0.5, y + ch * 0.95, s, false); else drawDonghuaFighter(c, f, x + cw * 0.48, y + ch * 0.9, s, false);
      c.restore();
      c.strokeStyle = '#3d3360'; c.strokeRect(x + 1, y + 1, cw - 2, ch - 2);
      c.font = '800 14px sans-serif'; c.fillStyle = '#fde68a'; c.textAlign = 'left'; c.fillText(`${id} · ${OUTFITS.MALE.find(o => o.id === id).name}`, x + 8, y + 18);
    });
    ART_UPGRADE.bodyV2Male = false;
  }, [IDS, CLS, ZOOM]);
  await p.screenshot({ path: OUT }); console.log('errors', errs); await b.close();
})();
