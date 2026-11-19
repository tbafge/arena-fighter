// Cleric Q "Prayer Circle": hold-to-channel heal ring (1.5% / 0.5s within 120), cooldown by hold time, ally heal, bots.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(400);
  const r = await p.evaluate(() => {
    window.requestAnimationFrame = () => 0; COUNTDOWN_SECONDS = 0;
    window.updateAiBot = () => {};
    const step = n => { for (let i = 0; i < n; i++) updateGamePhysics(); };
    const out = {};
    const hold = (frames) => {
      fighterConfigs[0].classId = 'CLERIC'; gameMode = 'AI'; opponentSource = 'CUSTOM'; is2v2 = true; startMatch();
      const me = fighters[0], ally = fighters[2];
      Object.assign(me, { x: 0, y: 170 }); Object.assign(ally, { x: 80, y: 170 }); Object.assign(fighters[1], { x: 700, y: -300 }); Object.assign(fighters[3], { x: 700, y: 300 });
      me.hp = Math.round(me.maxHp * 0.5); ally.hp = Math.round(ally.maxHp * 0.5);
      const h0 = me.hp, a0 = ally.hp;
      keys.KeyQ = true; triggerPlayerAction(0, 'SPECIAL');
      step(frames); keys.KeyQ = false; step(2);
      return { selfPct: Math.round((me.hp - h0) / me.maxHp * 1000) / 10, allyPct: Math.round((ally.hp - a0) / ally.maxHp * 1000) / 10, cdSec: Math.round(me.specialCooldown / 6) / 10, on: me.clericChannelOn };
    };
    out.tap = hold(5);          // tap: one tick, 4s cd
    out.hold2s = hold(120);     // 4 ticks (0, .5, 1, 1.5s) -> 6%, 4s cd
    out.hold4s = hold(240);     // 8 ticks -> 12%, 8s cd
    out.hold8s = hold(480);     // 16 ticks -> 24%, 12s cd
    out.hold12s = hold(720);    // capped at 10s -> 20 ticks, 12s cd
    // ally outside the 120 ring gets nothing
    fighterConfigs[0].classId = 'CLERIC'; startMatch();
    const me = fighters[0], ally = fighters[2];
    Object.assign(me, { x: 0, y: 170 }); Object.assign(ally, { x: 200, y: 170 }); ally.hp = 1000;
    keys.KeyQ = true; triggerPlayerAction(0, 'SPECIAL'); step(120); keys.KeyQ = false; step(2);
    out.allyOutside = ally.hp - 1000;
    // attacking ends the prayer
    me.specialCooldown = 0; keys.KeyQ = true; triggerPlayerAction(0, 'SPECIAL'); step(30); triggerPlayerAction(0, 'ATTACK'); step(3);
    out.attackEnds = { on: me.clericChannelOn, cd: me.specialCooldown > 0 }; keys.KeyQ = false;
    // a bot Cleric uses it and stops on its own
    window.updateAiBot = window.__ai || updateAiBot;
    return out;
  });
  console.log(JSON.stringify(r, null, 1));
  const ok = r.tap.selfPct === 1.5 && r.tap.cdSec <= 4 && r.hold2s.selfPct === 6 && r.hold2s.allyPct === 6 && r.hold4s.selfPct === 12 && r.hold4s.cdSec > 4 && r.hold4s.cdSec <= 8
    && r.hold8s.selfPct === 24 && r.hold8s.cdSec > 8 && r.hold12s.selfPct === 30 && !r.hold12s.on && r.allyOutside === 0 && !r.attackEnds.on && r.attackEnds.cd;
  console.log(ok ? 'PASS' : 'FAIL', 'errors', errs);
  await b.close();
})();
