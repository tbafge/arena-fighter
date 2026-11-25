// Twin-sim determinism test (ONLINE_PLAN.md section 4).
// Two separate pages get the same match setup + the same seed + the same inputs; their simChecksum() must be
// identical on every frame. Page A draws every frame at HIGH graphics, page B never draws and runs at LOW,
// so render code or graphics settings that leak into the simulation are caught too.
// Usage: node tools/twin-sim-test.js [frames=1800] [scenarios=6]   (env: RENDER_EVERY=n, SCEN=k, DUMP_AT/DUMP_PART)
// Full matches: RENDER_EVERY=6 node tools/twin-sim-test.js 21600 12
const { chromium } = require('playwright');
const path = require('path');
const FRAMES = Number(process.argv[2]) || 1800;
const SCEN = Number(process.argv[3]) || 6;
const RENDER_EVERY = Number(process.env.RENDER_EVERY) || 1; // page A draws every Nth frame (1 = every frame)
const ONLY = process.env.SCEN !== undefined ? Number(process.env.SCEN) : null, DUMP_AT = process.env.DUMP_AT !== undefined ? Number(process.env.DUMP_AT) : undefined, DUMP_PART = process.env.DUMP_PART;

// runs inside the page
async function runScenario({ scen, frames, render, gfx, dumpAt, dumpPart }) {
  window.requestAnimationFrame = () => 0;
  // identical setup on both pages: a seeded Math.random only while the match is being set up
  const nativeRandom = Math.random;
  let s = (scen * 7919 + 13) >>> 0;
  Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  aiDifficulty = ['NOVICE', 'ADEPT', 'MASTER'][scen % 3];
  if (typeof COUNTDOWN_SECONDS !== 'undefined') COUNTDOWN_SECONDS = 1;
  fighterConfigs[0].classId = CLASSES[scen % CLASSES.length].id; // your class rotates through all of them
  nextMatchSeed = 1000 + scen;
  const pve = scen % 5 === 4; // every 5th scenario: Shapes Land (stage by scenario)
  for (let k = 0; k < 5; k++) pveCleared[k] = true;
  if (pve) startPveStage(Math.min(4, Math.floor(scen / 5))); else if (scen % 6 === 5) startRandomFFA(); else if (scen % 2 === 0) startRandom2v2(); else startRandomMatch(); // scen 5, 11...: free-for-all
  Math.random = nativeRandom;
  setGfxLevel(gfx, false);
  const roster = fighters.map(f => f.classObj.id).join(',') + ' @' + currentArena + '_' + arenaTime[currentArena];
  const ctx = canvas.getContext('2d');
  const sums = [], parts = [];
  // driver: scen % 3 == 0 -> slot 0 is a bot too (inside the sim); otherwise a scripted 'human' presses keys,
  // moves and aims through the real keyboard/mouse path (same script on both pages)
  const human = pve || scen % 3 !== 0;
  simHuman[0] = human;
  let h = (scen * 104729 + 7) >>> 0;
  const hr = () => { h = (h + 0x6D2B79F5) >>> 0; let t = Math.imul(h ^ (h >>> 15), h | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const KEYS = ['KeyQ', 'KeyZ', 'KeyE', 'KeyX', 'KeyC', 'KeyR', 'ShiftLeft', 'Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD'];
  for (let i = 0; i < frames; i++) {
    if (human) {
      if (i % 18 === 0) for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) keys[k] = hr() < 0.3;
      keys['KeyQ'] = hr() < 0.5 ? keys['KeyQ'] : !keys['KeyQ'];
      const o = oppOf(fighters[0]);
      mouse.worldX = o.x + (hr() - 0.5) * 80; mouse.worldY = o.y + (hr() - 0.5) * 80;
      const r = hr();
      if (r < 0.10) { if (gameState === 'PLAYING') _localPress |= _pressBit('ATTACK'); }
      else if (r < 0.13) { if (gameState === 'PLAYING') _localPress |= _pressBit('GUARD'); }
      else if (r < 0.19) { const k = KEYS[Math.floor(hr() * KEYS.length)]; keys[k] = false; handleDiscreteKeyPress(k); }
    }
    updateGamePhysics();
    if (render && i % render === 0) { renderArenaAndScene(ctx, canvas.width, canvas.height); }
    if (dumpAt === i) return { dump: JSON.stringify(SIM_STATE[dumpPart](), (k, v) => (v instanceof Fighter && k) ? 'F' + v.slot : (typeof v === 'number' ? +v.toPrecision(15) : v)) };
    sums.push(simChecksum());
    parts.push(Object.keys(SIM_STATE).map(k => simChecksum([k])).join(':'));
    if (gameState === 'MATCH_OVER' || (pve && pveRun && pveRun.done)) break;
  }
  return { roster: pve ? 'PVE stage ' + (pveStage + 1) + ' ' + fighters[0].classObj.id : roster, sums, parts, end: pve ? (pveRun.done ? (pveRun.result && pveRun.result.clear ? 'CLEAR' : 'DONE') : 'wave ' + (pveWave + 1)) : gameState, rounds: pve ? (pveRun.coins + ' coins') : fighters[0].roundsWon + '-' + (fighters[1] ? fighters[1].roundsWon : 0) };
}

(async () => {
  const b = await chromium.launch();
  const open = async () => {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
    p.errs = []; p.on('pageerror', e => p.errs.push(e.message + ' @ ' + (e.stack || '').split('\n')[1]));
    await p.goto('file://' + path.resolve(__dirname, '..', 'index.html') + '?desktop');
    await p.waitForTimeout(300);
    return p;
  };
  let fails = 0;
  for (let scen = 0; scen < SCEN; scen++) {
    if (ONLY !== null && scen !== ONLY) continue;
    const [A, B] = await Promise.all([open(), open()]);
    const [ra, rb] = await Promise.all([
      A.evaluate(runScenario, { scen, frames: FRAMES, render: RENDER_EVERY, gfx: 'HIGH', dumpAt: DUMP_AT, dumpPart: DUMP_PART }),
      B.evaluate(runScenario, { scen, frames: FRAMES, render: 0, gfx: 'LOW', dumpAt: DUMP_AT, dumpPart: DUMP_PART })
    ]);
    if (ra.dump) { console.log('A', ra.dump); console.log('B', rb.dump); await Promise.all([A.close(), B.close()]); continue; }
    let first = -1;
    const n = Math.min(ra.sums.length, rb.sums.length);
    for (let i = 0; i < n; i++) if (ra.sums[i] !== rb.sums[i]) { first = i; break; }
    if (first < 0 && ra.sums.length !== rb.sums.length) first = n;
    const ok = first < 0 && ra.roster === rb.roster;
    if (!ok) fails++;
    let why = '';
    if (first >= 0) {
      const keys = ['flow', 'fighters', 'projectiles', 'groundAoEs', 'healingFields', 'ultWaves', 'fanTrails', 'pve', 'stats'];
      const pa = (ra.parts[first] || '').split(':'), pb = (rb.parts[first] || '').split(':');
      why = ' differs in: ' + keys.filter((k, i) => pa[i] !== pb[i]).join(',');
    }
    console.log(`${ok ? 'OK  ' : 'FAIL'} scen ${scen} ${ra.roster} frames ${ra.sums.length}/${rb.sums.length} end ${ra.end} ${ra.rounds}` +
      (first >= 0 ? ` FIRST DIVERGENCE frame ${first}${why}` : ''));
    const errs = A.errs.concat(B.errs);
    if (errs.length) { fails++; console.log('  errors:', errs.slice(0, 3)); }
    await Promise.all([A.close(), B.close()]);
  }
  console.log(fails ? `FAILED (${fails})` : 'PASS: all twins identical every frame');
  await b.close();
  process.exit(fails ? 1 : 0);
})();
