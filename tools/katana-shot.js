// usage: node katana-shot.js out.png   (draws the KENSEI weapon alone, large)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 300 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file:///home/user/arena-fighter/index.html');
  await p.waitForTimeout(300);
  await p.evaluate((orig) => {
    if (orig) ART_UPGRADE.katana = false;
    window.requestAnimationFrame = () => 0;
    document.body.innerHTML = '<canvas id="fc" width="1400" height="300" style="background:#2a2238"></canvas>';
    const c = document.getElementById('fc').getContext('2d');
    for (const [y, trim, glow, t] of [[90, '#f5c542', '#38bdf8', 40], [220, '#e2e8f0', '#e11d48', 90]]) {
      c.save(); c.translate(120, y); c.scale(13, 13);
      c.lineJoin = 'round'; c.lineCap = 'round';
      drawClassWeapon(c, 'KENSEI', trim, glow, t, '#1b1424', null);
      c.restore();
    }
  }, !!process.env.ORIG);
  await p.screenshot({ path: process.argv[2] });
  console.log('errors', errs); await b.close();
})();
