// Netplay test (online step 2, part 2): two pages play a 1v1 against each other over a fake network.
// Each page runs the real main loop (60 Hz, drawing switched off) with a rollback session (js/15-netplay.js):
// page A controls slot 0, page B slot 1, both with a scripted "player" pressing keys / aiming.
// Messages go through a relay here that adds one-way latency, jitter (=> out-of-order delivery) and packet loss.
// Checks: both pages finish the same match (same rounds), the confirmed-state checksums agree at every checked
// frame, no desync reported; prints rollbacks / stalls / prediction stats per network profile.
// Usage: node tools/netplay-test.js [seconds=40] [profiles=all]   e.g.  node tools/netplay-test.js 60 far
const { chromium } = require('playwright');
const path = require('path');
const SECS = Number(process.argv[2]) || 40;
const PROFILES = {
  lan: { ms: 5, jitter: 2, loss: 0, delay: 1 },
  near: { ms: 25, jitter: 6, loss: 0, delay: 1 },          // e.g. Buenos Aires <-> Santiago via server
  mid: { ms: 60, jitter: 15, loss: 0.02, delay: 2 },       // e.g. Argentina <-> Colombia
  far: { ms: 95, jitter: 30, loss: 0.05, delay: 3 },       // e.g. Mexico <-> Argentina, bad wifi
  awful: { ms: 140, jitter: 60, loss: 0.12, delay: 4 }     // stress test
};
const pick = process.argv[3] ? process.argv[3].split(',') : Object.keys(PROFILES);

