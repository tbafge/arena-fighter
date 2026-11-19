// Rough frame-cost breakdown (software rendering in headless Chromium, so look at the ratios, not the ms).
// Usage: node tools/perf-profile.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html'));
  await p.waitForTimeout(400);
  const r = await p.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    const ctx = canvas.getContext('2d');
    const time = (fn, n = 12) => { fn(); const t = performance.now(); for (let i = 0; i < n; i++) fn(); return +((performance.now() - t) / n).toFixed(1); };
    const out = {};
    for (const mode of ['1v1', '2v2']) {
      if (mode === '2v2') startRandom2v2(); else startRandomMatch();
      setArena('SHRINE'); arenaTime.SHRINE = 'NIGHT';
      for (let i = 0; i < 150; i++) updateGamePhysics();
      const frame = () => renderArenaAndScene(ctx, canvas.width, canvas.height);
      const total = time(frame);
      const orig = window.drawDonghuaFighter;
      let calls = 0, fighterMs = 0;
      window.drawDonghuaFighter = function (...a) { const t = performance.now(); orig.apply(this, a); fighterMs += performance.now() - t; calls++; };
      frame(); calls = 0; fighterMs = 0; frame();
      window.drawDonghuaFighter = orig;
      const physics = time(() => updateGamePhysics(), 30);
      out[mode] = { frameMs: total, fighterDrawsPerFrame: calls, fighterMs: +fighterMs.toFixed(1), physicsMs: physics };
    }
    return out;
  });
  console.log(JSON.stringify(r, null, 1), errs);
  await b.close();
})();
