// Done with an unowned gacha preview is refused with a message; "lucky" does nothing; Battle pays 30 win / 15 loss
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 760 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await require('./withtw')(p);
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html') + '?desktop&gacha'); await p.waitForTimeout(700);
  await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  const out = {};
  out.urlFlag = await p.evaluate(() => gachaOwns('trail', 1));
  await p.keyboard.type('lucky'); await p.waitForTimeout(100);
  out.lucky = await p.evaluate(() => gachaOwns('trail', 1));
  out.done = await p.evaluate(() => {
    openForge(0, 'TITLE'); selectForgeSection('FX'); gachaPick('trail', 1);
    forgeDone();
    const stayed = uiScreen === 'FORGE', toast = (document.getElementById('gachaToast') || {}).textContent || '', preview = forgeGachaPreview;
    forgeDone();
    return { stayed, toast, preview, leftOnSecond: uiScreen !== 'FORGE', trail: fighterConfigs[0].trailId };
  });
  await p.screenshot({ path: 'tools/out/done-toast.png' });
  // Battle coins
  out.coins = await p.evaluate(async () => {
    window.requestAnimationFrame = () => 0; COUNTDOWN_SECONDS = 0;
    pveCoins = 0; pveSave();
    const play = (win) => { gameMode = 'AI'; opponentSource = 'CUSTOM'; is2v2 = false; startMatch();
      for (let r = 0; r < 2; r++) { const loser = win ? fighters[1] : fighters[0]; applyDamage(loser, 99999); for (let i = 0; i < 30; i++) updateGamePhysics(); if (gameState === 'ROUND_OVER') resetRoundState(); }
      return { state: gameState, coins: pveCoins }; };
    const w = play(true); const l = play(false);
    gameMode = 'TRAINING'; startMatch(); applyDamage(fighters[1], 99999); const tr = pveCoins;
    return { win: w, loss: l, trainingCoins: tr, saved: localStorage.getItem('afge_coins') };
  });
  await p.evaluate(() => { gameMode = 'AI'; startMatch(); applyDamage(fighters[1], 99999); for (let i = 0; i < 30; i++) updateGamePhysics(); resetRoundState(); applyDamage(fighters[1], 99999); });
  await p.waitForTimeout(2200);
  out.modal = await p.evaluate(() => document.getElementById('victoryCoins').textContent);
  await p.screenshot({ path: 'tools/out/victory-coins.png' });
  console.log(JSON.stringify(out, null, 1));
  const ok = !out.urlFlag && !out.lucky && out.done.stayed && /don't own Sakura Drift/.test(out.done.toast) && out.done.preview === null && out.done.leftOnSecond && out.done.trail === 0
    && out.coins.win.state === 'MATCH_OVER' && out.coins.win.coins === 30 && out.coins.loss.coins === 45 && out.coins.trainingCoins === 45 && out.coins.saved === '45' && /\+30/.test(out.modal);
  console.log(ok ? 'PASS' : 'FAIL', 'errors', errs.slice(0, 3));
  await b.close();
})();
