    // ============================================================================
    // 6. GLOBAL GAME STATE, CAMERA, VFX & FLOATING CALLOUTS
    // ============================================================================
    let gameState = 'MENU'; // 'MENU' (title / match setup) | 'FORGE' | 'COUNTDOWN' | 'PLAYING' | 'ROUND_OVER' | 'MATCH_OVER'
    let gameMode = 'AI';     // 'AI' | 'TRAINING' | 'PVE' (Shapes Land, 13d)
    let currentArena = 'SHRINE'; // 'SHRINE' | 'FOREST' | 'BEACH' | 'CITY'
    let aiDifficulty = 'ADEPT'; // 'NOVICE' | 'ADEPT' | 'MASTER'
    let currentForgeTab = 0;
    let forgePose = 'IDLE';
    let forgeZoom = false;
    let turntableAngle = Math.PI * 0.65;
    let turntableDummy = new Fighter(0, fighterConfigs[0]);

    // Four fighter objects; `fighters` is the active list for the current match (2 for 1v1, 4 for 2v2).
    // fighters[i].slot === i always.
    const fighterPool = [0, 1, 2, 3].map(i => new Fighter(i, fighterConfigs[i]));
    let fighters = fighterPool.slice(0, 2);

    // Graphics quality (see js/14-main-loop.js): HIGH = original look; lowered automatically if frames are slow
    const GFX = { level: 'HIGH', supersample: 1.45, outlineCopies: 8, auto: true, shadowOutline: false, hairScratch: false }; // hairScratch: old scratch-canvas hair shading (slow on GPUs) // shadowOutline: old shadow-based ink outline (slow on GPUs)

    let roundNumber = 1;
    let roundTimer = 99;
    let roundTimerTick = 0;
    // Pre-round 3-2-1 countdown: gameState is 'COUNTDOWN' (no input, no AI, timer paused) until it reaches 0
    let COUNTDOWN_SECONDS = 3;
    const SHAKE_SCALE = 0.3;   // all screen shake at 30% strength
    // Invulnerability after getting up from a Dunk crater / Air Finisher, and after a Combo Break (frames)
    const WAKEUP_IFRAMES = 40;
    const COMBO_BREAK_IFRAMES = 40;
    let countdownFrames = 0;
    // Hit-stop (freeze frames):
    //  - hitStopFrames: GLOBAL freeze for everyone (Ultimate super flash, KO)
    //  - fighter.hitStop: freeze for the fighters involved in a hit (attacker + victim); everyone else keeps going.
    //    When every fighter is frozen (always the case in 1v1) the game behaves exactly like a global freeze.
    let hitStopFrames = 0;
    const ROUND_OVER_FRAMES = 138; // pause between rounds (2.3 s), counted in sim frames so every player agrees
    let roundOverFrames = 0;
    let _frozenThisFrame = []; // slots held in hit-stop during the current frame
    let _actingFighter = null; // fighter whose update is running (owner of ground effects it spawns)

    function isFrozen(f) { return hitStopFrames > 0 || (f && f.hitStop > 0); }

    // Freeze the given fighters. keepLonger = true keeps an already longer freeze (Math.max), otherwise it is set.
    function hitStopOn(frames, fs, keepLonger) {
      for (const f of fs) {
        if (!f) continue;
        f.hitStop = keepLonger ? Math.max(f.hitStop || 0, frames) : frames;
      }
    }

    const camera = {
      x: 0,
      y: 0,
      zoom: 0.9,
      shake: 0
    };

    const particles = [];
    const shockwaves = [];
    const callouts = [];
    const projectiles = [];
    const groundAoEs = [];
    const healingFields = [];

    // ---------------------------------------------------------------------------
    // MATCH STATS (per round, per fighter slot): damage dealt / taken (shield hits count), healing done,
    // best combo, ultimates used. Shown on the victory screen.
    // ---------------------------------------------------------------------------
    let matchStats = { rounds: [] };
    let roundStats = null;
    function _newStatLine() { return { dealt: 0, taken: 0, healed: 0, combo: 0, ults: 0 }; }
    function statsResetMatch() { matchStats = { rounds: [] }; roundStats = null; }
    function statsStartRound() { roundStats = { lines: [0, 1, 2, 3].map(_newStatLine), ultWas: [false, false, false, false] }; }
    function statsOn() { return roundStats && gameMode !== 'TRAINING' && gameMode !== 'PVE' && (gameState === 'PLAYING' || gameState === 'ROUND_OVER'); }
    function statsDamage(victim, dealer, amount) {
      if (!statsOn() || !(amount > 0)) return;
      roundStats.lines[victim.slot].taken += amount;
      if (dealer && dealer !== victim && dealer.team !== victim.team) roundStats.lines[dealer.slot].dealt += amount;
    }
    function statsHeal(healer, amount) { if (statsOn() && amount > 0 && healer) roundStats.lines[healer.slot].healed += amount; }
    // every frame: best combo + ultimates started
    function statsTick() {
      if (!statsOn()) return;
      for (const f of fighters) {
        const L = roundStats.lines[f.slot];
        L.combo = Math.max(L.combo, f.comboCounter || 0);
        const u = typeof isUltState === 'function' && isUltState(f.state);
        if (u && !roundStats.ultWas[f.slot]) L.ults++;
        roundStats.ultWas[f.slot] = u;
      }
    }
    function statsEndRound(winnerTeam) {
      if (!roundStats || gameMode === 'TRAINING' || gameMode === 'PVE') return;
      matchStats.rounds.push({ n: roundNumber, winnerTeam, secs: Math.max(0, 99 - roundTimer), lines: roundStats.lines.map(l => Object.assign({}, l)) });
      roundStats = null;
    }

    function healFighter(f, amount, label = 'HEAL', healer = f) {
      if (!canBeHealed(f)) return; // no healing while a shield is up
      const healVal = Math.max(1, Math.round(amount));
      const prevHp = f.hp;
      f.hp = Math.min(f.maxHp, f.hp + healVal);
      const gained = f.hp - prevHp;
      statsHeal(healer, gained);
      if (gained > 0) {
        f.displayDamageHp = Math.max(f.displayDamageHp, f.hp);
      }
      spawnHitSparks(f.x, f.y, f.z + 36, '#34d399', 10, 6);
      spawnCallout(f.x, f.y, f.z + 38, `✨ +${healVal} HP (${label})`, '#34d399', 1.08);
    }

    function spawnGroundAoE(x, y, radius, windupFrames, holdFrames, color = '#fb7185', trimColor = '#f5c542', isMeteor = false, isGroundErupt = false) {
      groundAoEs.push({
        ownerSlot: _actingFighter ? _actingFighter.slot : -1,
        x, y,
        radius,
        windupFrames,
        holdFrames,
        age: 0,
        maxLife: windupFrames + holdFrames,
        color,
        trimColor,
        isMeteor,
        isGroundErupt
      });
    }

    // Combat text is only shown when it is about YOU: over your head, or caused by you (e.g. over the enemy you hit).
    // In 1v1 that is everything; in 2v2 the ally-vs-rival exchanges stay silent.
    function calloutIsMine(x, y) {
      if (typeof is2v2 === 'undefined' || !is2v2 || !fighters || !fighters[0]) return true;
      const me = fighters[localSlot] || fighters[0];
      let subject = null, best = 90;
      for (const f of fighters) { const d = Math.hypot(f.x - x, f.y - y); if (d < best) { best = d; subject = f; } }
      if (subject === me) return true;
      if (_actingFighter) return _actingFighter === me;
      return !!subject && subject.team !== me.team && oppOf(me) === subject; // e.g. your shots / effects landing on your target
    }

    function spawnCallout(x, y, z, text, color = '#f5c542', scale = 1.0) {
      if (!calloutIsMine(x, y)) return;
      callouts.push({
        x, y, z: z + 85,
        text,
        color,
        scale,
        life: 52,
        maxLife: 52
      });
    }

    function spawnHitSparks(x, y, z, color, count = 16, speed = 8) {
      for (let i = 0; i < count; i++) {
        const ang = fxRand() * Math.PI * 2;
        const elev = (fxRand() - 0.25) * Math.PI * 0.7;
        const spd = (0.4 + fxRand() * 0.8) * speed;
        particles.push({
          x, y, z,
          vx: Math.cos(ang) * Math.cos(elev) * spd,
          vy: Math.sin(ang) * Math.cos(elev) * spd,
          vz: Math.sin(elev) * spd + 2,
          color,
          size: 3 + fxRand() * 4.5,
          life: 18 + Math.floor(fxRand() * 14),
          maxLife: 32
        });
      }
    }

    function spawnShockwave(x, y, z, color, maxRadius = 110, vertical = false) {
      shockwaves.push({
        x, y, z,
        color,
        radius: 12,
        maxRadius,
        vertical,
        life: 20,
        maxLife: 20
      });
    }

