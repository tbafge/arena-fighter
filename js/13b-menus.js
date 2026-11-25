    // ============================================================================
    // 13B. MENUS: TITLE SCREEN, MATCH SETUP & SCREEN FLOW
    //   Title  ->  Match Setup  ->  Fight  ->  (Quit / Victory)  ->  Match Setup / Title
    //   Fighter Forge can be opened from the Title or from a fighter card in Match Setup.
    // ============================================================================
    let uiScreen = 'TITLE';      // 'TITLE' | 'SETUP' | 'FORGE' | 'MATCH'
    let forgeReturnTo = 'TITLE'; // where the Forge's Back / Done buttons lead
    let opponentSource = 'CUSTOM'; // 'CUSTOM' = the bot you design in the Forge, 'RANDOM' = a generated bot
    let randomBotConfig = null;

    function rollRandomBot() {
      const prevName = randomBotConfig && randomBotConfig.name;
      randomBotConfig = randomizeFighterConfig({ name: '' });
      let name = _pick(RANDOM_BOT_NAMES);
      if (name === prevName) name = _pick(RANDOM_BOT_NAMES);
      randomBotConfig.name = name;
    }

    // ---------- Battle: every bot is either Random ("?", generated when the match starts) or your custom design ----------
    //   opponentSource 'MIXED' = per-bot choice from the Battle screen (botRandom), 'RANDOM' / 'CUSTOM' = all bots one way
    //   (kept for the quick-start helpers and tests).
    const botRandom = { 1: true, 2: true, 3: true };
    let arenaRandom = true;          // Battle: random arena + time unless you pick one
    function botIsRandom(slot) {
      if (gameMode !== 'AI') return false;            // the Training dummy is always your bot
      if (opponentSource === 'RANDOM') return true;
      if (opponentSource === 'CUSTOM') return false;
      return !!botRandom[slot];
    }
    let randomTeamConfigs = [];
    function getTeamBotConfig(slot) {
      if (botIsRandom(slot)) return randomTeamConfigs[slot] || fighterConfigs[slot];
      return fighterConfigs[slot];
    }

    // Who you fight: a random bot, otherwise your customized bot (also the Training dummy)
    function getOpponentConfig() {
      if (botIsRandom(1)) {
        if (!randomBotConfig) rollRandomBot();
        return randomBotConfig;
      }
      return fighterConfigs[1];
    }

    // Fresh random bots for every "?" slot (unique names), right before a Battle starts
    function rollBattleBots() {
      const used = [fighterConfigs[0].name];
      for (const slot of [1, 2, 3]) if (!botIsRandom(slot)) used.push(fighterConfigs[slot].name);
      const fresh = () => { const cfg = randomizeFighterConfig({ name: '' }); let name = _pick(RANDOM_BOT_NAMES), tries = 0;
        while (used.includes(name) && tries++ < 20) name = _pick(RANDOM_BOT_NAMES); cfg.name = name; used.push(name); return cfg; };
      if (botIsRandom(1)) randomBotConfig = fresh();
      for (const slot of [2, 3]) if (botIsRandom(slot)) randomTeamConfigs[slot] = fresh();
    }

    // Battle screen BEGIN button (and "New Random Match" after one)
    function startBattle() {
      if (gameMode === 'AI') {
        rollBattleBots();
        if (arenaRandom) _randomArenaAndTime();
      }
      startMatch();
    }

    function setBattleMode(mode) { // false = 1v1, true = 2v2, 'FFA' = free-for-all (4 fighters, everyone for themselves)
      isFFA = mode === 'FFA';
      is2v2 = !!mode;
      sfx.play('ui');
      refreshSetupScreen();
    }
    function setBotRandom(slot, on) {
      if (opponentSource !== 'MIXED') { for (const k of [1, 2, 3]) botRandom[k] = botIsRandom(k); opponentSource = 'MIXED'; }
      botRandom[slot] = on;
      sfx.play('ui');
      if (!on) { openForge(slot, 'SETUP'); return; }   // choosing "Customize" opens the Forge for that bot
      refreshSetupScreen();
    }
    function selectRandomArena() {
      arenaRandom = true;
      sfx.play('ui');
      refreshSetupScreen();
    }

    // Opponent card "Edit" (Fight Your Bot / Training): the only place the bot can be customized
    function opponentCardAction() {
      openForge(1, 'SETUP');
    }

    function _randomArenaAndTime() {
      const arena = _pick(SETUP_ARENAS);
      arenaTime[arena] = Math.random() < 0.5 ? 'DAY' : 'NIGHT';
      setArena(arena);
    }

    // Quick start (used by tests): 2v2, all bots random, random arena & time
    function startRandom2v2() {
      gameMode = 'AI';
      opponentSource = 'RANDOM';
      is2v2 = true;
      if (!startRandom2v2.ffa) isFFA = false;
      rollRandomBot();
      const used = [fighterConfigs[0].name, randomBotConfig.name];
      for (const slot of [2, 3]) {
        const cfg = randomizeFighterConfig({ name: '' });
        let name = _pick(RANDOM_BOT_NAMES), tries = 0;
        while (used.includes(name) && tries++ < 20) name = _pick(RANDOM_BOT_NAMES);
        cfg.name = name;
        used.push(name);
        randomTeamConfigs[slot] = cfg;
      }
      _randomArenaAndTime();
      startMatch();
    }

    // Fight a Random Bot: no setup, no rerolls. Random opponent, arena and time of day, straight into the match.
    function startRandomMatch() {
      gameMode = 'AI';
      opponentSource = 'RANDOM';
      is2v2 = false; isFFA = false;
      rollRandomBot();
      const arena = _pick(SETUP_ARENAS);
      arenaTime[arena] = Math.random() < 0.5 ? 'DAY' : 'NIGHT';
      setArena(arena);
      startMatch();
    }

    // Quick start (used by tests): free-for-all with 3 random bots
    function startRandomFFA() { isFFA = true; startRandom2v2.ffa = true; try { startRandom2v2(); } finally { startRandom2v2.ffa = false; } }

    // "Random match" = every bot in this match is random and the arena was random too
    function isRandomMatch() {
      if (gameMode !== 'AI') return false;
      if (opponentSource === 'RANDOM') return true;
      if (opponentSource !== 'MIXED' || !arenaRandom) return false;
      return [1].concat(is2v2 ? [2, 3] : []).every(botIsRandom);
    }

    // Victory screen middle button: a fresh random match after a fully random one, Battle setup otherwise
    function victorySecondary() {
      if (isRandomMatch()) startBattle(); else openSetup();
    }
    function refreshVictoryButtons() {
      const b = document.getElementById('victorySecondaryBtn');
      if (b) b.textContent = isRandomMatch() ? '🎲 New Random Match' : '⚙ Match Setup';
    }
    const SETUP_ARENAS = ['SHRINE', 'FOREST', 'BEACH', 'CITY', 'WASTELAND'];
    const DIFFICULTY_HINTS = {
      NOVICE: 'Slow to react and rarely blocks. Good for learning combos.',
      ADEPT: 'Reacts sometimes and parries now and then.',
      MASTER: 'Aggressive: chases every launch and parries often.'
    };
    const setupPreviewFighters = [0, 1, 2, 3].map(i => new Fighter(i, fighterConfigs[i]));
    let _previewFrame = 0;
    let menuPreviewCamera = null;       // fixed camera used while rendering arena snapshots
    const _arenaSnapshots = {};          // 'BEACH_NIGHT' -> canvas
    const _snapCanvas = document.createElement('canvas');

    // Render a still of an arena at a time of day using the real scene renderer
    function getArenaSnapshot(id) {
      const key = id + '_' + (arenaTime[id] || 'DAY');
      if (_arenaSnapshots[key]) return _arenaSnapshots[key];
      const W = canvas.width || 1280, H = canvas.height || 720;
      _snapCanvas.width = W; _snapCanvas.height = H;
      const savedArena = currentArena;
      const savedCam = { x: camera.x, y: camera.y, zoom: camera.zoom, shake: camera.shake };
      currentArena = id;
      menuPreviewCamera = { x: 0, y: -40, zoom: Math.min(W / 1500, H / 860) * 0.95 };
      camera.shake = 0;
      try {
        renderArenaAndScene(_snapCanvas.getContext('2d'), W, H);
      } finally {
        menuPreviewCamera = null;
        currentArena = savedArena;
        Object.assign(camera, savedCam);
      }
      // keep a downscaled copy (16:9 crop around the arena)
      const out = document.createElement('canvas');
      out.width = 480; out.height = 270;
      const cropH = Math.min(H, W * 9 / 16), cropW = cropH * 16 / 9;
      out.getContext('2d').drawImage(_snapCanvas, (W - cropW) / 2, (H - cropH) / 2, cropW, cropH, 0, 0, 480, 270);
      _arenaSnapshots[key] = out;
      return out;
    }

    function _setShown(id, on) {
      const el = document.getElementById(id);
      if (!el) return;
      el.classList.toggle('hidden', !on);
      if (on) el.classList.add('flex');
    }

    function hideAllScreens() {
      ['titleScreen', 'setupScreen', 'forgeOverlay', 'combatHud', 'victoryModal'].forEach(id => _setShown(id, false));
    }

    // Menus show the selected arena as a live, slowly drifting backdrop with no fighters in it
    function enterMenuScene() {
      gameState = 'MENU';
      fighterPool.forEach(f => f.resetForRound());
      particles.length = 0;
      shockwaves.length = 0;
      callouts.length = 0;
      projectiles.length = 0;
      groundAoEs.length = 0;
      healingFields.length = 0;
      ultWaves.length = 0;
      ultCutIn = null;
      hitStopFrames = 0;
      fighterPool.forEach(f => { f.hitStop = 0; });
      camera.shake = 0;
      const banner = document.getElementById('centerBanner');
      if (banner) { banner.classList.remove('opacity-100', 'scale-100'); banner.classList.add('opacity-0', 'scale-90'); }
    }

    function openTitle(silent) {
      if (!silent) sfx.play('ui');
      hideAllScreens();
      enterMenuScene();
      uiScreen = 'TITLE';
      _setShown('titleScreen', true);
    }

    function openSetup(mode, source, twoVtwo) {
      if (mode) { gameMode = mode; is2v2 = !!twoVtwo && mode === 'AI'; isFFA = is2v2 && twoVtwo === 'FFA'; }
      if (source) {
        opponentSource = source;
        if (source === 'RANDOM') rollRandomBot(); // a fresh random opponent every time you pick it from the menu
      }
      if (mode === 'TRAINING') opponentSource = 'CUSTOM';
      sfx.play('ui');
      hideAllScreens();
      enterMenuScene();
      uiScreen = 'SETUP';
      _setShown('setupScreen', true);
      refreshSetupScreen();
    }

    // The Forge edits one fighter at a time: you (from the title / your card) or your bot (from its Edit button)
    function openForge(tab, returnTo) {
      forgeReturnTo = returnTo || 'TITLE';
      hideAllScreens();
      gameState = 'FORGE';
      uiScreen = 'FORGE';
      _setShown('forgeOverlay', true);
      const slot = tab || 0;
      ['tabP1', 'tabP2', 'tabP3', 'tabP4'].forEach((id, i) => {
        const t = document.getElementById(id);
        if (t) t.style.display = slot === i ? '' : 'none';
      });
      const p2 = document.getElementById('tabP2');
      if (p2) p2.textContent = isFFA ? '🔥 Rival 1 (FFA)' : is2v2 ? '🔥 Rival 1 (2v2)' : '🔥 Your Bot (Crimson)';
      selectForgeTab(slot);
      const done = document.getElementById('enterArenaBtn');
      if (done) done.textContent = forgeReturnTo === 'SETUP' ? '✓ DONE — BACK TO SETUP' : '✓ DONE';
    }

    function forgeBack() {
      if (forgeReturnTo === 'SETUP') openSetup(); else openTitle();
    }
    function forgeDone() { forgeBack(); }

    function quitMatch() { openSetup(); }
    function quitToTitle() { openTitle(); }

    // ---------- Match Setup ----------
    function selectArenaCard(id) {
      arenaRandom = false;
      if (currentArena !== id) setArena(id); else sfx.play('ui');
      refreshSetupScreen();
    }

    function setArenaCardTime(id, t) {
      arenaRandom = false;
      arenaTime[id] = t;
      if (currentArena !== id) setArena(id); else sfx.play('ui');
      refreshSetupScreen();
    }

    function refreshSetupScreen() {
      _previewFrame = 0; // redraw arena previews on the next frame
      const isAI = gameMode === 'AI';
      const setText = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
      setText('setupTitle', isAI ? 'BATTLE' : 'TRAINING');
      setText('setupModeLabel', isAI ? (isFFA ? 'Free-for-all · Best of 3' : is2v2 ? '2v2 · Best of 3' : '1v1 · Best of 3') : 'Infinite-HP dummy, no timer');
      setText('setupStartBtn', isAI ? (isFFA ? '⚔️ BEGIN FREE-FOR-ALL' : is2v2 ? '⚔️ BEGIN 2v2' : '⚔️ BEGIN DUEL') : '🎯 START TRAINING');
      setText('setupLabel-2', isFFA ? 'Rival 2 · Bot' : 'Your Ally · Bot');
      setText('setupLabel-3', isFFA ? 'Rival 3 · Bot' : 'Rival 2 · Bot');
      setText('setupOppLabel', isAI ? (is2v2 ? 'Rival 1 · Bot' : 'Opponent · Bot') : 'Training Dummy · Your Bot');
      const modeRow = document.getElementById('battleModeRow'); if (modeRow) modeRow.style.display = isAI ? 'flex' : 'none';
      [['battleMode-1v1', !is2v2], ['battleMode-2v2', is2v2 && !isFFA], ['battleMode-FFA', isFFA]].forEach(([id, on]) => { const b = document.getElementById(id); if (b) b.className = on ? 'on' : ''; });
      const rCard = document.getElementById('arenaCard-RANDOM');
      if (rCard) { rCard.style.display = isAI ? '' : 'none'; rCard.classList.toggle('selected', isAI && arenaRandom); }
      setText('arenaHint', isAI ? (arenaRandom ? 'Random stage & time · or pick one' : 'Pick a stage and its time of day') : 'Pick a stage and its time of day');
      [2, 3].forEach(i => { const c = document.getElementById('fighterCard-' + i); if (c) c.style.display = is2v2 ? 'flex' : 'none'; });
      const ss = document.getElementById('setupScreen'); if (ss) { ss.classList.toggle('setup-2v2', is2v2); ss.classList.toggle('setup-ffa', isFFA); }
      setText('setupOppActionBtn', '✎ Edit');
      const diff = document.getElementById('setupDifficulty');
      if (diff) diff.style.display = isAI ? 'flex' : 'none';
      setText('setupDifficultyHint', DIFFICULTY_HINTS[aiDifficulty] || '');
      ['NOVICE', 'ADEPT', 'MASTER'].forEach(d => {
        const btn = document.getElementById('diff-' + d);
        if (btn) btn.className = d === aiDifficulty
          ? 'px-2.5 py-1 rounded text-xs font-bold bg-rose-600 text-white'
          : 'px-2.5 py-1 rounded text-xs font-bold text-slate-400 hover:text-white';
      });

      for (const id of SETUP_ARENAS) {
        const card = document.getElementById('arenaCard-' + id);
        if (card) card.classList.toggle('selected', id === currentArena && !(isAI && arenaRandom));
        const night = arenaTime[id] === 'NIGHT';
        const d = document.getElementById(`arenaTime-${id}-DAY`), n = document.getElementById(`arenaTime-${id}-NIGHT`);
        if (d) d.className = night ? '' : 'on-day';
        if (n) n.className = night ? 'on-night' : '';
      }

      for (let i = 0; i < (is2v2 ? 4 : 2); i++) {
        const rnd = i > 0 && botIsRandom(i);
        const card = document.getElementById('setupPortrait-' + i);
        if (card) card.dataset.random = rnd ? '1' : '';
        const act = document.getElementById('setupBotBtns-' + i);
        if (act) act.innerHTML = i === 0 ? '' : (!isAI
          ? `<button onclick="openForge(${i}, 'SETUP')" class="bot-btn">✎ Edit</button>`
          : (rnd ? `<button onclick="setBotRandom(${i}, false)" class="bot-btn">✎ Customize</button><span class="bot-tag">🎲 Random</span>`
                 : `<button onclick="openForge(${i}, 'SETUP')" class="bot-btn">✎ Edit</button><button onclick="setBotRandom(${i}, true)" class="bot-btn">🎲 Make random</button>`));
        if (rnd) {
          setText('setupName-' + i, '? ? ?');
          setText('setupClass-' + i, 'Random bot');
          setText('setupPerk-' + i, 'Generated when the match starts');
          continue;
        }
        const cfg = i === 0 ? fighterConfigs[0] : (i === 1 ? (isAI ? fighterConfigs[1] : getOpponentConfig()) : fighterConfigs[i]);
        const cls = CLASSES.find(c => c.id === cfg.classId) || CLASSES[0];
        const perk = PERKS.find(p => p.id === cfg.perkId) || PERKS[0];
        setText('setupName-' + i, cfg.name || (i ? 'OPPONENT' : 'YOU'));
        setText('setupClass-' + i, `${cls.name} · ${cls.weapon}`);
        setText('setupPerk-' + i, `${perk.name} (${perk.desc})`);
        const pf = setupPreviewFighters[i];
        pf.applyConfig(cfg);
        pf.facing = i % 2 === 0 ? Math.PI * 0.12 : Math.PI * 1.12; // teams face each other
      }
    }

    function _syncCanvasSize(c) {
      const w = Math.max(1, Math.round(c.clientWidth)), h = Math.max(1, Math.round(c.clientHeight));
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      return c.getContext('2d');
    }

    // Live previews on the Match Setup screen: animated arena skies + idle fighter portraits
    function drawMenuPreviews() {
      if (uiScreen !== 'SETUP') return;
      _previewFrame++;
      if (_previewFrame % 30 === 1) {
        for (const id of SETUP_ARENAS) {
          const c = document.getElementById('arenaPreview-' + id);
          if (!c || !c.clientWidth) continue;
          const pctx = _syncCanvasSize(c);
          pctx.imageSmoothingQuality = 'high';
          pctx.drawImage(getArenaSnapshot(id), 0, 0, c.width, c.height);
        }
      }
      for (let i = 0; i < 4; i++) {
        const c = document.getElementById('setupPortrait-' + i);
        if (!c || !c.clientWidth) continue;
        const pctx = _syncCanvasSize(c);
        if (c.dataset.random) {
          pctx.clearRect(0, 0, c.width, c.height);
          pctx.save();
          pctx.fillStyle = 'rgba(167, 139, 250, 0.15)';
          pctx.beginPath(); pctx.arc(c.width / 2, c.height / 2, Math.min(c.width, c.height) * 0.42, 0, Math.PI * 2); pctx.fill();
          pctx.fillStyle = '#e9d5ff';
          pctx.font = `900 ${Math.round(c.height * 0.55)}px "Cinzel Decorative", serif`;
          pctx.textAlign = 'center'; pctx.textBaseline = 'middle';
          pctx.globalAlpha = 0.75 + 0.25 * Math.sin(_previewFrame * 0.08);
          pctx.fillText('?', c.width / 2, c.height / 2 + 2);
          pctx.restore();
          continue;
        }
        const f = setupPreviewFighters[i];
        f.animTime++;
        f.blinkTimer--;
        if (f.blinkTimer < -7) f.blinkTimer = 140 + Math.floor(Math.random() * 120);
        f.state = 'IDLE';
        updateSmoothRigKinematics(f, 'IDLE');
        pctx.clearRect(0, 0, c.width, c.height);
        drawDonghuaFighter(pctx, f, c.width * 0.5, c.height * 0.94, c.height / 118, false);
      }
    }

    // Title "Battle": 1v1 by default, every bot random ("?") and a random arena until you change them
    function openBattle() {
      opponentSource = 'MIXED';
      botRandom[1] = botRandom[2] = botRandom[3] = true;
      arenaRandom = true;
      openSetup('AI', null, false);
    }
