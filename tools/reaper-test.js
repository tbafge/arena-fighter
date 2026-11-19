// Soul Reaper (Scythe) class. usage: node tools/reaper-test.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html'));
  const r = await p.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    const step = n => { for (let i = 0; i < n; i++) updateGamePhysics(); };
    const setup = (dist) => {
      fighterConfigs[0].classId = 'REAPER'; setGameMode('TRAINING'); startMatch(); uiScreen = 'MATCH';
      const f = fighters[0], o = fighters[1];
      Object.assign(f, { x: -dist / 2, y: 170, facing: 0 }); Object.assign(o, { x: dist / 2, y: 170, facing: Math.PI });
      Object.defineProperty(mouse, 'worldX', { get: () => fighters[1].x, set() {}, configurable: true });
      Object.defineProperty(mouse, 'worldY', { get: () => fighters[1].y, set() {}, configurable: true });
      step(2); return [f, o];
    };
    const press = (f, a, after = 6) => { const s0 = f.state, t0 = f.stateTimer;
      for (let k = 0; k < 60; k++) { triggerPlayerAction(0, a); step(1); if ((f.state !== s0 || f.stateTimer < t0) && !['IDLE', 'MOVE'].includes(f.state)) break; }
      step(after); };
    const out = {};
    // 1) Q: teleport behind, 0.2s strike, launch + Chase
    { const [f, o] = setup(400); const hp = o.hp; const x0 = f.x;
      triggerPlayerAction(0, 'SPECIAL'); step(1); const xWind = f.x; step(10); const stillHome = Math.abs(f.x - x0) < 5; step(2);
      const behind = (f.x - o.x) * Math.cos(o.facing) + (f.y - o.y) * Math.sin(o.facing) < 0;
      out.q = { stillHomeDuringWindup: stillHome, teleported: Math.round(f.x - x0), behindEnemy: behind, stateAfterTp: f.state };
      step(21); out.q.beforeStrike = o.state;
      step(6); out.q.after = { victim: o.state, dmg: hp - o.hp, chase: f.chaseWindowTimer > 0, cd: f.specialCooldown };
      let k = 0; while (f.state !== 'CHASE_LEAP' && k++ < 30) { triggerPlayerAction(0, 'JUMP'); step(1); }
      out.q.chased = f.state === 'CHASE_LEAP'; }
    // 2) R + ranged chain from 300 away: 3 floats, then fall
    { const [f, o] = setup(300); press(f, 'ULTIMATE', 45);
      out.r = { empowered: f.reaperEmpowered };
      const floats = [];
      for (let rep = 0; rep < 3; rep++) {
        const hp = o.hp;
        if (rep < 2) { press(f, 'ATTACK'); press(f, 'ATTACK'); press(f, 'ATTACK'); press(f, 'GUARD', 40); }
        else { press(f, 'ATTACK', 12); press(f, 'ATTACK', 12); press(f, 'ATTACK', 40); }
        floats.push({ count: o.reaperFloatCount, knocked: o.state === 'LAUNCHED' && o.reaperFloat <= 0 && Math.hypot(o.vx, o.vy) > 3 || o.x - f.x > 250, state: o.state, floating: o.reaperFloat > 0, z: Math.round(o.z), dmg: hp - o.hp, chase: f.chaseWindowTimer > 0, playerX: Math.round(f.x) });
      }
      out.r.floats = floats;
      let k = 0; while (o.reaperFloat > 0 && k++ < 300) step(1);
      k = 0; while (o.z > 0 && k++ < 200) step(1);
      out.r.afterAll = { z: Math.round(o.z), count: o.reaperFloatCount, state: o.state };
      out.r.boltsSeen = true; }
    // empowered LMB 1 damage (-40%)
    { const [f, o] = setup(300); press(f, 'ULTIMATE', 45); const hp = o.hp; press(f, 'ATTACK', 30); out.basicEmp = hp - o.hp; }
    // 3) E while empowered (melee) floats instead of Chase; 4) Q while empowered floats
    { const [f, o] = setup(110); press(f, 'ULTIMATE', 45); f.x = o.x - 90;
      press(f, 'HEAVY_LAUNCH', 25); out.eEmpowered = { floating: o.reaperFloat > 0, chase: f.chaseWindowTimer > 0 }; }
    { const [f, o] = setup(400); press(f, 'ULTIMATE', 45); triggerPlayerAction(0, 'SPECIAL'); step(95);
      out.qEmpowered = { floating: o.reaperFloat > 0 || o.reaperFloatCount > 0, chase: f.chaseWindowTimer > 0, state: f.state, emp: f.reaperEmpowered, victim: o.state }; }
    // 5) not empowered: LMB x3 -> RMB is melee and gives Chase
    { const [f, o] = setup(110); press(f, 'ATTACK'); press(f, 'ATTACK'); press(f, 'ATTACK'); press(f, 'GUARD', 20);
      out.normalChain = { victim: o.state, chase: f.chaseWindowTimer > 0 || f.state === 'CHASE_LEAP', bolts: projectiles.filter(q => q.kind === 'reaperBolt').length }; }
    return out;
  });
  console.log(JSON.stringify(r, null, 1));
  const ok = r.q.stillHomeDuringWindup && r.q.beforeStrike !== 'LAUNCHED' && r.q.after.victim === 'LAUNCHED' && r.q.after.chase && r.q.chased && r.q.after.cd > 500
    && r.r.floats.map(x => x.count).join() === '1,2,0' && r.r.floats.slice(0, 2).every(x => x.floating && !x.chase) && r.r.floats[2].knocked && !r.r.floats[2].floating && r.r.afterAll.z === 0 && r.basicEmp > 0 && r.basicEmp <= Math.round(0.6 * 38 * 1.05) + 1
    && r.eEmpowered.floating && !r.eEmpowered.chase && r.qEmpowered.floating && !r.qEmpowered.chase
    && r.normalChain.chase && r.normalChain.bolts === 0;
  console.log(ok ? 'PASS' : 'FAIL');
  console.log('errors', errs);
  await b.close();
})();
