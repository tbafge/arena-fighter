const { chromium } = require('playwright');
const SP = require('path').join(__dirname, 'out') + '/';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1300, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  await p.goto('file:///home/user/arena-fighter/index.html');
  await p.addStyleTag({ content: '#forgeOverlay,#combatHud{display:none!important}' });
  await p.evaluate(() => {
    Object.assign(fighterConfigs[0], { classId: 'GUNNER', gender: 'MALE', outfitId: 4 });
    setGameMode('TRAINING'); startMatch();
    Object.defineProperty(mouse, 'worldX', { get: () => fighters[1].x, set() {} });
    Object.defineProperty(mouse, 'worldY', { get: () => fighters[1].y, set() {} });
  });
  await p.waitForTimeout(800);
  await p.evaluate(() => { window.requestAnimationFrame = () => 0; for (let i = 0; i < 200; i++) updateGamePhysics(); });
  const step = (n, shot) => p.evaluate(n => { for (let i = 0; i < n; i++) updateGamePhysics(); renderArenaAndScene(canvas.getContext('2d'), canvas.width, canvas.height); }, n).then(() => shot ? p.screenshot({ path: SP + shot, clip: { x: 300, y: 180, width: 700, height: 440 } }) : null);
  const act = a => p.evaluate(a => triggerPlayerAction(0, a), a);
  const st = () => p.evaluate(() => { const [a, d] = fighters; return { p1: a.state, d: d.state, hp: Math.round(d.hp), gap: Math.round(Math.hypot(d.x - a.x, d.y - a.y)), dz: Math.round(d.z), grace: d.repulseGrace, chase: a.chaseWindowTimer, cd: a.specialCooldown }; });
  const reset = (gap, extra = {}) => p.evaluate(([g, extra]) => { const [a, d] = fighters; Object.assign(a, { x: -g / 2 - 150, y: -170, z: 0, vx: 0, vy: 0, vz: 0, state: 'IDLE', stateTimer: 0, specialCooldown: 0, activeSlash: null }); Object.assign(d, { x: g / 2 - 150, y: -170, z: 0, vx: 0, vy: 0, vz: 0, state: 'IDLE', hp: d.maxHp, stateTimer: 0, iframeTimer: 0, repulseGrace: 0 }, extra); projectiles.length = 0; }, [gap, extra]);
  const log = async l => console.log(l.padEnd(30), JSON.stringify(await st()));

  console.log('--- Q at 120, then E immediately');
  await reset(120); await step(2);
  await act('SPECIAL'); await step(5, 'rp-charge.png'); await log('charging (frame 5)');
  await step(6, 'rp-wave.png'); await log('wave fired');
  await step(10); await log('+10f');
  await act('HEAVY_LAUNCH'); await step(30); await log('E right after');
  await step(30); await log('settled');
  await act('SPECIAL'); await step(2); await log('Q again (cooldown)');

  console.log('--- Q at 120, wait for full slide, then E');
  for (const g0 of [60, 120, 200]) { await reset(g0); await step(2); await act('SPECIAL'); await step(70); await log('slide from ' + g0); }
  await act('HEAVY_LAUNCH'); await step(30); await log('E after slide');

  console.log('--- Q into guarding dummy');
  await reset(120, { state: 'GUARD', stateTimer: 20, stateDuration: 999 }); await step(1);
  await act('SPECIAL'); await step(20); await log('guarded');

  console.log('--- Q range check at 320 (should miss, range 270)');
  await reset(320); await step(2); await act('SPECIAL'); await step(25); await log('320 gap');

  console.log('--- E launch visuals');
  await reset(260); await step(2); await act('HEAVY_LAUNCH'); await step(3, 'ln-charge.png'); await step(4, 'ln-shot.png'); await log('launch shot in flight');
  await step(3, 'ln-hit.png'); await log('launch hit'); await step(5, 'ln-pillar.png');
  console.log('cooldown frames on Q:', await p.evaluate(() => REPULSE_COOLDOWN));
  console.log('errors', errs);
  await b.close();
})();
