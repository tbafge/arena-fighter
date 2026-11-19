// Combat text: in 2v2 only callouts about you are shown; in 1v1 everything still shows.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html'));
  const r = await p.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    const out = {};
    // 2v2: run a bot match and log every callout that gets through, with whose head it is over
    is2v2 = true; setGameMode('AI'); COUNTDOWN_SECONDS = 0; aiDifficulty = 'MASTER';
    if (typeof startRandom2v2 === 'function') startRandom2v2(); else startMatch();
    const seen = { mine: 0, other: 0, samples: [] }; const orig = callouts.push.bind(callouts);
    callouts.push = (c) => { const near = fighters.reduce((a, f) => Math.hypot(f.x - c.x, f.y - c.y) < Math.hypot(a.x - c.x, a.y - c.y) ? f : a);
      if (near.slot === 0 || near === oppOf(fighters[0])) seen.mine++; else { seen.other++; if (seen.samples.length < 6) seen.samples.push(c.text + ' @slot' + near.slot); } return orig(c); };
    // you just stand there; the AI fights around you
    for (let i = 0; i < 3000 && gameState === 'PLAYING'; i++) updateGamePhysics();
    out.twoVtwo = seen;
    callouts.push = orig;
    // 1v1 sanity: callouts still appear
    is2v2 = false; setGameMode('AI'); startMatch(); fighterConfigs[0].classId = 'KENSEI';
    const n0 = callouts.length; const f = fighters[0], o = fighters[1]; Object.assign(f, { x: -45, y: 170 }); Object.assign(o, { x: 45, y: 170 }); o.aiCooldown = 99999;
    Object.defineProperty(mouse, 'worldX', { get: () => fighters[1].x, set() {}, configurable: true }); Object.defineProperty(mouse, 'worldY', { get: () => fighters[1].y, set() {}, configurable: true });
    triggerPlayerAction(0, 'HEAVY_LAUNCH'); for (let i = 0; i < 30; i++) updateGamePhysics();
    out.oneVone = callouts.map(c => c.text);
    return out;
  });
  console.log(JSON.stringify(r, null, 1), errs);
  await b.close();
})();
