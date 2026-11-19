// Empowered Scythe: full LMB LMB LMB RMB / LMB LMB LMB RMB / LMB LMB LMB sequence must fit (all hits land, floats chain, finishers hit)
// Plays at a human-ish pace: each next input is pressed `gap` frames after the previous swing could be chained.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html'));
  const res = await p.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    const step = n => { for (let i = 0; i < n; i++) updateGamePhysics(); };
    const out = [];
    for (const dist of [150, 300, 400]) for (const gap of [0, 8, 16]) {
      fighterConfigs[0].classId = 'REAPER'; setGameMode('TRAINING'); startMatch(); uiScreen = 'MATCH';
      const f = fighters[0], o = fighters[1];
      Object.assign(f, { x: -dist / 2, y: 170, facing: 0 }); Object.assign(o, { x: dist / 2, y: 170, facing: Math.PI });
      Object.defineProperty(mouse, 'worldX', { get: () => fighters[1].x, set() {}, configurable: true });
      Object.defineProperty(mouse, 'worldY', { get: () => fighters[1].y, set() {}, configurable: true });
      step(2);
      let hits = 0; const origHit = reaperBoltHit; window.reaperBoltHit = function (a, t, pr) { if (pr.boltKind !== 'slashfx') hits++; return origHit(a, t, pr); };
      let frames = 0;
      const press = (a) => {
        const s0 = f.state, t0 = f.stateTimer;
        for (let k = 0; k < 90; k++) { triggerPlayerAction(0, a); step(1); frames++; if ((f.state !== s0 || f.stateTimer < t0) && !['IDLE', 'MOVE'].includes(f.state)) break; }
        step(gap); frames += gap;
      };
      triggerPlayerAction(0, 'ULTIMATE'); step(45);
      const seq = ['ATTACK', 'ATTACK', 'ATTACK', 'GUARD', 'ATTACK', 'ATTACK', 'ATTACK', 'GUARD', 'ATTACK', 'ATTACK', 'ATTACK'];
      const floatsAt = [];
      seq.forEach((a, i) => { press(a); if (a === 'GUARD') { let k = 0; while (o.reaperFloat <= 0 && k++ < 40) { step(1); frames++; } floatsAt.push(o.reaperFloat > 0); } });
      let k = 0; while (projectiles.some(pr => pr.kind === 'reaperBolt' && pr.boltKind !== 'slashfx') && k++ < 60) { step(1); frames++; }
      out.push({ dist, gap, hits, floats: floatsAt, empLeft: f.reaperEmpowered, frames, ok: hits === 11 && floatsAt.every(Boolean) });
      window.reaperBoltHit = origHit;
    }
    return out;
  });
  res.forEach(r => console.log(JSON.stringify(r)));
  // 400 is the edge of the 420 reach: the knockback pushes the target out of range there (same at the old speed), so it's informational
  console.log(res.filter(r => r.dist <= 300).every(r => r.ok) ? 'PASS' : 'FAIL', 'errors', errs);
  await b.close();
})();
