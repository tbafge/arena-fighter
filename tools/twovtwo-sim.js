// Simulates full 2v2 Random matches (the AI also plays slot 0) and checks the team rules.
// Usage: node tools/twovtwo-sim.js [matches]
const { chromium } = require('playwright');
(async () => {
  const N = Number(process.argv[2]) || 6;
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' @ ' + (e.stack || '').split('\n')[1]));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html'));
  await p.waitForTimeout(400);
  const res = await p.evaluate(async (N) => {
    window.requestAnimationFrame = () => 0;
    Object.defineProperty(mouse, 'worldX', { get: () => oppOf(fighters[0]).x, set() {} });
    Object.defineProperty(mouse, 'worldY', { get: () => oppOf(fighters[0]).y, set() {} });
    // instrument: who damaged whom
    const log = { friendly: 0, enemyHits: 0, allyHeals: 0, ults: 0 };
    let lastAttacker = null;
    const origCHD = checkHitDetection;
    window.checkHitDetection = function (a, d) { if (a.team === d.team) log.friendly++; return origCHD(a, d); };
    const origHeal = healFighter;
    window.healFighter = function (f, amt, label) { if (window.__healer && window.__healer !== f && window.__healer.team === f.team) log.allyHeals++; return origHeal(f, amt, label); };
    const out = [];
    const timeouts = [];
    for (let m = 0; m < N; m++) {
      aiDifficulty = ['NOVICE', 'ADEPT', 'MASTER'][m % 3];
      startRandom2v2();
      const roster = fighters.map(f => `${f.slot}:${f.classObj.id}`).join(' ');
      let frames = 0, prevUlt = fighters.map(() => false);
      const t0 = performance.now();
      while (gameState !== 'MATCH_OVER' && frames < 60 * 60 * 6) {
        for (const f of fighters) if (f.classObj.id === 'CLERIC') window.__healer = f;
        updateAiBot(fighters[0], oppOf(fighters[0]));
        updateGamePhysics();
        fighters.forEach((f, i) => { const u = isUltState(f.state); if (u && !prevUlt[i]) log.ults++; prevUlt[i] = u; });
        if (gameState === 'ROUND_OVER') { // skip the between-round pause
          for (let k = 0; k < 10; k++) await new Promise(r => setTimeout(r, 250));
        }
        frames++;
      }
      out.push({ diff: aiDifficulty, roster, arena: currentArena + '_' + arenaTime[currentArena], state: gameState, frames,
        rounds: fighters[0].roundsWon + '-' + fighters[1].roundsWon, ms: Math.round(performance.now() - t0) });
      document.getElementById('victoryModal').classList.add('hidden');
    }
    // render timing with 4 fighters
    startRandom2v2(); for (let i = 0; i < 120; i++) updateGamePhysics();
    const ctx = canvas.getContext('2d'); const r0 = performance.now();
    for (let i = 0; i < 10; i++) renderArenaAndScene(ctx, canvas.width, canvas.height);
    log.renderMs = Math.round((performance.now() - r0) / 10);
    return { out, log };
  }, N);
  res.out.forEach(o => console.log(JSON.stringify(o)));
  console.log('checks:', JSON.stringify(res.log));
  console.log('errors:', errs.slice(0, 5));
  await b.close();
})();
