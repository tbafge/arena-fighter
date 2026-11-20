// Shapes Land ENDLESS: locked until every stage is cleared, one wave per round, continue / cash out prompt,
// slowly harder, rare Golden Triangle (+100). Local save (file://).  Usage: node tools/shapes-endless-test.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await require('./withtw')(p);
  await p.goto('file://' + path.join(__dirname, '../index.html') + '?desktop'); await p.waitForTimeout(600);
  const out = {};
  out.lockedAtStart = await p.evaluate(() => { localStorage.clear(); pveCleared = { 0: true, 1: true }; pveCoins = 0; openPve(); return !pveEndlessUnlocked() && document.querySelector('.pve-endless').disabled; });
  await p.evaluate(() => { pveCleared = { 0: true, 1: true, 2: true, 3: true, 4: true }; renderPveStages(); });
  await p.screenshot({ path: 'tools/out/endless-stages.png' });
  out.waves = await p.evaluate(() => [1, 2, 4, 8, 12, 20, 40].map(r => { const w = pveEndlessWave(r); return `r${r}:${w.waves[0].join('/')} hp${w.hpMul.toFixed(2)} dmg${w.dmgMul.toFixed(2)}`; }));
  await p.evaluate(() => startPveStage(PVE_ENDLESS_INDEX));
  await p.waitForFunction(() => gameState === 'PLAYING', null, { timeout: 15000 });
  const killAll = () => p.evaluate(() => { for (const s of fighters) if (s.isShape && s.hp > 0) { s.hp = 0; s.state = 'KO'; pveOnShapeKO(s); } });
  out.round1 = await p.evaluate(() => ({ shapes: fighters.filter(f => f.isShape).length, endless: pveIsEndless(), hud: document.getElementById('hudRoundText').textContent }));
  await killAll();
  await p.waitForFunction(() => pveRun && pveRun.awaitChoice, null, { timeout: 10000 });
  out.prompt = await p.evaluate(() => ({ shown: !document.getElementById('pveEndlessPrompt').classList.contains('hidden'), text: document.getElementById('pveEndlessPrompt').textContent.replace(/\s+/g, ' ').trim(), coins: pveRun.coins }));
  await p.screenshot({ path: 'tools/out/endless-prompt.png' });
  // next round with a guaranteed Golden Triangle
  await p.evaluate(() => { PVE_ENDLESS.triangleChance = 1; pveEndlessContinue(); });
  await p.waitForTimeout(2200);
  out.round2 = await p.evaluate(() => ({ round: pveRun.round, shapes: fighters.filter(f => f.isShape).length, triangle: fighters.some(f => f.shapeKind === 'TRIANGLE'), hud: document.getElementById('hudRoundText').textContent }));
  await p.evaluate(() => { const t = fighters.find(f => f.shapeKind === 'TRIANGLE'); const me = fighterPool[0]; if (t) { t.x = me.x + 150; t.y = me.y - 40; t.facing = Math.atan2(me.y - t.y, me.x - t.x); } });
  await p.waitForTimeout(500);
  await p.screenshot({ path: 'tools/out/endless-triangle.png' });
  const c0 = await p.evaluate(() => pveRun.coins);
  await killAll();
  await p.waitForFunction(() => pveRun && pveRun.awaitChoice, null, { timeout: 10000 });
  out.triangleCoins = await p.evaluate(c0 => ({ gained: pveRun.coins - c0, kills: pveRun.kills.TRIANGLE }), c0);
  // cash out
  await p.evaluate(() => pveEndlessStop());
  await p.waitForTimeout(2200);
  out.result = await p.evaluate(() => ({ total: pveRun.result.total, wallet: pveCoins, run: pveRun.coins, title: document.getElementById('pveResultsTitle').textContent,
    sub: document.getElementById('pveResultsSub').textContent, next: document.getElementById('pveNextBtn').style.display, saved: localStorage.getItem('afge_coins') }));
  await p.screenshot({ path: 'tools/out/endless-results.png' });
  // dying keeps the coins
  await p.evaluate(() => { PVE_ENDLESS.triangleChance = 0.02; pveRetry(); });
  await p.waitForFunction(() => gameState === 'PLAYING', null, { timeout: 15000 });
  const w0 = await p.evaluate(() => pveCoins);
  await p.evaluate(() => { const s = fighters.find(f => f.isShape); s.hp = 0; s.state = 'KO'; pveOnShapeKO(s); const me = fighterPool[0]; me.hp = 1; applyDamage ? null : null; });
  await p.evaluate(() => { const me = fighterPool[0]; me.hp = 0; me.state = 'KO'; handleRoundEnd(1); });
  await p.waitForFunction(() => pveRun && pveRun.done, null, { timeout: 10000 }).catch(() => {});
  await p.waitForTimeout(500);
  out.death = await p.evaluate(w0 => ({ done: pveRun && pveRun.done, gained: pveCoins - w0, clear: pveRun && pveRun.result && pveRun.result.clear, prompt: !document.getElementById('pveEndlessPrompt') || document.getElementById('pveEndlessPrompt').classList.contains('hidden') }), w0);
  console.log(JSON.stringify(out, null, 1));
  const ok = out.lockedAtStart && out.round1.shapes === 3 && out.round1.endless && out.prompt.shown && out.round2.round === 2 && out.round2.triangle
    && out.triangleCoins.gained >= 100 && out.triangleCoins.kills === 1 && out.result.total === out.result.run && out.result.wallet === out.result.run && out.result.next === 'none'
    && /CASHED OUT/.test(out.result.title) && out.death.done && out.death.gained > 0 && out.death.clear === false && !errs.length;
  console.log(ok ? 'PASS' : 'FAIL', 'errors', errs.slice(0, 4));
  await b.close(); process.exit(ok ? 0 : 1);
})();
