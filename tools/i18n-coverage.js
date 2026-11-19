// Spanish coverage: visit every screen in ES, list visible DOM text + canvas text that stayed English
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 860 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  await require('./withtw')(p);
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html') + '?desktop'); await p.waitForTimeout(700);
  await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  const res = await p.evaluate(async () => {
    const miss = new Map();
    // names that are fine untranslated
    const OK = /^(LONG CHEN|YUE CHAN|MEI LIN|KAGE|JIN WEI|LAN QIU|KAIRO|SUYIN|TOMA|RENJI|MEIRA|HAO YAN|SHIRO|LIAN|YOUNA|DAO MING|KESTREL|AYAME|RUI|BAI SHEN|1v1|2v2|KO|AUTO|FPS|Kensei|Miko|Gacha|ZEN|RYU|GG|DOJO|HOTEL|ARCADE|RAMEN|KARAOKE|BAR|NC-07|Bot|Bots|Total|Solo|Repulsor|Jade Imperial|Bustier, bolero y short con cinturón|ARENA|Rival 1 · Bot|Rival 2 · Bot|Mouse|WASD|Shift|🖥 AUTO|Language \/ Idioma)$/;
    const isEng = (s) => /[A-Za-z]{3}/.test(s) && !OK.test(s.trim());
    const note = (where, s) => { s = s.trim(); if (!s || !isEng(s) || tr(s) !== s) return; if (!miss.has(s)) miss.set(s, where); };
    // canvas
    const P = CanvasRenderingContext2D.prototype, origFill = P.fillText;
    let where = 'start';
    P.fillText = function (t, ...r) { if (gameLang === 'es') { const s = String(t); if (tr(s) === s) note('canvas@' + where, s); } return origFill.call(this, t, ...r); };
    const scan = (w) => {
      where = w;
      const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let n; while ((n = tw.nextNode())) {
        const el = n.parentElement; if (!el || /SCRIPT|STYLE/.test(el.nodeName)) continue;
        if (el.closest('.hidden') || getComputedStyle(el).display === 'none' || getComputedStyle(el).visibility === 'hidden') continue;
        if (n.data.trim() && /[A-Za-z]{3}/.test(n.data) && !OK.test(n.data.trim())) {
          // still English if translating its English source changes nothing
          const en = n.__en !== undefined ? n.__en : n.data;
          if (n.data === en && tr(en) === en && en.trim() !== onlineRoomCode) miss.set(en.trim(), 'dom@' + w);
        }
      }
      document.querySelectorAll('[title],[placeholder],[aria-label]').forEach(el => { ['title', 'placeholder', 'aria-label'].forEach(a => { const v = el.getAttribute(a), en = el.getAttribute('data-en-' + a); if (v && en === v && /[A-Za-z]{3}/.test(v) && tr(v) === v && !OK.test(v)) miss.set(v, 'attr@' + w); }); });
    };
    const tick = () => new Promise(r => setTimeout(r, 30));
    const frames = (n) => { for (let i = 0; i < n; i++) { updateGamePhysics(); renderArenaAndScene(canvas.getContext('2d'), canvas.width, canvas.height); drawMenuPreviews(); } };
    window.requestAnimationFrame = () => 0; COUNTDOWN_SECONDS = 1;
    setGameLang('es'); await tick();
    frames(2); scan('title');
    openBattle(); await tick(); frames(31); scan('setup');
    setBattleMode(true); await tick(); scan('setup2v2'); setBattleMode(false);
    openBattleOnline(); await tick(); scan('setupOnline'); onlineSetSlot(2, 'BOT'); await tick(); scan('setupOnlineBot');
    openSetup('TRAINING', 'CUSTOM', false); await tick(); scan('setupTraining');
    openForge(0, 'TITLE'); for (const sec of ['BUILD', 'LOOK', 'COLORS', 'FX']) { selectForgeSection(sec); await tick(); frames(2); scan('forge-' + sec); }
    const cc = document.querySelector('.fg-card details, .fg-card summary'); if (cc) cc.click();
    selectForgeTab(1); await tick(); scan('forge-bot');
    pveCoins = 5000; openShop(); for (const c of ['outfit', 'hair', 'weapon']) { shopSetCat(c); await tick(); frames(3); scan('shop-' + c); }
    shopBuy(shopSel); await tick(); scan('shop-confirm'); shopBuy(shopSel); await tick(); scan('shop-bought');
    openGacha(); await tick(); frames(2); scan('gacha');
    gachaDraw(10); gachaWheel.dur = 1; await tick(); frames(3); await tick(); scan('gacha-res');
    openPve(); await tick(); scan('pve');
    startPveStage(0); for (let i = 0; i < 6; i++) { frames(60); await tick(); scan('pve-fight'); }
    pveRun.coins = 20; pveFinish(true); await new Promise(r => setTimeout(r, 1900)); scan('pve-results');
    // battles with every class doing their thing
    aiDifficulty = 'MASTER';
    for (const cls of CLASSES.map(c => c.id)) {
      fighterConfigs[0].classId = cls; gameMode = 'AI'; opponentSource = 'RANDOM'; is2v2 = cls === 'CLERIC'; startMatch();
      const me = fighters[0];
      for (let t = 0; t < 900; t++) { updateGamePhysics(); if (gameState === 'PLAYING') { const o = oppOf(me); mouse.worldX = o.x; mouse.worldY = o.y; if (t % 200 === 0) me.spirit = 100; updateAiBot(me, o); }
        if (t % 30 === 0) { renderArenaAndScene(canvas.getContext('2d'), canvas.width, canvas.height); } if (t % 150 === 0) { await tick(); scan('battle-' + cls); } }
    }
    for (let r = 0; r < 2; r++) { applyDamage(fighters[1], 99999); if (is2v2) applyDamage(fighters[3], 99999); frames(20); if (gameState === 'ROUND_OVER') resetRoundState(); }
    await new Promise(r => setTimeout(r, 2000)); scan('victory');
    gameMode = 'TRAINING'; startMatch(); frames(30); await tick(); scan('training');
    return [...miss.entries()];
  });
  res.forEach(([s, w]) => console.log(w.padEnd(20), JSON.stringify(s)));
  console.log('misses', res.length, 'errors', errs.slice(0, 5));
  await b.close();
})();
