const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 760 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file:///home/user/arena-fighter/dist/The_Best_Arena_Fighter_Game_Ever.html');
  const r = await p.evaluate(() => {
    const out = [];
    const btn = () => { refreshSetupScreen(); const a = currentArena; return (document.getElementById('arenaTime-' + a + '-DAY').className === 'on-day' ? 'DAY' : '') + (document.getElementById('arenaTime-' + a + '-NIGHT').className === 'on-night' ? 'NIGHT' : ''); };
    // defaults
    for (const a of ['SHRINE', 'FOREST', 'BEACH']) { setArena(a); out.push(`default ${a}: ${getTimeOfDay()} button=${btn()}`); }
    // per-arena memory
    setArena('BEACH'); setTimeOfDay('NIGHT'); setArena('SHRINE'); out.push(`shrine after beach->night: ${getTimeOfDay()} button=${btn()}`);
    setArena('BEACH'); out.push(`back to beach: ${getTimeOfDay()} button=${btn()}`);
    // matches in all 6 variants
    window.requestAnimationFrame = () => 0;
    const ctx = canvas.getContext('2d');
    for (const a of ['SHRINE', 'FOREST', 'BEACH']) for (const t of ['DAY', 'NIGHT']) {
      openSetup('AI'); setArena(a); setTimeOfDay(t);
      setGameMode('AI'); setAiDifficulty('ADEPT'); startMatch();
      const t0 = performance.now();
      for (let i = 0; i < 600; i++) { if (i % 40 === 0) triggerPlayerAction(0, 'ATTACK'); updateGamePhysics(); if (i % 20 === 0) renderArenaAndScene(ctx, canvas.width, canvas.height); }
      let rt = performance.now(); for (let k = 0; k < 10; k++) renderArenaAndScene(ctx, canvas.width, canvas.height); rt = (performance.now() - rt) / 10;
      out.push(`${a} ${t}: state=${gameState} title="${document.getElementById('centerBannerSub').textContent}" render=${rt.toFixed(1)}ms`);
    }
    return out;
  });
  console.log(r.join('\n')); console.log('errors', errs);
  await b.close();
})();
