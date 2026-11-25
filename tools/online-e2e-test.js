// Online end-to-end test: real rooms on the local matchmaker + direct WebRTC connections between browser pages.
// Needs the Worker running locally:  npx wrangler dev --port 8787   (after python3 build.py)
// Usage: node tools/online-e2e-test.js [1v1|2v2|2v2bots|ffa] [seconds=60]     (env ONLINE_URL=http://127.0.0.1:8787)
// Pages: host creates a room (Battle · Multiplayer), the others join with the code. Drawing is switched off in the
// match (timing), every page has a scripted player. Checks: everybody connected, same match on every page (same
// arena / roster / seats), confirmed checksums agree, no desync, all finish the same way.
const { chromium } = require('playwright');
const MODE = process.argv[2] || '1v1';
const SECS = Number(process.argv[3]) || 60;
const BASE = process.env.ONLINE_URL || 'http://127.0.0.1:8787';
const N = MODE === '2v2' || MODE === 'ffa' ? 4 : 2;

(async () => {
  const b = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
  const pages = [];
  for (let i = 0; i < N; i++) {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
    p.errs = []; p.on('pageerror', e => p.errs.push(e.message + ' @ ' + (e.stack || '').split('\n')[1]));
    p.logs = []; p.on('console', m => { if (m.type() === 'warning' || m.type() === 'error') p.logs.push(m.text()); });
    await p.goto(BASE + '/?desktop'); await p.waitForTimeout(500);
    await p.evaluate(i => { fighterConfigs[0].name = 'PLAYER ' + (i + 1); fighterConfigs[0].classId = CLASSES[(i * 3 + 1) % CLASSES.length].id; }, i);
    pages.push(p);
  }
  const [host, ...guests] = pages;
  const out = {};
  // host: Battle · Multiplayer creates the room
  await host.evaluate(mode => { openBattleOnline(); if (mode === '1v1' || mode === 'flow') setBattleMode(false); if (mode === 'ffa') setBattleMode('FFA'); }, MODE);
  await host.waitForFunction(() => online.id > 0, null, { timeout: 15000 });
  const code = await host.evaluate(() => onlineRoomCode);
  out.code = code;
  if (MODE === '2v2bots') await host.evaluate(() => { onlineSetSlot(2, 'BOT'); onlineSetSlot(3, 'BOT'); });
  for (const g of guests) {
    await g.evaluate(code => { openBattleOnline(); document.getElementById('onlineJoinInput').value = code; onlineJoinRoom(); }, code);
    await g.waitForFunction(c => online.id > 0 && onlineRoomCode === c, code, { timeout: 15000 });
  }
  // nobody is ready yet: once connected, the host must still wait for "I'm ready"
  await host.waitForFunction(() => onlineEveryoneLinked() && online.players.length > 1, null, { timeout: 30000, polling: 250 }).catch(() => {});
  out.blockedUntilReady = await host.evaluate(() => !onlineCanStart() && /READY/.test(document.getElementById('setupStartBtn').textContent));
  for (const g of guests) await g.evaluate(() => startBattle()); // a guest's big button = "I'm ready"
  // wait until everyone is directly connected + ready and the host can start
  const t0 = Date.now();
  await host.waitForFunction(() => onlineCanStart(), null, { timeout: 30000, polling: 250 }).catch(() => {});
  out.connectSecs = ((Date.now() - t0) / 1000).toFixed(1);
  out.lobby = await Promise.all(pages.map(p => p.evaluate(() => ({ seat: onlineMySeat(), host: onlineIsHost(), players: online.players.length,
    open: [...online.peers.values()].filter(x => x.open).length, rtt: Math.round(onlineMaxRtt()), start: document.getElementById('setupStartBtn').textContent,
    label: document.getElementById('setupModeLabel').textContent }))));
  out.canStart = await host.evaluate(() => onlineCanStart());
  // a guest can't start or change settings
  out.guestStartBlocked = await guests[0].evaluate(() => { const before = gameState; onlineHostStart(); return gameState === before && !netSession; });
  out.guestReadyLabel = await guests[0].evaluate(() => document.getElementById('setupStartBtn').textContent);

  // scripted players + no drawing, then the host presses BEGIN
  for (const [i, p] of pages.entries()) {
    await p.evaluate(i => {
      renderArenaAndScene = () => {}; drawMenuPreviews = () => {};
      let h = (i * 7777 + 99) >>> 0;
      const hr = () => { h = (h + 0x6D2B79F5) >>> 0; let t = Math.imul(h ^ (h >>> 15), h | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      const KEYS = ['KeyQ', 'KeyZ', 'KeyE', 'KeyX', 'KeyC', 'KeyR', 'ShiftLeft', 'Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD'];
      let n = 0;
      const gather = simGatherLocalInput;
      simGatherLocalInput = function () {
        if (fighters[localSlot]) {
          if (n++ % 18 === 0) for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) keys[k] = hr() < 0.3;
          const me = fighters[localSlot], o = oppOf(me);
          if (o) { mouse.worldX = o.x + (hr() - 0.5) * 80; mouse.worldY = o.y + (hr() - 0.5) * 80; }
          const r = hr();
          if (gameState === 'PLAYING') {
            if (r < 0.10) _localPress |= _pressBit('ATTACK');
            else if (r < 0.13) _localPress |= _pressBit('GUARD');
            else if (r < 0.19) { const k = KEYS[Math.floor(hr() * KEYS.length)]; keys[k] = false; handleDiscreteKeyPress(k); }
          }
        }
        return gather();
      };
    }, i);
  }
  await host.evaluate(() => startBattle());
  await Promise.all(pages.map(p => p.waitForFunction(() => !!netSession, null, { timeout: 10000 }).catch(() => {})));
  out.started = await Promise.all(pages.map(p => p.evaluate(() => netSession ? { slot: localSlot, humans: netSession.humans.join(''), delay: netSession.delay,
    roster: fighters.map(f => f.name + ':' + f.classObj.id).join(' '), ffa: isFFA, teams: fighters.map(f => f.team).join(''), arena: currentArena + '_' + arenaTime[currentArena], hudLeft: document.getElementById('hudP1Name').textContent } : null)));

  if (MODE === 'flow') { // rematch mid-way, then a guest disconnects
    await host.waitForTimeout(4000);
    const seed1 = await host.evaluate(() => onlineMatchSetup.seed);
    out.guestRematchBlocked = await guests[0].evaluate(() => { const s = onlineMatchSetup.seed; rematch(); return onlineMatchSetup && onlineMatchSetup.seed === s; });
    await host.evaluate(() => rematch());
    await host.waitForTimeout(1500);
    out.rematch = await Promise.all(pages.map(p => p.evaluate(s => ({ newSeed: !!onlineMatchSetup && onlineMatchSetup.seed !== s, frame: simFrame, session: !!netSession }), seed1)));
    await host.waitForTimeout(2000);
    out.inSyncAfterRematch = await Promise.all(pages.map(p => p.evaluate(() => netSession.stats.desyncs)));
    await guests[0].close();
    await host.waitForTimeout(7000);
    out.afterDisconnect = await host.evaluate(() => ({ screen: uiScreen, session: !!netSession, toast: (document.getElementById('onlineToast') || {}).textContent, players: online.players.length }));
    console.log(JSON.stringify(out, null, 1));
    const ok = out.guestRematchBlocked && out.rematch.every(r => r.newSeed && r.session && r.frame < 200) && out.inSyncAfterRematch.every(d => d === 0) &&
      out.afterDisconnect.screen === 'SETUP' && !out.afterDisconnect.session && out.afterDisconnect.players === 1 && !host.errs.length;
    if (host.errs.length) console.log('errors:', host.errs);
    console.log(ok ? 'PASS' : 'FAIL'); await b.close(); process.exit(ok ? 0 : 1);
  }
  const t1 = Date.now();
  while (Date.now() - t1 < SECS * 1000) {
    await host.waitForTimeout(1000);
    const over = await Promise.all(pages.map(p => p.evaluate(() => gameState === 'MATCH_OVER')));
    if (over.every(Boolean)) { await host.waitForTimeout(1500); break; }
  }
  const res = await Promise.all(pages.map(p => p.evaluate(() => {
    const n = netSession;
    return n ? { frame: simFrame, state: gameState, score: fighters[0].roundsWon + '-' + fighters[1].roundsWon, stats: n.stats,
      sums: [...n.sums.entries()].filter(([f]) => f <= n.checkedTo), victory: document.getElementById('victoryTitle').textContent,
      coins: document.getElementById('victoryCoins').textContent } : { none: true, state: gameState };
  })));
  // compare every pair of pages on the frames both confirmed
  let compared = 0, diff = 0;
  for (let i = 1; i < res.length; i++) {
    const m = new Map(res[i].sums || []);
    for (const [f, s] of res[0].sums || []) if (m.has(f)) { compared++; if (m.get(f) !== s) diff++; }
  }
  const errs = pages.flatMap(p => p.errs);
  const sameRoster = new Set(out.started.map(s => s && s.roster + s.arena)).size === 1;
  const sameScore = new Set(res.map(r => r.state + r.score)).size === 1;
  const desyncs = res.reduce((a, r) => a + (r.stats ? r.stats.desyncs : 1), 0);
  const ok = out.canStart && out.guestStartBlocked && out.blockedUntilReady && /READY TO FIGHT/.test(out.guestReadyLabel) && out.started.every(Boolean) && sameRoster && compared > 0 && diff === 0 && desyncs === 0 && !errs.length && sameScore;
  console.log(JSON.stringify({ mode: MODE, code: out.code, connectSecs: out.connectSecs, lobby: out.lobby, guestStartBlocked: out.guestStartBlocked, blockedUntilReady: out.blockedUntilReady, guestReadyLabel: out.guestReadyLabel }, null, 1));
  console.log('started:', JSON.stringify(out.started, null, 1));
  res.forEach((r, i) => console.log(`page ${i}: ${r.state} ${r.score} frame ${r.frame} | rollbacks ${r.stats && r.stats.rollbacks} stalls ${r.stats && r.stats.stalls} desyncs ${r.stats && r.stats.desyncs} | ${r.victory} | ${r.coins}`));
  console.log(`checksums compared ${compared}, differ ${diff}`);
  if (errs.length) console.log('errors:', errs.slice(0, 5));
  const warns = pages.flatMap(p => p.logs).filter(l => !/tailwind/i.test(l));
  if (warns.length) console.log('console warnings:', warns.slice(0, 5));
  console.log(ok ? 'PASS' : 'FAIL');
  await b.close();
  process.exit(ok ? 0 : 1);
})();
