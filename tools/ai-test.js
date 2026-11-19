const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1300, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  await p.goto('file:///home/user/arena-fighter/index.html');
  for (const diff of ['ADEPT', 'MASTER']) {
    const res = await p.evaluate((diff) => {
      Object.assign(fighterConfigs[0], { classId: 'KENSEI' });
      Object.assign(fighterConfigs[1], { classId: 'GUNNER', gender: 'MALE', outfitId: 3 });
      setGameMode('AI'); setAiDifficulty(diff); startMatch();
      window.requestAnimationFrame = () => 0;
      const seen = {}; let shots = 0, grenades = 0;
      const p1 = fighters[0];
      for (let i = 0; i < 3000; i++) {
        // P1 just walks toward the bot and swings now and then
        if (gameState === 'PLAYING' && i % 40 === 0) triggerPlayerAction(0, 'ATTACK');
        const before = projectiles.length;
        updateGamePhysics();
        for (const q of projectiles) { if (!q._c) { q._c = 1; if (q.kind === 'tracer' && q.ownerSlot === 1) shots++; if (q.kind === 'grenade') grenades++; } }
        seen[fighters[1].state] = (seen[fighters[1].state] || 0) + 1;
      }
      return { diff, shots, grenades, p1hp: Math.round(p1.hp), botHp: Math.round(fighters[1].hp), gameState, states: Object.keys(seen).sort().join(' ') };
    }, diff);
    console.log(JSON.stringify(res));
    await p.evaluate(() => returnToForge());
  }
  console.log('errors', errs);
  await b.close();
})();
