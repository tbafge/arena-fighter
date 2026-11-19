// Plays full bot-vs-bot matches (1v1 + 2v2), checks the per-round stats and screenshots the victory screen.
const { chromium } = require('playwright');
const withTw = require('./withtw.js');
(async () => {
  const b = await chromium.launch();
  const out = [];
  for (const mode of ['1v1', '2v2']) {
    const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await withTw(p);
    await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(400);
    const r = await p.evaluate(async (mode) => {
      window.requestAnimationFrame = () => 0;
      Object.defineProperty(mouse, 'worldX', { get: () => oppOf(fighters[0]).x, set() {} });
      Object.defineProperty(mouse, 'worldY', { get: () => oppOf(fighters[0]).y, set() {} });
      aiDifficulty = 'MASTER';
      fighterConfigs[0].classId = mode === '1v1' ? 'TITAN' : 'CLERIC';
      if (mode === '2v2') startRandom2v2(); else { setGameMode('AI'); is2v2 = false; startMatch(); }
      let frames = 0, shieldSeen = 0;
      while (gameState !== 'MATCH_OVER' && frames < 60 * 60 * 6) {
        updateAiBot(fighters[0], oppOf(fighters[0])); updateGamePhysics(); frames++;
        if (fighters.some(f => f.shieldHp > 0)) shieldSeen++;
        if (gameState === 'ROUND_OVER') for (let k = 0; k < 10; k++) await new Promise(r => setTimeout(r, 250));
      }
      await new Promise(r => setTimeout(r, 2200));
      const R = matchStats.rounds;
      const tot = (slot, key) => R.reduce((a, r) => a + r.lines[slot][key], 0);
      const teams = [0, 1].map(t => fighters.filter(f => f.team === t));
      return {
        state: gameState, rounds: R.map(r => `R${r.n}:${r.winnerTeam}@${r.secs}s`),
        dealtByTeam: teams.map(T => T.reduce((a, f) => a + tot(f.slot, 'dealt'), 0)),
        takenByTeam: teams.map(T => T.reduce((a, f) => a + tot(f.slot, 'taken'), 0)),
        healed: fighters.map(f => tot(f.slot, 'healed')), combos: fighters.map(f => Math.max(...R.map(r => r.lines[f.slot].combo))),
        ults: fighters.map(f => tot(f.slot, 'ults')), classes: fighters.map(f => f.classObj.id), shieldSeen,
        modalShown: !document.getElementById('victoryModal').classList.contains('hidden'),
        tableRows: document.querySelectorAll('#matchStats tbody tr').length, tabs: document.querySelectorAll('.ms-tab').length
      };
    }, mode);
    await p.screenshot({ path: `tools/out/match-stats-${mode}.png` });
    await p.evaluate(() => renderMatchStats(1));
    await p.screenshot({ path: `tools/out/match-stats-${mode}-r1.png` });
    out.push([mode, r, errs]);
    await p.close();
  }
  out.forEach(([m, r, e]) => console.log(m, JSON.stringify(r), 'errors', e));
  await b.close();
})();
