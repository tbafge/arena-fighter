// Screenshots: title (coin badge + button), stage select, in-game waves (cubes / circles / big), results
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 820 }, deviceScaleFactor: +(process.argv[3] || 1) });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await require('./withtw')(p);
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(500);
  const pre = process.argv[2] || 'sl';
  await p.evaluate(() => { window.requestAnimationFrame = () => 0; localStorage.setItem('afge_coins', '128'); pveCoins = 128; pveCleared = { 0: true, 1: true, 2: true }; updateCoinBadges(); });
  const frame = async () => p.evaluate(() => { const ctx = canvas.getContext('2d'); renderArenaAndScene(ctx, canvas.width, canvas.height); });
  await p.evaluate(() => openTitle(true)); await frame();
  await p.screenshot({ path: `tools/out/${pre}-title.png` });
  await p.evaluate(() => openPve()); await frame();
  await p.screenshot({ path: `tools/out/${pre}-stages.png` });
  // in-game: stage 4 wave 3 (bigs), freeze AI briefly so shapes are spread around you
  await p.evaluate(() => {
    COUNTDOWN_SECONDS = 0; startPveStage(3); pveWave = 2; pveSpawnWave(false);
    for (let i = 0; i < 90; i++) updateGamePhysics();
    const me = fighters[0];
    const sh = fighters.filter(f => f.isShape);
    sh.forEach((s, i) => { const a = i / sh.length * Math.PI * 2; s.x = me.x + Math.cos(a) * (150 + (i % 3) * 60); s.y = me.y + Math.sin(a) * (150 + (i % 3) * 60); s.z = 0; s.facing = Math.atan2(me.y - s.y, me.x - s.x); });
    sh[1].hp = sh[1].maxHp * 0.4; sh[2].squash = 0.6; sh[3].state = 'SHAPE_ATK';
    for (let i = 0; i < 30; i++) renderArenaAndScene(canvas.getContext('2d'), canvas.width, canvas.height);
  });
  await frame(); await p.screenshot({ path: `tools/out/${pre}-fight.png` });
  // close-up of the shapes (zoomed camera)
  await p.evaluate(() => { const me = fighters[0]; camera.zoom = 2.0; const c = toIso(me.x, me.y, 0); camera.x = c.isoX; camera.y = c.isoY - 40; });
  await p.evaluate(() => { const _z = 2.0; const ctx = canvas.getContext('2d'); const save = camera.zoom; menuPreviewCamera = { x: camera.x, y: camera.y, zoom: _z }; const gs = gameState; gameState = 'MENU'; renderArenaAndScene(ctx, canvas.width, canvas.height); gameState = gs; menuPreviewCamera = null; });
  // the MENU trick hides fighters; draw with a fixed camera instead
  await p.evaluate(() => {
    const me = fighters[0]; const c = toIso(me.x, me.y, 0);
    const ctx = canvas.getContext('2d');
    const orig = Math.max; camera.x = c.isoX; camera.y = c.isoY; camera.zoom = 2.0;
    // render with camera lerp disabled: temporarily make every fighter sit at the camera target
    const keep = fighters.map(f => [f.x, f.y]);
    renderArenaAndScene(ctx, canvas.width, canvas.height);
  });
  await p.screenshot({ path: `tools/out/${pre}-close.png` });
  // results
  await p.evaluate(() => { pveRun.coins = 57; pveRun.kills = { CUBE: 9, CIRCLE: 10, BIG: 2 }; pveFinish(true); });
  await p.waitForTimeout(1900);
  await p.screenshot({ path: `tools/out/${pre}-results.png` });
  console.log('errors', errs);
  await b.close();
})();
