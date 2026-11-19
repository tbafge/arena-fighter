// Feeds the main loop fake frame timestamps (60 Hz, 144 Hz, slow 25 fps) and counts game steps per second.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(400);
  const r = await p.evaluate(() => {
    window.requestAnimationFrame = () => 0;           // stop the real loop; we drive it by hand
    startRandom2v2();
    let steps = 0; const orig = window.updateGamePhysics;
    window.updateGamePhysics = function () { steps++; return orig(); };
    const out = {};
    let t = performance.now() + 10000;
    for (const [label, hz] of [['60 Hz screen', 60], ['144 Hz screen', 144], ['165 Hz screen', 165], ['slow PC, 25 fps', 25]]) {
      steps = 0; gameLoop(t);
      steps = 0;
      for (let i = 0; i < hz * 3; i++) { t += 1000 / hz; gameLoop(t); }
      out[label] = (steps / 3).toFixed(1) + ' game steps/sec';
    }
    return out;
  });
  console.log(JSON.stringify(r, null, 1), errs); await b.close();
})();
