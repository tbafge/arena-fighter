// Per-arena render cost (day + night), with a breakdown by stage. usage: node tools/arena-perf.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--enable-gpu-rasterization', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(500);
  const res = await p.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    const ctx = canvas.getContext('2d');
    // wrap stage functions to time them
    const T = {};
    const wrap = (name) => { const o = window[name]; if (typeof o !== 'function') return; window[name] = function (...a) { const t0 = performance.now(); const r = o.apply(this, a); T[name] = (T[name] || 0) + performance.now() - t0; return r; }; };
    ['drawCelestialBackdrop', 'drawArenaFloorLit', 'drawShrineLandmarks', 'drawDonghuaFighter', 'drawNightVignette',
     'drawToriiPillar', 'drawStoneLantern', 'drawShrineCenser', 'drawCornerBrazier', 'drawGroveObstacle', 'drawGroveEdgeProp',
     'drawBeachObstacle', 'drawTikiTorch', 'drawCityObstacle', 'drawCityEdgeProp', 'drawShapesBackdrop', 'drawShapesObstacle', 'drawShapeEnemy'].forEach(wrap);
    // the floor pass draws through the closure passed to drawArenaFloorLit; also time the floor painters themselves
    ['drawOctagonalCourtyard', 'drawForestGladeArena', 'drawSunsetBeachArena', 'drawCityStreetArena', 'drawShapesLandArena'].forEach(wrap);
    const out = [];
    for (const arena of ['SHRINE', 'FOREST', 'BEACH', 'CITY', 'SHAPES']) for (const tod of ['DAY', 'NIGHT']) {
      if (arena === 'SHAPES') { if (tod === 'NIGHT') continue; COUNTDOWN_SECONDS = 0; pveCleared = { 0: 1, 1: 1, 2: 1, 3: 1 }; startPveStage(4); pveWave = 2; pveSpawnWave(false); } // Shapes Land: 10-shape final wave
      else { gameMode = 'AI'; arenaTime[arena] = tod; setArena(arena); startMatch(); }
      for (let i = 0; i < 240; i++) updateGamePhysics();
      for (let i = 0; i < 10; i++) renderArenaAndScene(ctx, canvas.width, canvas.height); // warm-up
      for (const k in T) delete T[k];
      const N = 40, t0 = performance.now();
      for (let i = 0; i < N; i++) { renderArenaAndScene(ctx, canvas.width, canvas.height); }
      ctx.getImageData(0, 0, 1, 1); // flush
      const total = (performance.now() - t0) / N;
      const parts = {}; for (const k in T) parts[k] = +(T[k] / N).toFixed(2);
      out.push({ arena, tod, ms: +total.toFixed(2), parts });
    }
    return out;
  });
  res.sort((a, b) => b.ms - a.ms).forEach(r => console.log(r.arena.padEnd(7), r.tod.padEnd(6), String(r.ms).padStart(6), 'ms ', JSON.stringify(r.parts)));
  console.log('errors', errs); await b.close();
})();
