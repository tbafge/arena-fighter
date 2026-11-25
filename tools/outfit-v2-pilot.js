// One male outfit, large: classic body vs BODY V2 (+ V2 seen from behind). Usage: node tools/outfit-v2-pilot.js out.png [outfit=0] [class=GUNNER]
const { chromium } = require('playwright');
const OUT = process.argv[2] || 'tools/out/outfit-pilot.png';
const OUTFIT = +(process.argv[3] || 0), CLS = process.argv[4] || 'GUNNER';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1800, height: 1500 }, deviceScaleFactor: 2 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').join(__dirname, '../index.html') + '?desktop'); await p.waitForTimeout(500);
  await p.evaluate(([OUTFIT, CLS]) => {
    window.requestAnimationFrame = () => 0;
    document.body.innerHTML = '<canvas id="fc" width="1800" height="1500"></canvas>';
    const c = document.getElementById('fc').getContext('2d');
    const bg = c.createLinearGradient(0, 0, 0, 1500); bg.addColorStop(0, '#2b2442'); bg.addColorStop(1, '#14101f'); c.fillStyle = bg; c.fillRect(0, 0, 1800, 1500);
    ART_UPGRADE.hairV2 = true;
    const cfg = Object.assign({}, fighterConfigs[0], { classId: CLS, gender: 'MALE', outfitId: OUTFIT, hairId: 7, weaponSkin: 0,
      outfitColor: '#7f1d1d', underShirtColor: '#f8fafc', secondaryColor: '#1e293b', legwearColor: '#27272a', footwearColor: '#3f2a1d',
      trimColor: '#f59e0b', glowColor: '#fb923c', hairColor: '#2a2135', skinColor: '#e8c2a4', eyeColor: '#b45309' });
    const mk = fa => { const f = new Fighter(0, cfg); f.facing = fa; f.blinkTimer = 100; f.animTime = 40; f.hairSway = 0.12; for (let k = 0; k < 80; k++) updateSmoothRigKinematics(f, 'IDLE'); return f; };
    const label = (t, x) => { c.font = '800 22px sans-serif'; c.fillStyle = '#fde68a'; c.textAlign = 'center'; c.fillText(t, x, 40); };
    ART_UPGRADE.bodyV2Male = false; drawDonghuaFighter(c, mk(Math.PI * 0.12), 300, 1250, 9, false); label('CLASSIC', 300);
    ART_UPGRADE.bodyV2Male = true; drawDonghuaFighter(c, mk(Math.PI * 0.12), 900, 1250, 9, false); label('OUTFIT V2', 900);
    drawDonghuaFighter(c, mk(Math.PI * 1.12), 1500, 1250, 9, false); label('OUTFIT V2 · other side', 1500);
    c.font = '800 20px sans-serif'; c.fillStyle = '#a5b4fc'; c.textAlign = 'left'; c.fillText(OUTFITS.MALE.find(o => o.id === OUTFIT).name, 20, 1485);
    ART_UPGRADE.bodyV2Male = false;
  }, [OUTFIT, CLS]);
  await p.screenshot({ path: OUT }); console.log('errors', errs); await b.close();
})();
