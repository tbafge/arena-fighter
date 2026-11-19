// Fan / Orb air combo throws travel to the target: frames of AIR_ATTACK1..3 and the finisher
const { chromium } = require('playwright');
const withTw = require('./withtw.js');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 700 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await withTw(p);
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(500);
  for (const cls of ['FAN', 'ONMYO', 'MAGE']) {
    const shots = await p.evaluate((cls) => {
      window.requestAnimationFrame = () => 0;
      document.getElementById('combatHud').style.display = 'none';
      fighterConfigs[0].classId = cls; setGameMode('TRAINING'); setArena('BEACH'); startMatch();
      for (let i = 0; i < 30; i++) updateGamePhysics();
      const f = fighters[0], o = fighters[1];
      const out = [];
      [[1, 5], [2, 6], [4, 8], ['dunk', 6]].forEach(([step, frames]) => {
        Object.assign(f, { x: -120, y: 260, z: 60, vx: 0, vy: 0, vz: 0, state: 'IDLE' });
        Object.assign(o, { x: 160, y: -60, z: 150, vx: 0, vy: 0, vz: 0, state: 'LAUNCHED', heldByOrbChase: true });
        if (step === 'dunk') { startDunkAttack(f, o); } else startAirComboSwing(f, o, step);
        Object.assign(f, { x: -120, y: 260, vx: 0, vy: 0 });
        for (let i = 0; i < frames; i++) { f.activeSlash && (f.activeSlash.life -= 1); }
        if (step !== 'dunk') { o.x = 160; o.y = -60; o.z = 150; }
        renderArenaAndScene(canvas.getContext('2d'), canvas.width, canvas.height);
        out.push(canvas.toDataURL('image/png'));
      });
      return out;
    }, cls);
    shots.forEach((u, i) => require('fs').writeFileSync(`tools/out/airthrow-${cls.toLowerCase()}-${i}.png`, Buffer.from(u.split(',')[1], 'base64')));
  }
  console.log('errors', errs); await b.close();
})();
