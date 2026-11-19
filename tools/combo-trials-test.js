// Plays every Combo Trial (8 classes x 5) with scripted inputs and checks each one clears; also checks the
// combo damage tally and that a dropped combo resets a trial. usage: node tools/combo-trials-test.js
const { chromium } = require('playwright');
const A = (n = 6) => ['ATTACK', n], G = (n = 25) => ['GUARD', n], S = (n = 30) => ['SPECIAL', n], U = (n = 90) => ['ULTIMATE', n], J = (n = 20) => ['JUMP', n]; // Space = Chase
const CHAIN = [A(), A(), A(), A(40)];
const LAUNCH_DUNK = [A(), A(), A(), G(), J(20), A(60)];
const AIR = [A(), A(), A(), G(), J(20), G(8), G(8), G(8), A(40)];
const ULT = [U(), A(), A(), A(), G(), J(20), A(60)];
const SIG = {
  KENSEI: [S(), J(20), A(60)], MIKO: [S(), J(20), A(60)], TITAN: [S(30)],
  ONMYO: [S(), A(), A(), A(), G(40)], MAGE: [S(), A(), A(), A(), G(40)], CLERIC: [['HOLDQ', 200]],
  WHIPPER: [S(), A(), A(), A(), G(), J(20), A(60)], GUNNER: [S(60)], REAPER: [S(80), J(20), A(60)], FAN: [S(40)]
};
const ULTS = { TITAN: [U(300)], CLERIC: [U(400)], KENSEI: [U(), J(20), A(60)], MIKO: [U(150), J(20), A(60)], WHIPPER: [U(30), A(), A(), A(), A(), A(), A(), A(), A(60)],
  REAPER: [U(45), A(), A(), A(), G(40), A(), A(), A(), G(40), A(12), A(12), A(40)],
  FAN: [U(50), U(60)] };
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html'));
  await p.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    try { localStorage.removeItem('afge_trials'); } catch (e) {}
    trials.done = {};
    window.stepN = n => { for (let i = 0; i < n; i++) updateGamePhysics(); };
    window.setup = (cls, idx) => {
      fighterConfigs[0].classId = cls; setGameMode('TRAINING'); startMatch(); uiScreen = 'MATCH';
      Object.defineProperty(mouse, 'worldX', { get: () => fighters[1].x, set() {}, configurable: true });
      Object.defineProperty(mouse, 'worldY', { get: () => fighters[1].y, set() {}, configurable: true });
      Object.assign(fighters[0], { x: -70, y: 0, facing: 0 }); Object.assign(fighters[1], { x: 70, y: 0 });
      stepN(3); trials.idx = idx; resetTrialProgress(true); trials.clearedAt = 0; window._startHp = Math.round(fighters[0].hp / fighters[0].maxHp * 100);
    };
    window.play = (script) => {
      let cleared = false, maxDmg = 0, maxHits = 0;
      const watch = () => { if (trials.step >= currentTrial().steps.length) cleared = true; maxDmg = Math.max(maxDmg, fighters[0].comboDamage); maxHits = Math.max(maxHits, fighters[0].comboCounter); };
      for (const [a, n] of script) {
        if (a === 'HOLDQ') { keys.KeyQ = true; triggerPlayerAction(0, 'SPECIAL'); for (let i = 0; i < n; i++) { stepN(1); watch(); } keys.KeyQ = false; for (let i = 0; i < 10; i++) { stepN(1); watch(); } continue; }
        const f = fighters[0], o = fighters[1], st0 = f.state, t0 = f.stateTimer;
        for (let k = 0; k < 60; k++) {   // like a player: walk back into reach, press until the move comes out
          if (o.z < 1 && f.z < 1 && Math.hypot(o.x - f.x, o.y - f.y) > 95 && !['DUNK_VICTIM_DIVE', 'DUNK_CRATER'].includes(o.state) && a !== 'SPECIAL') {
            o.x = f.x + Math.cos(f.facing) * 75; o.y = f.y + Math.sin(f.facing) * 75; }
          triggerPlayerAction(0, a); stepN(1); watch();
          if ((f.state !== st0 || f.stateTimer < t0) && !['IDLE', 'MOVE'].includes(f.state)) break;
        }
        for (let i = 0; i < n; i++) { stepN(1); watch(); }
      }
      return { startHp: window._startHp, cleared, step: trials.step + '/' + currentTrial().steps.length, name: currentTrial().name, maxDmg: Math.round(maxDmg), maxHits };
    };
  });
  let fails = 0;
  for (const cls of ['KENSEI', 'TITAN', 'ONMYO', 'MIKO', 'MAGE', 'CLERIC', 'WHIPPER', 'GUNNER', 'REAPER', 'FAN']) {
    const scripts = [CHAIN, LAUNCH_DUNK, AIR, SIG[cls], ULTS[cls] || ULT];
    const row = [];
    for (let i = 0; i < 5; i++) {
      const r = await p.evaluate(([cls, i, sc]) => { setup(cls, i); return play(sc); }, [cls, i, scripts[i]]);
      if (!r.cleared) fails++;
      row.push(`${r.cleared ? 'OK ' : 'XX '}${r.name} (${r.step}${r.startHp !== 100 ? ', start ' + r.startHp + '% HP' : ''}, ${r.maxHits} hits, ${r.maxDmg} dmg)`);
    }
    console.log(cls.padEnd(8), row.join(' | '));
  }
  // dropped combo resets the trial
  const drop = await p.evaluate(() => { setup('KENSEI', 0); play([['ATTACK', 6], ['ATTACK', 6]]); const mid = trials.step; stepN(200); return { mid, after: trials.step, status: document.getElementById('trialStatus').textContent }; });
  console.log('drop test', JSON.stringify(drop));
  // (Cleric's old Sanctuary 'leave the field' check removed: Q is now a held channel)
  console.log('FAILS', fails, 'errors', errs);
  await b.close();
})();
