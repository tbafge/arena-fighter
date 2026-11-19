// Shapes Land PvE: the bot plays stage 1 as you (waves advance, shapes die, coins tally + save), then a defeat run.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  await require('./withtw')(p);
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(400);
  const r = await p.evaluate(async () => {
    window.requestAnimationFrame = () => 0;
    localStorage.removeItem('afge_coins'); localStorage.removeItem('afge_pve');
    pveCoins = 0; pveCleared = {};
    const out = { waves: [], log: [] };
    const step = n => { for (let i = 0; i < n; i++) { updateGamePhysics(); const me = fighters[0]; if (gameState === 'PLAYING') { aiDifficulty = 'MASTER'; updateAiBot(me, oppOf(me)); } } };
    openPve();
    out.locked2 = !pveUnlocked(1);
    startPveStage(0);
    out.firstWave = fighters.filter(f => f.isShape).map(f => f.shapeKind);
    out.hudName = document.getElementById('hudP2Name').textContent;
    let lastWave = -1, frames = 0;
    while (frames < 60 * 240 && !(pveRun && pveRun.done)) {
      step(60); frames += 60;
      if (pveWave !== lastWave) { out.waves.push({ wave: pveWave, at: frames, n: fighters.length - 1 }); lastWave = pveWave; }
      // you never die in this run
      fighters[0].hp = Math.max(fighters[0].hp, 600);
    }
    out.secs = frames / 60;
    out.done = pveRun && pveRun.done; out.result = pveRun && pveRun.result; out.kills = pveRun && pveRun.kills;
    step(120); await new Promise(res => setTimeout(res, 1900));
    out.resultsShown = !document.getElementById('pveResults').classList.contains('hidden');
    out.saved = { coins: localStorage.getItem('afge_coins'), prog: localStorage.getItem('afge_pve') };
    out.unlocked2 = pveUnlocked(1);
    out.titleBadge = (pveToTitle(), document.querySelector('#titleScreen .coin-count').textContent);
    out.arenaAfter = currentArena; out.modeAfter = gameMode;
    // defeat run: shapes bonk you to 0
    startPveStage(0);
    COUNTDOWN_SECONDS;
    step(240);
    const me = fighters[0]; me.hp = 40;
    let t = 0; while (t < 60 * 60 && !(pveRun && pveRun.done)) { updateGamePhysics(); if (me.state !== 'KO') me.hp = Math.min(me.hp, 40); t++; } // stand still and get bonked
    out.defeat = pveRun && pveRun.result;
    out.meState = me.state;
    return out;
  });
  console.log(JSON.stringify(r, null, 1));
  const ok = r.locked2 && r.done && r.result.clear && r.result.total > 0 && r.saved.coins === String(r.result.after) && r.unlocked2 && r.resultsShown
    && r.titleBadge === String(r.result.after) && r.kills.CUBE === 7 && r.kills.CIRCLE === 5 && r.arenaAfter !== 'SHAPES' && r.waves.length === 3 && r.defeat && !r.defeat.clear;
  console.log(ok ? 'PASS' : 'FAIL', 'errors', errs.slice(0, 5));
  await b.close();
})();
