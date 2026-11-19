// Battle (Multiplayer) placeholder: room code, seats wait for players, 2v2 bots fill seats, start rules, Battle (AI) unchanged
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 860 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  await require('./withtw')(p);
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html') + '?desktop'); await p.waitForTimeout(700);
  await p.keyboard.press('Enter'); await p.waitForTimeout(1300);
  await p.screenshot({ path: 'tools/out/online-title.png' });
  const st = () => p.evaluate(() => ({ online: battleOnline, panel: !document.getElementById('onlineRoomPanel').classList.contains('hidden'), code: document.getElementById('onlineRoomCode').textContent,
    title: document.getElementById('setupTitle').textContent, start: document.getElementById('setupStartBtn').textContent.trim(), disabled: document.getElementById('setupStartBtn').disabled,
    names: [1, 2, 3].map(i => document.getElementById('setupName-' + i).textContent), is2v2 }));
  const out = {};
  await p.evaluate(() => openBattleOnline()); await p.waitForTimeout(900);
  out.open = await st();
  await p.screenshot({ path: 'tools/out/online-setup-wait.png' });
  await p.evaluate(() => { onlineSetSlot(2, 'BOT'); onlineSetSlot(3, 'BOT'); }); out.twoBots = await st();
  await p.evaluate(() => onlineSetSlot(1, 'BOT')); out.full = await st();
  await p.screenshot({ path: 'tools/out/online-setup-full.png' });
  out.join = await p.evaluate(() => { document.getElementById('onlineJoinInput').value = 'abcde'; onlineJoinRoom(); return document.getElementById('onlineToast').textContent; });
  out.match = await p.evaluate(() => { window.requestAnimationFrame = () => 0; startBattle(); return { state: gameState, n: fighters.length }; });
  out.back = await p.evaluate(() => { quitMatch(); return { online: battleOnline, code: onlineRoomCode, panel: !document.getElementById('onlineRoomPanel').classList.contains('hidden') }; });
  out.v1 = await p.evaluate(() => { setBattleMode(false); return { start: document.getElementById('setupStartBtn').textContent.trim(), disabled: document.getElementById('setupStartBtn').disabled, btns: document.getElementById('setupBotBtns-1').innerHTML }; });
  out.ai = await p.evaluate(() => { openBattle(); return { online: battleOnline, panel: !document.getElementById('onlineRoomPanel').classList.contains('hidden'), title: document.getElementById('setupTitle').textContent, disabled: document.getElementById('setupStartBtn').disabled }; });
  await p.evaluate(() => { setGameLang('es'); openBattleOnline(); }); await p.waitForTimeout(900);
  await p.screenshot({ path: 'tools/out/online-setup-es.png' });
  out.es = await p.evaluate(() => ({ title: document.getElementById('setupTitle').textContent, mode: document.getElementById('setupModeLabel').textContent, start: document.getElementById('setupStartBtn').textContent.trim() }));
  await p.evaluate(() => setGameLang('en'));
  console.log(JSON.stringify(out, null, 1));
  const ok = out.open.online && out.open.panel && /^[A-Z2-9]{5}$/.test(out.open.code) && out.open.disabled && out.open.is2v2 && out.open.names.every(n => /Waiting/.test(n))
    && out.twoBots.disabled && !out.full.disabled && /BEGIN 2v2/.test(out.full.start) && /game website/.test(out.join) && out.match.state !== 'MENU' && out.match.n === 4
    && out.back.online && out.back.panel && out.v1.disabled && out.v1.btns === '' && !out.ai.online && !out.ai.panel && out.ai.title === 'BATTLE' && !out.ai.disabled
    && /MULTIJUGADOR/.test(out.es.title) && /^Sala /.test(out.es.mode);
  console.log(ok ? 'PASS' : 'FAIL', 'errors', errs.slice(0, 4));
  await b.close();
})();
