// Checks the pre-round 3-2-1 countdown: nobody acts, timer paused, then FIGHT; also on round 2 and not in Training.
const { chromium } = require('playwright');
const withTw = require('./withtw.js');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 760 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await withTw(p);
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(600);
  const r = await p.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    const out = [];
    const snap = (l) => out.push([l, gameState, countdownFrames, roundTimer, document.getElementById('centerBannerMain').textContent.trim(), fighters[0].state, fighters[1].state, Math.round(fighters[0].x), Math.round(fighters[1].x)].join(' | '));
    gameMode = 'AI'; startMatch(); snap('start');
    triggerPlayerAction(0, 'ATTACK'); keys['KeyD'] = true;
    for (let i = 0; i < 70; i++) updateGamePhysics(); snap('+70');
    for (let i = 0; i < 70; i++) updateGamePhysics(); snap('+140');
    for (let i = 0; i < 40; i++) updateGamePhysics(); snap('+180');
    keys['KeyD'] = false;
    for (let i = 0; i < 120; i++) updateGamePhysics(); snap('+300 (fighting)');
    gameState = 'PLAYING'; resetRoundState(); snap('round reset');
    gameMode = 'TRAINING'; resetRoundState(); snap('training');
    return out;
  });
  r.forEach(l => console.log(l));
  await p.evaluate(() => { gameMode = 'AI'; resetRoundState(); for (let i = 0; i < 70; i++) updateGamePhysics(); renderArenaAndScene(canvas.getContext('2d'), canvas.width, canvas.height); });
  await p.waitForTimeout(250);
  await p.screenshot({ path: process.argv[2] || 'tools/out/countdown.png' });
  console.log('errors', errs);
  await b.close();
})();
