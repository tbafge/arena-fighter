// EN -> ES -> EN restores every visible text exactly; choice persists across reload; game logic unaffected
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1440, height: 860 } }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const url = 'file://' + require('path').resolve(__dirname, '..', 'index.html') + '?desktop';
  await p.goto(url); await p.waitForTimeout(700); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  const dump = () => p.evaluate(() => { const out = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (n.data.trim()) out.push(n.data); return out.join('|'); });
  await p.evaluate(() => { localStorage.removeItem('afge_lang'); openForge(0, 'TITLE'); });
  const en1 = await dump();
  await p.evaluate(() => setGameLang('es')); await p.waitForTimeout(50);
  const es = await dump();
  await p.evaluate(() => { selectForgeSection('LOOK'); updateFighterConfig('outfitId', 1); selectForgeSection('BUILD'); }); await p.waitForTimeout(50);
  await p.evaluate(() => setGameLang('en')); await p.waitForTimeout(50);
  const en2 = await dump();
  await p.evaluate(() => renderForgeUI()); await p.waitForTimeout(50);
  const en2fresh = await dump(); // what the game writes now in English
  await p.evaluate(() => setGameLang('es'));
  await p.reload(); await p.waitForTimeout(700);
  const persisted = await p.evaluate(() => ({ lang: gameLang, btn: document.querySelector('.lang-btn').textContent, battle: document.querySelector('.title-battle .menu-btn-title').textContent }));
  const play = await p.evaluate(() => { window.requestAnimationFrame = () => 0; COUNTDOWN_SECONDS = 0; gameMode = 'AI'; startMatch(); for (let i = 0; i < 300; i++) updateGamePhysics(); return gameState; });
  await p.evaluate(() => setGameLang('en'));
  console.log(JSON.stringify({ changed: en1 !== es, restored: en2 === en2fresh, diff: (() => { const a = en2.split('|'), b = en2fresh.split('|'); return a.filter((x, i) => x !== b[i]).slice(0, 5); })(), persisted, play }));
  console.log(en1 !== es && en2 === en2fresh && persisted.lang === 'es' && persisted.battle === 'Batalla' && play === 'PLAYING' ? 'PASS' : 'FAIL', 'errors', errs);
  await b.close();
})();
