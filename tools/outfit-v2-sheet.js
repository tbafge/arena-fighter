// BODY V2 outfit review: every male outfit (or a list), classic body vs BODY V2, front 3/4 + back 3/4 on V2.
// Usage: node tools/outfit-v2-sheet.js out.png [ids=0,1,2...] [hairV2=1]
const { chromium } = require('playwright');
const OUT = process.argv[2] || 'tools/out/outfits-v2.png';
const IDS = process.argv[3] ? process.argv[3].split(',').map(Number) : null;
const HV2 = process.argv[4] !== '0';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1800, height: 1000 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').join(__dirname, '../index.html') + '?desktop'); await p.waitForTimeout(500);
  await p.evaluate(([IDS, HV2]) => {
    window.requestAnimationFrame = () => 0;
    const W = 1800, H = 1000;
    document.body.innerHTML = `<canvas id="fc" width="${W}" height="${H}"></canvas>`;
    const c = document.getElementById('fc').getContext('2d');
    c.fillStyle = '#1d1830'; c.fillRect(0, 0, W, H);
    const ids = IDS || OUTFITS.MALE.map(o => o.id);
    const cols = Math.min(4, ids.length), rows = Math.ceil(ids.length / cols);
    const cw = W / cols, ch = H / rows, s = ch / 112;
    ART_UPGRADE.hairV2 = HV2;
    ids.forEach((id, i) => {
      const x = (i % cols) * cw, y = Math.floor(i / cols) * ch;
      const cfg = Object.assign({}, fighterConfigs[0], { classId: 'KENSEI', gender: 'MALE', outfitId: id, hairId: 7, weaponSkin: 0,
        outfitColor: '#7f1d1d', underShirtColor: '#f8fafc', secondaryColor: '#1e293b', legwearColor: '#27272a', footwearColor: '#3f2a1d',
        trimColor: '#f59e0b', glowColor: '#fb923c', hairColor: '#2a2135', skinColor: '#e8c2a4', eyeColor: '#b45309' });
      const mk = fa => { const f = new Fighter(0, cfg); f.facing = fa; f.blinkTimer = 100; f.animTime = 40; f.hairSway = 0.12; for (let k = 0; k < 80; k++) updateSmoothRigKinematics(f, 'IDLE'); return f; };
      c.save(); c.beginPath(); c.rect(x, y, cw, ch); c.clip();
      ART_UPGRADE.bodyV2Male = false; drawDonghuaFighter(c, mk(Math.PI * 0.12), x + cw * 0.2, y + ch - 8, s, false);
      ART_UPGRADE.bodyV2Male = true;  drawDonghuaFighter(c, mk(Math.PI * 0.12), x + cw * 0.52, y + ch - 8, s, false);
      drawDonghuaFighter(c, mk(Math.PI * 1.12), x + cw * 0.82, y + ch - 8, s, false);
      c.restore();
      c.strokeStyle = '#3d3360'; c.strokeRect(x + 1, y + 1, cw - 2, ch - 2);
      c.font = '800 15px sans-serif'; c.fillStyle = '#fde68a'; c.textAlign = 'left';
      c.fillText(`${id} · ${OUTFITS.MALE.find(o => o.id === id).name}`, x + 8, y + 18);
      c.font = '600 11px sans-serif'; c.fillStyle = '#a5b4fc';
      c.fillText('classic', x + cw * 0.2 - 18, y + 34); c.fillText('BODY V2', x + cw * 0.52 - 22, y + 34); c.fillText('V2 back', x + cw * 0.82 - 20, y + 34);
    });
    ART_UPGRADE.bodyV2Male = false;
  }, [IDS, HV2]);
  await p.screenshot({ path: OUT });
  console.log('errors', errs); await b.close();
})();
