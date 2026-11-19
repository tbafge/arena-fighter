// Seraph's Grace ambient effects: in a match (walking: feathers, motes, golden footsteps) + Customize turntable
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 760 }, deviceScaleFactor: +(process.argv[2] || 1) });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  await require('./withtw')(p);
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html') + '?desktop'); await p.waitForTimeout(700);
  const out = await p.evaluate(() => {
    window.requestAnimationFrame = () => 0; COUNTDOWN_SECONDS = 0; window.updateAiBot = () => {};
    shopOwned.add('gacha:outfit:FEMALE:12');
    Object.assign(fighterConfigs[0], { gender: 'FEMALE', outfitId: 12, hairId: 1, classId: 'CLERIC', hairColor: '#f8e7c4' }, GACHA_OUTFIT_PRESETS.F12);
    gameMode = 'AI'; opponentSource = 'CUSTOM'; is2v2 = false; currentArena = 'SHRINE'; arenaTime.SHRINE = 'NIGHT'; startMatch();
    const me = fighters[0]; Object.assign(me, { x: -260, y: 60 }); Object.assign(fighters[1], { x: 300, y: -200 });
    // walk right for a few seconds (no keyboard in a test: drive the move state directly)
    keys.KeyD = true; for (let i = 0; i < 200; i++) updateGamePhysics(); keys.KeyD = false;
    const bn = document.getElementById('centerBanner'); if (bn) bn.style.visibility = 'hidden';
    const c = toIso(me.x - 20, me.y, 50); camera.x = c.isoX; camera.y = c.isoY - 20; camera.zoom = 2.0;
    renderArenaAndScene(canvas.getContext('2d'), canvas.width, canvas.height);
    const kinds = {}; particles.forEach(q => { if (q.kind) kinds[q.kind] = (kinds[q.kind] || 0) + 1; });
    return kinds;
  });
  await p.screenshot({ path: 'tools/out/seraph-fx-match.png' });
  await p.evaluate(() => { openForge(0, 'TITLE'); selectForgeSection('LOOK'); });
  await p.evaluate(() => { window.requestAnimationFrame = (f) => setTimeout(() => f(performance.now()), 16); requestAnimationFrame(gameLoop); });
  await p.waitForTimeout(1400);
  await p.screenshot({ path: 'tools/out/seraph-fx-forge.png' });
  console.log(JSON.stringify(out), 'errors', errs.slice(0, 3));
  const ok = out.feather > 0 && out.mote > 0 && out.ring > 0;
  console.log(ok ? 'PASS' : 'FAIL');
  await b.close();
})();
