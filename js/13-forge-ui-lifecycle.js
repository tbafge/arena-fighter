    // ============================================================================
    // 13. PRE-GAME "FIGHTER FORGE" UI & MATCH LIFECYCLE FUNCTIONS
    // ============================================================================
    function initForgeUI() {
      renderForgeUI();
    }

    function selectForgeTab(slot) {
      currentForgeTab = slot;
      sfx.play('ui');
      ['tabP1', 'tabP2', 'tabP3', 'tabP4'].forEach((id, i) => {
        const t = document.getElementById(id);
        if (t) t.className = i === slot ? 'on t' + i : 't' + i;
      });
      turntableDummy.applyConfig(fighterConfigs[currentForgeTab]);
      renderForgeUI();
    }

    // ---- Forge layout: three sections (Build / Style / Colors) and one colour channel at a time ----
    let forgeSection = 'BUILD';
    let forgeColorChannel = 'outfitColor';
    let forgeKeysOpen = true; // Customize > class: the Controls list starts open (remembers if you close it)
    function selectForgeSection(sec) {
      forgeSection = sec;
      sfx.play('ui');
      _applyForgeSection();
    }
    function _applyForgeSection() {
      document.querySelectorAll('#forgeOverlay .fg-sec').forEach(el => el.classList.toggle('on', el.dataset.sec === forgeSection));
      ['BUILD', 'LOOK', 'COLORS', 'FX', 'PRESETS'].forEach(k => { const b = document.getElementById('fgSec-' + k); if (b) b.classList.toggle('on', k === forgeSection); });
    }
    function selectColorChannel(key) {
      forgeColorChannel = key;
      sfx.play('ui');
      renderForgeUI();
    }

    const CLASS_ICONS = { KENSEI: '🗡️', ONMYO: '🔮', TITAN: '🛡️', MIKO: '🔨', MAGE: '✨', CLERIC: '☀️', WHIPPER: '🐍', GUNNER: '🎯', REAPER: '🌙', FAN: '🪭' };
    const CLASS_ROLE = {
      KENSEI: 'Fast duelist', ONMYO: 'Ranged controller', TITAN: 'Heavy bruiser', MIKO: 'Heavy hitter', MAGE: 'Long-range caster',
      CLERIC: 'Healer / support', WHIPPER: 'Mid-range grappler', GUNNER: 'Ranged shooter', REAPER: 'Mobile assassin', FAN: 'Mid-range dancer'
    };
    const CLASS_Q = {
      KENSEI: ['Flash Step', 'Dash through with a slash, then Chase', 5],
      ONMYO: ['Stun Orb', 'Homing orb that stuns 1.25s', 12],
      TITAN: ['Iron Will', '30% HP shield for 8s', 16],
      MIKO: ['Lift Slam', 'Point-blank slam that lifts into a Chase', 10],
      MAGE: ['Blink', 'Teleport to your cursor', 6],
      CLERIC: ['Prayer Circle', 'Hold: heal you + allies nearby 1.5% / 0.5s (CD 4-12s by hold time)', 4],
      WHIPPER: ['Serpent Pull', 'Long whip pull with aim assist', 8],
      GUNNER: ['Repulsor', 'Blast the enemy far away', 3],
      REAPER: ["Reaper's Step", 'Teleport behind the enemy, strike + Chase', 10],
      FAN: ['Whirlwind', 'Spinning fan circle that knocks enemies back', 5]
    };
    function _forgeStat(label, v, col, val) {
      const pct = Math.round(Math.max(0.08, Math.min(1, v)) * 100);
      return `<div class="fg-stat"><span>${label}</span><div class="fg-stat-bar"><div style="width:${pct}%;background:${col}"></div></div><b>${val || ''}</b></div>`;
    }
    function renderForgeClassCard(cfg) {
      const card = document.getElementById('forgeClassCard');
      if (!card) return;
      const c = CLASSES.find(k => k.id === cfg.classId) || CLASSES[0];
      const ult = (typeof ULT_INFO !== 'undefined' && ULT_INFO[c.id]) || { name: 'Ultimate', desc: '', icon: '✹' };
      const q = CLASS_Q[c.id] || ['Special', '', 0];
      const perk = PERKS.find(p => p.id === cfg.perkId) || PERKS[0];
      const wsNames = (typeof WEAPON_SKIN_NAMES !== 'undefined' && WEAPON_SKIN_NAMES[c.id]) || [c.weapon];
      const hp = Math.round(2000 * (c.hpMult || 1)) + perk.hpBonus;
      const pct = m => (m >= 1 ? '+' : '−') + Math.round(Math.abs(m - 1) * 100) + '%';
      card.innerHTML = `
        <div class="fg-card-head">
          <div class="fg-card-icon">${CLASS_ICONS[c.id] || '⚔️'}</div>
          <div class="min-w-0"><div class="fg-card-name">${c.name}</div><div class="fg-card-role">${CLASS_ROLE[c.id] || ''} · ${wsNames[Math.min(cfg.weaponSkin || 0, wsNames.length - 1)]}</div></div>
        </div>
        <div class="fg-stats">
          ${_forgeStat('HP', (hp - 1700) / 900, '#f59e0b', hp)}
          ${_forgeStat('Power', (c.dmgMult * perk.dmgBonus - 0.9) / 0.38, '#fb7185', pct(c.dmgMult * perk.dmgBonus))}
          ${_forgeStat('Atk Spd', ((c.atkSpeed || 1) - 0.7) / 0.55, '#c084fc', pct(c.atkSpeed || 1))}
          ${_forgeStat('Speed', (c.speedMult * perk.spdBonus - 0.86) / 0.36, '#34d399', pct(c.speedMult * perk.spdBonus))}
          ${_forgeStat('Reach', Math.sqrt(Math.max(0, c.range - 90) / 220), '#38bdf8', c.range)}
          ${_forgeStat('Ultimate', ((c.ultCharge || 1) - 0.55) / 0.55, '#facc15', pct(c.ultCharge || 1))}
        </div>
        <div class="fg-move"><kbd>Q</kbd><div><b>${q[0]}</b> <span class="fg-cd">${q[2]}s</span><p>${q[1]}</p></div></div>
        ${(() => { const z = Z_INFO[c.id]; return z ? `<div class="fg-move"><kbd>Z</kbd><div><b>${z.icon} ${z.name}</b> <span class="fg-cd">${z.cd}s</span><p>${z.desc}</p></div></div>` : ''; })()}
        <div class="fg-move ult"><kbd>R</kbd><div><b>${ult.icon || ''} ${ult.name}</b><p>${ult.desc}</p></div></div>
        <div class="fg-perk">🌿 <b>${perk.name}</b> · ${perk.desc}</div>
        <details class="fg-keys"${forgeKeysOpen ? ' open' : ''} ontoggle="forgeKeysOpen = this.open">
          <summary>Controls</summary>
          <div class="fg-keygrid">
            <span><kbd>WASD</kbd> Move</span><span><kbd>Mouse</kbd> Aim</span>
            <span><kbd>LMB</kbd> Attack ×4</span><span><kbd>LMB×3 → RMB</kbd> Launch</span>
            <span><kbd>RMB</kbd> Guard / Parry</span><span><kbd>Space</kbd> Jump / Chase</span>
            <span><kbd>Shift</kbd> Dash</span><span><kbd>C</kbd> Throw</span>
            <span><kbd>X</kbd> Combo Break</span><span><kbd>R</kbd> Ultimate</span><span><kbd>Q</kbd> <kbd>Z</kbd> Skills</span>
          </div>
        </details>
        <div class="fg-help" tabindex="0" aria-label="What the stats mean">?
          <div class="fg-help-tip">
            <p><b style="color:#f59e0b">HP</b> How much damage you can take (perk included).</p>
            <p><b style="color:#fb7185">Power</b> Multiplies all the damage you deal. Healing isn't affected.</p>
            <p><b style="color:#c084fc">Atk Spd</b> How fast your basic attacks swing, hit and chain into the next one.</p>
            <p><b style="color:#34d399">Speed</b> How fast you move.</p>
            <p><b style="color:#38bdf8">Reach</b> How far your basic attacks hit.</p>
            <p><b style="color:#facc15">Ultimate</b> How fast your Ultimate meter fills.</p>
          </div>
        </div>`;
    }

    // silent: continuous inputs (custom colour picker drag, typing the name) make no click sound
    function updateFighterConfig(key, value, silent) {
      const cfg = fighterConfigs[currentForgeTab];
      cfg[key] = value;
      // Ensure outfitId and hairId stay within bounds when toggling gender
      if (key === 'gender') {
        const maxOutfits = (OUTFITS[cfg.gender] || OUTFITS.FEMALE).length;
        if (cfg.outfitId >= maxOutfits) cfg.outfitId = 0;
        const maxHairs = (HAIRSTYLES[cfg.gender] || HAIRSTYLES.FEMALE).length;
        if (cfg.hairId >= maxHairs) cfg.hairId = 0;
      }
      // Keep Shirtless Brawler pants + shoes defaulting to all-black when selecting Outfit #1
      if (key === 'outfitId' && cfg.gender === 'MALE' && value === 1) {
        cfg.secondaryColor = '#121217';
        cfg.footwearColor = '#0c0c12';
      }
      // Executive shirt-and-tie: crisp light shirt, dark slacks, dark dress shoes by default (all still editable)
      if (key === 'outfitId' && cfg.gender === 'MALE' && value === 6) {
        cfg.underShirtColor = '#f8fafc';
        cfg.secondaryColor = '#1e293b';
        cfg.footwearColor = '#181422';
      }
      // Classic Maid: black dress, white apron/collar/cuffs, white stockings, dark shoes by default (all still editable)
      if (key === 'outfitId' && cfg.gender === 'FEMALE' && value === 6) {
        cfg.outfitColor = '#1e1b2e';
        cfg.secondaryColor = '#1e1b2e';
        cfg.underShirtColor = '#f8fafc';
        cfg.legwearColor = '#ffffff';
        cfg.footwearColor = '#181422';
      }
      if (!silent) sfx.play('ui');
      turntableDummy.applyConfig(cfg);
      fighterPool[currentForgeTab].applyConfig(cfg);
      renderForgeUI();
    }

    function renderForgeUI() {
      const cfg = fighterConfigs[currentForgeTab];
      const nameIn = document.getElementById('fighterNameInput');
      if (document.activeElement !== nameIn) nameIn.value = cfg.name;
      _applyForgeSection();

      document.getElementById('genderMaleBtn').className = cfg.gender === 'MALE' ? 'on male' : '';
      document.getElementById('genderFemaleBtn').className = cfg.gender === 'FEMALE' ? 'on female' : '';

      // Class tiles
      const clsObj = CLASSES.find(c => c.id === cfg.classId) || CLASSES[0];
      document.getElementById('classWeaponTag').textContent = clsObj.weapon;
      document.getElementById('classButtonsContainer').innerHTML = CLASSES.map(c => `
        <button onclick="updateFighterConfig('classId', '${c.id}')" class="fg-tile ${c.id === cfg.classId ? 'on amber' : ''}">
          <span class="fg-tile-icon">${CLASS_ICONS[c.id] || '⚔️'}</span><span class="truncate">${c.name}</span>
        </button>`).join('');

      // Weapon style (default + 2 alternates per class weapon)
      const wsNames = (typeof WEAPON_SKIN_NAMES !== 'undefined' && WEAPON_SKIN_NAMES[cfg.classId]) || ['Default'];
      const wsCur = Math.min(cfg.weaponSkin || 0, wsNames.length - 1);
      document.getElementById('weaponSkinTag').textContent = wsNames[wsCur];
      document.getElementById('weaponSkinButtonsContainer').innerHTML = wsNames.map((n, i) => `
        <button onclick="updateFighterConfig('weaponSkin', ${i})" class="fg-tile center ${i === wsCur ? 'on cyan' : ''}"><span class="truncate">${n}</span></button>`).join('');

      // Perks
      document.getElementById('perkButtonsContainer').innerHTML = PERKS.map(p => `
        <button onclick="updateFighterConfig('perkId', '${p.id}')" class="fg-tile stack ${p.id === cfg.perkId ? 'on green' : ''}">
          <span class="truncate">${p.name}</span><small>${p.desc}</small>
        </button>`).join('');

      // Outfits (name tiles; the selected one's description shows above the grid)
      const genderOutfits = OUTFITS[cfg.gender] || OUTFITS.FEMALE;
      const curOutfit = genderOutfits[cfg.outfitId] || genderOutfits[0];
      document.getElementById('outfitDescTag').textContent = curOutfit.name;
      const dl = document.getElementById('outfitDescLine'); if (dl) dl.textContent = curOutfit.desc;
      document.getElementById('outfitButtonsContainer').innerHTML = genderOutfits.map(o => `
        <button onclick="updateFighterConfig('outfitId', ${o.id})" class="fg-tile ${o.id === cfg.outfitId ? 'on rose' : ''}" title="${o.desc}"><span class="truncate">${o.name}</span></button>`).join('');

      // Hairstyles
      const genderHairs = HAIRSTYLES[cfg.gender] || HAIRSTYLES.FEMALE;
      const hairObj = genderHairs[cfg.hairId] || genderHairs[0];
      document.getElementById('hairNameTag').textContent = hairObj.name;
      document.getElementById('hairButtonsContainer').innerHTML = genderHairs.map(h => `
        <button onclick="updateFighterConfig('hairId', ${h.id})" class="fg-tile ${h.id === cfg.hairId ? 'on amber' : ''}"><span class="truncate">${h.name}</span></button>`).join('');

      // Colour channels: a tile per part (with its current colour), swatches + custom picker for the selected part
      [
        'skinColor', 'eyeColor', 'hairColor',
        'outfitColor', 'underShirtColor', 'secondaryColor',
        'legwearColor', 'footwearColor', 'trimColor', 'glowColor'
      ].forEach(key => {
        const dot = document.getElementById('chDot-' + key); if (dot) dot.style.background = cfg[key] || '#000';
        const tile = document.getElementById('chTile-' + key); if (tile) tile.classList.toggle('on', key === forgeColorChannel);
        const block = document.querySelector(`#forgeOverlay .color-ch[data-ch="${key}"]`); if (block) block.classList.toggle('on', key === forgeColorChannel);
        const container = document.getElementById('swatch-' + key);
        const picker = document.getElementById('picker-' + key);
        if (picker && cfg[key]) picker.value = cfg[key];
        if (!container || !SWATCHES[key]) return;
        container.innerHTML = SWATCHES[key].map(hex => {
          const active = (cfg[key] || '').toLowerCase() === hex.toLowerCase();
          return `<button onclick="updateFighterConfig('${key}', '${hex}')" class="swatch-btn fg-swatch ${active ? 'active' : ''}" style="background-color: ${hex};"></button>`;
        }).join('');
      });

      renderForgeClassCard(cfg);
    }

    function setForgePose(pose) {
      forgePose = pose;
      sfx.play('ui');
      document.querySelectorAll('.pose-btn').forEach(btn => btn.classList.toggle('on', btn.id === 'pose-' + pose));
      if (pose === 'ATTACK' || pose === 'ULTIMATE') {
        turntableDummy.activeSlash = {
          classId: turntableDummy.classObj.id,
          step: pose === 'ULTIMATE' ? 4 : 1,
          arc: 2.6,
          dir: 1,
          radius: turntableDummy.classObj.range,
          life: 18,
          maxLife: 18,
          heavy: pose === 'ULTIMATE'
        };
        sfx.play('swing3');
      }
    }

    function toggleForgeZoom() {
      forgeZoom = !forgeZoom;
      sfx.play('ui');
      const btn = document.getElementById('zoomToggleBtn');
      btn.textContent = forgeZoom ? '🔍 CLOSE-UP ZOOM: ON' : '🔍 CLOSE-UP ZOOM: OFF';
      btn.classList.toggle('on', forgeZoom);
    }

    const RANDOM_BOT_NAMES = ['JIN WEI', 'LAN QIU', 'KAIRO', 'SUYIN', 'TOMA', 'RENJI', 'MEIRA', 'HAO YAN', 'SHIRO', 'LIAN', 'YOUNA', 'DAO MING', 'KESTREL', 'AYAME', 'RUI', 'BAI SHEN'];
    const _pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

    // Fill cfg with a random (but well-formed) fighter: gender, class, outfit, hair, perk & all 9 color channels
    function randomizeFighterConfig(cfg) {
      cfg.gender = Math.random() < 0.5 ? 'FEMALE' : 'MALE';
      cfg.classId = _pick(CLASSES).id;
      const genderOutfits = OUTFITS[cfg.gender] || OUTFITS.FEMALE;
      const genderHairs = HAIRSTYLES[cfg.gender] || HAIRSTYLES.FEMALE;
      cfg.outfitId = Math.floor(Math.random() * genderOutfits.length);
      cfg.weaponSkin = Math.floor(Math.random() * 3);
      cfg.hairId = Math.floor(Math.random() * genderHairs.length);
      cfg.perkId = _pick(PERKS).id;
      cfg.skinColor = _pick(SWATCHES.skinColor);
      cfg.eyeColor = _pick(SWATCHES.eyeColor);
      cfg.hairColor = _pick(SWATCHES.hairColor);
      cfg.outfitColor = _pick(SWATCHES.outfitColor);
      cfg.underShirtColor = _pick(SWATCHES.underShirtColor);
      cfg.secondaryColor = (cfg.gender === 'MALE' && cfg.outfitId === 1) ? '#121217' : _pick(SWATCHES.secondaryColor);
      cfg.legwearColor = _pick(SWATCHES.legwearColor);
      cfg.footwearColor = (cfg.gender === 'MALE' && cfg.outfitId === 1) ? '#0c0c12' : _pick(SWATCHES.footwearColor);
      cfg.trimColor = _pick(SWATCHES.trimColor);
      cfg.glowColor = _pick(SWATCHES.glowColor);
      return cfg;
    }

    function randomizeCurrentFighter() {
      const cfg = fighterConfigs[currentForgeTab];
      randomizeFighterConfig(cfg);
      sfx.play('justDunk');
      turntableDummy.applyConfig(cfg);
      fighterPool[currentForgeTab].applyConfig(cfg);
      renderForgeUI();
    }

    function setArena(arenaId) {
      currentArena = arenaId;
      sfx.play('ui');
      const off = 'px-2.5 py-1 rounded-md text-xs font-bold tracking-wider uppercase text-slate-300 hover:text-white transition';
      const arenas = {
        SHRINE: { btn: 'arenaShrineBtn', on: 'bg-amber-500 text-slate-950', label: '⚔️ ENTER SHRINE ARENA' },
        FOREST: { btn: 'arenaForestBtn', on: 'bg-emerald-400 text-slate-950', label: '🌿 ENTER SPIRIT GROVE' },
        BEACH: { btn: 'arenaBeachBtn', on: 'bg-orange-400 text-slate-950', label: '🌅 ENTER SUNSET COVE' },
        CITY: { btn: 'arenaCityBtn', on: 'bg-fuchsia-400 text-slate-950', label: '🏙️ ENTER NEON CROSSING' }
      };
      for (const id in arenas) {
        const el = document.getElementById(arenas[id].btn);
        if (el) el.className = id === arenaId ? 'px-2.5 py-1 rounded-md text-xs font-bold tracking-wider uppercase ' + arenas[id].on + ' transition' : off;
      }
      updateTimeOfDayButtons();
    }

    function setGameMode(mode) {
      gameMode = mode;
      if (typeof refreshSetupScreen === 'function') refreshSetupScreen();
    }

    function setAiDifficulty(diff) {
      aiDifficulty = diff;
      sfx.play('ui');
      ['NOVICE', 'ADEPT', 'MASTER'].forEach(d => {
        const btn = document.getElementById('diff-' + d);
        btn.className = d === diff
          ? 'px-2.5 py-1 rounded text-xs font-bold bg-rose-600 text-white'
          : 'px-2.5 py-1 rounded text-xs font-bold text-slate-400 hover:text-white';
      });
      if (typeof refreshSetupScreen === 'function') refreshSetupScreen();
    }

    function startMatch() {
      seedMatch();
      fighters = fighterPool.slice(0, is2v2 ? 4 : 2);
      applyTeams();
      // online (16): every slot's fighter comes from the host's start message (same on every computer)
      const cfgFor = slot => (onlineMatchSetup && onlineMatchSetup.configs[slot]) ||
        (slot === 0 ? fighterConfigs[0] : slot === 1 ? getOpponentConfig() : getTeamBotConfig(slot));
      fighters[0].applyConfig(cfgFor(0));
      fighters[1].applyConfig(cfgFor(1));
      if (is2v2) {
        fighters[2].applyConfig(cfgFor(2));
        fighters[3].applyConfig(cfgFor(3));
      }
      fighters.forEach(f => { f.roundsWon = 0; });
      roundNumber = 1;
      statsResetMatch();

      hideAllScreens();
      uiScreen = 'MATCH';
      refreshVictoryButtons();
      const hud = document.getElementById('combatHud');
      hud.classList.remove('hidden');
      hud.classList.add('flex');

      resetRoundState();
    }

    function resetRoundState() {
      fighters.forEach(f => f.resetForRound());
      statsStartRound();
      roundTimer = 99;
      roundTimerTick = 0;
      particles.length = 0;
      shockwaves.length = 0;
      callouts.length = 0;
      projectiles.length = 0;
      groundAoEs.length = 0;
      healingFields.length = 0;
      ultWaves.length = 0;
      fanTrails.length = 0;
      ultCutIn = null;
      const useCountdown = gameMode !== 'TRAINING' && COUNTDOWN_SECONDS > 0;
      gameState = useCountdown ? 'COUNTDOWN' : 'PLAYING';
      countdownFrames = useCountdown ? COUNTDOWN_SECONDS * 60 : 0;

      document.getElementById('hudP1Name').textContent = fighters[localSlot].name;
      document.getElementById('hudP1Class').textContent = fighters[localSlot].classObj.name;
      document.getElementById('hudP1PerkTag').textContent = fighters[localSlot].perkObj.name;

      document.getElementById('hudP2Name').textContent = fighters[localSlot ^ 1].name;
      document.getElementById('hudP2Class').textContent = fighters[localSlot ^ 1].classObj.name;
      document.getElementById('hudP2PerkTag').textContent = fighters[localSlot ^ 1].perkObj.name;

      document.getElementById('hudRoundText').textContent = gameMode === 'TRAINING' ? 'TRAINING' : `ROUND ${roundNumber}`;
      document.getElementById('hudTimer').textContent = gameMode === 'TRAINING' ? '∞' : '99';
      updateHudScoreboard();

      updateCombatHud();
      const arenaTitle = getArenaDuelTitle();
      if (gameMode === 'TRAINING') {
        showCenterBanner(arenaTitle, 'PRACTICE YOUR COMBOS!');
      } else if (gameState === 'COUNTDOWN') {
        showCountdownStep(String(COUNTDOWN_SECONDS));
      } else {
        showCenterBanner(arenaTitle, gameMode === 'PVE' ? 'WAVE 1 — SMASH!' : `ROUND ${roundNumber} — FIGHT!`);
      }
    }

    // One step of the pre-round countdown ("3", "2", "1", then "FIGHT!"): the banner pops in again for each step
    function showCountdownStep(text) {
      const banner = document.getElementById('centerBanner');
      const main = document.getElementById('centerBannerMain');
      const fight = text === 'FIGHT';
      if (banner) {
        banner.classList.remove('opacity-100', 'scale-100');
        banner.classList.add('opacity-0', 'scale-90');
        void banner.offsetWidth; // restart the pop-in transition
      }
      const pve = gameMode === 'PVE';
      const sub = gameMode === 'TRAINING' ? '' : (pve ? (pveIsEndless() ? 'ENDLESS · ROUND 1' : `STAGE ${pveStage + 1} · ${PVE_STAGES[pveStage].name.toUpperCase()}`) : `ROUND ${roundNumber}`);
      showCenterBanner(fight ? getArenaDuelTitle() : sub, fight ? (pve ? 'WAVE 1 — SMASH!' : `ROUND ${roundNumber} — FIGHT!`) : text, fight ? 1100 : 950);
      if (main) main.style.fontSize = fight ? '' : 'clamp(4rem, 12vw, 8rem)';
      sfx.play(fight ? 'gong' : 'ui');
    }

    // Called every game step while gameState === 'COUNTDOWN'
    function updateCountdown() {
      countdownFrames--;
      if (countdownFrames > 0) {
        if (countdownFrames % 60 === 0) showCountdownStep(String(countdownFrames / 60));
        return;
      }
      gameState = 'PLAYING';
      showCountdownStep('FIGHT');
    }

    function rematch() {
      startMatch();
    }

    function returnToForge() {
      sfx.play('ui');
      gameState = 'FORGE';
      document.getElementById('combatHud').classList.add('hidden');
      document.getElementById('combatHud').classList.remove('flex');
      document.getElementById('victoryModal').classList.add('hidden');
      document.getElementById('victoryModal').classList.remove('flex');
      document.getElementById('forgeOverlay').classList.remove('hidden');
      turntableDummy.applyConfig(fighterConfigs[currentForgeTab]);
    }

    function updateCombatHud() {
      // left side = you (localSlot: 0 offline, your seat online), right side = your opponent / rival 1
      const f1 = fighters[localSlot];
      const f2 = gameMode === 'PVE' ? pveHudProxy() : fighters[localSlot ^ 1]; // Shapes Land: right bar = the whole wave

      // HP, Shield & Delayed Damage Bars
      document.getElementById('hudP1HpBar').style.width = `${(f1.hp / f1.maxHp) * 100}%`;
      document.getElementById('hudP1DamageBar').style.width = `${(f1.displayDamageHp / f1.maxHp) * 100}%`;
      document.getElementById('hudP1ShieldBar').style.width = `${(f1.shieldHp / f1.maxHp) * 100}%`;
      document.getElementById('hudP1HpText').textContent = f1.shieldHp > 0
        ? `${f1.hp} (+${f1.shieldHp}) / ${f1.maxHp}`
        : `${f1.hp} / ${f1.maxHp}`;
      document.getElementById('hudP1SpiritBar').style.width = `${f1.spirit}%`;

      document.getElementById('hudP2HpBar').style.width = `${(f2.hp / f2.maxHp) * 100}%`;
      document.getElementById('hudP2DamageBar').style.width = `${(f2.displayDamageHp / f2.maxHp) * 100}%`;
      document.getElementById('hudP2ShieldBar').style.width = `${(f2.shieldHp / f2.maxHp) * 100}%`;
      document.getElementById('hudP2HpText').textContent = gameMode === 'TRAINING'
        ? `∞ HP (DMG: ${f2.maxHp - f2.hp})`
        : (f2.shieldHp > 0 ? `${f2.hp} (+${f2.shieldHp}) / ${f2.maxHp}` : `${f2.hp} / ${f2.maxHp}`);
      document.getElementById('hudP2SpiritBar').style.width = `${f2.spirit}%`;
      updateUltHudTags(f1, f2);
      updateTeammateHud();

      // Class Special Ability [Q] Cooldown Status Badges
      const p1SpecTag = document.getElementById('hudP1SpecialTag');
      if (p1SpecTag) {
        if (f1.clericChannelOn) {
          p1SpecTag.textContent = `PRAYING [Q]: ${(f1.clericChannel / 60).toFixed(1)}s`;
          p1SpecTag.className = 'hud-chip teal';
        } else if (f1.specialCooldown <= 0) {
          p1SpecTag.textContent = 'SKILL [Q]: READY';
          p1SpecTag.className = 'hud-chip sky';
        } else {
          const s1 = (f1.specialCooldown / 60).toFixed(1);
          p1SpecTag.textContent = `SKILL [Q]: ${s1}s`;
          p1SpecTag.className = 'hud-chip off';
        }
      }

      // Z skill chip (08g)
      const zTag = document.getElementById('hudP1ZTag'), zi = zInfo(f1);
      if (zTag) {
        zTag.style.display = zi ? '' : 'none';
        let txt, cls;
        if (f1.zRecast > 0) { txt = `RECAST [Z]: ${(f1.zRecast / 60).toFixed(1)}s`; cls = 'hud-chip fuchsia'; }
        else if (f1.zCooldown <= 0) { txt = 'SKILL [Z]: READY'; cls = 'hud-chip sky'; }
        else { txt = `SKILL [Z]: ${(f1.zCooldown / 60).toFixed(1)}s`; cls = 'hud-chip off'; }
        if (zTag.textContent !== txt) zTag.textContent = txt;
        if (zTag.className !== cls) zTag.className = cls;
        zTag.title = zi ? zi.name : '';
      }

      const p2SpecTag = document.getElementById('hudP2SpecialTag');
      if (p2SpecTag) {
        if (gameMode === 'TRAINING') {
          p2SpecTag.textContent = 'DUMMY: AUTO-RESET (2s)';
          p2SpecTag.className = 'hud-chip emerald';
        } else if (f2.specialCooldown <= 0) {
          p2SpecTag.textContent = 'SKILL: READY';
          p2SpecTag.className = 'hud-chip sky';
        } else {
          const s2 = (f2.specialCooldown / 60).toFixed(1);
          p2SpecTag.textContent = `SKILL: ${s2}s`;
          p2SpecTag.className = 'hud-chip off';
        }
      }

      // Combo Break Cooldown Status Badges (12s CD)
      const p1BreakTag = document.getElementById('hudP1BreakTag');
      if (p1BreakTag) {
        if (f1.comboBreakCooldown <= 0) {
          p1BreakTag.textContent = 'BREAK [X]: READY';
          p1BreakTag.className = 'hud-chip teal';
        } else {
          const sec1 = (f1.comboBreakCooldown / 60).toFixed(1);
          p1BreakTag.textContent = `BREAK [X]: ${sec1}s`;
          p1BreakTag.className = 'hud-chip off';
        }
      }

      const p2BreakTag = document.getElementById('hudP2BreakTag');
      if (p2BreakTag) {
        if (gameMode === 'TRAINING') {
          p2BreakTag.textContent = 'HP: INFINITE';
          p2BreakTag.className = 'hud-chip amber';
        } else if (f2.comboBreakCooldown <= 0) {
          p2BreakTag.textContent = 'BREAK: READY';
          p2BreakTag.className = 'hud-chip teal';
        } else {
          const sec2 = (f2.comboBreakCooldown / 60).toFixed(1);
          p2BreakTag.textContent = `BREAK: ${sec2}s`;
          p2BreakTag.className = 'hud-chip off';
        }
      }

      // Round Gems
      const pips = won => [0, 1].map(idx => `<span class="hud-pip${won > idx ? ' won' : ''}"></span>`).join('');
      const r1 = pips(gameMode === 'PVE' ? f1.roundsWon : fighters[myTeam()].roundsWon), r2 = pips(gameMode === 'PVE' || isFFA ? f2.roundsWon : fighters[myTeam() ^ 1].roundsWon); // round wins live on the team lead (slot 0 / 1; free-for-all: each fighter)
      const r1El = document.getElementById('hudP1Rounds'), r2El = document.getElementById('hudP2Rounds');
      if (r1El.innerHTML !== r1) r1El.innerHTML = r1;
      if (r2El.innerHTML !== r2) r2El.innerHTML = r2;

      // Combo Badges
      const c1Box = document.getElementById('hudP1ComboBox');
      if (f1.comboCounter >= 2) {
        c1Box.style.opacity = '1';
        document.getElementById('hudP1ComboNum').textContent = f1.comboCounter;
        document.getElementById('hudP1ComboDmg').textContent = Math.round(f1.comboDamage || 0);
      } else {
        c1Box.style.opacity = '0';
      }

      const c2Box = document.getElementById('hudP2ComboBox');
      if (f2.comboCounter >= 2) {
        c2Box.style.opacity = '1';
        document.getElementById('hudP2ComboNum').textContent = f2.comboCounter;
        document.getElementById('hudP2ComboDmg').textContent = Math.round(f2.comboDamage || 0);
      } else {
        c2Box.style.opacity = '0';
      }
      if (gameMode === 'PVE') updatePveHud();
    }

    // Top scoreboard: arena + time of day, mode / difficulty / format, side labels
    function updateHudScoreboard() {
      const night = getTimeOfDay() === 'NIGHT';
      document.getElementById('hudArenaIcon').textContent = night ? '🌙' : '☀️';
      document.getElementById('hudArenaText').textContent = `${getArenaDuelTitle().replace(/ DUEL$/, '')} · ${night ? 'NIGHT' : 'DAY'}`;
      const diff = aiDifficulty.charAt(0) + aiDifficulty.slice(1).toLowerCase();
      document.getElementById('hudModeText').textContent = gameMode === 'TRAINING'
        ? 'TRAINING · DUMMY RESETS AFTER 2s'
        : `${isFFA ? 'Free-for-all' : is2v2 ? '2v2' : '1v1'} · ${onlineMatchSetup ? 'Online' : diff + ' bots'} · First to 2`;
      document.getElementById('hudTopP1').textContent = teamMode() ? 'YOUR TEAM' : fighters[localSlot].name;
      document.getElementById('hudTopP2').textContent = gameMode === 'TRAINING' ? 'DUMMY' : (isFFA ? 'EVERYONE ELSE' : is2v2 ? 'RIVALS' : fighters[localSlot ^ 1].name);
      document.getElementById('combatHud').classList.toggle('ffa', isFFA);
      document.getElementById('combatHud').classList.toggle('training', gameMode === 'TRAINING');
      document.getElementById('combatHud').classList.toggle('pve', gameMode === 'PVE');
      if (gameMode === 'PVE') {
        document.getElementById('hudArenaIcon').textContent = '🌅';
        document.getElementById('hudArenaText').textContent = 'SHAPES LAND · SUNSET';
        document.getElementById('hudModeText').textContent = (pveIsEndless() ? 'Endless · Solo' : `Stage ${pveStage + 1} · ${PVE_STAGES[pveStage].name} · Solo`);
        document.getElementById('hudTopP2').textContent = 'SHAPES';
      }
    }

    // Victory screen: match stats (Total or a single round), one column per fighter
    let _statsView = 'ALL';
    function renderMatchStats(view) {
      _statsView = view || 'ALL';
      const box = document.getElementById('matchStats');
      if (!box) return;
      const rounds = matchStats.rounds;
      if (!rounds.length) { box.innerHTML = ''; return; }
      const order = isFFA ? [0, 1, 2, 3] : is2v2 ? [0, 2, 1, 3] : [0, 1];
      const pick = _statsView === 'ALL' ? rounds : rounds.filter(r => r.n === _statsView);
      const sum = (slot, key) => pick.reduce((a, r) => key === 'combo' ? Math.max(a, r.lines[slot][key]) : a + r.lines[slot][key], 0);
      const tabs = ['ALL'].concat(rounds.map(r => r.n)).map(v => {
        const r = rounds.find(x => x.n === v);
        const label = v === 'ALL' ? 'Total' : `Round ${v}`;
        const mine = r && r.winnerTeam === myTeam();
        const sub = r ? `<small class="${mine ? 'win' : 'loss'}">${mine ? (teamMode() ? 'Your team' : 'You') : (isFFA ? fighters[r.winnerTeam].name : is2v2 ? 'Rivals' : 'Rival')} · ${r.secs}s</small>` : `<small>${rounds.length} rounds</small>`;
        return `<button class="ms-tab ${v === _statsView ? 'on' : ''}" onclick="renderMatchStats(${v === 'ALL' ? "'ALL'" : v})">${label}${sub}</button>`;
      }).join('');
      const rows = [['Damage dealt', 'dealt'], ['Damage taken', 'taken'], ['Healing done', 'healed'], ['Best combo', 'combo'], ['Ultimates used', 'ults']];
      const head = order.map(s => { const f = fighters[s]; return `<th class="${f.team === myTeam() ? 'blue' : 'red'}"><div>${f.name}</div><small>${f.classObj.name}</small></th>`; }).join('');
      const body = rows.map(([label, key]) => {
        const vals = order.map(s => Math.round(sum(s, key)));
        const best = Math.max(...vals);
        return `<tr><td class="ms-label">${label}</td>${vals.map(v => `<td class="${v === best && v > 0 && key !== 'taken' ? 'best' : ''}">${key === 'combo' ? (v ? v + ' hits' : '—') : v.toLocaleString()}</td>`).join('')}</tr>`;
      }).join('');
      box.innerHTML = `<div class="ms-tabs">${tabs}</div><table class="ms-table"><thead><tr><th></th>${head}</tr></thead><tbody>${body}</tbody></table>`;
    }

    let bannerTimeout = null;
    function showCenterBanner(subText, mainText, duration = 1600) {
      const banner = document.getElementById('centerBanner');
      const sub = document.getElementById('centerBannerSub');
      const main = document.getElementById('centerBannerMain');
      if (!banner || !sub || !main) return;

      sub.textContent = subText;
      main.textContent = mainText;
      main.style.fontSize = '';
      banner.classList.remove('opacity-0', 'scale-90');
      banner.classList.add('opacity-100', 'scale-100');

      if (bannerTimeout) clearTimeout(bannerTimeout);
      bannerTimeout = setTimeout(() => {
        banner.classList.remove('opacity-100', 'scale-100');
        banner.classList.add('opacity-0', 'scale-90');
      }, duration);
    }

    // winnerSlot is the winning TEAM (0 = you / your team, 1 = opponents); in 1v1 that is also the fighter's slot
    function handleRoundEnd(winnerSlot) {
      if (gameMode === 'PVE') { if (gameState === 'PLAYING' && winnerSlot === 1) pveFinish(false); return; } // Shapes Land (13d)
      if (gameState !== 'PLAYING' || gameMode === 'TRAINING') return;
      gameState = 'ROUND_OVER';
      const lead = fighters[winnerSlot];
      lead.roundsWon++;
      statsEndRound(winnerSlot);
      // In 2v2 the round/victory messages name the team
      const winner = !teamMode() ? lead : {
        name: winnerSlot === myTeam() ? 'YOUR TEAM' : 'THE RIVALS',
        roundsWon: lead.roundsWon,
        classObj: { name: `${fighters[winnerSlot].name} & ${fighters[winnerSlot + 2].name}` },
        perkObj: { name: '2v2' }
      };
      updateCombatHud();

      if (winner.roundsWon >= 2) {
        gameState = 'MATCH_OVER';
        // Battle pays coins too: 30 for a win, 15 for a loss (Shapes Land wallet, 13d)
        const mine = myTeam(); // offline always team 0
        const matchCoins = winnerSlot === mine ? 30 : 15;
        if (gameMode === 'AI' && typeof pveCoins === 'number') simOnce('matchPay', () => { if (acctActive()) acctPayBattle(winnerSlot === mine); else { pveCoins += matchCoins; pveSave(); } updateCoinBadges(); });
        showCenterBanner('CELESTIAL VERDICT', `${winner.name} TRIUMPH${teamMode() ? '' : 'S'}!`, 2600);
        setTimeout(() => {
          if (uiScreen !== 'MATCH' || gameState !== 'MATCH_OVER') return; // player already left the match
          document.getElementById('victoryTitle').textContent = `${winner.name} WIN${teamMode() && winnerSlot !== mine ? '' : 'S'}!`;
          document.getElementById('victorySub').textContent = isFFA ? `${winner.classObj.name} • Last One Standing` : is2v2 ? `${winner.classObj.name} • 2v2 Champions` : `${winner.classObj.name} • ${winner.perkObj.name} Sovereign`;
          renderMatchStats('ALL');
          const mc = document.getElementById('victoryCoins');
          if (mc) mc.innerHTML = gameMode !== 'AI' ? '' : acctActive() ? (acct.battleHtml || '…') : `+${matchCoins} 🪙 <small>${winnerSlot === mine ? 'victory' : 'good fight'} · wallet ${pveCoins.toLocaleString()}</small>`;
          const modal = document.getElementById('victoryModal');
          modal.classList.remove('hidden');
          modal.classList.add('flex');
        }, 1800);
      } else {
        showCenterBanner(`ROUND ${roundNumber} COMPLETE`, `${winner.name} TAKE${teamMode() ? '' : 'S'} THE ROUND!`, 2000);
        roundOverFrames = ROUND_OVER_FRAMES; // next round starts on an exact frame (counted in updateGamePhysics)
      }
    }

    // Ultimate [R] meter tags
    const ULT_TAG_OFF = 'hud-chip off';
    const ULT_TAG_READY = 'hud-chip gold';
    const ULT_TAG_ACTIVE = 'hud-chip fuchsia';
    function updateUltHudTags(f1, f2) {
      [[f1, 'hudP1', ' [R]'], [f2, 'hudP2', '']].forEach(([f, pre, key]) => {
        const tag = document.getElementById(pre + 'UltTag');
        const wrap = document.getElementById(pre + 'SpiritWrap');
        if (!tag) return;
        const ready = f.spirit >= ULT_COST;
        if (wrap) wrap.classList.toggle('ult-ready', ready);
        let txt, cls;
        if (f.ultRecastTimer > 0) {
          txt = `RECAST${key}: ${(f.ultRecastTimer / 60).toFixed(1)}s`; cls = ULT_TAG_ACTIVE;
        } else if (f.ultMageTimer > 0) {
          txt = `ASCENDED: ${(f.ultMageTimer / 60).toFixed(1)}s`; cls = ULT_TAG_ACTIVE;
        } else if (isUltState(f.state)) {
          txt = 'ULTIMATE!'; cls = ULT_TAG_ACTIVE;
        } else if (ready) {
          txt = `ULT${key}: READY`; cls = ULT_TAG_READY;
        } else {
          txt = `ULT${key}: ${Math.floor(f.spirit)}%`; cls = ULT_TAG_OFF;
        }
        if (tag.textContent !== txt) tag.textContent = txt;
        if (tag.className !== cls) tag.className = cls;
        tag.title = (ULT_INFO[f.classObj.id] || {}).name || '';
      });
    }

    // 2v2: small HP bars for your ally (left) and the second rival (right)
    function updateTeammateHud() {
      [['P1', 2], ['P2', 3]].forEach(([side, slot]) => {
        const box = document.getElementById('hud' + side + 'Mate');
        if (!box) return;
        const show = is2v2 && fighters.length > slot && uiScreen === 'MATCH';
        box.style.display = show ? 'flex' : 'none';
        if (!show) return;
        const f = fighters[slot ^ localSlot]; // teammate HUD relative to your seat
        const ko = f.state === 'KO';
        const nameEl = document.getElementById('hud' + side + 'MateName');
        const txt = (ko ? '💀 ' : isFFA ? '⚔️ ' : '') + f.name + (isFFA && f.roundsWon ? ' ' + '★'.repeat(f.roundsWon) : ''); // free-for-all: both small bars are rivals
        if (nameEl.textContent !== txt) nameEl.textContent = txt;
        document.getElementById('hud' + side + 'MateHp').textContent = `${Math.max(0, Math.round(f.hp))}${f.shieldHp > 0 ? ' (+' + f.shieldHp + ')' : ''}`;
        document.getElementById('hud' + side + 'MateBar').style.width = `${Math.max(0, f.hp / f.maxHp) * 100}%`;
      });
    }
