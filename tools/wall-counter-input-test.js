// Wall Counter is Space only: a wall-splatted player counters with Space (JUMP), not with LMB / Shift / moving toward.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html'));
  const r = await p.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    const out = {};
    for (const how of ['ATTACK', 'DASH', 'MOVE_TOWARD', 'JUMP']) {
      fighterConfigs[0].classId = 'KENSEI'; setGameMode('AI'); COUNTDOWN_SECONDS = 0; startMatch();
      const f = fighters[0], o = fighters[1];
      o.aiCooldown = 99999;
      // throw the player into the wall while launched
      Object.assign(o, { x: 0, y: 0 }); const wallX = currentArena === 'SHRINE' ? SHRINE_HALF_W - 38 : getArenaRadiusAtAngle(0);
      Object.assign(f, { x: wallX - 12, y: 0, z: 30, vz: 2, vx: 30, vy: 0, state: 'LAUNCHED', stateTimer: 0, stateDuration: 60 });
      let k = 0; while (f.wallTechWindow <= 0 && k++ < 120) { o.state = 'IDLE'; updateGamePhysics(); }
      const windowOpen = f.wallTechWindow > 0;
      const cnt0 = callouts.length;
      if (how === 'MOVE_TOWARD') { keys['KeyA'] = true; for (let i = 0; i < 25; i++) updateGamePhysics(); keys['KeyA'] = false; }
      else { triggerPlayerAction(0, how); for (let i = 0; i < 25; i++) updateGamePhysics(); }
      const countered = callouts.some(c => /WALL COUNTER/.test(c.text || ''));
      out[how] = { windowOpen, countered, state: f.state };
    }
    return out;
  });
  console.log(JSON.stringify(r));
  const ok = Object.values(r).every(v => v.windowOpen) && r.JUMP.countered && !r.ATTACK.countered && !r.DASH.countered && !r.MOVE_TOWARD.countered;
  console.log(ok ? 'PASS' : 'FAIL', 'errors', errs);
  await b.close();
})();
