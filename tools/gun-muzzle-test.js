// Gunner: shots, flashes and charge effects should start at the drawn pistol muzzle. usage: node tools/gun-muzzle-test.js <prefix>
const { chromium } = require('playwright');
const withTw = require('./withtw.js');
const prefix = process.argv[2] || 'tools/out/muzzle';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 760 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await withTw(p);
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(600);
  const shots = [];
  for (const [label, aim, action, gender] of [['basic-right', 0.0, 'ATTACK', 'MALE'], ['basic-left', Math.PI, 'ATTACK', 'FEMALE'], ['basic-down', Math.PI / 2, 'ATTACK', 'MALE'], ['launch', 0.0, 'HEAVY', 'FEMALE'], ['repulse', -Math.PI / 2, 'SPECIAL', 'MALE'], ['ultimate', 0.3, 'ULTIMATE', 'MALE']]) {
    const info = await p.evaluate(([aim, action, gender]) => {
      window.requestAnimationFrame = () => 0;
      COUNTDOWN_SECONDS = 0; gameMode = 'AI';
      fighterConfigs[0] = Object.assign({}, fighterConfigs[0], { classId: 'GUNNER', gender, weaponSkin: 0 });
      startMatch();
      const f = fighters[0], e = fighters[1];
      f.x = 0; f.y = 0; e.x = Math.cos(aim) * 330; e.y = Math.sin(aim) * 330;
      f.facing = aim; f.spirit = 100;
      mouse.worldX = f.x + Math.cos(aim) * 300; mouse.worldY = f.y + Math.sin(aim) * 300;
      e.aiCooldown = 9999; e.state = 'IDLE';
      if (action === 'HEAVY') { triggerPlayerAction(0, 'ATTACK'); }
      triggerPlayerAction(0, action === 'HEAVY' ? 'ATTACK' : action);
      const ctx = canvas.getContext('2d');
      let n = 0, got = null;
      const want = action === 'SPECIAL' ? 'repulse' : action === 'ULTIMATE' ? 'ultshell' : 'tracer';
      for (let i = 0; i < 200 && !got; i++) {
        if (action === 'HEAVY' && f.state === 'ATTACK1' && f.stateTimer > 6) triggerPlayerAction(0, 'HEAVY');
        e.state = 'IDLE'; e.aiCooldown = 9999;
        updateGamePhysics();
        ultCutIn = null; document.getElementById('centerBanner').style.display = 'none';
        renderArenaAndScene(ctx, canvas.width, canvas.height);
        const pr = projectiles.find(q => q.kind === want);
        if (pr && (action !== 'HEAVY' || pr.launcher)) got = { state: f.state, muzzle: f.muzzleOff, vis: pr.visIso, p: [pr.x, pr.y, pr.z].map(Math.round), o: [pr.ox, pr.oy, pr.oz].map(Math.round), life: pr.life, max: pr.maxLife, fx: [f.x, f.y], e: [Math.round(e.x), Math.round(e.y)] };
        n = i;
      }
      // one more frame so the shot is visible leaving the gun
      return { frames: n, got };
    }, [aim, action, gender]);
    await p.screenshot({ path: `${prefix}-${label}.png`, clip: { x: 340, y: 180, width: 600, height: 400 } });
    console.log(label, JSON.stringify(info));
  }
  console.log('errors', errs);
  await b.close();
})();
