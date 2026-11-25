// Plays every class's Z trial (#5) with a scripted player and checks it clears. Usage: node tools/z-trials-test.js [CLASS ...]
const { chromium } = require('playwright');
const ONLY = process.argv.slice(2);
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1300, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' @ ' + (e.stack || '').split('\n')[1]));
  await p.goto('file://' + require('path').join(__dirname, '../index.html'));
  if (process.env.DBG) p.on('console', m => console.log('   ', m.text()));
  await p.evaluate(dbg => { window.__dbg = dbg;
    window.requestAnimationFrame = () => 0;
    try { localStorage.clear(); } catch (e) {}
    setGameMode('TRAINING'); startMatch();
    Object.defineProperty(mouse, 'worldX', { get: () => window.__aimX ?? fighters[1].x, set() {} });
    Object.defineProperty(mouse, 'worldY', { get: () => window.__aimY ?? fighters[1].y, set() {} });
    for (let i = 0; i < 200; i++) updateGamePhysics();
  }, !!process.env.DBG);
  const PLANS = {
    // [me x,y], [dummy x,y], aim (null = dummy), script: list of [frame, action] (frame relative to start); 'Z' = SKILL2
    KENSEI: { me: [-40, 0], dm: [60, 0], run: 260, script: f => { const a = []; const z = 80 - (simFrameNow() % 80) - 6; return [[Math.max(1, z + 80), 'SKILL2'], [Math.max(1, z + 80) + 30, 'JUMP'], [Math.max(1, z + 80) + 60, 'ATTACK'], [Math.max(1, z + 80) + 70, 'ATTACK']]; } },
    TITAN: { me: [230, 230], dm: [300, 300], run: 160, script: () => [[2, 'SKILL2']] },
    ONMYO: { me: [-60, 0], dm: [60, 0], run: 200, script: () => [[2, 'SKILL2'], [30, 'ATTACK'], [40, 'ATTACK'], [52, 'ATTACK'], [90, 'ATTACK'], [100, 'ATTACK']] },
    MIKO: { me: [-120, 0], dm: [100, 0], run: 120, script: () => [[2, 'SKILL2']] },
    MAGE: { me: [-150, 0], dm: [150, 0], run: 80, script: () => [[2, 'SKILL2'], [30, 'SKILL2']] },
    CLERIC: { me: [-120, 0], dm: [120, 0], run: 160, script: () => [[2, 'SKILL2'], [40, 'ATTACK'], [52, 'ATTACK'], [64, 'ATTACK'], [76, 'HEAVY_LAUNCH']] },
    WHIPPER: { me: [-150, 0], dm: [60, 0], aim: [220, 0], run: 140, script: () => [[2, 'SKILL2'], [26, 'AIMDUMMY'], [27, 'ATTACK'], [44, 'ATTACK'], [62, 'ATTACK'], [82, 'HEAVY_LAUNCH']] },
    GUNNER: { me: [100, 0], dm: [-120, 0], aim: [600, 0], run: 120, script: () => [[2, 'SKILL2']] },
    REAPER: { me: [-80, 0], dm: [80, 0], run: 160, script: () => [[2, 'SKILL2']] },
    FAN: { me: [-30, 0], dm: [60, 0], run: 160, script: () => [[2, 'SKILL2'], [20, 'ATTACK'], [32, 'ATTACK'], [44, 'ATTACK'], [80, 'ATTACK'], [92, 'ATTACK']] }
  };
  for (const [cls, plan] of Object.entries(PLANS)) {
    if (ONLY.length && !ONLY.includes(cls)) continue;
    const r = await p.evaluate(([cls, me, dm, aim, run, scriptSrc]) => {
      window.simFrameNow = () => simFrame;
      fighterConfigs[0].classId = cls; fighters[0].applyConfig(fighterConfigs[0]); fighters[0].resetForRound(); fighters[1].resetForRound();
      projectiles.length = 0; hitStopFrames = 0;
      updateGamePhysics(); // trials see the class change
      trials.idx = 4; trials.clearedAt = 0; resetTrialProgress(true);
      Object.assign(fighters[0], { x: me[0], y: me[1], facing: 0 }); Object.assign(fighters[1], { x: dm[0], y: dm[1], facing: Math.PI });
      window.__aimX = aim ? aim[0] : undefined; window.__aimY = aim ? aim[1] : undefined;
      const script = eval('(' + scriptSrc + ')')();
      const name = currentTrial().name;
      for (let t = 1; t <= run; t++) {
        for (const [ft, a] of script) if (ft === t) { if (a === 'AIMDUMMY') { window.__aimX = undefined; window.__aimY = undefined; } else triggerPlayerAction(0, a); }
        simInputs[0].ax = Math.round(mouse.worldX); simInputs[0].ay = Math.round(mouse.worldY);
        updateGamePhysics();
        if (window.__dbg) { const s = `t${t} idx${trials.idx} st${trials.step} me:${fighters[0].state} dm:${fighters[1].state} ${Math.round(fighters[1].x)},${Math.round(fighters[1].y)} z${Math.round(fighters[1].z)} vx${fighters[1].vx.toFixed(1)} zh${fighters[0].zHits} sh${fighters[0].shieldHp} ME ${Math.round(fighters[0].x)},${Math.round(fighters[0].y)} f${fighters[0].facing.toFixed(2)}`; if (s.replace(/^t\d+ /, '') !== window.__dbgLast) { window.__dbgLast = s.replace(/^t\d+ /, ''); console.log(s); } }
        if (trials.done[cls + ':4']) return { name, cleared: true, at: t };
      }
      return { name, cleared: false, step: trials.step + '/' + currentTrial().steps.length, me: fighters[0].state, dm: fighters[1].state, zh: fighters[0].zHits || 0 };
    }, [cls, plan.me, plan.dm, plan.aim || null, plan.run, plan.script.toString()]);
    console.log(cls.padEnd(8), JSON.stringify(r));
  }
  console.log('errors:', errs); await b.close();
})();
