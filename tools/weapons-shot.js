// usage: [ORIG=1] node weapons-shot.js out.png  — every class weapon drawn alone, large
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1800, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file:///home/user/arena-fighter/index.html');
  await p.waitForTimeout(300);
  await p.evaluate((orig) => {
    if (orig && typeof ART_UPGRADE !== 'undefined') for (const k in ART_UPGRADE) if (k.startsWith('w_')) ART_UPGRADE[k] = false;
    window.requestAnimationFrame = () => 0;
    document.body.innerHTML = '<canvas id="fc" width="1800" height="720" style="background:#2a2238"></canvas>';
    const c = document.getElementById('fc').getContext('2d');
    const list = ['KENSEI', 'ONMYO', 'TITAN', 'MIKO', 'MAGE', 'CLERIC', 'WHIPPER', 'GUNNER'];
    list.forEach((cls, i) => {
      const x = 150 + (i % 2) * 900, y = 90 + Math.floor(i / 2) * 170;
      c.save(); c.translate(x, y); c.scale(3.4, 3.4);
      c.lineJoin = 'round'; c.lineCap = 'round';
      try { drawClassWeapon(c, cls, '#f5c542', '#38bdf8', 40, '#1b1424', null); } catch (e) { console.error(e); }
      c.restore();
      c.fillStyle = '#cbd5e1'; c.font = '16px sans-serif'; c.fillText(cls, x - 140, y - 60);
    });
  }, !!process.env.ORIG);
  await p.screenshot({ path: process.argv[2] });
  console.log('errors', errs); await b.close();
})();
