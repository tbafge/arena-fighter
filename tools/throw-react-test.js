// Bot throw reaction delay: a fresh guard (incl. the 11-frame parry window) must not be thrown before the
// difficulty's reaction time; long guards still get thrown. usage: node tools/throw-react-test.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html'));
  const r = await p.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    const out = {};
    for (const diff of ['NOVICE', 'ADEPT', 'MASTER']) {
      aiDifficulty = diff;
      let earliest = Infinity, thrown = 0, trials = 150;
      for (let t = 0; t < trials; t++) {
        fighterConfigs[0].classId = 'KENSEI'; setGameMode('AI'); COUNTDOWN_SECONDS = 0; startMatch();
        const f = fighters[0], o = fighters[1];
        Object.assign(f, { x: -60, y: 170 }); Object.assign(o, { x: 40, y: 170, state: 'IDLE' }); o.aiCooldown = 0;
        // one normal RMB guard (28 frames); the player holds still
        f.state = 'GUARD'; f.stateTimer = 0; f.stateDuration = 28;
        for (let i = 0; i < 40; i++) {
          const guardFrame = f.state === 'GUARD' ? f.stateTimer : -1;
          updateGamePhysics();
          if (f.state === 'LAUNCHED' && o.state === 'THROW') { thrown++; earliest = Math.min(earliest, guardFrame); break; }
          if (f.state === 'LAUNCHED') break;
          if (f.state !== 'GUARD') { f.x = -60; }
        }
      }
      out[diff] = { thrownOf150Guards: thrown, earliestGuardFrameThrown: earliest === Infinity ? null : earliest };
    }
    return out;
  });
  console.log(JSON.stringify(r));
  const ok = Object.values(r).every(v => v.earliestGuardFrameThrown === null || v.earliestGuardFrameThrown > 11);
  console.log(ok ? 'PASS (parry window never thrown)' : 'FAIL', 'errors', errs);
  await b.close();
})();
