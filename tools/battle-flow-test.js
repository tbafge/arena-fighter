// New menu: Title (Training / Battle / Customize) -> Battle (1v1/2v2, "?" random bots or custom, random or picked arena).
// usage: node tools/battle-flow-test.js [shotPrefix]
const { chromium } = require('playwright');
const withTw = require('./withtw.js');
const shots = process.argv[2];
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1366, height: 820 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await withTw(p);
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(800);
  const log = (k, v) => console.log(k.padEnd(28), typeof v === 'string' ? v : JSON.stringify(v));
  const titleBtns = await p.$$eval('#titleScreen .menu-btn-title', els => els.map(e => e.textContent.trim()));
  log('title buttons', titleBtns);
  if (shots) await p.screenshot({ path: shots + '-title.png' });
  const state = () => p.evaluate(() => ({
    screen: uiScreen, is2v2, arenaRandom, oppSrc: opponentSource,
    cards: [1, 2, 3].map(i => document.getElementById('setupName-' + i).textContent),
    btns: [1, 2, 3].map(i => (document.getElementById('setupBotBtns-' + i) || {}).textContent || ''),
    randomArenaSelected: document.getElementById('arenaCard-RANDOM').classList.contains('selected') }));
  const inMatch = () => p.evaluate(() => ({ state: gameState, n: fighters.length, names: fighters.map(f => f.name), cls: fighters.map(f => f.classObj.id), arena: currentArena + '_' + arenaTime[currentArena] }));
  await p.keyboard.press('Enter'); await p.waitForTimeout(300); // past the "Press any key" splash
  await p.click('#titleScreen .title-battle'); await p.waitForTimeout(400);
  log('battle opened', await state());
  if (shots) { await p.waitForTimeout(600); await p.screenshot({ path: shots + '-battle-1v1.png' }); }
  // 1) all random 1v1 twice: different random bots / arenas
  await p.click('#setupStartBtn'); await p.waitForTimeout(300); const m1 = await inMatch(); log('1v1 random #1', m1);
  await p.evaluate(() => quitMatch()); await p.waitForTimeout(300);
  await p.click('#setupStartBtn'); await p.waitForTimeout(300); const m2 = await inMatch(); log('1v1 random #2', m2);
  await p.evaluate(() => quitMatch()); await p.waitForTimeout(300);
  // 2) customize the opponent -> Forge on the bot -> back -> custom opponent
  await p.click('#setupBotBtns-1 >> text=Customize'); await p.waitForTimeout(300);
  log('customize opened', await p.evaluate(() => ({ screen: uiScreen, tab: currentForgeTab })));
  await p.evaluate(() => forgeDone()); await p.waitForTimeout(300);
  log('back on battle', await state());
  // pick an arena
  await p.click('#arenaCard-FOREST'); await p.click('#arenaTime-FOREST-NIGHT'); await p.waitForTimeout(200);
  await p.click('#setupStartBtn'); await p.waitForTimeout(300); const m3 = await inMatch(); log('1v1 custom, forest night', m3);
  await p.evaluate(() => quitMatch()); await p.waitForTimeout(300);
  // 3) 2v2: ally random (?), rival 1 custom (kept), rival 2 random; arena back to random
  await p.click('#battleMode-2v2'); await p.click('#arenaCard-RANDOM'); await p.waitForTimeout(300);
  log('2v2 setup', await state());
  if (shots) { await p.waitForTimeout(600); await p.screenshot({ path: shots + '-battle-2v2.png' }); }
  await p.click('#setupStartBtn'); await p.waitForTimeout(300); const m4 = await inMatch(); log('2v2 mixed', m4);
  // victory-screen button text for a mixed match
  log('victory btn (mixed)', await p.evaluate(() => (refreshVictoryButtons(), document.getElementById('victorySecondaryBtn').textContent)));
  await p.evaluate(() => quitMatch()); await p.waitForTimeout(300);
  // 4) make rival 1 random again -> fully random 2v2 -> "New Random Match"
  await p.click('#setupBotBtns-1 >> text=Make random'); await p.waitForTimeout(200);
  await p.click('#setupStartBtn'); await p.waitForTimeout(300);
  log('victory btn (all random)', await p.evaluate(() => (refreshVictoryButtons(), document.getElementById('victorySecondaryBtn').textContent)));
  await p.evaluate(() => quitMatch()); await p.waitForTimeout(300);
  // 5) Training unchanged
  await p.evaluate(() => openTitle()); await p.waitForTimeout(200);
  await p.click('#titleScreen .menu-btn:has-text("Training")'); await p.waitForTimeout(300);
  log('training setup', await p.evaluate(() => ({ mode: gameMode, title: document.getElementById('setupTitle').textContent, modeRowShown: document.getElementById('battleModeRow').style.display !== 'none', randomArenaShown: document.getElementById('arenaCard-RANDOM').style.display !== 'none', dummy: document.getElementById('setupName-1').textContent })));
  await p.click('#setupStartBtn'); await p.waitForTimeout(300); log('training match', await inMatch());
  // 6) Customize from title
  await p.evaluate(() => openTitle()); await p.waitForTimeout(200);
  await p.click('#titleScreen .menu-btn:has-text("Customize")'); await p.waitForTimeout(300); log('customize', await p.evaluate(() => ({ screen: uiScreen, tab: currentForgeTab })));
  console.log('errors', errs);
  await b.close();
})();
