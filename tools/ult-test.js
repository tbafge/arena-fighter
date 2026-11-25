// Frame-stepped test of every class Ultimate [F]. Usage: node tools/ult-test.js [CLASS ...]
const { chromium } = require('playwright');
const SP = require('path').join(__dirname, 'out') + '/';
const ONLY = process.argv.slice(2);
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1300, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' @ ' + (e.stack || '').split('\n')[1]));
  await p.goto('file:///home/user/arena-fighter/index.html');
  await p.addStyleTag({ content: '#forgeOverlay,#combatHud,#titleScreen,#setupScreen{display:none!important}' });
  await p.evaluate(() => {
    setGameMode('TRAINING'); startMatch();
    Object.defineProperty(mouse, 'worldX', { get: () => window.__aimX ?? fighters[1].x, set() {} });
    Object.defineProperty(mouse, 'worldY', { get: () => window.__aimY ?? fighters[1].y, set() {} });
    window.requestAnimationFrame = () => 0;
  });
  await p.waitForTimeout(300);
  await p.evaluate(() => { for (let i = 0; i < 200; i++) updateGamePhysics(); });
  const step = n => p.evaluate(n => { for (let i = 0; i < n; i++) updateGamePhysics(); renderArenaAndScene(canvas.getContext('2d'), canvas.width, canvas.height); }, n);
  const act = (a, s = 0) => p.evaluate(([a, s]) => triggerPlayerAction(s, a), [a, s]);
  const st = () => p.evaluate(() => {
    const [a, d] = fighters;
    return { p1: a.state, t: a.stateTimer, d: d.state, dmg: Math.round(d.maxHp - d.hp), dz: Math.round(d.z), stun: d.stunTimer, chase: a.chaseWindowTimer, pend: a.pendingSkyChase,
      p1x: Math.round(a.x), dx: Math.round(d.x), hp1: Math.round(a.hp), sh: a.shieldHp, iF: a.iframeTimer, sp: Math.round(a.spirit), spd: +a.moveSpeed.toFixed(2), dmgS: +a.dmgScale.toFixed(2) };
  });
  const log = async label => console.log(label.padEnd(22), JSON.stringify(await st()));
  const setup = async (cls, gap = 260, lane = 0) => {
    await p.evaluate(([cls, g, lane]) => {
      fighterConfigs[0].classId = cls; fighters[0].applyConfig(fighterConfigs[0]);
      fighters[0].resetForRound(); fighters[1].resetForRound();
      projectiles.length = 0; ultWaves.length = 0; hitStopFrames = 0;
      const [a, d] = fighters;
      Object.assign(a, { x: -g / 2, y: lane, facing: 0 }); Object.assign(d, { x: g / 2, y: lane });
      a.spirit = 100; window.__aimX = undefined; window.__aimY = undefined;
    }, [cls, gap, lane]);
    await step(2);
  };
  const shot = name => p.screenshot({ path: SP + 'ult-' + name + '.png' });
  const want = c => !ONLY.length || ONLY.includes(c);

  if (want('KENSEI')) {
    console.log('--- KENSEI Phantom Crossing');
    await setup('KENSEI', 300);
    await act('ULTIMATE'); await step(12); await log('dash'); await shot('kensei-dash');
    await step(14); await log('after pass');
    await step(12); await log('back dash'); await shot('kensei-back');
    await step(14); await log('launched');
    await act('JUMP'); await step(10); await log('chase leap');
    console.log('  immunity check: enemy swings during the dash');
    await setup('KENSEI', 160);
    await act('ULTIMATE'); await step(10); await act('HEAVY_LAUNCH', 1); await step(12); await log('enemy swung');
    console.log('  miss check');
    await setup('KENSEI', 300); await p.evaluate(() => { window.__aimX = -130; window.__aimY = 400; });
    await act('ULTIMATE'); await step(40); await log('missed');
  }
  if (want('FAN')) {
    console.log('--- FAN Gale Scar + Gale Vortex recast');
    await setup('FAN', 300);
    await act('ULTIMATE'); await step(14); await log('throw'); await shot('fan-throw');
    await step(30); await log('knocked away');
    const mk = await p.evaluate(() => fighters[0].fanUltMarks.slice()); console.log('  marks', mk);
    await act('ULTIMATE'); await step(10); await log('vortex start'); await shot('fan-vortex');
    await step(10); await log('pulling');
    await step(10); await log('pulled in');
    await step(16); await log('stagger over');
    const v = await p.evaluate(() => { const [a, d] = fighters; return Math.round(Math.hypot(d.x - (a.x + Math.cos(a.facing) * 120), d.y - (a.y + Math.sin(a.facing) * 120))); });
    console.log('  distance from vortex centre', v);
    console.log('  recast without a hit: vortex only catches what is in it');
    await setup('FAN', 300); await p.evaluate(() => { window.__aimX = -130; window.__aimY = 400; });
    await act('ULTIMATE'); await step(30); await p.evaluate(() => { window.__aimX = undefined; window.__aimY = undefined; });
    await act('ULTIMATE'); await step(30); await log('missed both');
  }
  if (want('ONMYO')) {
    console.log('--- ONMYO Spirit Vortex');
    await setup('ONMYO', 240);
    await act('ULTIMATE'); await step(18); await log('spinning'); await shot('onmyo-spin');
    await step(16); await log('wave'); await shot('onmyo-wave');
    await step(60); await log('1s later');
    await act('ULTIMATE'); await step(10); await log('recast pressed');
    await step(150); await log('later');
    await act('ULTIMATE'); await step(4); await log('3rd press (no meter)');
    await setup('ONMYO', 240); await act('ULTIMATE'); await step(240);
    await act('ULTIMATE'); await step(4); await log('recast after 4s (expired)');
  }
  if (want('TITAN')) {
    console.log('--- TITAN Rebirth');
    await setup('TITAN'); await p.evaluate(() => { fighters[0].hp = 300; });
    await act('ULTIMATE'); await step(20); await log('healed+shield'); await shot('titan');
    await step(350); await log('6s later');
  }
  if (want('MIKO')) {
    console.log('--- MIKO Triple Quake');
    await setup('MIKO', 150);
    await act('ULTIMATE'); await step(22); await log('slam 1'); await shot('miko-1');
    await step(24); await log('slam 2');
    await step(22); await log('slam 3'); await shot('miko-3');
    await step(12); await log('chase ready?');
    await act('JUMP'); await step(6); await log('chase');
    console.log('  armor check: enemy heavy-launches the Miko mid-ultimate');
    await setup('MIKO', 110);
    await act('ULTIMATE'); await step(12); await log('rising'); await act('HEAVY_LAUNCH', 1); await step(9); await log('enemy hit miko');
    await step(60); await log('ult finished');
  }
  if (want('MAGE')) {
    console.log('--- MAGE Astral Ascension');
    await setup('MAGE', 330);
    await log('before');
    await act('ULTIMATE'); await step(34); await log('buffed'); await shot('mage');
    await p.evaluate(() => { window.__aimX = -400; window.__aimY = -400; }); // aim far away: auto-aim should still hit
    await act('ATTACK'); await step(30); await log('auto-aim basic');
    await step(300); await log('buff over');
  }
  if (want('GUNNER')) {
    console.log('--- GUNNER Cataclysm Round');
    await setup('GUNNER', 400, 170);
    await act('ULTIMATE'); await step(20); await log('charging'); await shot('gunner-charge');
    await step(12); await log('fired'); await shot('gunner-shell');
    await step(10); await log('impact'); await shot('gunner-boom');
    for (let i = 0; i < 6; i++) { await step(10); await log('  +10'); }
  }
  if (want('WHIPPER')) {
    console.log("--- WHIPPER Serpent's Embrace");
    await setup('WHIPPER', 360);
    await p.evaluate(() => { window.__aimX = -180; window.__aimY = 300; }); // homing ignores the mouse
    await act('ULTIMATE'); await step(20); await log('pulled');
    await step(10); await log('hooked');
    await act('ATTACK'); await step(20); await log('flurry'); await shot('whip-flurry');
    await act('COMBO_BREAK', 1); await step(1); await log('enemy tried break');
    await step(50); await log('end');
    console.log('  no LMB: released');
    await setup('WHIPPER', 300); await act('ULTIMATE'); await step(110); await log('released');
  }
  if (want('CLERIC')) {
    console.log('--- CLERIC Divine Judgment');
    await setup('CLERIC', 200); await p.evaluate(() => { fighters[0].hp = 200; });
    await act('ULTIMATE'); await step(14); await log('channel'); await shot('cleric-channel');
    await step(14); await log('released'); await shot('cleric-wave');
    await step(40); await log('after');
  }
  console.log('--- meter: no ultimate without full meter');
  await setup('KENSEI'); await p.evaluate(() => { fighters[0].spirit = 40; }); await act('ULTIMATE'); await step(2); await log('40%');

  console.log('errors:', errs);
  await b.close();
})();
