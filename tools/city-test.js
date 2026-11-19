// City arena gameplay: rectangular bounds, box cover collision, line-of-sight blocking, cover splat, bot pathing, sim matches
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' @ ' + (e.stack || '').split('\n')[1]));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(400);
  const r = await p.evaluate(async () => {
    window.requestAnimationFrame = () => 0;
    Object.defineProperty(mouse, 'worldX', { get: () => window.__aimX ?? fighters[1].x, set() {} });
    Object.defineProperty(mouse, 'worldY', { get: () => window.__aimY ?? fighters[1].y, set() {} });
    const out = {};
    const step = n => { for (let i = 0; i < n; i++) updateGamePhysics(); };
    const setup = (cls, mode = 'TRAINING') => {
      fighterConfigs[0].classId = cls; setGameMode(mode); setArena('CITY'); startMatch(); step(200);
      window.updateAiBot = window.__ai || updateAiBot; window.__ai = window.__ai || updateAiBot;
    };
    const place = (f, x, y) => Object.assign(f, { x, y, z: 0, vx: 0, vy: 0, vz: 0, state: 'IDLE', stateTimer: 0, iframeTimer: 0, specialCooldown: 0, hasHitCurrentSwing: false });

    // 1. bounds
    setup('KENSEI');
    place(fighters[0], 0, 0); fighters[0].vx = 0;
    keys['KeyD'] = true; keys['KeyS'] = true; step(400); keys['KeyD'] = false; keys['KeyS'] = false;
    out.bounds = { x: Math.round(fighters[0].x), y: Math.round(fighters[0].y), maxX: CITY_HALF_W - 38, maxY: CITY_HALF_H - 38 };

    // 2. pushed out of a crate stack
    place(fighters[0], -170, -330); step(2);
    out.pushOut = { x: Math.round(fighters[0].x), y: Math.round(fighters[0].y), inside: pointInObstacle(fighters[0].x, fighters[0].y, 0, CITY_OBSTACLES[0]) };

    // 3. Gunner shot through the crate stack is blocked; clear line hits
    setup('GUNNER');
    window.updateAiBot = () => {};
    const shoot = (ax, ay, dx, dy) => {
      place(fighters[0], ax, ay); place(fighters[1], dx, dy); fighters[1].hp = fighters[1].maxHp;
      step(3); const hp0 = fighters[1].hp;
      triggerPlayerAction(0, 'ATTACK'); step(60);
      return Math.round(hp0 - fighters[1].hp);
    };
    out.gunBlocked = shoot(-170, -480, -170, -190);
    out.gunClear = shoot(0, -480, 0, -190);

    // 4. Melee across a barrier is blocked
    setup('TITAN');
    window.updateAiBot = () => {};
    place(fighters[0], -430, -290); place(fighters[1], -430, -180); fighters[1].hp = fighters[1].maxHp;
    window.__aimX = -430; window.__aimY = -180;
    step(2); const hpM = fighters[1].hp; triggerPlayerAction(0, 'ATTACK'); step(40);
    out.meleeAcrossBarrier = Math.round(hpM - fighters[1].hp);
    window.__aimX = undefined; window.__aimY = undefined;

    // 5. Launched into a barrier = cover splat
    const v = fighters[1];
    place(v, -430, -140); v.state = 'LAUNCHED'; v.stateDuration = 60; v.vx = 0; v.vy = -14; v.z = 30; v.vz = 2;
    let splat = false; for (let i = 0; i < 30 && !splat; i++) { step(1); if (v.state === 'WALL_SPLAT') splat = true; }
    out.coverSplat = { splat, wallTech: v.wallTechWindow > 0 || splat };

    // 6. Bot walks around the crates to reach a player standing behind them
    setup('KENSEI', 'AI');
    window.updateAiBot = window.__ai;
    aiDifficulty = 'NOVICE';
    place(fighters[0], 170, 450); place(fighters[1], 170, 200);
    let reached = -1;
    for (let i = 0; i < 600; i++) {
      fighters[0].hp = fighters[0].maxHp; fighters[0].x = 170; fighters[0].y = 450; fighters[0].state = 'IDLE';
      step(1);
      if (Math.hypot(fighters[1].x - 170, fighters[1].y - 450) < 140) { reached = i; break; }
    }
    out.botReachedFrames = reached;

    // 7. Full bot-vs-bot matches on CITY (both difficulties), no stalls
    const sims = [];
    for (const cls of [['GUNNER', 'KENSEI'], ['ONMYO', 'TITAN'], ['FAN', 'REAPER']]) {
      fighterConfigs[0].classId = cls[0]; fighterConfigs[1].classId = cls[1];
      aiDifficulty = 'MASTER'; setGameMode('AI'); setArena('CITY'); startMatch();
      let frames = 0;
      while (gameState !== 'MATCH_OVER' && frames < 60 * 60 * 5) {
        updateAiBot(fighters[0], oppOf(fighters[0])); updateGamePhysics(); frames++;
        if (gameState === 'ROUND_OVER') { for (let k = 0; k < 10; k++) await new Promise(r => setTimeout(r, 250)); }
        for (const f of fighters) for (const ob of CITY_OBSTACLES) if (pointInObstacle(f.x, f.y, 10, ob)) sims.inside = (sims.inside || 0) + 1;
      }
      sims.push(cls.join('v') + ':' + gameState + '@' + frames + ' ' + fighters[0].roundsWon + '-' + fighters[1].roundsWon);
      document.getElementById('victoryModal').classList.add('hidden');
    }
    out.sims = sims; out.insideCover = sims.inside || 0;
    return out;
  });
  console.log(JSON.stringify(r, null, 1));
  const ok = r.bounds.x <= r.bounds.maxX && r.bounds.y <= r.bounds.maxY && !r.pushOut.inside && r.gunBlocked === 0 && r.gunClear > 0
    && r.meleeAcrossBarrier === 0 && r.coverSplat.splat && r.botReachedFrames >= 0 && r.sims.every(s => s.includes('MATCH_OVER')) && r.insideCover === 0;
  console.log(ok ? 'PASS' : 'FAIL', 'errors', errs);
  await b.close();
})();
