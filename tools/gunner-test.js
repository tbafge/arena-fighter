const { chromium } = require('playwright');
const SP = require('path').join(__dirname, 'out') + '/';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1300, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' @ ' + (e.stack || '').split('\n')[1]));
  await p.goto('file:///home/user/arena-fighter/index.html');
  await p.addStyleTag({ content: '#forgeOverlay,#combatHud{display:none!important}' });
  await p.evaluate(() => {
    Object.assign(fighterConfigs[0], { classId: 'GUNNER', gender: 'MALE', outfitId: 4 });
    setGameMode('TRAINING'); startMatch();
    Object.defineProperty(mouse, 'worldX', { get: () => window.__aimX ?? fighters[1].x, set() {} });
    Object.defineProperty(mouse, 'worldY', { get: () => window.__aimY ?? fighters[1].y, set() {} });
  });
  await p.waitForTimeout(1500);
  // Freeze the real-time loop; drive the simulation deterministically (1 step = 1 game frame at 60fps)
  await p.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await p.waitForTimeout(200);
  await p.evaluate(() => { for (let i = 0; i < 200; i++) updateGamePhysics(); }); // finish round-start intro
  const W = ms => p.evaluate(n => { for (let i = 0; i < n; i++) updateGamePhysics(); renderArenaAndScene(canvas.getContext('2d'), canvas.width, canvas.height); }, Math.round(ms * 60 / 1000));
  const act = a => p.evaluate(a => triggerPlayerAction(0, a), a);
  const st = () => p.evaluate(() => ({ p1: fighters[0].state, d: fighters[1].state, hp: Math.round(fighters[1].hp), dz: Math.round(fighters[1].z), held: fighters[1].heldByGunfire, chase: fighters[0].chaseWindowTimer, p1x: Math.round(fighters[0].x), dx: Math.round(fighters[1].x), proj: projectiles.length }));
  const reset = async (gap = 250) => { await p.evaluate(g => { const [a, d] = fighters; Object.assign(a, { x: -g / 2, y: 0, z: 0, vx: 0, vy: 0, vz: 0, state: 'IDLE', stateTimer: 0, specialCooldown: 0 }); Object.assign(d, { x: g / 2, y: 0, z: 0, vx: 0, vy: 0, vz: 0, state: 'IDLE', hp: d.maxHp, stateTimer: 0, iframeTimer: 0 }); window.__aimX = undefined; window.__aimY = undefined; }, gap); await W(100); };
  const log = async (label) => console.log(label.padEnd(26), JSON.stringify(await st()));

  console.log('--- A: LMB x4 at 250 range');
  await reset();
  for (let i = 1; i <= 4; i++) { await act('ATTACK'); await W(i === 1 ? 140 : 200); await log('shot ' + i); }
  await W(600); await log('after chain');

  console.log('--- A2: shot aimed 25deg off target (should miss) and 7deg off (assist should hit)');
  await reset();
  await p.evaluate(() => { window.__aimX = fighters[0].x + Math.cos(0.44) * 200; window.__aimY = fighters[0].y + Math.sin(0.44) * 200; });
  await act('ATTACK'); await W(300); await log('25deg off');
  await reset();
  await p.evaluate(() => { window.__aimX = fighters[0].x + Math.cos(0.12) * 200; window.__aimY = fighters[0].y + Math.sin(0.12) * 200; });
  await act('ATTACK'); await W(300); await log('7deg off');

  console.log('--- A3: shot at 420 range (beyond 330, should miss)');
  await reset(420); await act('ATTACK'); await W(350); await log('420 range');

  console.log('--- B: LMB x3 -> RMB launch, chase, dunk');
  await reset();
  for (let i = 0; i < 3; i++) { await act('ATTACK'); await W(200); }
  await act('GUARD'); await W(450); await log('after RMB launch');
  await act('JUMP'); await W(320); await log('chase hold');
  await p.screenshot({ path: SP + 'gt-chase.png' });
  await act('ATTACK'); await W(80); await log('dunk fired'); await p.screenshot({ path: SP + 'gt-dunk.png' });
  await W(700); await log('after dunk');

  console.log('--- C: E heavy, chase, RMB x3, LMB finisher');
  await reset();
  await act('HEAVY_LAUNCH'); await W(320); await log('after E');
  await act('JUMP'); await W(250); await log('chase');
  for (let i = 1; i <= 3; i++) { await act('GUARD'); await W(330); await log('air ' + i); }
  await p.screenshot({ path: SP + 'gt-air.png' });
  await act('ATTACK'); await W(150); await log('finisher'); await W(600); await log('after finisher');

  console.log('--- D: grenade at 250, then grenade at own feet area (90 range)');
  await reset();
  await act('SPECIAL'); await W(400); await log('grenade landing'); await p.screenshot({ path: SP + 'gt-grenade.png' });
  await W(500); await log('after grenade');
  await reset(90);
  await act('SPECIAL'); await W(700); await log('close grenade');
  await act('SPECIAL'); await W(100); await log('on cooldown (no throw)');

  console.log('errors:', errs);
  await b.close();
})();
