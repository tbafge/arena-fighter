// Online room with only you + bots (2v2: 3 bots): runs locally (a netplay session with no peers and no input delay, so
// spectators can watch), keeps playing, Quit returns
// to the room, offline Battle afterwards is normal. Needs: npx wrangler dev --port 8787. Usage: node tools/online-solo-test.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' | ')));
  await p.goto((process.env.ONLINE_URL || 'http://127.0.0.1:8787') + '/?desktop'); await p.waitForTimeout(600);
  await p.evaluate(() => openBattleOnline()); await p.waitForFunction(() => online.id > 0);
  await p.evaluate(() => { onlineSetSlot(1, 'BOT'); onlineSetSlot(2, 'BOT'); onlineSetSlot(3, 'BOT'); });
  await p.waitForTimeout(500);
  const can = await p.evaluate(() => ({ can: onlineCanStart(), start: document.getElementById('setupStartBtn').textContent }));
  await p.evaluate(() => startBattle());
  await p.waitForTimeout(3000);
  const st = await p.evaluate(() => ({ gs: gameState, frame: simFrame, session: !!netSession, humans: netSession && netSession.humans, remotes: netSession && netSession.remotes, stalls: netSession && netSession.stats.stalls, n: fighters.length, pos: fighters.map(f => Math.round(f.x)) }));
  await p.waitForTimeout(6000);
  const later = await p.evaluate(() => ({ gs: gameState, frame: simFrame, hp: fighters.map(f => Math.round(f.hp)), human: simHuman.join(','), local: localSlot }));
  await p.evaluate(() => quitMatch()); await p.waitForTimeout(300);
  const back = await p.evaluate(() => ({ screen: uiScreen, inRoom: onlineConnected(), online: battleOnline }));
  await p.evaluate(() => openTitle()); await p.waitForTimeout(200);
  await p.evaluate(() => { openBattle(); startBattle(); }); await p.waitForTimeout(500);
  const offline = await p.evaluate(() => ({ gs: gameState, human: simHuman.join(','), local: localSlot, session: !!netSession, online: !!onlineMatchSetup }));
  const ok = can.can && (!st.session || (st.remotes && st.remotes.length === 0 && st.stalls === 0)) && later.gs === 'PLAYING' && later.frame > 400 && back.screen === 'SETUP' && back.inRoom && offline.human === 'true,false,false,false' && !offline.session && !errs.length;
  console.log(JSON.stringify({ can, st, later, back, offline, errs }, null, 1)); console.log(ok ? 'PASS' : 'FAIL'); await b.close();
})();
