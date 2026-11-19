// Render + simulation cost: 1v1 / 2v2, without and with Warlord's Grace (worst case: all 4 fighters wear it + its ambient fx)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--enable-gpu-rasterization', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html') + '?desktop'); await p.waitForTimeout(700);
  const res = await p.evaluate(() => {
    window.requestAnimationFrame = () => 0; COUNTDOWN_SECONDS = 0; aiDifficulty = 'ADEPT';
    const ctx = canvas.getContext('2d');
    let tDraw = 0;
    const _draw = drawDonghuaFighter;
    drawDonghuaFighter = function () { const t0 = performance.now(); const r = _draw.apply(this, arguments); tDraw += performance.now() - t0; return r; };
    const _upd = updateGachaTrails;
    const run = (twoV, seraphs) => {
      currentArena = 'SHRINE'; arenaTime.SHRINE = 'NIGHT';
      gameMode = 'AI'; opponentSource = 'CUSTOM'; is2v2 = twoV;
      for (let i = 0; i < 4; i++) {
        const c = fighterConfigs[i];
        if (i < seraphs) Object.assign(c, { gender: 'MALE', outfitId: 12, hairId: 6 }, GACHA_OUTFIT_PRESETS.M12);
        else Object.assign(c, { outfitId: c.gender === 'FEMALE' ? 1 : 0 });
      }
      // worst case: the outfit + its ambient effects on every wearer (bots normally can't wear gacha items)
      updateGachaTrails = function () { _upd(); for (const f of fighters) if (f.slot !== 0) updateWarlordFx(f); };
      startMatch();
      fighters.forEach((f, i) => f.applyConfig(fighterConfigs[i]));
      const me = fighters[0];
      const step = () => { updateGamePhysics(); if (gameState === 'PLAYING') { const o = oppOf(me); mouse.worldX = o.x; mouse.worldY = o.y; updateAiBot(me, o); } if (gameState === 'ROUND_OVER') resetRoundState(); };
      for (let i = 0; i < 240; i++) step();                       // warm up (particles accumulate)
      const N = 120; let tSim = 0, tRender = 0; tDraw = 0;
      for (let i = 0; i < N; i++) {
        let t0 = performance.now(); step(); tSim += performance.now() - t0;
        t0 = performance.now(); renderArenaAndScene(ctx, canvas.width, canvas.height); ctx.getImageData(0, 0, 1, 1); tRender += performance.now() - t0;
      }
      updateGachaTrails = _upd;
      return { mode: (twoV ? '2v2' : '1v1') + ' · ' + seraphs + ' Warlord', frameMs: +((tSim + tRender) / N).toFixed(1), renderMs: +(tRender / N).toFixed(1),
        fightersMs: +(tDraw / N).toFixed(1), simMs: +(tSim / N).toFixed(2), particles: particles.length };
    };
    return [run(false, 0), run(false, 1), run(true, 0), run(true, 4)];
  });
  res.forEach(r => console.log(r.mode.padEnd(16), 'frame', String(r.frameMs).padStart(5), 'ms | render', String(r.renderMs).padStart(5), '| fighters', String(r.fightersMs).padStart(5), '| sim', String(r.simMs).padStart(5), '| particles', r.particles));
  console.log('errors', errs);
  await b.close();
})();
