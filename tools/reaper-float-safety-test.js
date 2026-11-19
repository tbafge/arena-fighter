// Reaper float safety: Harvest end drops instantly; light-hit spam can't extend a float past its cap;
// Combo Break / Reaper KO end it. usage: node tools/reaper-float-safety-test.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html'));
  const r = await p.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    const step = n => { for (let i = 0; i < n; i++) updateGamePhysics(); };
    const setup = () => {
      fighterConfigs[0].classId = 'REAPER'; setGameMode('TRAINING'); startMatch(); uiScreen = 'MATCH';
      const f = fighters[0], o = fighters[1];
      Object.assign(f, { x: -150, y: 170 }); Object.assign(o, { x: 150, y: 170 });
      Object.defineProperty(mouse, 'worldX', { get: () => fighters[1].x, set() {}, configurable: true });
      Object.defineProperty(mouse, 'worldY', { get: () => fighters[1].y, set() {}, configurable: true });
      step(2); return [f, o];
    };
    const press = (f, a, after = 6) => { const s0 = f.state, t0 = f.stateTimer;
      for (let k = 0; k < 60; k++) { triggerPlayerAction(0, a); step(1); if ((f.state !== s0 || f.stateTimer < t0) && !['IDLE', 'MOVE'].includes(f.state)) break; } step(after); };
    const floatOnce = (f) => { press(f, 'ULTIMATE', 45); press(f, 'ATTACK'); press(f, 'ATTACK'); press(f, 'ATTACK'); press(f, 'GUARD', 0); let k = 0; while (!(fighters[1].reaperFloat > 0) && k++ < 80) step(1); step(20); };
    const out = {};
    // 1) Harvest ends mid-float -> drop the same frame
    { const [f, o] = setup(); floatOnce(f); const was = o.reaperFloat > 0; f.reaperEmpowered = 2; step(2);
      const z0 = o.z; step(4); out.harvestEnd = { wasFloating: was, floatNow: o.reaperFloat, falling: o.z < z0 || o.vz < 0 }; }
    // 2) spam light hits on a floating enemy: one float can't exceed its cap
    { const [f, o] = setup(); floatOnce(f); let frames = 0, maxAge = 0;
      f.reaperEmpowered = 9999; for (let i = 0; i < 600 && o.reaperFloat > 0; i++) { if (i % 8 === 0 && reaperEmpowered(f)) { o.reaperFloat = Math.min(REAPER_FLOAT_FRAMES, Math.max(o.reaperFloat, 60)); } step(1); frames++; maxAge = Math.max(maxAge, o.reaperFloatAge || 0); }
      out.spamCap = { floatedFor: maxAge, cap: REAPER_FLOAT_MAX_AGE }; }
    // 3) Combo Break while floating
    { const [f, o] = setup(); floatOnce(f); o.comboBreakCooldown = 0; executeComboBreak(o, f); step(2); out.comboBreak = { floatNow: o.reaperFloat }; }
    // 4) Reaper KO'd while the enemy floats
    { const [f, o] = setup(); floatOnce(f); f.state = 'KO'; f.hp = 0; step(4); out.ownerKO = { floatNow: o.reaperFloat }; }
    // 5) new round clears everything
    { const [f, o] = setup(); floatOnce(f); resetRoundState(); out.newRound = { float: o.reaperFloat, count: o.reaperFloatCount, owner: o.reaperFloatOwner }; }
    return out;
  });
  console.log(JSON.stringify(r));
  const ok = r.harvestEnd.wasFloating && r.harvestEnd.floatNow === 0 && r.harvestEnd.falling
    && r.spamCap.floatedFor <= r.spamCap.cap + 2 && r.comboBreak.floatNow === 0 && r.ownerKO.floatNow === 0
    && r.newRound.float === 0 && r.newRound.count === 0 && r.newRound.owner === null;
  console.log(ok ? 'PASS' : 'FAIL', 'errors', errs);
  await b.close();
})();
