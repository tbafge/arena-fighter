// Spectator test on the local matchmaker (npx wrangler dev --port 8787, after python3 build.py).
// Usage: node tools/online-spectate-test.js [seconds=40]
// Pages: host + guest play a 1v1 (scripted inputs); spectator A joins in the lobby (room full -> spectator), spectator B
// joins mid-match (catch-up from the room's input log). Checks: spectators get no direct connections, the players' match
// is unaffected, each spectator's game state matches the players' confirmed checksums on the same frames, spectators
// stay ~1 s behind live, and host moves (spectator <-> seat) work in the lobby.
const { chromium } = require('playwright');
const SECS = Number(process.argv[2]) || 40;
const BASE = process.env.ONLINE_URL || 'http://127.0.0.1:8787';

(async () => {
  const b = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
  const mk = async (i) => {
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
    p.errs = []; p.on('pageerror', e => p.errs.push(e.message + ' @ ' + (e.stack || '').split('\n')[1]));
    await p.goto(BASE + '/?desktop'); await p.waitForTimeout(500);
    await p.evaluate(i => { fighterConfigs[0].name = 'PERSON ' + (i + 1); fighterConfigs[0].classId = CLASSES[(i * 3 + 1) % CLASSES.length].id;
      renderArenaAndScene = () => {}; drawMenuPreviews = () => {};
      // record the checksum every 30 frames (spectators) so it can be compared with the players' confirmed sums
      window.__sums = {};
      const up = updateGamePhysics;
      updateGamePhysics = function () { const r = up.apply(this, arguments); if (specSession && simFrame % 30 === 0) __sums[simFrame] = simChecksum(); return r; };
    }, i);
    return p;
  };
  const host = await mk(0), guest = await mk(1), specA = await mk(2);
  const out = {};
  await host.evaluate(() => { openBattleOnline(); setBattleMode(false); });
  await host.waitForFunction(() => online.id > 0, null, { timeout: 15000 });
  const code = await host.evaluate(() => onlineRoomCode);
  const join = async p => { await p.evaluate(c => { openBattleOnline(); document.getElementById('onlineJoinInput').value = c; onlineJoinRoom(); }, code);
    await p.waitForFunction(c => online.id > 0 && onlineRoomCode === c && online.players.some(x => x.id === online.id), code, { timeout: 15000 }); };
  await join(guest); await join(specA);
  await host.waitForTimeout(1500);
  out.lobby = await Promise.all([host, guest, specA].map(p => p.evaluate(() => ({ seat: onlineMySeat(), spectator: onlineAmSpectator(), peers: online.peers.size,
    label: document.getElementById('setupModeLabel').textContent, specBox: (document.getElementById('onlineSpecBox') || {}).textContent || '' }))));

  // host moves: spectator A into seat 1 (swaps the guest out to spectators), then back
  const ids = await host.evaluate(() => Object.fromEntries(online.players.map(p => [p.name, p.id])));
  await host.evaluate(id => onlineMove(id, 1), ids['PERSON 3']);
  await host.waitForTimeout(1200);
  out.afterMove = await Promise.all([guest, specA].map(p => p.evaluate(() => onlineMySeat())));
  await host.evaluate(id => onlineMove(id, 1), ids['PERSON 2']);
  await host.waitForTimeout(1200);
  out.afterMoveBack = await Promise.all([guest, specA].map(p => p.evaluate(() => onlineMySeat())));
  // a guest can't move others
  out.guestMoveBlocked = await guest.evaluate(id => { const before = JSON.stringify(online.players.map(p => p.seat)); onlineMove(id, 0); return before; }, ids['PERSON 3']);

  // scripted inputs for the two players
  for (const [i, p] of [host, guest].entries()) await p.evaluate(i => {
    let h = (i * 7777 + 99) >>> 0;
    const hr = () => { h = (h + 0x6D2B79F5) >>> 0; let t = Math.imul(h ^ (h >>> 15), h | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    let n = 0; const gather = simGatherLocalInput;
    simGatherLocalInput = function () {
      if (fighters[localSlot]) {
        if (n++ % 18 === 0) for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) keys[k] = hr() < 0.3;
        const me = fighters[localSlot], o = oppOf(me);
        if (o) { mouse.worldX = o.x + (hr() - 0.5) * 80; mouse.worldY = o.y + (hr() - 0.5) * 80; }
        if (gameState === 'PLAYING') { const r = hr(); if (r < 0.10) _localPress |= _pressBit('ATTACK'); else if (r < 0.13) _localPress |= _pressBit('GUARD'); }
      }
      return gather();
    };
  }, i);
  await guest.evaluate(() => startBattle()); // ready
  await host.waitForFunction(() => onlineCanStart(), null, { timeout: 30000, polling: 250 }).catch(() => {});
  out.canStart = await host.evaluate(() => onlineCanStart());
  await host.evaluate(() => startBattle());
  await Promise.all([host, guest].map(p => p.waitForFunction(() => !!netSession, null, { timeout: 10000 }).catch(() => {})));
  await specA.waitForFunction(() => !!specSession, null, { timeout: 10000 }).catch(() => {});
  out.specAStarted = await specA.evaluate(() => !!specSession && !netSession);

  // spectator B joins mid-match
  await host.waitForTimeout(Math.min(15, SECS / 2) * 1000);
  const specB = await mk(3);
  await join(specB);
  await specB.waitForFunction(() => !!specSession, null, { timeout: 10000 }).catch(() => {});
  out.specBStarted = await specB.evaluate(() => !!specSession);
  const lag = [];
  const t1 = Date.now();
  while (Date.now() - t1 < (SECS / 2) * 1000) {
    await host.waitForTimeout(2000);
    const live = await host.evaluate(() => simFrame);
    const sp = await Promise.all([specA, specB].map(p => p.evaluate(() => simFrame)));
    lag.push(sp.map(f => live - f));
  }
  out.lagFrames = lag;
  // compare checksums: players' confirmed sums vs spectators' sums on the same frames
  const ps = await host.evaluate(() => [...netSession.sums.entries()].filter(([f]) => f <= netSession.checkedTo));
  const gs = await guest.evaluate(() => [...netSession.sums.entries()].filter(([f]) => f <= netSession.checkedTo));
  const cmp = async p => { const sums = await p.evaluate(() => __sums); let c = 0, d = 0; for (const [f, s] of ps) if (sums[f] !== undefined) { c++; if (sums[f] !== s) d++; } return { compared: c, differ: d }; };
  out.specA = await cmp(specA); out.specB = await cmp(specB);
  let pc = 0, pd = 0; const gm = new Map(gs); for (const [f, s] of ps) if (gm.has(f)) { pc++; if (gm.get(f) !== s) pd++; }
  out.players = { compared: pc, differ: pd, desyncs: await host.evaluate(() => netSession.stats.desyncs), peersOfSpectators: await specA.evaluate(() => online.peers.size) };
  out.specStats = await Promise.all([specA, specB].map(p => p.evaluate(() => specSession && specSession.stats)));
  out.banner = await specA.evaluate(() => (document.getElementById('specBanner') || {}).textContent);
  const errs = [host, guest, specA, specB].flatMap(p => p.errs);
  console.log(JSON.stringify(out, null, 1));
  if (errs.length) console.log('errors:', errs.slice(0, 5));
  const lastLag = lag[lag.length - 1] || [999, 999];
  const ok = out.lobby[2].spectator && out.lobby[2].peers === 0 && out.afterMove[0] === -1 && out.afterMove[1] === 1 && out.afterMoveBack[0] === 1 && out.afterMoveBack[1] === -1 &&
    out.canStart && out.specAStarted && out.specBStarted && out.specA.compared > 3 && out.specA.differ === 0 && out.specB.compared > 1 && out.specB.differ === 0 &&
    out.players.differ === 0 && out.players.desyncs === 0 && lastLag.every(l => l >= 30 && l <= 110) && !errs.length;
  console.log(ok ? 'PASS' : 'FAIL');
  await b.close(); process.exit(ok ? 0 : 1);
})();