async function setupPage(p, { scen, slot, delay, slow }) {
  await p.evaluate(({ scen, slot, delay, slow }) => {
    window.__slow = !!slow;
    renderArenaAndScene = () => {}; drawMenuPreviews = () => {};          // no drawing: keeps 60 Hz in headless
    // SLOW=1: page B plays the "15 FPS PC": every drawn frame costs ~60 ms of CPU, and every ~2 s one costs 250 ms
    if (window.__slow) {
      let k = 0;
      renderArenaAndScene = () => { const ms = (++k % 30 === 0) ? 250 : 60; const t = performance.now(); while (performance.now() - t < ms) { /* busy */ } };
    }
    const nativeRandom = Math.random;
    let s = (scen * 7919 + 13) >>> 0;
    Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    aiDifficulty = 'ADEPT'; COUNTDOWN_SECONDS = 1;
    fighterConfigs[0].classId = CLASSES[(scen * 3) % CLASSES.length].id;
    nextMatchSeed = 9000 + scen;
    startRandomMatch();
    Math.random = nativeRandom;
    // scripted player for this page's slot: moves, aims near the opponent, presses buttons now and then
    let h = (scen * 104729 + 7 + slot * 7777) >>> 0;
    const hr = () => { h = (h + 0x6D2B79F5) >>> 0; let t = Math.imul(h ^ (h >>> 15), h | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const KEYS = ['KeyQ', 'KeyE', 'KeyX', 'KeyC', 'KeyR', 'ShiftLeft', 'Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD'];
    let n = 0;
    const gather = simGatherLocalInput;
    simGatherLocalInput = function () {
      if (n++ % 18 === 0) for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) keys[k] = hr() < 0.3;
      if (hr() < 0.05) keys['KeyQ'] = !keys['KeyQ'];
      const me = fighters[slot], o = oppOf(me);
      mouse.worldX = o.x + (hr() - 0.5) * 80; mouse.worldY = o.y + (hr() - 0.5) * 80;
      const r = hr();
      if (gameState === 'PLAYING') {
        if (r < 0.10) _localPress |= _pressBit('ATTACK');
        else if (r < 0.13) _localPress |= _pressBit('GUARD');
        else if (r < 0.19) { const k = KEYS[Math.floor(hr() * KEYS.length)]; keys[k] = false; handleDiscreteKeyPress(k); }
      }
      return gather();
    };
    // start the session in the same JS task as the match: both sides must begin at frame 0
    window.__desyncs = [];
    netStart({ localSlot: slot, humans: [0, 1], delay, send: m => window.__netOut(m), onDesync: d => window.__desyncs.push(d) });
  }, { scen, slot, delay, slow });
}

(async () => {
  const b = await chromium.launch();
  let fails = 0;
  for (const [pi, name] of pick.entries()) {
    const prof = PROFILES[name];
    const open = async () => {
      const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
      p.errs = []; p.on('pageerror', e => p.errs.push(e.message + ' @ ' + (e.stack || '').split('\n')[1]));
      await p.goto('file://' + path.resolve(__dirname, '..', 'index.html') + '?desktop');
      await p.waitForTimeout(400);
      return p;
    };
    const A = await open(), B = await open();
    const pages = [A, B];
    let sent = 0, dropped = 0, closed = false;
    // relay: page i -> page 1-i with latency + jitter + loss
    for (let i = 0; i < 2; i++) {
      const to = pages[1 - i];
      await pages[i].exposeFunction('__netOut', (msg) => {
        sent++;
        if (Math.random() < prof.loss) { dropped++; return; }
        const d = Math.max(0, prof.ms + (Math.random() * 2 - 1) * prof.jitter);
        setTimeout(() => { if (!closed) to.evaluate(m => netReceive(m), msg).catch(() => {}); }, d);
      });
    }
    const scen = pi;
    await setupPage(A, { scen, slot: 0, delay: prof.delay });
    await setupPage(B, { scen, slot: 1, delay: prof.delay, slow: !!process.env.SLOW });
    if (process.env.HIDE) setTimeout(() => {
      B.evaluate(() => {
        const raf = window.requestAnimationFrame;
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
        window.requestAnimationFrame = () => 0;                 // what a background tab does
        setTimeout(() => { delete document.hidden; window.requestAnimationFrame = raf; raf(gameLoop); }, 4000);
      }).catch(() => {});
    }, 8000);
    const t0 = Date.now();
    while (Date.now() - t0 < SECS * 1000) {
      await A.waitForTimeout(1000);
      const over = await Promise.all(pages.map(p => p.evaluate(() => gameState === 'MATCH_OVER')));
      if (over[0] && over[1]) { await A.waitForTimeout(1500); break; } // let the last inputs / checksums settle
    }
    const wall = (Date.now() - t0) / 1000;
    const res = await Promise.all(pages.map(p => p.evaluate(() => {
      const n = netSession;
      return { drawsSkipped: n.stats.drawsSkipped || 0, frame: simFrame, state: gameState, rounds: fighters[0].roundsWon + '-' + fighters[1].roundsWon,
        hp: fighters.map(f => Math.round(f.hp)), stats: n.stats, rtt: Math.round(n.rtt), desyncs: window.__desyncs,
        sums: [...n.sums.entries()].filter(([f]) => f <= n.checkedTo), roster: fighters.map(f => f.classObj.id).join(' v ') };
    })));
    closed = true;
    // compare confirmed checksums both pages have
    const mapB = new Map(res[1].sums);
    let compared = 0, diff = 0;
    for (const [f, s] of res[0].sums) if (mapB.has(f)) { compared++; if (mapB.get(f) !== s) diff++; }
    const errs = A.errs.concat(B.errs);
    const ok = diff === 0 && compared > 0 && !res[0].desyncs.length && !res[1].desyncs.length && !errs.length &&
      (res[0].state !== 'MATCH_OVER' || res[0].rounds === res[1].rounds);
    if (!ok) fails++;
    const st = res[0].stats, sb = res[1].stats;
    const fps = (res[0].frame / wall).toFixed(1);
    console.log(`${ok ? 'OK  ' : 'FAIL'} ${name.padEnd(5)} ${prof.ms}±${prof.jitter}ms loss ${prof.loss * 100}% delay ${prof.delay} | ${res[0].roster} | ${res[0].state} ${res[0].rounds} / ${res[1].state} ${res[1].rounds}` +
      ` | ${res[0].frame} frames in ${wall.toFixed(0)}s (${fps}/s) | rtt ${res[0].rtt}ms | checksums ${compared} compared, ${diff} differ`);
    console.log(`       A: rollbacks ${st.rollbacks} (max depth ${st.maxDepth}, ${st.replayed} replayed), stalls ${st.stalls}, sync waits ${st.timeSyncWaits}, predicted ${st.predictedFrames}` +
      ` | B: rollbacks ${sb.rollbacks} (max ${sb.maxDepth}), stalls ${sb.stalls}, sync waits ${sb.timeSyncWaits} | packets ${sent} sent, ${dropped} dropped` +
      (res[0].desyncs.length || res[1].desyncs.length ? ' | DESYNC ' + JSON.stringify(res[0].desyncs.concat(res[1].desyncs).slice(0, 3)) : ''));
    if (errs.length) console.log('  errors:', errs.slice(0, 3));
    await A.close(); await B.close();
  }
  console.log(fails ? `FAILED (${fails})` : 'PASS: both sides played the same match over every network profile');
  await b.close();
  process.exit(fails ? 1 : 0);
})();
