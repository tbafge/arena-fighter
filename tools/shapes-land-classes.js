// Every class plays Shapes Land stage 1 (bot-driven, ult kept charged) -> clears without errors
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' @ ' + (e.stack || '').split('\n')[1]));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(400);
  const r = await p.evaluate(() => {
    window.requestAnimationFrame = () => 0; COUNTDOWN_SECONDS = 0; aiDifficulty = 'MASTER';
    const out = {};
    for (const c of CLASSES) {
      fighterConfigs[0].classId = c.id; pveCleared = {};
      startPveStage(0);
      const me = fighters[0];
      let t = 0, ults = 0;
      while (t < 60 * 200 && !pveRun.done) {
        updateGamePhysics();
        if (gameState === 'PLAYING') { const o = oppOf(me); mouse.worldX = o.x; mouse.worldY = o.y; if (t % 600 === 0) me.spirit = 100; updateAiBot(me, o); if (isUltState(me.state)) ults++; }
        me.hp = Math.max(me.hp, 500); t++;
      }
      out[c.id] = { clear: pveRun.done && pveRun.result.clear, secs: Math.round(t / 60), ultFrames: ults, kills: pveRun.kills.CUBE + pveRun.kills.CIRCLE };
    }
    return out;
  });
  console.log(JSON.stringify(r));
  const ok = Object.values(r).every(v => v.clear && v.kills === 12);
  console.log(ok ? 'PASS' : 'FAIL', 'errors', errs.slice(0, 6));
  await b.close();
})();
