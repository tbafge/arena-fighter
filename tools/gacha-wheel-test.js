// Gacha wheel: odds (200k simulated draws), pity at 60, cost / insufficient coins, duplicates refund, saved state, UI shots
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 860 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  await require('./withtw')(p);
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html') + '?desktop'); await p.waitForTimeout(700);
  await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  const out = await p.evaluate(() => {
    localStorage.clear(); shopOwned.clear(); gachaState = gachaFreshState();
    const o = {};
    // raw odds (pity disabled by keeping it at 0)
    const N = 200000, c = { BIG: 0, FX: 0, NONE: 0 }, fx = {};
    const saved = new Set(shopOwned), coins = pveCoins;
    for (let i = 0; i < N; i++) { gachaState.pity = 0; gachaState.pickO = 0; const r = gachaRollOne('outfit'); c[r.tier]++; if (r.tier === 'FX') fx[r.id] = (fx[r.id] || 0) + 1; }
    o.rates = Object.fromEntries(Object.entries(c).map(([k, v]) => [k, +(v / N * 100).toFixed(2)]));
    o.fxSpread = Object.values(fx).map(v => +(v / c.FX * 100).toFixed(1));
    // pity: 59 "nothing" draws, the 60th is an outfit
    shopOwned.clear(); gachaState = gachaFreshState(); pveCoins = 0;
    const rnd = Math.random; Math.random = () => 0.99;
    const seq = []; for (let i = 0; i < 61; i++) seq.push(gachaRollOne('outfit').tier);
    Math.random = rnd;
    o.pity = { first59None: seq.slice(0, 59).every(t => t === 'NONE'), draw60: seq[59], pityAfter: gachaState.pity, draw61: seq[60] };
    // pity prefers the outfit you don't own
    shopOwned.clear(); shopOwned.add('gacha:outfit:MALE:12'); gachaState.pity = 59; gachaState.pickO = 0; const pu = gachaRollOne('outfit'); o.pityUnowned = { tier: pu.tier, pick: pu.pick, picks: gachaState.pickO };
    gachaState.wpity = 59; const pw = gachaRollOne('weapon'); o.pityWeapon = { tier: pw.tier, pick: pw.pick, picks: gachaState.pickW, opity: gachaState.pity };
    // duplicate refund
    shopOwned.add('gacha:trail:1'); pveCoins = 0; Math.random = (() => { const q = [0.05, 0.0]; return () => q.length ? q.shift() : 0; })();
    const d = gachaRollOne('outfit'); Math.random = rnd;
    o.dup = { tier: d.tier, dup: d.dup, coins: pveCoins };
    // cost + insufficient coins + saved state
    shopOwned.clear(); gachaState = gachaFreshState(); pveCoins = 20;
    openGacha();
    const r1 = gachaDraw(1); o.afterOne = { coins: pveCoins + (r1[0].dup ? -5 : 0), n: r1.length };
    gachaWheel.spinning = false; const r10 = gachaDraw(10); o.tenBlocked = r10 === null && pveCoins >= 0;
    o.saved = JSON.parse(localStorage.getItem('afge_gacha'));
    return o;
  });
  // screenshots: give coins, draw x10, wait for the spin
  await p.evaluate(() => { pveCoins = 400; gachaWheel.spinning = false; gachaState.pity = 40; renderGachaPanel();
    window.requestAnimationFrame = (f) => setTimeout(() => f(performance.now()), 16); });
  await p.waitForTimeout(300);
  await p.screenshot({ path: 'tools/out/gacha-wheel-idle.png' });
  await p.evaluate(() => gachaDraw(10));
  await p.waitForTimeout(1200);
  await p.screenshot({ path: 'tools/out/gacha-wheel-spin.png' });
  await p.waitForTimeout(3000);
  await p.screenshot({ path: 'tools/out/gacha-wheel-result.png' });
  out.afterSpin = await p.evaluate(() => ({ spinning: gachaWheel.spinning, rows: document.querySelectorAll('#gachaResults .gacha-res').length }));
  // the picker: a won outfit pick -> choose Starfall Oracle (live preview), claim it
  await p.evaluate(() => { gachaClosePicker(); shopOwned.clear(); gachaState.pickO = 1; renderGachaPanel(); gachaOpenPicker('outfit'); gachaPickSelect('gacha:outfit:FEMALE:13'); });
  await p.waitForTimeout(500);
  await p.screenshot({ path: 'tools/out/gacha-picker-outfit.png' });
  out.picked = await p.evaluate(async () => { await gachaClaim(); return shopOwns('gacha:outfit:FEMALE:13') && gachaState.pickO === 0 && !gachaPicker.open; });
  await p.evaluate(() => { gachaSetKind('weapon'); gachaState.pickW = 1; renderGachaPanel(); });
  await p.waitForTimeout(300);
  await p.screenshot({ path: 'tools/out/gacha-wheel-weapon.png' });
  await p.evaluate(() => { gachaOpenPicker('weapon'); gachaPickSelect('gacha:weapon:TITAN:3'); });
  await p.waitForTimeout(500);
  await p.screenshot({ path: 'tools/out/gacha-picker-weapon.png' });
  console.log(JSON.stringify(out, null, 1));
  const R = out.rates;
  const ok = Math.abs(R.BIG - 0.8) < 0.12 && Math.abs(R.FX - 30) < 0.6 && Math.abs(R.NONE - 69.2) < 0.6 && out.fxSpread.length === 6
    && out.pity.first59None && out.pity.draw60 === 'BIG' && out.pity.draw61 === 'NONE' && out.pityUnowned.pick && out.pityUnowned.picks === 1 && out.pityWeapon.pick && out.pityWeapon.picks === 1 && out.pityWeapon.opity === 0 && out.picked && out.dup.dup && out.dup.coins === 5
    && out.afterOne.n === 1 && out.afterOne.coins === 5 && out.tenBlocked && out.saved && !out.afterSpin.spinning && out.afterSpin.rows === 10;
  console.log(ok ? 'PASS' : 'FAIL', 'errors', errs.slice(0, 4));
  await b.close();
})();
