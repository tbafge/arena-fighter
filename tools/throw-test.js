// Universal throw [C] + wake-up / Combo Break i-frames. usage: node tools/throw-test.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html'));
  const r = await p.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    const step = n => { for (let i = 0; i < n; i++) updateGamePhysics(); };
    const setup = (cls, mode) => {
      fighterConfigs[0].classId = cls; setGameMode(mode || 'TRAINING'); COUNTDOWN_SECONDS = 0; startMatch();
      const f = fighters[0], o = fighters[1];
      Object.assign(f, { x: -45, y: 170, facing: 0 }); Object.assign(o, { x: 45, y: 170, facing: Math.PI });
      Object.defineProperty(mouse, 'worldX', { get: () => fighters[1].x, set() {}, configurable: true });
      Object.defineProperty(mouse, 'worldY', { get: () => fighters[1].y, set() {}, configurable: true });
      o.aiCooldown = 99999; step(2); return [f, o];
    };
    const out = {};
    // 1) target standing still: nothing happens to them
    { const [f, o] = setup('KENSEI'); const hp = o.hp; triggerPlayerAction(0, 'THROW'); step(12);
      out.idleTarget = { throwerState: f.state, targetState: o.state, dmg: hp - o.hp, chase: f.chaseWindowTimer > 0 }; step(40);
      out.idleRecovery = f.state; }
    // 2) target guarding (holds block past the parry window), 3) target in the parry window, 4) PARRY_SUCCESS
    for (const [key, setState] of [['guarding', o => { o.state = 'GUARD'; o.stateTimer = 20; o.stateDuration = 60; }],
                                    ['parryWindow', o => { o.state = 'GUARD'; o.stateTimer = 0; o.stateDuration = 60; }],
                                    ['parrySuccess', o => { o.state = 'PARRY_SUCCESS'; o.stateTimer = 0; o.stateDuration = 40; }]]) {
      const [f, o] = setup('KENSEI'); const hp = o.hp;
      triggerPlayerAction(0, 'THROW');
      for (let i = 0; i < 12; i++) { if (f.state === 'THROW' && f.stateTimer < THROW_STARTUP) setState(o); step(1); }
      out[key] = { targetState: o.state, z: Math.round(o.z), dmg: hp - o.hp, chaseReady: f.chaseWindowTimer > 0 };
      // Space -> Chase -> LMB Dunk
      let k = 0; while (f.chaseWindowTimer > 0 && f.state !== 'CHASE_LEAP' && k++ < 40) { triggerPlayerAction(0, 'JUMP'); step(1); }
      out[key].chased = f.state === 'CHASE_LEAP' || f.inChaseFollowup;
    }
    // 5) out of range: whiff
    { const [f, o] = setup('TITAN'); o.x = 300; o.y = 170; o.state = 'GUARD'; o.stateTimer = 20; o.stateDuration = 200; triggerPlayerAction(0, 'THROW'); step(12);
      out.outOfRange = { targetState: o.state, chase: f.chaseWindowTimer > 0 }; }
    // 6) every class can throw a guard
    out.allClasses = {};
    for (const cls of CLASSES.map(c => c.id)) {
      const [f, o] = setup(cls); triggerPlayerAction(0, 'THROW');
      for (let i = 0; i < 12; i++) { if (f.stateTimer < THROW_STARTUP) { o.state = 'GUARD'; o.stateTimer = 20; o.stateDuration = 60; } step(1); }
      out.allClasses[cls] = o.state === 'LAUNCHED' && f.chaseWindowTimer > 0;
    }
    // 7) bot throws a guarding player (MASTER)
    { aiDifficulty = 'MASTER'; const [f, o] = setup('KENSEI', 'AI'); o.aiCooldown = 0; let thrown = false;
      for (let i = 0; i < 400 && !thrown; i++) { f.state = 'GUARD'; f.stateTimer = 20; f.stateDuration = 60; f.x = o.x - 60; f.y = o.y; step(1); if (f.state === 'LAUNCHED') thrown = true; }
      out.botThrowsGuard = thrown; }
    // 8) wake-up i-frames after a Dunk (crater) and after an Air Finisher; 9) Combo Break i-frames
    { const [f, o] = setup('KENSEI'); triggerPlayerAction(0, 'HEAVY_LAUNCH'); step(25);
      let k = 0; while (f.state !== 'CHASE_LEAP' && k++ < 40) { triggerPlayerAction(0, 'JUMP'); step(1); }
      step(15); triggerPlayerAction(0, 'ATTACK');
      k = 0; while (o.state !== 'DUNK_CRATER' && k++ < 120) step(1);
      k = 0; while (o.state === 'DUNK_CRATER' && k++ < 200) step(1);
      out.dunkWakeUp = { stateNow: o.state, iframes: o.iframeTimer }; }
    { const [f, o] = setup('KENSEI'); triggerPlayerAction(0, 'HEAVY_LAUNCH'); step(25);
      let k = 0; while (f.state !== 'CHASE_LEAP' && k++ < 40) { triggerPlayerAction(0, 'JUMP'); step(1); }
      for (const [a, want] of [['GUARD', 'AIR_ATTACK1'], ['GUARD', 'AIR_ATTACK2'], ['GUARD', 'AIR_ATTACK3'], ['ATTACK', 'AIR_FINISHER']]) {
        let j = 0; while (f.state !== want && j++ < 40) { triggerPlayerAction(0, a); step(1); } }
      out.reachedFinisher = f.state;
      k = 0; while (!o.wakeUpIframes && k++ < 80) step(1);
      const flagged = o.wakeUpIframes;
      k = 0; while (o.state !== 'IDLE' && k++ < 200) step(1);
      out.airFinisherWakeUp = { flagged, stateNow: o.state, iframes: o.iframeTimer }; }
    { const [f, o] = setup('KENSEI', 'AI'); o.state = 'IDLE'; f.state = 'HITSTUN'; f.stateTimer = 0; f.stateDuration = 40; o.comboCounter = 3;
      executeComboBreak(f, o); out.comboBreak = { iframes: f.iframeTimer }; }
    return out;
  });
  console.log(JSON.stringify(r, null, 1));
  const ok = r.idleTarget.targetState !== 'LAUNCHED' && r.idleTarget.dmg === 0 && !r.idleTarget.chase && r.idleTarget.throwerState === 'THROW'
    && ['guarding', 'parryWindow', 'parrySuccess'].every(k => r[k].targetState === 'LAUNCHED' && r[k].chaseReady && r[k].dmg > 0 && r[k].chased)
    && r.outOfRange.targetState === 'GUARD' && !r.outOfRange.chase && Object.values(r.allClasses).every(Boolean) && r.botThrowsGuard
    && r.dunkWakeUp.iframes >= 30 && r.airFinisherWakeUp.flagged && r.airFinisherWakeUp.iframes >= 30 && r.comboBreak.iframes >= 40;
  console.log(ok ? 'PASS' : 'FAIL', 'errors', errs);
  await b.close();
})();
