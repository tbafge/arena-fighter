// usage: node arena-shots.js <prefix> <ARENA> [TIME]
const { chromium } = require('playwright');
const SP = require('path').join(__dirname, 'out') + '/';
const [,, prefix, arena, time] = process.argv;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 820 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  await p.goto('file:///home/user/arena-fighter/index.html');
  await p.addStyleTag({ content: '#forgeOverlay,#combatHud{display:none!important}' });
  await p.evaluate(([a, t]) => { setArena(a); if (t && typeof setTimeOfDay === 'function') setTimeOfDay(t); }, [arena, time]);
  await p.waitForTimeout(500);
  await p.screenshot({ path: SP + prefix + '-forge.png' });
  await p.evaluate(() => { setGameMode('TRAINING'); startMatch(); });
  await p.waitForTimeout(400);
  await p.evaluate(() => { window.requestAnimationFrame = () => 0; for (let i = 0; i < 200; i++) updateGamePhysics(); });
  const draw = () => p.evaluate(() => renderArenaAndScene(canvas.getContext('2d'), canvas.width, canvas.height));
  await draw(); await p.screenshot({ path: SP + prefix + '-match.png' });
  await p.evaluate(() => { Object.defineProperty(camera, 'zoom', { get: () => 0.5, set() {} }); Object.defineProperty(camera, 'x', { get: () => 0, set() {} }); Object.defineProperty(camera, 'y', { get: () => 0, set() {} }); });
  await draw(); await p.screenshot({ path: SP + prefix + '-overview.png' });
  console.log(prefix, 'errors', JSON.stringify(errs));
  await b.close();
})();
