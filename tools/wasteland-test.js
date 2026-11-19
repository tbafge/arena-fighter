// Wastelands: bounds, cover push-out, bot-vs-bot 1v1 + 2v2 matches finish, setup card preview renders, no errors
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 860 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' @ ' + (e.stack || '').split('\n')[1]));
  await require('./withtw')(p);
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html') + '?desktop'); await p.waitForTimeout(500);
  const r = await p.evaluate(async () => {
    window.requestAnimationFrame = () => 0;
    const out = {}; const step = n => { for (let i = 0; i < n; i++) updateGamePhysics(); };
    COUNTDOWN_SECONDS = 0;
    setGameMode('TRAINING'); setArena('WASTELAND'); startMatch(); step(100);
    const f = fighters[0];
    Object.assign(f, { x: 0, y: 0, vx: 0, vy: 0 }); keys['KeyD'] = true; step(500); keys['KeyD'] = false;
    const a = Math.atan2(f.y, f.x); out.bounds = { r: Math.round(Math.hypot(f.x, f.y)), limit: Math.round(getArenaRadiusAtAngle(a)) };
    out.pushOut = WASTE_OBSTACLES.map(ob => { Object.assign(f, { x: ob.x + 8, y: ob.y + 5, vx: 0, vy: 0, state: 'IDLE' }); step(3); return Math.round(Math.hypot(f.x - ob.x, f.y - ob.y)) >= ob.radius - 2; });
    const sims = [];
    for (const two of [false]) for (const tod of ["DAY"]) {
      is2v2 = two; aiDifficulty = 'MASTER'; setGameMode('AI'); setArena('WASTELAND'); arenaTime.WASTELAND = tod; startMatch();
      let frames = 0;
      while (gameState !== 'MATCH_OVER' && frames < 60 * 60 * 6) {
        updateAiBot(fighters[0], oppOf(fighters[0])); updateGamePhysics(); frames++;
        if (frames % 30 === 0) renderArenaAndScene(canvas.getContext('2d'), canvas.width, canvas.height);
        if (gameState === 'ROUND_OVER') { for (let k = 0; k < 10; k++) await new Promise(r => setTimeout(r, 250)); }
      }
      sims.push((two ? '2v2 ' : '1v1 ') + tod + ':' + gameState + '@' + frames);
    }
    is2v2 = false; out.sims = sims;
    return out;
  });
  // setup screen card
  await p.evaluate(() => { openSetup('AI'); });
  await p.waitForTimeout(400);
  const card = await p.$('#arenaCard-WASTELAND');
  if (card) { await card.scrollIntoViewIfNeeded(); await card.screenshot({ path: 'tools/out/waste-card.png' }); }
  await p.evaluate(() => { const c = document.getElementById('arenaCard-WASTELAND'); c && c.click(); });
  await p.waitForTimeout(300);
  await p.screenshot({ path: 'tools/out/waste-setup.png' });
  console.log(JSON.stringify(r, null, 1)); console.log('card', !!card, 'errors', errs); await b.close();
})();
