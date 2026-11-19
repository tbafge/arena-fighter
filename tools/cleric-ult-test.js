// Cleric ultimate: knockback wave, 8s sanctuary healing 7.5%/s, repel wave deals 20 (self + allies inside), revive a KO'd ally in range.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html'));
  const r = await p.evaluate(() => {
    window.requestAnimationFrame = () => 0; COUNTDOWN_SECONDS = 0;
    window.updateAiBot = () => {};   // bots stand still
    const step = n => { for (let i = 0; i < n; i++) updateGamePhysics(); };
    const out = {};
    // 2v2: you = Cleric, ally KO'd nearby, one enemy close (knockback), one far
    fighterConfigs[0].classId = 'CLERIC'; gameMode = 'AI'; opponentSource = 'CUSTOM'; is2v2 = true; startMatch();
    const me = fighters[0], ally = fighters[2], e1 = fighters[1], e2 = fighters[3];
    fighters.forEach(f => { f.aiCooldown = 1e9; });
    Object.assign(me, { x: 0, y: 170 }); Object.assign(ally, { x: 120, y: 170 }); Object.assign(e1, { x: -120, y: 170 }); Object.assign(e2, { x: 700, y: -300 });
    ally.hp = 0; ally.state = 'KO'; ally.stateTimer = 100; ally.spirit = 80;
    me.hp = Math.round(me.maxHp * 0.3); me.spirit = 100;
    const e1x = e1.x, hpStart = me.hp, e1hp = e1.hp;
    triggerPlayerAction(0, 'ULTIMATE');
    const freeze = () => fighters.forEach(f => { if (f !== me) { f.aiCooldown = 1e9; if (f.state !== 'KO' && f !== ally) f.state = f.state; } });
    step(75); freeze();
    out.revived = { state: ally.state, hpPct: Math.round(ally.hp / ally.maxHp * 100), spirit: Math.round(ally.spirit * 10) / 10 };
    out.enemyPushed = Math.round(Math.abs(e1.x - e1x)); out.repelDmg = e1hp - e1.hp;
    const z = healingFields.find(h => h.ult);
    out.zone = z ? { radius: z.radius, life: z.life } : null;
    // stand inside for 4 more seconds
    const hpA = me.hp, allyA = ally.hp;
    for (let i = 0; i < 300; i++) { me.x = 0; me.y = 170; ally.x = 120; ally.y = 170; e1.x = -600; e2.x = 700; step(1); }
    out.selfGainPct = Math.round((me.hp - hpA) / me.maxHp * 1000) / 10;
    out.allyGainPct = Math.round((ally.hp - allyA) / ally.maxHp * 1000) / 10;
    // the zone follows the caster: move the Cleric far away -> still healing, the ally left behind is not
    me.hp = Math.round(me.maxHp * 0.3); ally.hp = Math.round(ally.maxHp * 0.3);
    const hpM = me.hp, hpAl = ally.hp;
    for (let i = 0; i < 70; i++) { me.x = 600; me.y = -200; ally.x = -500; ally.y = 300; step(1); }
    const zz = healingFields.find(h => h.ult);
    out.follows = { zoneAt: zz ? [Math.round(zz.x), Math.round(zz.y)] : null, casterHealed: me.hp > hpM, allyLeftBehindHealed: ally.hp > hpAl };
    out.outsideGain = ally.hp - hpAl;
    step(400); out.zoneGoneAfter8s = !healingFields.some(h => h.ult);
    // second ult this round: the same ally can't be revived again
    ally.hp = 0; ally.state = 'KO'; ally.stateTimer = 100; Object.assign(ally, { x: 120, y: 170 }); Object.assign(me, { x: 0, y: 170, state: 'IDLE', stateTimer: 0 });
    me.spirit = 100; triggerPlayerAction(0, 'ULTIMATE'); step(75);
    out.secondRevive = ally.state !== 'KO'; out.secondCast = healingFields.some(h => h.ult);
    // next round: allowed again
    resetRoundState(); out.resetFlag = ally.clericRevived;
    return out;
  });
  console.log(JSON.stringify(r));
  const ok = r.revived.state !== 'KO' && r.revived.spirit < 1 && r.secondCast && !r.secondRevive && r.resetFlag === false && r.revived.hpPct >= 9 && r.revived.hpPct <= 12 && r.enemyPushed > 40 && r.zone && r.zone.radius === 300
    && Math.abs(r.selfGainPct / 7.5 - Math.round(r.selfGainPct / 7.5)) < 0.02 && r.selfGainPct >= 30 && r.allyGainPct >= 30 && r.repelDmg === 20 && r.outsideGain === 0 && r.follows.casterHealed && !r.follows.allyLeftBehindHealed && r.follows.zoneAt && r.follows.zoneAt[0] === 600 && r.zoneGoneAfter8s;
  console.log(ok ? 'PASS' : 'FAIL', 'errors', errs);
  await b.close();
})();
