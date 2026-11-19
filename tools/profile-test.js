// Fighter designs survive a reload; a corrupted / hostile save cannot break the game
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext(); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const url = 'file://' + require('path').resolve(__dirname, '..', 'index.html') + '?desktop';
  await p.goto(url); await p.waitForTimeout(500);
  await p.evaluate(() => {
    localStorage.removeItem('afge_fighters');
    openForge(0, 'TITLE');
    updateFighterConfig('classId', 'REAPER'); updateFighterConfig('name', 'TEST HERO', true); updateFighterConfig('hairColor', '#ff00aa', true);
    selectForgeTab(1); updateFighterConfig('classId', 'FAN');
    saveProfile(true);
  });
  await p.reload(); await p.waitForTimeout(500);
  const after = await p.evaluate(() => ({ c0: fighterConfigs[0].classId, n0: fighterConfigs[0].name, h0: fighterConfigs[0].hairColor, pool0: fighterPool[0].classObj.id, c1: fighterConfigs[1].classId }));
  // hostile save: bad class, huge outfit id, script in colour, wrong types
  await p.evaluate(() => localStorage.setItem('afge_fighters', JSON.stringify({ v: 1, fighters: [{ classId: 'NOPE', outfitId: 999, hairColor: 'red;}<script>', name: 42, perkId: 'GALE', weaponSkin: -3 }, 'junk', null] })));
  await p.reload(); await p.waitForTimeout(500);
  const hostile = await p.evaluate(() => ({ c0: fighterConfigs[0].classId, o0: fighterConfigs[0].outfitId, h0: fighterConfigs[0].hairColor, n0: fighterConfigs[0].name, p0: fighterConfigs[0].perkId, w0: fighterConfigs[0].weaponSkin }));
  await p.evaluate(() => localStorage.setItem('afge_fighters', '{not json'));
  await p.reload(); await p.waitForTimeout(500);
  const broken = await p.evaluate(() => fighterConfigs[0].classId);
  // still playable
  const play = await p.evaluate(() => { window.requestAnimationFrame = () => 0; COUNTDOWN_SECONDS = 0; gameMode = 'AI'; startMatch(); for (let i = 0; i < 120; i++) updateGamePhysics(); return gameState; });
  console.log(JSON.stringify({ after, hostile, broken, play }));
  const ok = after.c0 === 'REAPER' && after.n0 === 'TEST HERO' && after.h0 === '#ff00aa' && after.pool0 === 'REAPER' && after.c1 === 'FAN'
    && hostile.c0 === 'KENSEI' && hostile.o0 === 0 && hostile.h0 !== 'red;}<script>' && hostile.n0 === 'LONG CHEN' && hostile.p0 === 'GALE' && hostile.w0 === 0
    && broken === 'KENSEI' && play === 'PLAYING';
  console.log(ok ? 'PASS' : 'FAIL', 'errors', errs);
  await b.close();
})();
