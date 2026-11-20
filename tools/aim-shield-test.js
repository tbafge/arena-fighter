// Sword ult (R) + Stun Orb (Q) auto-aim at the NEAREST enemy; no healing while shielded.  Usage: node tools/aim-shield-test.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').join(__dirname, '../index.html') + '?desktop'); await p.waitForTimeout(500);
  const out = await p.evaluate(() => { try {
    const o = {};
    const setup = cls => {
      fighterConfigs[0].classId = cls; startRandom2v2(); countdownFrames = 0; gameState = 'PLAYING';
      const me = fighters[0];
      me.x = 0; me.y = 0; me.z = 0; me.state = 'IDLE'; me.ultActive = false; me.stateTimer = 0; me.iframeTimer = 0; hitStopFrames = 0; me.hitStopTimer = 0; me.facing = Math.PI; // facing AWAY from both enemies
      const [far, near] = enemiesOf(me);
      far.x = 300; far.y = 0; near.x = 0; near.y = 140; // near is straight "down", far is to the right
      for (const e of [far, near]) { e.z = 0; e.vx = e.vy = 0; e.state = 'IDLE'; e.stunTimer = 600; } // frozen (no AI)
      me.target = far; // current target = the FAR one
      simInputs[0].ax = -400; simInputs[0].ay = 0; // mouse on the other side
      return { me, far, near };
    };
    // Orb Q
    let { me, far, near } = setup('ONMYO');
    me.specialCooldown = 0; triggerPlayerAction(0, 'SPECIAL');
    o.orbTarget = me.orbTarget === near;
    let orb = null;
    for (let k = 0; k < 45 && !orb; k++) { updateGamePhysics(); orb = projectiles.find(pr => pr.homing && pr.ownerSlot === 0); }
    o.orbProjTarget = !!orb && orb.target === near; o.dbgO = [!!orb, orb && orb.target && orb.target.slot, near.slot, far.slot, near.state];
    // Kensei R
    ({ me, far, near } = setup('KENSEI'));
    me.spirit = 100; triggerPlayerAction(0, 'ULTIMATE');
    o.kenseiAim = Math.abs(me.ultDashAng - Math.atan2(near.y - me.y, near.x - me.x)) < 1e-6;
    // nearest enemy out of dash reach -> aims at the mouse instead
    ({ me, far, near } = setup('KENSEI'));
    near.x = 0; near.y = 1500; far.x = 1700; far.y = 0; simInputs[0].ax = -400; simInputs[0].ay = 0;
    me.spirit = 100; triggerPlayerAction(0, 'ULTIMATE');
    o.kenseiOutOfRange = Math.abs(me.ultDashAng - Math.PI) < 1e-6; o.dbgK = [me.ultDashAng, me.state, simInputs[0].ax, isHuman(me), me.x, me.y];
    // shield blocks heals
    ({ me } = setup('KENSEI'));
    me.hp = 1000; me.shieldHp = 200; me.maxShieldHp = 200;
    healFighter(me, 300); o.healBlocked = me.hp === 1000;
    me.shieldHp = 0; healFighter(me, 300); o.healAfter = me.hp === 1300;
    return o; } catch (e) { return { err: e.message, stack: e.stack.split('\n').slice(0, 3).join(' | ') }; }
  });
  console.log(JSON.stringify(out));
  const ok = out.orbTarget && out.orbProjTarget && out.kenseiAim && out.kenseiOutOfRange && out.healBlocked && out.healAfter && !errs.length;
  console.log(ok ? 'PASS' : 'FAIL', errs.slice(0, 3));
  await b.close(); process.exit(ok ? 0 : 1);
})();
