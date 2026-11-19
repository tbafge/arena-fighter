// Chase is Space only: after a launch, LMB / Shift / moving toward the enemy must NOT start Chase; Space must.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html'));
  const r = await p.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    const out = {};
    for (const how of ['ATTACK', 'DASH', 'MOVE_TOWARD', 'JUMP']) {
      fighterConfigs[0].classId = 'KENSEI'; setGameMode('TRAINING'); startMatch();
      const f = fighters[0], o = fighters[1];
      Object.assign(f, { x: -70, y: 0, facing: 0 }); Object.assign(o, { x: 70, y: 0 });
      Object.defineProperty(mouse, 'worldX', { get: () => fighters[1].x, set() {}, configurable: true });
      Object.defineProperty(mouse, 'worldY', { get: () => fighters[1].y, set() {}, configurable: true });
      for (let i = 0; i < 3; i++) updateGamePhysics();
      triggerPlayerAction(0, 'HEAVY_LAUNCH');
      let k = 0; while (f.chaseWindowTimer <= 0 && k++ < 80) updateGamePhysics();
      const windowOpen = f.chaseWindowTimer > 0;
      if (how === 'MOVE_TOWARD') { keys['KeyD'] = true; for (let i = 0; i < 20; i++) updateGamePhysics(); keys['KeyD'] = false; }
      else { triggerPlayerAction(0, how); for (let i = 0; i < 20; i++) updateGamePhysics(); }
      out[how] = { windowOpen, chased: f.state === 'CHASE_LEAP' || f.inChaseFollowup, state: f.state };
    }
    return out;
  });
  console.log(JSON.stringify(r, null, 1));
  const ok = r.JUMP.chased && !r.ATTACK.chased && !r.DASH.chased && !r.MOVE_TOWARD.chased;
  console.log(ok ? 'PASS' : 'FAIL', 'errors', errs);
  await b.close();
})();
