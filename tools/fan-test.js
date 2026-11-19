// Tessen Dancer (Fan) class. usage: node tools/fan-test.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html'));
  const r = await p.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    const step = n => { for (let i = 0; i < n; i++) updateGamePhysics(); };
    const setup = (dist) => {
      fighterConfigs[0].classId = 'FAN'; setGameMode('TRAINING'); startMatch(); uiScreen = 'MATCH';
      const f = fighters[0], o = fighters[1];
      Object.assign(f, { x: -dist / 2, y: 170, facing: 0 }); Object.assign(o, { x: dist / 2, y: 170 });
      Object.defineProperty(mouse, 'worldX', { get: () => fighters[1].x, set() {}, configurable: true });
      Object.defineProperty(mouse, 'worldY', { get: () => fighters[1].y, set() {}, configurable: true });
      step(2); return [f, o];
    };
    const press = (f, a, after = 6) => { const s0 = f.state, t0 = f.stateTimer;
      for (let k = 0; k < 60; k++) { triggerPlayerAction(0, a); step(1); if ((f.state !== s0 || f.stateTimer < t0) && !['IDLE', 'MOVE'].includes(f.state)) break; }
      step(after); };
    const out = {};
    // basics at mid range (140) connect; at 230 they don't
    for (const d of [140, 230]) { const [f, o] = setup(d); const hp = o.hp; press(f, 'ATTACK', 14); out['basic@' + d] = hp - o.hp; }
    // LMB x3 -> RMB at mid range: ranged chase (air hold) with Space
    { const [f, o] = setup(140); press(f, 'ATTACK'); press(f, 'ATTACK'); press(f, 'ATTACK'); press(f, 'GUARD', 25);
      const chase = f.chaseWindowTimer > 0; let k = 0; while (f.state !== 'CHASE_LEAP' && k++ < 30) { triggerPlayerAction(0, 'JUMP'); step(1); } step(12);
      out.rangedChase = { chase, state: f.state, playerZ: Math.round(f.z), held: o.heldByOrbChase, victimZ: Math.round(o.z) }; }
    // E: spinning fan launcher -> ranged chase
    { const [f, o] = setup(140); press(f, 'HEAVY_LAUNCH', 25); out.eLaunch = { victim: o.state, chase: f.chaseWindowTimer > 0 }; }
    // Q: knocks back, 5s cooldown
    { const [f, o] = setup(100); const hp = o.hp, x0 = o.x; triggerPlayerAction(0, 'SPECIAL'); step(40);
      out.q = { dmg: hp - o.hp, pushed: Math.round(o.x - x0), cd: f.specialCooldown }; }
    // HUD shows the recast like the Orb
    { const [f, o] = setup(420); triggerPlayerAction(0, 'ULTIMATE'); step(30); updateCombatHud(); out.hudRecast = document.getElementById('hudP1UltTag').textContent; }
    // R: long throw, damage + knockback, trail chips, recast within 2s at 25%
    { const [f, o] = setup(420); const hp = o.hp, x0 = o.x; triggerPlayerAction(0, 'ULTIMATE'); step(50);
      const dmg1 = hp - o.hp, pushed = Math.round(o.x - x0), trails = fanTrails.length, recast = f.ultRecastTimer;
      // walk the dummy back through the trail line
      o.x = 0; o.y = 170; o.vx = 0; o.vy = 0; o.state = 'IDLE'; o.iframeTimer = 0; const hpT = o.hp; step(24); const trailChip = hpT - o.hp;
      o.x = 210; o.y = 170; o.state = 'IDLE'; fanTrails.length = 0; const hp2 = o.hp; triggerPlayerAction(0, 'ULTIMATE'); step(45); const dmg2 = hp2 - o.hp;
      out.r = { dmg1, pushed, trails, recastWindow: recast, trailChip, recastDmg: dmg2, recastRatio: +(dmg2 / dmg1).toFixed(2) }; }
    // recast expires after 2s
    { const [f, o] = setup(420); triggerPlayerAction(0, 'ULTIMATE'); step(200); out.recastExpired = f.ultRecastTimer === 0; }
    return out;
  });
  console.log(JSON.stringify(r, null, 1));
  const ok = r['basic@140'] > 0 && r['basic@230'] === 0 && r.rangedChase.chase && r.rangedChase.held && r.rangedChase.playerZ < 10
    && r.eLaunch.victim === 'LAUNCHED' && r.eLaunch.chase && r.q.dmg > 0 && r.q.pushed > 300 && /RECAST/.test(r.hudRecast) && r.q.cd > 250
    && r.r.dmg1 > 100 && r.r.pushed > 100 && r.r.trails >= 1 && r.r.trailChip > 0 && r.r.recastRatio > 0.15 && r.r.recastRatio < 0.4 && r.recastExpired;
  console.log(ok ? 'PASS' : 'FAIL', 'errors', errs);
  await b.close();
})();
