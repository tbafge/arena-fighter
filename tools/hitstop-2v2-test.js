// 2v2 hit-stop: only the fighters in a hit freeze; the others keep playing; a third fighter can hit a frozen one.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(300);
  const r = await p.evaluate((SEED) => {
    if (SEED) nextMatchSeed = SEED;
    window.requestAnimationFrame = () => 0;
    Object.defineProperty(mouse, 'worldX', { get: () => fighters[1].x, set() {} }); Object.defineProperty(mouse, 'worldY', { get: () => fighters[1].y, set() {} });
    gameMode = 'AI'; opponentSource = 'CUSTOM'; is2v2 = true;
    fighterConfigs[0].classId = 'KENSEI'; fighterConfigs[1].classId = 'TITAN'; fighterConfigs[2].classId = 'KENSEI'; fighterConfigs[3].classId = 'KENSEI';
    startMatch(); for (let i = 0; i < 200; i++) updateGamePhysics();
    const [me, r1, ally, r2] = fighters;
    const calm = { iframeTimer: 0, dashCooldown: 0, stateTimer: 0, vx: 0, vy: 0, vz: 0, z: 0 }; // clear leftovers (a dash's i-frames) from the warm-up
    const out = {};
    const realAi = window.updateAiBot;
    window.updateAiBot = () => {}; // bots stand still for part A (they still animate), so the test hit can't be dodged
    // --- A: you hit Rival 1; ally & Rival 2 are fighting each other far away
    Object.assign(me, calm, { x: -300, y: 300, state: 'IDLE', facing: 0 }); Object.assign(r1, calm, { x: -230, y: 300, state: 'IDLE' });
    Object.assign(ally, { x: 300, y: -300 }); Object.assign(r2, { x: 380, y: -300 });
    simGatherLocalInput(); // aim from the current cursor (the sim reads input records, not the mouse)
    triggerPlayerAction(0, 'ATTACK');
    let f = 0; while (me.hitStop === 0 && f++ < 30) updateGamePhysics();
    const snap = x => ({ t: x.animTime, st: x.state, x: Math.round(x.x) });
    const before = { me: snap(me), r1: snap(r1), ally: snap(ally), r2: snap(r2), freeze: me.hitStop };
    for (let i = 0; i < 6; i++) updateGamePhysics();
    const during = { me: snap(me), r1: snap(r1), ally: snap(ally), r2: snap(r2) };
    out.A_hitFreezeFrames = before.freeze;
    out.A_youAndRival1Frozen = during.me.t === before.me.t && during.r1.t === before.r1.t;
    out.A_allyAndRival2KeptPlaying = during.ally.t > before.ally.t && during.r2.t > before.r2.t;
    window.updateAiBot = realAi;
    // --- B: Rival 2 peels: hits you while you are frozen comboing Rival 1
    for (let i = 0; i < 40; i++) updateGamePhysics();
    Object.assign(me, calm, { x: 0, y: 0, state: 'IDLE', hitStop: 0 }); Object.assign(r1, calm, { x: 70, y: 0, state: 'IDLE', hp: r1.maxHp });
    Object.assign(r2, calm, { x: -70, y: 0, state: 'IDLE', facing: 0, hitStop: 0 });
    Object.assign(ally, { x: 600, y: 400 });
    simGatherLocalInput(); // aim from the current cursor (the sim reads input records, not the mouse)
    triggerPlayerAction(0, 'ATTACK');
    f = 0; while (me.hitStop === 0 && f++ < 30) updateGamePhysics();
    const hp0 = me.hp;
    r2.facing = Math.atan2(me.y - r2.y, me.x - r2.x); r2.target = me;
    triggerPlayerAction(3, 'ATTACK');           // Rival 2 swings at you mid-freeze
    for (let i = 0; i < 12; i++) updateGamePhysics();
    out.B_rival2HitYouWhileFrozen = me.hp < hp0;
    out.B_yourState = me.state;
    // --- C: 1v1 still freezes everything together
    is2v2 = false; opponentSource = 'CUSTOM'; startMatch(); for (let i = 0; i < 200; i++) updateGamePhysics();
    Object.assign(fighters[0], { x: -40, y: 0, facing: 0 }); Object.assign(fighters[1], { x: 40, y: 0 });
    simGatherLocalInput(); // aim from the current cursor (the sim reads input records, not the mouse)
    triggerPlayerAction(0, 'ATTACK'); f = 0; while (fighters[0].hitStop === 0 && f++ < 30) updateGamePhysics();
    const t1 = fighters[1].animTime, t0 = fighters[0].animTime, nP = particles.length;
    updateGamePhysics();
    out.C_1v1_bothFrozen = fighters[1].animTime === t1 && fighters[0].animTime === t0;
    return out;
  }, Number(process.env.SEED) || 2); // fixed match seed = reproducible (bot AI choices are random); SEED=n to try others
  console.log(JSON.stringify(r, null, 1), errs); await b.close();
})();
