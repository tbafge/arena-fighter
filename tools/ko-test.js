// 2v2: a defeated fighter falls over, stays down, and nothing can move / hit / grab it. Saves KO animation frames.
const { chromium } = require('playwright');
const SP = require('path').join(__dirname, 'out') + '/';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1300, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(400);
  await p.addStyleTag({ content: '#combatHud{display:none!important}' });
  await p.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    Object.defineProperty(mouse, 'worldX', { get: () => fighters[3].x, set() {} }); Object.defineProperty(mouse, 'worldY', { get: () => fighters[3].y, set() {} });
    gameMode = 'AI'; opponentSource = 'CUSTOM'; is2v2 = true; aiDifficulty = 'NOVICE';
    startMatch(); for (let i = 0; i < 200; i++) updateGamePhysics();
    const [me, r1, ally, r2] = fighters;
    Object.assign(me, { x: -120, y: 120 }); Object.assign(r2, { x: 0, y: 120 }); Object.assign(r1, { x: 500, y: -400 }); Object.assign(ally, { x: -500, y: -400 });
    window.__step = n => { for (let i = 0; i < n; i++) { r1.state = r1.state === 'KO' ? 'KO' : 'IDLE'; ally.state = ally.state === 'KO' ? 'KO' : 'IDLE'; updateGamePhysics(); } renderArenaAndScene(canvas.getContext('2d'), canvas.width, canvas.height); };
    applyDamage(r2, 99999);
  });
  for (const [n, name] of [[6, 'ko-a'], [14, 'ko-b'], [30, 'ko-c'], [150, 'ko-d']]) { await p.evaluate(n => __step(n), n); await p.screenshot({ path: SP + name + '.png', clip: { x: 350, y: 220, width: 600, height: 380 } }); }
  const r = await p.evaluate(() => {
    const [me, , , r2] = fighters;
    const snap = () => ({ x: Math.round(r2.x), y: Math.round(r2.y), z: Math.round(r2.z), st: r2.state, hp: r2.hp, stun: r2.stunTimer, held: r2.heldByGunfire || r2.heldByOrbChase || r2.boundByMageSigil || r2.pulledByWhip });
    const before = snap(); const res = { before };
    for (const cls of ['MIKO', 'GUNNER', 'CLERIC', 'ONMYO', 'MAGE', 'KENSEI', 'WHIPPER']) {
      fighterConfigs[0].classId = cls; me.applyConfig(fighterConfigs[0]);
      Object.assign(me, { x: r2.x - 90, y: r2.y, state: 'IDLE', spirit: 100, stunTimer: 0 }); hitStopFrames = 0;
      triggerPlayerAction(0, 'ULTIMATE'); __step(90);
      for (let k = 0; k < 4; k++) { triggerPlayerAction(0, 'ATTACK'); __step(20); }
      triggerPlayerAction(0, 'SPECIAL'); __step(60);
      res[cls] = snap();
    }
    res.myTarget = oppOf(me).name + (oppOf(me) === r2 ? ' (the corpse!)' : '');
    return res;
  });
  console.log(JSON.stringify(r, null, 0).replace(/},"/g, '},\n"'));
  console.log('errors', errs); await b.close();
})();
