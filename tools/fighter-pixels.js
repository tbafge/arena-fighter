// Renders a fixed set of fighters (all 8 classes, both genders, several outfits) onto a plain background and saves a PNG.
// Used to check that rendering optimizations don't change the art. Usage: node tools/fighter-pixels.js out.png
const { chromium } = require('playwright');
(async () => {
  const out = process.argv[2];
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1600, height: 760 } });
  await p.goto('file://' + require('path').resolve(process.argv[3] || require('path').join(__dirname, '..', 'index.html'))); await p.waitForTimeout(400);
  const data = await p.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    const c = document.createElement('canvas'); c.width = 1600; c.height = 760; const ctx = c.getContext('2d');
    ctx.fillStyle = '#3a3550'; ctx.fillRect(0, 0, 1600, 760);
    CLASSES.forEach((cls, i) => {
      const cfg = Object.assign({}, fighterConfigs[i % 2], { classId: cls.id, gender: i % 2 ? 'FEMALE' : 'MALE', outfitId: i % 8, hairId: i % 4 });
      const f = new Fighter(i % 2, cfg); f.animTime = 50; f.blinkTimer = 100; f.facing = 0.3; f.state = 'IDLE';
      for (let k = 0; k < 40; k++) updateSmoothRigKinematics(f, i % 3 === 0 ? 'ATTACK2' : 'IDLE');
      const x = 100 + (i % 8) * 195, y = 360;
      drawDonghuaFighter(ctx, f, x, y, 1.35, false);
      f.iframeTimer = 5; // translucent dash shimmer state too
      drawDonghuaFighter(ctx, f, x, y + 330, 1.0, false);
    });
    return c.toDataURL('image/png');
  });
  require('fs').writeFileSync(out, Buffer.from(data.split(',')[1], 'base64'));
  await b.close();
})();
