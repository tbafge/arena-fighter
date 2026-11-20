// Titan's Rebirth: +35% at once, +25% over 10 s (2.5%/s), 100% HP shield for 4 s.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html'));
  const r = await p.evaluate(() => {
    window.requestAnimationFrame = () => 0; COUNTDOWN_SECONDS = 0; window.updateAiBot = () => {};
    const step = n => { for (let i = 0; i < n; i++) updateGamePhysics(); };
    fighterConfigs[0].classId = 'TITAN'; gameMode = 'AI'; opponentSource = 'CUSTOM'; is2v2 = false; startMatch();
    const f = fighters[0]; Object.assign(f, { x: -300 }); Object.assign(fighters[1], { x: 400 });
    f.hp = Math.round(f.maxHp * 0.1); f.spirit = 100;
    const pct = () => Math.round(f.hp / f.maxHp * 1000) / 10;
    triggerPlayerAction(0, 'ULTIMATE');
    let k = 0; while (!(f.shieldHp > 0) && k++ < 80) step(1);
    const out = { afterBurst: pct(), shield: f.shieldHp, shieldTimer: f.shieldTimer };
    step(245); out.shieldAt4s = f.shieldHp;
    step(600); out.after12s = pct();
    step(300); out.after17s = pct();
    return out;
  });
  console.log(JSON.stringify(r));
  const ok = Math.abs(r.afterBurst - 45) < 0.6 && r.shieldTimer === 240 && r.shieldAt4s === 0 && Math.abs(r.after12s - 62.5) <= 0.6 /* regen ticks during the 4s shield are lost (no healing while shielded) */ && r.after17s === r.after12s;
  console.log(ok ? 'PASS' : 'FAIL', 'errors', errs);
  await b.close();
})();
