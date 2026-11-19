// Ultimate value: for each class, 8s windows of the bot fighting a passive (non-acting) opponent, with vs without
// firing the ultimate at the start. Reports extra damage, healing, hits taken prevented isn't measured (opponent passive).
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html') + '?desktop'); await p.waitForTimeout(600);
  const res = await p.evaluate(() => {
    window.requestAnimationFrame = () => 0; COUNTDOWN_SECONDS = 0; aiDifficulty = 'MASTER';
    const out = {};
    for (const c of CLASSES) {
      const run = (useUlt, seed) => {
        fighterConfigs[0].classId = c.id; fighterConfigs[1].classId = 'KENSEI';
        gameMode = 'AI'; opponentSource = 'CUSTOM'; is2v2 = false; currentArena = 'SHRINE'; startMatch();
        const me = fighters[0], o = fighters[1];
        Object.assign(me, { x: -60 - seed * 15, y: 40 }); Object.assign(o, { x: 80, y: -40 });
        me.hp = me.maxHp * 0.5; o.hp = o.maxHp = 99999; o.displayDamageHp = o.hp;
        me.spirit = useUlt ? 100 : 0; me.ultPassiveTick = -99999;
        const hp0 = me.hp; let fired = false, t = 0;
        while (t < 480) {
          const tgt = oppOf(me); mouse.worldX = tgt.x; mouse.worldY = tgt.y;
          if (useUlt && !fired && ['IDLE', 'MOVE'].includes(me.state)) { me.facing = Math.atan2(o.y - me.y, o.x - me.x); triggerPlayerAction(0, 'ULTIMATE'); fired = true; }
          else updateAiBot(me, tgt);
          if (!useUlt) me.spirit = 0;
          updateGamePhysics(); t++;
        }
        return { dmg: 99999 - o.hp, heal: me.hp - hp0 + 0, shield: me.shieldHp || 0 };
      };
      let d1 = 0, d0 = 0, h1 = 0, h0 = 0; const N = 6;
      for (let s = 0; s < N; s++) { const a = run(true, s), z = run(false, s); d1 += a.dmg; d0 += z.dmg; h1 += a.heal; h0 += z.heal; }
      out[c.id] = { ultDmg: Math.round(d1 / N), baseDmg: Math.round(d0 / N), extraDmg: Math.round((d1 - d0) / N), extraHeal: Math.round((h1 - h0) / N) };
    }
    return out;
  });
  Object.entries(res).sort((a, b) => (b[1].extraDmg + b[1].extraHeal) - (a[1].extraDmg + a[1].extraHeal))
    .forEach(([k, v]) => console.log(k.padEnd(8), 'with ult', String(v.ultDmg).padStart(5), '| without', String(v.baseDmg).padStart(5), '| extra dmg', String(v.extraDmg).padStart(5), '| extra heal', String(v.extraHeal).padStart(5)));
  console.log('errors', errs.slice(0, 3)); await b.close();
})();
