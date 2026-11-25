// Rollback test (online step 2, part 1): simSave / simLoad + replay must reproduce the exact same match.
// Page A plays a match straight through (scripted human inputs logged per frame) and records the checksum of
// every frame. Page B plays the same match from the same seed with the same inputs, but keeps rolling back
// 1-8 frames at random (simLoad of an older snapshot) and re-simulating forward (simReplaying = true), like
// rollback netcode does when a late input arrives. Every frame B simulates (including replays) must match A.
// Usage: node tools/rollback-test.js [frames=1800] [scenarios=6]   (env: SCEN=k, RB=0.3 rollback chance/frame)
const { chromium } = require('playwright');
const path = require('path');
const FRAMES = Number(process.argv[2]) || 1800;
const SCEN = Number(process.argv[3]) || 6;
const ONLY = process.env.SCEN !== undefined ? Number(process.env.SCEN) : null;
const RB = process.env.RB !== undefined ? Number(process.env.RB) : 0.3;

async function run({ scen, frames, inputs, rbChance }) {
  window.requestAnimationFrame = () => 0;
  const nativeRandom = Math.random;
  let s = (scen * 7919 + 13) >>> 0;
  const seeded = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  Math.random = seeded;
  aiDifficulty = ['NOVICE', 'ADEPT', 'MASTER'][scen % 3];
  COUNTDOWN_SECONDS = 1;
  fighterConfigs[0].classId = CLASSES[(scen * 3) % CLASSES.length].id;
  for (let k = 0; k < 5; k++) pveCleared[k] = true;
  nextMatchSeed = 5000 + scen;
  const pve = scen % 5 === 4;
  if (pve) startPveStage(Math.min(4, Math.floor(scen / 5))); else if (scen % 6 === 5) startRandomFFA(); else if (scen % 2 === 0) startRandom2v2(); else startRandomMatch(); // scen 5, 11...: free-for-all
  Math.random = nativeRandom;
  const roster = pve ? 'PVE ' + fighters[0].classObj.id : fighters.map(f => f.classObj.id).join(',') + ' @' + currentArena;

  // scripted human in slot 0: every frame's record is generated on page A and replayed on page B
  let h = (scen * 104729 + 7) >>> 0;
  const hr = () => { h = (h + 0x6D2B79F5) >>> 0; let t = Math.imul(h ^ (h >>> 15), h | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const log = inputs || [];
  let move = 0, heldQ = 0;
  simInputHook = (frame) => {
    let rec = log[frame];
    if (!rec) {
      if (frame % 18 === 0) move = (hr() < 0.3 ? 1 : 0) | (hr() < 0.3 ? 2 : 0) | (hr() < 0.3 ? 4 : 0) | (hr() < 0.3 ? 8 : 0);
      if (hr() < 0.05) heldQ ^= 1;
      const o = oppOf(fighters[0]);
      const r = hr();
      let press = 0;
      if (r < 0.10) press = 1 << 0;               // ATTACK
      else if (r < 0.13) press = 1 << 1;          // GUARD
      else if (r < 0.20) press = 1 << Math.floor(2 + hr() * 9); // SPECIAL..JUMP, SKILL2 (Z) or direction tap
      rec = { move, ax: Math.round(o.x + (hr() - 0.5) * 80), ay: Math.round(o.y + (hr() - 0.5) * 80), held: heldQ ? IN_HELD_Q : 0, press };
      log[frame] = rec;
    }
    Object.assign(simInputs[0], rec);
  };

  const sums = [];
  const snaps = new Map(); // frame -> state after that frame
  let saveMs = 0, loadMs = 0, saves = 0, loads = 0, replayed = 0, rollbacks = 0, mismatch = null;
  snaps.set(simFrame, simSave());
  const ctx = canvas.getContext('2d');
  const done = () => gameState === 'MATCH_OVER' || (pve && pveRun && pveRun.done);
  for (let i = 0; i < frames; i++) {
    // roll back now and then (B only), then re-simulate up to where we were
    if (rbChance && Math.random() < rbChance) {
      const cur = simFrame, d = 1 + Math.floor(Math.random() * 8);
      if (snaps.has(cur - d)) {
        const t0 = performance.now(); simLoad(snaps.get(cur - d)); loadMs += performance.now() - t0; loads++; rollbacks++;
        simReplaying = true;
        while (simFrame < cur) {
          updateGamePhysics();
          replayed++;
          if (inputs && sums.length && simChecksum() !== window.__expected[simFrame] && !mismatch) mismatch = { frame: simFrame, during: 'replay', rollbackFrom: cur, depth: d };
          const t1 = performance.now(); snaps.set(simFrame, simSave()); saveMs += performance.now() - t1; saves++;
        }
        simReplaying = false;
      }
    }
    updateGamePhysics();
    const c = simChecksum();
    sums[simFrame] = c;
    if (inputs && c !== window.__expected[simFrame] && !mismatch) mismatch = { frame: simFrame, during: 'forward' };
    const t1 = performance.now(); snaps.set(simFrame, simSave()); saveMs += performance.now() - t1; saves++;
    snaps.delete(simFrame - 12); // ring buffer: keep the last 12 frames
    if (rbChance && i % 50 === 0) renderArenaAndScene(ctx, canvas.width, canvas.height); // drawing after loads must work
    if (done()) break;
  }
  simInputHook = null;
  return { roster, sums, log, end: gameState, frames: simFrame, rollbacks, replayed, mismatch,
    saveMs: saves ? (saveMs / saves).toFixed(3) : 0, loadMs: loads ? (loadMs / loads).toFixed(3) : 0 };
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
    const A = await open();
    const ra = await A.evaluate(run, { scen, frames: FRAMES, inputs: null, rbChance: 0 });
    const B = await open();
    await B.evaluate(sums => { window.__expected = sums; }, ra.sums);
    const rbRes = await B.evaluate(run, { scen, frames: FRAMES, inputs: ra.log, rbChance: RB });
    const sameLen = ra.frames === rbRes.frames;
    const ok = !rbRes.mismatch && sameLen && !A.errs.length && !B.errs.length;
    if (!ok) fails++;
    console.log(`${ok ? 'OK  ' : 'FAIL'} scen ${scen} ${ra.roster} frames ${ra.frames}/${rbRes.frames} end ${rbRes.end} | ` +
      `${rbRes.rollbacks} rollbacks, ${rbRes.replayed} frames replayed | save ${rbRes.saveMs} ms, load ${rbRes.loadMs} ms` +
      (rbRes.mismatch ? ' MISMATCH ' + JSON.stringify(rbRes.mismatch) : ''));
    const errs = A.errs.concat(B.errs);
    if (errs.length) console.log('  errors:', errs.slice(0, 3));
    await A.close(); await B.close();
  }
  console.log(fails ? `FAILED (${fails})` : 'PASS: rollbacks + replays reproduce the match exactly');
  await b.close();
  process.exit(fails ? 1 : 0);
})();
