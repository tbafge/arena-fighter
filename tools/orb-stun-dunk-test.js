// Orb: stun the enemy, launch them, chase, then Dunk. Usage: node tools/orb-stun-dunk-test.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1300, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file:///home/user/arena-fighter/index.html');
  await p.evaluate(() => { fighterConfigs[0].classId = 'ONMYO'; setGameMode('TRAINING'); startMatch();
    Object.defineProperty(mouse, 'worldX', { get: () => fighters[1].x, set() {} }); Object.defineProperty(mouse, 'worldY', { get: () => fighters[1].y, set() {} });
    window.requestAnimationFrame = () => 0; for (let i = 0; i < 200; i++) updateGamePhysics(); });
  const step = n => p.evaluate(n => { for (let i = 0; i < n; i++) updateGamePhysics(); }, n);
  const act = a => p.evaluate(a => triggerPlayerAction(0, a), a);
  const log = async l => console.log(l.padEnd(16), JSON.stringify(await p.evaluate(() => { const [a, d] = fighters; return { p1: a.state, d: d.state, dz: Math.round(d.z), stun: d.stunTimer, held: d.heldByOrbChase, slam: d.orbSlammed, chase: a.chaseWindowTimer, fu: a.inChaseFollowup, dmg: d.maxHp - d.hp }; })));
  for (const how of ['ULT', 'Q']) {
    console.log('--- stun via', how);
    await p.evaluate(() => { fighters[0].resetForRound(); fighters[1].resetForRound(); Object.assign(fighters[0], { x: -90, y: 0 }); Object.assign(fighters[1], { x: 90, y: 0 }); projectiles.length = 0; ultWaves.length = 0; hitStopFrames = 0; for (let i = 0; i < 2; i++) updateGamePhysics(); });
    if (how === 'ULT') { await act('ULTIMATE'); await step(60); } else { await act('SPECIAL'); await step(70); }
    await p.evaluate(() => { fighters[1].x = fighters[0].x + 100; fighters[1].y = fighters[0].y; });
    await log('stunned');
    await act('HEAVY_LAUNCH'); await step(25); await log('launched');
    await act('JUMP'); await step(20); await log('chase');
    await act('ATTACK'); await step(4); await log('dunk +4');
    await step(20); await log('dunk +24');
    await step(40); await log('dunk +64');
    for (const ending of ['AIR_FINISHER', 'HOLD_RUNS_OUT']) {
      await p.evaluate(() => { fighters[0].resetForRound(); fighters[1].resetForRound(); Object.assign(fighters[0], { x: -90, y: 0 }); Object.assign(fighters[1], { x: 90, y: 0 }); projectiles.length = 0; ultWaves.length = 0; hitStopFrames = 0; for (let i = 0; i < 2; i++) updateGamePhysics(); });
      if (how === 'ULT') { await act('ULTIMATE'); await step(60); } else { await act('SPECIAL'); await step(70); }
      await p.evaluate(() => { fighters[1].x = fighters[0].x + 100; fighters[1].y = fighters[0].y; });
      await act('HEAVY_LAUNCH'); await step(25); await act('JUMP'); await step(20);
      if (ending === 'AIR_FINISHER') { for (let k = 0; k < 3; k++) { await act('GUARD'); await step(20); } await act('ATTACK'); await step(20); await log('finisher hit'); }
      await step(90); await log(ending + ' +90');
    }
  }
  console.log('errors', errs); await b.close();
})();
