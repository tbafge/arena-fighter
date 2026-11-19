// Gacha effects: trails while dashing, hit-spark styles, titles (HUD + 2v2 marker), Customize section, bot rules
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 760 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  await require('./withtw')(p);
  const url = 'file://' + require('path').resolve(__dirname, '..', 'index.html');
  await p.goto(url + '?desktop'); await p.waitForTimeout(600);
  await p.evaluate(() => { for (const k of ['trail', 'spark', 'title']) for (const i of [1, 2]) shopOwned.add(`gacha:${k}:${i}`); });
  const out = {};
  const frame = (pre) => p.evaluate(() => renderArenaAndScene(canvas.getContext('2d'), canvas.width, canvas.height));
  // close-up for screenshots: no round banner, camera zoomed on you
  const closeUp = () => p.evaluate(() => { const bn = document.getElementById('centerBanner'); if (bn) bn.style.visibility = 'hidden';
    const me = fighters[0], c = toIso(me.x + 40, me.y, 60); camera.x = c.isoX; camera.y = c.isoY - 35; camera.zoom = 2.1;
    renderArenaAndScene(canvas.getContext('2d'), canvas.width, canvas.height); });
  const setup = async (trail, spark, title, twoV) => p.evaluate(([trail, spark, title, twoV]) => {
    window.requestAnimationFrame = () => 0; COUNTDOWN_SECONDS = 0; window.updateAiBot = () => {};
    Object.assign(fighterConfigs[0], { trailId: trail, sparkId: spark, titleId: title, classId: 'KENSEI' });
    gameMode = 'AI'; opponentSource = 'CUSTOM'; is2v2 = twoV; currentArena = 'SHRINE'; arenaTime.SHRINE = 'NIGHT'; startMatch();
    const me = fighters[0], o = fighters[1];
    Object.assign(me, { x: -160, y: 120 }); Object.assign(o, { x: 40, y: 0 });
    if (twoV) { Object.assign(fighters[2], { x: -400, y: 300 }); Object.assign(fighters[3], { x: 400, y: -300 }); }
    for (let i = 0; i < 20; i++) updateGamePhysics();
    const bn = document.getElementById('centerBanner'); if (bn) bn.style.visibility = 'hidden';
  }, [trail, spark, title, twoV]);
  // trails: dash toward the right
  for (const t of [1, 2]) {
    await setup(t, 0, 0, false);
    await p.evaluate(() => { const me = fighters[0]; me.facing = 0; triggerPlayerAction(0, 'DASH'); for (let i = 0; i < 9; i++) { updateGamePhysics(); renderArenaAndScene(canvas.getContext('2d'), canvas.width, canvas.height); } });
    out['trail' + t] = await p.evaluate(() => ({ pts: (fighters[0].trailPts || []).length, state: fighters[0].state, petals: particles.filter(q => q.kind === 'petal').length, bolts: particles.filter(q => q.kind === 'bolt').length }));
    await closeUp(); await p.screenshot({ path: `tools/out/gacha-trail${t}.png` });
  }
  // sparks: land hits
  for (const s of [1, 2]) {
    await setup(0, s, 0, false);
    await p.evaluate(() => { const me = fighters[0], o = fighters[1]; Object.assign(me, { x: -40, y: 0 }); Object.assign(o, { x: 40, y: 0 }); me.facing = 0;
      let t = 0; while (t < 120 && !particles.some(q => q.kind)) { mouse.worldX = o.x; mouse.worldY = o.y; if (t % 9 === 0) triggerPlayerAction(0, 'ATTACK'); updateGamePhysics(); t++; }
      for (let i = 0; i < 3; i++) updateGamePhysics(); });
    await closeUp();
    out['spark' + s] = await p.evaluate(() => ({ kinds: [...new Set(particles.map(q => q.kind || 'dot'))], n: particles.length, oppHp: fighters[1].hp }));
    await p.screenshot({ path: `tools/out/gacha-spark${s}.png` });
  }
  // titles: HUD + 2v2 marker
  for (const t of [1, 2]) {
    await setup(0, 0, t, true);
    await closeUp();
    out['title' + t] = await p.evaluate(() => ({ hud: document.getElementById('hudP1Title').textContent, shown: !document.getElementById('hudP1Title').classList.contains('hidden') }));
    await p.screenshot({ path: `tools/out/gacha-title${t}.png` });
  }
  // Customize section + bots never get gacha items
  out.forge = await p.evaluate(() => {
    openForge(0, 'TITLE'); selectForgeSection('FX');
    const you = document.querySelectorAll('#gachaFxSection .fg-tile').length;
    selectForgeTab(1); fighterConfigs[1].trailId = 2; gachaSanitize();
    const botTrail = fighterConfigs[1].trailId, botTiles = document.querySelectorAll('#gachaFxSection .fg-tile').length;
    selectForgeTab(0);
    return { youTiles: you, botTrail, botTiles };
  });
  await p.waitForTimeout(300);
  await p.screenshot({ path: 'tools/out/gacha-forge.png' });
  // without ?gacha: locked, can't equip, saved equips are dropped
  await p.goto(url + '?desktop'); await p.waitForTimeout(600);
  await p.evaluate(() => { localStorage.removeItem('afge_owned'); shopOwned.clear(); });
  out.locked = await p.evaluate(() => { openForge(0, 'TITLE'); gachaPick('trail', 1); return { trail: fighterConfigs[0].trailId, locks: document.querySelectorAll('#gachaFxSection .gacha-locked').length }; });
  console.log(JSON.stringify(out, null, 1));
  const ok = out.trail1.pts > 3 && out.trail1.petals > 0 && out.trail2.pts > 3 && out.trail2.bolts > 0 && out.spark1.kinds.includes('star') && out.spark2.kinds.includes('shard')
    && out.title1.hud === 'Cube Slayer' && out.title1.shown && out.title2.hud === 'Heavenly Prodigy' && out.forge.youTiles === 9 && out.forge.botTrail === 0 && out.forge.botTiles === 0
    && out.locked.trail === 0 && out.locked.locks === 6;
  console.log(ok ? 'PASS' : 'FAIL', 'errors', errs.slice(0, 4));
  await b.close();
})();
