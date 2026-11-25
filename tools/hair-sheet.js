// Hairstyle review sheet: every hairstyle of one gender on the BODY V2 body, front 3/4 + back 3/4 head close-ups.
// Usage: node tools/hair-sheet.js out.png [MALE|FEMALE] [hairV2=0|1] [ids=0,1,2...]
const { chromium } = require('playwright');
const OUT = process.argv[2] || 'tools/out/hair.png';
const G = process.argv[3] || 'MALE', V2 = process.argv[4] === '1';
const IDS = process.argv[5] ? process.argv[5].split(',').map(Number) : null;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1800, height: 980 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').join(__dirname, '../index.html') + '?desktop'); await p.waitForTimeout(500);
  await p.evaluate(([G, V2, IDS, process_HC]) => {
    window.requestAnimationFrame = () => 0;
    document.body.innerHTML = '<canvas id="fc" width="1800" height="980"></canvas>';
    const C = document.getElementById('fc').getContext('2d');
    C.fillStyle = '#1d1830'; C.fillRect(0, 0, 1800, 980);
    ART_UPGRADE.bodyV2Male = true; ART_UPGRADE.bodyV2Female = true; ART_UPGRADE.hairV2 = V2; ART_UPGRADE.hairV2Female = V2;
    const ids = IDS || HAIRSTYLES[G].map(h => h.id);
    const cols = Math.min(5, ids.length), rows = Math.ceil(ids.length / cols);
    const cw = 1800 / cols, ch = 980 / rows;
    ids.forEach((id, i) => {
      const x = (i % cols) * cw, y = Math.floor(i / cols) * ch;
      const cfg = Object.assign({}, fighterConfigs[0], { gender: G, hairId: id, outfitId: 1, classId: 'GUNNER', hairColor: process_HC, skinColor: '#e8c2a4', eyeColor: '#b45309' });
      const mk = fa => { const f = new Fighter(0, cfg); f.facing = fa; f.blinkTimer = 100; f.animTime = 40; f.hairSway = 0.12; for (let k = 0; k < 80; k++) updateSmoothRigKinematics(f, 'IDLE'); return f; };
      const V = G === 'MALE';
      const hy = V ? -85.6 : -74, s = ch / 56;
      C.save(); C.beginPath(); C.rect(x, y, cw, ch); C.clip();
      drawDonghuaFighter(C, mk(Math.PI * 0.12), x + cw * 0.36 - 2 * s, y + ch * 0.56 - hy * s, s, false);
      const s2 = ch / 120; // small full view (long hair / tails)
      drawDonghuaFighter(C, mk(Math.PI * 1.12), x + cw * 0.84, y + ch * 0.96, s2, false);
      C.restore();
      C.strokeStyle = '#3d3360'; C.strokeRect(x + 1, y + 1, cw - 2, ch - 2);
      C.font = '800 17px sans-serif'; C.fillStyle = '#fde68a'; C.textAlign = 'left';
      C.fillText(`${id} · ${HAIRSTYLES[G][id].name}`, x + 10, y + 22);
    });
    ART_UPGRADE.bodyV2Male = false; ART_UPGRADE.bodyV2Female = false;
  }, [G, V2, IDS, process.env.HC || '#3b2a4a']);
  await p.screenshot({ path: OUT });
  console.log('errors', errs); await b.close();
})();
