// Frame-stepped test of every class's Z skill. Usage: node tools/z-skill-test.js [CLASS ...]   (screenshots in tools/out/z-*.png)
const { chromium } = require('playwright');
const ONLY = process.argv.slice(2);
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1300, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' @ ' + (e.stack || '').split('\n')[1]));
  await p.goto('file://' + require('path').join(__dirname, '../index.html'));
  await p.addStyleTag({ content: 'body > *:not(canvas){display:none!important} canvas{display:block!important}' });
  await p.evaluate(() => {
    setGameMode('TRAINING'); startMatch();
    Object.defineProperty(mouse, 'worldX', { get: () => window.__aimX ?? fighters[1].x, set() {} });
    Object.defineProperty(mouse, 'worldY', { get: () => window.__aimY ?? fighters[1].y, set() {} });
    window.requestAnimationFrame = () => 0;
    for (let i = 0; i < 200; i++) updateGamePhysics();
  });
  const step = n => p.evaluate(n => { for (let i = 0; i < n; i++) updateGamePhysics(); ultCutIn = null; renderArenaAndScene(canvas.getContext('2d'), canvas.width, canvas.height); }, n);
  const act = (a, s = 0) => p.evaluate(([a, s]) => triggerPlayerAction(s, a), [a, s]);
  const st = () => p.evaluate(() => { const [a, d] = fighters; return { me: a.state, cd: Math.round(a.zCooldown / 6) / 10, hp: Math.round(a.hp), sh: Math.round(a.shieldHp || 0), d: d.state, dmg: Math.round(d.maxHp - d.hp), dx: Math.round(d.x), slow: d.slowTimer, blind: d.blindTimer, proj: projectiles.map(x => x.kind).join(',') }; });
  const log = async l => console.log('  ' + l.padEnd(18), JSON.stringify(await st()));
  const setup = async (cls, gap = 220) => {
    await p.evaluate(([cls, g]) => {
      fighterConfigs[0].classId = cls; fighters[0].applyConfig(fighterConfigs[0]);
      fighters[0].resetForRound(); fighters[1].resetForRound(); projectiles.length = 0; hitStopFrames = 0;
      Object.assign(fighters[0], { x: -g / 2, y: 0, facing: 0 }); Object.assign(fighters[1], { x: g / 2, y: 0 });
      window.__aimX = undefined; window.__aimY = undefined;
    }, [cls, gap]);
    await step(2);
  };
  const shot = n => p.screenshot({ path: `tools/out/z-${n}.png` });
  const want = c => !ONLY.length || ONLY.includes(c);
  const T = {
    KENSEI: async () => { await setup('KENSEI', 120); await act('SKILL2'); await step(3); await log('stance');
      await p.evaluate(() => { fighters[1].facing = Math.PI; triggerPlayerAction(1, 'ATTACK'); });
      for (let i = 0; i < 12; i++) await step(1); await log('countered?'); await shot('kensei'); await step(30); await log('after'); },
    ONMYO: async () => { await setup('ONMYO', 200); await act('SKILL2'); await step(20); await log('fox out'); await act('ATTACK'); await step(16); await log('echo'); await shot('onmyo'); },
    TITAN: async () => { await setup('TITAN', 260); await act('SKILL2'); await step(10); await log('charging'); await shot('titan'); await step(30); await log('released'); },
    MIKO: async () => { await setup('MIKO', 240); await act('SKILL2'); await step(14); await log('hammer out'); await shot('miko'); await step(30); await log('back'); },
    MAGE: async () => { await setup('MAGE', 300); await act('SKILL2'); await step(6); await log('gravity'); await shot('mage'); await step(30); await act('SKILL2'); await step(4); await log('recast'); await act('SKILL2'); await step(2); await log('no 3rd'); },
    CLERIC: async () => { await setup('CLERIC', 240); await act('SKILL2'); await step(18); await log('warning'); await step(16); await log('smite'); await shot('cleric');
      await p.evaluate(() => { fighters[1].x = fighters[0].x + 60; fighters[1].facing = Math.PI; triggerPlayerAction(1, 'ATTACK'); }); await step(14); await log('blind swing'); },
    WHIPPER: async () => { await setup('WHIPPER', 300); await p.evaluate(() => { window.__aimX = 200; window.__aimY = 30; }); await act('SKILL2'); await step(8); await log('swinging'); await shot('whipper'); await step(14); await log('landed'); },
    GUNNER: async () => { await setup('GUNNER', 200); await p.evaluate(() => { fighters[1].y = 260; window.__aimX = -100; window.__aimY = -500; }); await act('SKILL2'); await step(20); await log('bouncing'); await shot('gunner'); await step(60); await log('later'); },
    REAPER: async () => { await setup('REAPER', 220); await p.evaluate(() => { fighters[0].hp -= 500; }); await act('SKILL2'); await step(60); await log('draining'); await shot('reaper'); await step(70); await log('done'); },
    FAN: async () => { await setup('FAN', 160); await act('SKILL2'); await step(14); await log('hopped'); await act('ATTACK'); await step(10); await log('echo'); await shot('fan'); }
  };
  for (const [cls, fn] of Object.entries(T)) if (want(cls)) { console.log('--- ' + cls); await fn(); }
  console.log('errors:', errs); await b.close();
})();
