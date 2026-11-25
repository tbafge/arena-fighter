// Mage ultimate filmstrip in a real arena. Usage: node tools/mage-ult-strip.js out.png
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1300, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').join(__dirname, '../index.html') + '?desktop');
  await p.addStyleTag({ content: '#forgeOverlay,#combatHud,#titleScreen,#setupScreen,#acctOverlay{display:none!important}' });
  const frames = await p.evaluate(async () => {
    window.requestAnimationFrame = () => 0;
    setGameMode('TRAINING'); startMatch();
    for (let i = 0; i < 200; i++) updateGamePhysics();
    fighterConfigs[0].classId = 'MAGE'; fighters[0].applyConfig(fighterConfigs[0]);
    fighters[0].resetForRound(); fighters[1].resetForRound();
    fighters[0].x = -70; fighters[1].x = 70; fighters[0].y = fighters[1].y = 0; fighters[0].spirit = 100;
    for (let i = 0; i < 5; i++) updateGamePhysics();
    triggerPlayerAction(0, 'ULTIMATE');
    const shots = [], marks = [6, 14, 19, 21, 23, 26, 30, 38, 110, 160];
    const cv = document.createElement('canvas'); cv.width = 440; cv.height = 340; const cx = cv.getContext('2d');
    for (let i = 1; i <= 200; i++) {
      if (i === 100) { keys['KeyW'] = true; } // run while buffed
      updateGamePhysics();
      if (marks.includes(i)) {
        renderArenaAndScene(canvas.getContext('2d'), canvas.width, canvas.height);
        const m = fighters[0], c = toIso(m.x, m.y, 0);
        cx.clearRect(0, 0, 440, 340); cx.drawImage(canvas, canvas.width * 0.18, canvas.height * 0.12, canvas.width * 0.64, canvas.height * 0.64 * 340 / 440 * canvas.width / canvas.height, 0, 0, 440, 340);
        shots.push([i, cv.toDataURL()]);
      }
    }
    return shots;
  });
  // compose a grid
  const html = '<body style="margin:0;background:#111;display:grid;grid-template-columns:repeat(5,440px);gap:2px;font:600 14px sans-serif;color:#fde68a">' +
    frames.map(([i, u]) => `<div style="position:relative"><img src="${u}"><span style="position:absolute;left:6px;top:4px">frame ${i}</span></div>`).join('') + '</body>';
  const q = await b.newPage({ viewport: { width: 2210, height: 690 } });
  await q.setContent(html); await q.waitForTimeout(300);
  await q.screenshot({ path: process.argv[2] || 'tools/out/mage-ult.png' });
  console.log('errors', errs); await b.close();
})();
