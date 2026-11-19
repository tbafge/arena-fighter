// 2v2 bot matches (random classes, all arenas): nobody may stay on their feet with < 1 HP for more than a frame
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html') + '?desktop'); await p.waitForTimeout(400);
  const r = await p.evaluate(() => {
    window.requestAnimationFrame = () => 0; COUNTDOWN_SECONDS = 0; aiDifficulty = 'MASTER';
    let bad = [], matches = 0, kos = 0, frames = 0;
    for (let m = 0; m < 24; m++) {
      startRandom2v2(); matches++;
      for (const f of fighters) f.spirit = 100;
      let t = 0;
      while (t < 60 * 120 && gameState !== 'MATCH_OVER') {
        updateGamePhysics(); t++; frames++;
        const me = fighters[0];
        if (gameState === 'PLAYING' && me.state !== 'KO') { const o = oppOf(me); mouse.worldX = o.x; mouse.worldY = o.y; updateAiBot(me, o); }
        if (t % 300 === 0) for (const f of fighters) f.spirit = 100; // lots of ults
        for (const f of fighters) {
          f._low = (gameState === 'PLAYING' && f.hp < 1 && f.state !== 'KO') ? (f._low || 0) + 1 : 0;
          if (f._low > 1) bad.push({ m, cls: f.classObj.id, st: f.state, hp: f.hp });
        }
        if (gameState === 'ROUND_OVER') { resetRoundState(); }
      }
      kos += fighters.filter(f => f.state === 'KO').length;
    }
    return { matches, frames, kos, bad: bad.slice(0, 5), badCount: bad.length };
  });
  console.log(JSON.stringify(r));
  console.log(r.badCount === 0 ? 'PASS' : 'FAIL', 'errors', errs.slice(0, 3));
  await b.close();
})();
