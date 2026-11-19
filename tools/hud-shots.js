// Screenshots of the reworked battle HUD: 1v1 mid-combo, 2v2, Training, phone width
const { chromium } = require('playwright');
const withTw = require('./withtw.js');
(async () => {
  const b = await chromium.launch();
  const shoot = async (vp, name, setup) => {
    const p = await b.newPage({ viewport: vp });
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await withTw(p);
    await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(500);
    await p.evaluate(setup);
    await p.waitForTimeout(350);
    await p.screenshot({ path: `tools/out/hud-${name}.png` });
    console.log(name, 'errors', errs);
    await p.close();
  };
  const fight = () => {
    window.requestAnimationFrame = () => 0;
    for (let i = 0; i < 200; i++) updateGamePhysics();
    fighters[0].hp = 1340; fighters[0].displayDamageHp = 1500; fighters[1].hp = 820; fighters[1].displayDamageHp = 1000; fighters[1].shieldHp = 200;
    fighters[0].spirit = 100; fighters[1].spirit = 42; fighters[0].specialCooldown = 230; fighters[0].roundsWon = 1;
    fighters[0].comboCounter = 7; fighters[0].comboDamage = 386;
    updateCombatHud(); renderArenaAndScene(canvas.getContext('2d'), canvas.width, canvas.height);
  };
  await shoot({ width: 1280, height: 760 }, '1v1', `(${(() => { gameMode = 'AI'; startMatch(); }).toString()})(); (${fight.toString()})();`.length ? new Function(`gameMode='AI'; startBattle ? null : null; startMatch(); (${fight})();`) : null);
  await shoot({ width: 1280, height: 760 }, '2v2', new Function(`setBattleMode('2v2'); startBattle(); (${fight})();`));
  await shoot({ width: 1280, height: 760 }, 'training', new Function(`openSetup('TRAINING','CUSTOM',false); startMatch(); (${fight})();`));
  await shoot({ width: 390, height: 760 }, 'phone', new Function(`gameMode='AI'; startMatch(); (${fight})();`));
  await b.close();
})();
