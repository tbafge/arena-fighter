    // ============================================================================
    // 13D. SHAPES LAND — PvE COIN FARMING (solo)
    //   Short stages of 3 waves. Enemies are literal cubes and circles with eyes (memey, low stakes):
    //   cubes hop, circles roll, both just bonk you with a basic attack.
    //   Enemies are real Fighter objects (team 1, flag isShape) so every attack, launch, Chase, Dunk and
    //   Ultimate works on them unchanged; only their brain (updateShapeAi) and their look (12w) are new.
    //   Coins: earned per shape + stage bonus, tallied on the results screen, saved in localStorage.
    // ============================================================================
    const PVE_COIN_KEY = 'afge_coins';
    const PVE_PROGRESS_KEY = 'afge_pve';

    // Per-shape rewards and base stats (scaled per stage)
    const SHAPE_TYPES = {
      CUBE:   { name: 'Cube',   hp: 220, dmg: 22, coins: 3, size: 1 },
      CIRCLE: { name: 'Circle', hp: 170, dmg: 16, coins: 2, size: 1 },
      TRIANGLE: { name: 'Golden Triangle', hp: 240, dmg: 14, coins: 100, size: 1.35 } // Endless only, rare
    };
    const BIG_SHAPE = { hpMul: 5, dmgMul: 1.6, size: 1.7, coins: 12 };
    const SHAPE_COLORS = {
      CUBE: ['#f87171', '#fb923c', '#60a5fa', '#f472b6', '#facc15'],
      CIRCLE: ['#4ade80', '#a78bfa', '#2dd4bf', '#fbbf24', '#f472b6'],
      TRIANGLE: ['#facc15']
    };

    // Stages: waves = [cubes, circles, big cubes, big circles]
    const PVE_STAGES = [
      { name: 'Square One',          hpMul: 1.0,  dmgMul: 1.0,  pace: 1.0,  bonus: 15, first: 25,
        waves: [[2, 1, 0, 0], [2, 2, 0, 0], [3, 2, 0, 0]] },
      { name: 'Going in Circles',    hpMul: 1.2,  dmgMul: 1.06, pace: 1.04, bonus: 30, first: 50,
        waves: [[1, 3, 0, 0], [2, 3, 0, 0], [2, 3, 0, 1]] },
      { name: 'Cube Root',           hpMul: 1.45, dmgMul: 1.12, pace: 1.08, bonus: 45, first: 75,
        waves: [[4, 1, 0, 0], [4, 2, 0, 0], [3, 2, 1, 0]] },
      { name: 'Full Circle',         hpMul: 1.55, dmgMul: 1.2,  pace: 1.12, bonus: 60, first: 100,
        waves: [[3, 3, 0, 0], [3, 4, 0, 0], [3, 3, 1, 1]] },
      { name: 'The Shape of Things', hpMul: 1.75, dmgMul: 1.3,  pace: 1.16, bonus: 80, first: 150,
        waves: [[4, 4, 0, 0], [4, 4, 1, 0], [4, 4, 1, 1]] }
    ];

    // ENDLESS (unlocks once every stage is cleared): one wave per round, a choice after each round (next round or cash
    // out), slowly harder. Round r: n = min(maxN, base + floor((r-1)*step)) shapes, of which min(maxBig, floor(r/bigEvery))
    // are big; hp / dmg / pace grow a little each round (capped). 2% per round: a Golden Triangle drops too (+100).
    // The account server uses the same numbers (tools/gen-catalog.js copies PVE_ENDLESS) to cap Endless payouts.
    const PVE_ENDLESS = { base: 3, step: 0.5, maxN: 10, bigEvery: 4, maxBig: 3, hpStep: 0.05, hpMax: 2.2, dmgStep: 0.025, dmgMax: 1.5,
      paceStep: 0.01, paceMax: 1.2, triangleChance: 0.02 };
    const PVE_ENDLESS_INDEX = PVE_STAGES.length; // pveStage value while playing Endless
    function pveEndlessWave(r) {
      const E = PVE_ENDLESS, n = Math.min(E.maxN, E.base + Math.floor((r - 1) * E.step)), bigs = Math.min(E.maxBig, Math.floor(r / E.bigEvery));
      const smalls = n - bigs;
      return { name: 'Endless', bonus: 0, first: 0, hpMul: Math.min(E.hpMax, 1 + E.hpStep * (r - 1)), dmgMul: Math.min(E.dmgMax, 1 + E.dmgStep * (r - 1)),
        pace: Math.min(E.paceMax, 1 + E.paceStep * (r - 1)), waves: [[Math.ceil(smalls / 2), Math.floor(smalls / 2), Math.ceil(bigs / 2), Math.floor(bigs / 2)]] };
    }
    function pveIsEndless() { return pveStage === PVE_ENDLESS_INDEX; }
    function pveStageDef() { return pveIsEndless() ? pveEndlessWave(pveRun ? pveRun.round || 1 : 1) : PVE_STAGES[pveStage]; }

    // ---------- Wallet + progress (localStorage; works without it, just not saved) ----------
    let pveCoins = 0;
    let pveCleared = {}; // stage index -> true
    try {
      pveCoins = Math.max(0, parseInt(localStorage.getItem(PVE_COIN_KEY) || '0', 10) || 0);
      pveCleared = JSON.parse(localStorage.getItem(PVE_PROGRESS_KEY) || '{}') || {};
    } catch (e) { /* storage blocked */ }
    function pveSave() {
      try {
        localStorage.setItem(PVE_COIN_KEY, String(pveCoins));
        localStorage.setItem(PVE_PROGRESS_KEY, JSON.stringify(pveCleared));
      } catch (e) { /* storage blocked */ }
    }
    function pveUnlocked(i) { return i === 0 || !!pveCleared[i - 1]; }
    function pveEndlessUnlocked() { return PVE_STAGES.every((_, i) => !!pveCleared[i]); }

    // ---------- Run state ----------
    let pveStage = 0;
    let pveWave = 0;            // 0-based
    let pveRun = null;          // { kills: {CUBE, CIRCLE, BIG}, coins, waveDelay, done, startedAt }
    let pveSavedArena = null;   // the Battle arena to restore when leaving Shapes Land

    class ShapeEnemy extends Fighter {
      constructor(slot, kind, big, stage) {
        super(slot, PVE_SHAPE_CONFIG);
        this.setupShape(slot, kind, big, stage);
      }
      setupShape(slot, kind, big, stage) {
        const T = SHAPE_TYPES[kind];
        this.isShape = true;
        this.shapeKind = kind;
        this.big = !!big;
        this.slot = slot;
        this.team = 1;
        this.bodyScale = big ? BIG_SHAPE.size : T.size;
        this.name = (big ? (kind === 'CUBE' ? 'KING CUBE' : 'QUEEN CIRCLE') : T.name.toUpperCase());
        this.classObj = { id: 'SHAPE', name: T.name, weapon: 'Bonk', range: 70, speedMult: 1, dmgMult: 1 };
        this.perkObj = PERKS[0];
        this.maxHp = Math.round(T.hp * stage.hpMul * (big ? BIG_SHAPE.hpMul : 1));
        this.shapeDmg = Math.round(T.dmg * stage.dmgMul * (big ? BIG_SHAPE.dmgMul : 1));
        this.pace = stage.pace * (big ? 0.85 : 1);
        this.stageDmg = stage.dmgMul;
        this.shapeColor = _pick(SHAPE_COLORS[kind]);
        this.resetShape();
      }
      resetForRound() {
        const keep = this.isShape ? { x: this.x, y: this.y, facing: this.facing } : null;
        super.resetForRound();
        if (keep) { Object.assign(this, keep); this.resetShape(); }
      }
      resetShape() {
        this.moveSpeed = (this.shapeKind === 'CUBE' ? 4.2 : 3.4) * this.pace;
        this.dmgScale = this.stageDmg;
        this.renderFlip = 1;
        this.hp = this.maxHp;
        this.displayDamageHp = this.maxHp;
        this.maxShieldHp = 0;
        this.spirit = 0;
        this.ai = { cd: 30 + Math.floor(simRand() * 40), hit: false, wasAir: false };
        this.rollA = simRand() * Math.PI * 2;
        this.squash = 0;
        this.popT = 0;
        this.pveGone = false;
      }
    }
    const PVE_SHAPE_CONFIG = { name: 'SHAPE', gender: 'F', classId: 'KENSEI', perkId: 'VANGUARD',
      glowColor: '#fde68a', trimColor: '#f472b6', primaryColor: '#f87171', secondaryColor: '#60a5fa' };

    // ---------- Stage flow ----------
    function startPveStage(i) {
      if (i === PVE_ENDLESS_INDEX ? !pveEndlessUnlocked() : !pveUnlocked(i)) return;
      pveEndlessPrompt(false);
      if (currentArena !== 'SHAPES') pveSavedArena = currentArena;
      gameMode = 'PVE';
      is2v2 = false; isFFA = false;
      seedMatch();
      pveStage = i;
      pveWave = 0;
      pveRun = { kills: { CUBE: 0, CIRCLE: 0, BIG: 0, TRIANGLE: 0 }, coins: 0, waveDelay: 0, done: false, frames: 0, hitsTaken: 0, round: 1, awaitChoice: false };
      currentArena = 'SHAPES';
      arenaTime.SHAPES = 'DAY';
      fighters = [fighterPool[0]];
      fighters[0].applyConfig(fighterConfigs[0]);
      fighters[0].roundsWon = 0;
      roundNumber = 1;
      pveSpawnWave(true);
      statsResetMatch();
      hideAllScreens();
      uiScreen = 'MATCH';
      const hud = document.getElementById('combatHud');
      hud.classList.remove('hidden');
      hud.classList.add('flex');
      _setShown('pveResults', false);
      resetRoundState();
      // wave 1 drops in during the 3-2-1
      for (const s of fighters) if (s.isShape) pveDropIn(s);
    }

    // Replace the shape list with the next wave (they fall from the sky, staggered)
    function pveSpawnWave(initial) {
      const st = pveStageDef();
      const [cubes, circles, bigCubes, bigCircles] = st.waves[pveWave];
      const kinds = [];
      for (let k = 0; k < cubes; k++) kinds.push(['CUBE', false]);
      for (let k = 0; k < circles; k++) kinds.push(['CIRCLE', false]);
      for (let k = 0; k < bigCubes; k++) kinds.push(['CUBE', true]);
      for (let k = 0; k < bigCircles; k++) kinds.push(['CIRCLE', true]);
      if (pveIsEndless() && simRand() < PVE_ENDLESS.triangleChance) kinds.push(['TRIANGLE', false]); // the rare golden one
      const p = fighterPool[0];
      const list = [p];
      kinds.forEach(([kind, big], n) => {
        const s = new ShapeEnemy(n + 1, kind, big, st);
        // spawn on a ring around the arena centre, away from you
        let x = 0, y = 0;
        for (let tries = 0; tries < 30; tries++) {
          const a = simRand() * Math.PI * 2, r = 260 + simRand() * 280;
          x = Math.cos(a) * r; y = Math.sin(a) * r;
          const clear = Math.hypot(x - p.x, y - p.y) > 280 && !getArenaObstacles().some(o => pointInObstacle(x, y, 50, o));
          if (clear) break;
        }
        s.x = x; s.y = y;
        s.facing = Math.atan2(p.y - y, p.x - x);
        s.dropDelay = initial ? 0 : n * 9;
        list.push(s);
      });
      fighters = list;
      p.target = null;
      if (!initial) {
        for (const s of fighters) if (s.isShape) pveDropIn(s);
        projectiles.length = 0;
        showCenterBanner(`${st.name.toUpperCase()}`, pveIsEndless() ? `ROUND ${pveRun.round}` : pveWave === st.waves.length - 1 ? `FINAL WAVE!` : `WAVE ${pveWave + 1}`, 1500);
        sfx.play('gong');
      }
    }
    function pveDropIn(s) {
      s.z = 380 + (s.dropDelay || 0) * 14 + simRand() * 60;
      s.vz = 0; s.vx = 0; s.vy = 0;
      s.state = 'IDLE';
      s.ai.wasAir = true;
      s.ai.cd = 40 + Math.floor(simRand() * 30);
    }

    function pveAliveShapes() { return fighters.filter(f => f.isShape && f.state !== 'KO' && f.hp > 0); }

    // A shape was defeated (called from applyDamage)
    function pveOnShapeKO(s) {
      if (s.pveCounted) return;
      s.pveCounted = true;
      const coins = s.big ? BIG_SHAPE.coins : SHAPE_TYPES[s.shapeKind].coins;
      if (pveRun) {
        pveRun.coins += coins;
        if (s.big) pveRun.kills.BIG++; else pveRun.kills[s.shapeKind] = (pveRun.kills[s.shapeKind] || 0) + 1;
      }
      s.popT = 0;
      s.vz = 7;
      s.vx *= 0.4; s.vy *= 0.4;
      hitStopOn(s.big ? 14 : 5, [s, fighterPool[0]], true);
      camera.shake = Math.max(camera.shake, s.big ? 16 : 6);
      sfx.play(s.big ? 'gong' : 'justDunk');
      spawnHitSparks(s.x, s.y, s.z + 30, s.shapeColor, s.big ? 34 : 18, 9);
      spawnHitSparks(s.x, s.y, s.z + 30, '#fde68a', 10, 6);
      spawnShockwave(s.x, s.y, s.z + 20, s.shapeColor, s.big ? 150 : 80, true);
      spawnCallout(s.x, s.y, s.z + 50, `+${coins} 🪙`, '#fde047', s.big ? 1.5 : 1.15);
      if (s.big) spawnCallout(s.x, s.y, s.z + 85, `👑 ${s.name} DOWN!`, '#f472b6', 1.3);
      if (s.shapeKind === 'TRIANGLE') { spawnCallout(s.x, s.y, s.z + 85, '✨ GOLDEN TRIANGLE! ✨', '#fde047', 1.5); spawnHitSparks(s.x, s.y, s.z + 30, '#fde047', 40, 12); }
    }

    // Once per frame (before anyone acts): pop timers, wave clear -> next wave / stage clear
    function pvePreFrame() {
      if (!pveRun) return;
      for (const s of fighters) {
        if (!s.isShape) continue;
        // a hit reaction landing in the same frame as the KO can pull a 0-HP shape out of KO: keep it down
        if (s.hp <= 0 && s.state !== 'KO') { s.state = 'KO'; s.stateTimer = 0; s.stateDuration = 0; s.heldByOrbChase = s.boundByMageSigil = s.heldByGunfire = false; }
        if (s.state === 'KO') { s.popT++; if (s.popT > 26) s.pveGone = true; }
        if (s.dropDelay > 0) s.dropDelay--;
      }
      if (gameState !== 'PLAYING' || pveRun.done) return;
      pveRun.frames++;
      if (pveIsEndless() && pveAliveShapes().length === 0) { // Endless: round cleared -> heal a bit, then ask
        if (pveRun.awaitChoice) return;
        pveRun.waveDelay++;
        if (pveRun.waveDelay === 1) {
          showCenterBanner(`ROUND ${pveRun.round} CLEARED`, '✨ NICE! ✨', 1100);
          const me = fighterPool[0];
          if (me.state !== 'KO' && me.hp < me.maxHp) healFighter(me, me.maxHp * 0.2, 'ROUND CLEAR');
        }
        if (pveRun.waveDelay >= 50) { pveRun.waveDelay = 0; pveRun.awaitChoice = true; pveEndlessPrompt(true); }
        return;
      }
      if (pveAliveShapes().length === 0) {
        pveRun.waveDelay++;
        if (pveRun.waveDelay === 1) {
          const last = pveWave >= pveStageDef().waves.length - 1;
          if (!last) {
            showCenterBanner('WAVE CLEARED', '✨ NICE! ✨', 1100);
            // breather: a wave clear patches you up a bit (low stakes)
            const me = fighterPool[0];
            if (me.state !== 'KO' && me.hp < me.maxHp) healFighter(me, me.maxHp * 0.2, 'WAVE CLEAR');
          }
        }
        if (pveRun.waveDelay >= 75) {
          pveRun.waveDelay = 0;
          if (pveWave >= pveStageDef().waves.length - 1) pveFinish(true);
          else { pveWave++; pveSpawnWave(false); }
        }
      }
    }

    // Stage over (clear = true when every wave is down; false when you were KO'd)
    function pveFinish(clear) {
      if (!pveRun || pveRun.done) return;
      pveRun.done = true;
      gameState = 'MATCH_OVER';
      const st = pveStageDef();
      const coins = pveRun.coins;
      pveEndlessPrompt(false);
      // paid once per run, even if rollback replays this frame (simOnce caches the result)
      pveRun.result = Object.assign({}, simOnce('pveFinish', () => {
        const endless = pveIsEndless();
        const firstClear = clear && !endless && !pveCleared[pveStage];
        const bonus = clear ? st.bonus : 0;
        const first = firstClear ? st.first : 0;
        const total = coins + bonus + first;
        const before = pveCoins;
        if (acctActive()) {
          acctPayPve(endless ? 'endless' : pveStage, clear, coins, endless ? { rounds: pveRun.round - (clear ? 0 : 1), triangles: pveRun.kills.TRIANGLE || 0 } : null);
          return { clear, bonus, first, total, before, after: before + total, firstClear };
        }
        pveCoins += total;
        if (clear && !endless) pveCleared[pveStage] = true;
        pveSave();
        return { clear, bonus, first, total, before, after: pveCoins, firstClear };
      }));
      updateCoinBadges();
      showCenterBanner(st.name.toUpperCase(), clear ? (pveIsEndless() ? 'CASHED OUT!' : 'STAGE CLEAR!') : 'SQUASHED!', 2000);
      sfx.play(clear ? 'justDunk' : 'gong');
      setTimeout(() => {
        if (uiScreen !== 'MATCH' || gameMode !== 'PVE' || !pveRun || !pveRun.done) return;
        renderPveResults();
      }, 1700);
    }

    // ---------- Shape AI ----------
    function updatePveShapes(ownerFrozen) {
      if (gameState !== 'PLAYING') return;
      const p = fighterPool[0];
      for (const s of fighters) {
        if (!s.isShape || ownerFrozen(s.slot)) continue;
        _actingFighter = s;
        updateShapeAi(s, p);
        _actingFighter = null;
      }
    }

    const SHAPE_FREE_STATES = ['IDLE', 'MOVE', 'SHAPE_ATK'];
    // Low stakes: only a couple of shapes wind up an attack at the same time (the rest wait their turn)
    function shapeMayAttack(s) {
      const cap = pveStage >= 2 ? 3 : 2;
      const busy = fighters.filter(o => o.isShape && o !== s && o.state === 'SHAPE_ATK').length;
      if (busy < cap) return true;
      s.ai.cd = 15 + Math.floor(simRand() * 20);
      return false;
    }
    function updateShapeAi(s, p) {
      const ai = s.ai;
      if (s.state === 'KO' || p.state === 'KO') { if (s.state !== 'KO' && s.z <= 0) { s.vx *= 0.8; s.vy *= 0.8; } return; }
      // Landing squash (also after a drop-in)
      const air = s.z > 1;
      if (ai.wasAir && !air) { s.squash = s.big ? 1 : 0.8; if (s.big) camera.shake = Math.max(camera.shake, 5); }
      ai.wasAir = air;
      s.squash *= 0.86;
      if (s.shapeKind === 'CIRCLE' && s.z <= 1) s.rollA += Math.hypot(s.vx, s.vy) / (24 * s.bodyScale);
      if (!SHAPE_FREE_STATES.includes(s.state)) { ai.hit = false; return; } // being comboed: no brain
      if (s.stunTimer > 0 || s.heldByOrbChase || s.boundByMageSigil || s.heldByGunfire || s.pulledByWhip) return;
      if (s.dropDelay > 0) return;

      const dx = p.x - s.x, dy = p.y - s.y, dist = Math.hypot(dx, dy) || 1;
      const ux = dx / dist, uy = dy / dist;
      const reach = (s.shapeKind === 'CUBE' ? 92 : 112) * s.bodyScale;
      if (ai.cd > 0) ai.cd--;

      if (s.state === 'SHAPE_ATK') {
        if (s.shapeKind === 'CUBE') cubeAttack(s, p, ux, uy, dist); else circleAttack(s, p, ux, uy, dist);
        return;
      }

      if (s.shapeKind === 'CUBE') {
        // Hop, hop, hop toward you; bonk when close
        if (air) return; // mid-hop: momentum carries it (state MOVE = no ground friction)
        s.facing = Math.atan2(dy, dx);
        if (s.state === 'MOVE') { s.state = 'IDLE'; s.vx = 0; s.vy = 0; ai.cd = Math.max(ai.cd, Math.round((14 + simRand() * 18) / s.pace)); }
        if (ai.cd > 0) return;
        if (dist < reach && Math.abs(p.z) < 40 && shapeMayAttack(s)) {
          s.state = 'SHAPE_ATK'; s.stateTimer = 0; s.stateDuration = 0; ai.hit = false;
          return;
        }
        // hop (a little sideways wobble so they don't stack in a line)
        const side = (simRand() - 0.5) * 0.7;
        const hx = ux - uy * side, hy = uy + ux * side, hl = Math.hypot(hx, hy) || 1;
        const sp = s.moveSpeed * (s.big ? 1.15 : 1);
        s.state = 'MOVE';
        s.vx = hx / hl * sp; s.vy = hy / hl * sp;
        s.vz = s.big ? 9.5 : 8.2;
        s.z = 1.5;
        s.squash = -0.5;
      } else {
        // Roll toward you; wind up and charge when close
        s.facing = Math.atan2(dy, dx);
        if (dist < reach && ai.cd <= 0 && s.z <= 0 && shapeMayAttack(s)) {
          s.state = 'SHAPE_ATK'; s.stateTimer = 0; s.stateDuration = 0; ai.hit = false;
          return;
        }
        s.state = 'MOVE';
        const want = dist > reach * 0.8 ? 1 : 0.15;
        s.vx = s.vx * 0.92 + ux * s.moveSpeed * want * 0.08;
        s.vy = s.vy * 0.92 + uy * s.moveSpeed * want * 0.08;
      }
    }

    // Cube: squash wind-up (24f) -> belly-flop leap onto you -> recover
    function cubeAttack(s, p, ux, uy, dist) {
      const t = s.stateTimer, ai = s.ai, W = Math.round(24 / s.pace);
      if (t < W) {
        s.facing = Math.atan2(uy, ux);
        s.vx *= 0.6; s.vy *= 0.6;
        s.squash = 0.45 * (t / W);
        if (t === 2) spawnCallout(s.x, s.y, 70 * s.bodyScale, '!', '#fde047', 0.9);
        return;
      }
      if (t === W) {
        const sp = Math.min(9, dist / 9 + 3);
        s.vx = ux * sp; s.vy = uy * sp; s.vz = 7.5; s.z = 1.5;
        s.ai.lx = ux * sp; s.ai.ly = uy * sp;
        s.squash = -0.6;
      }
      if (s.z > 0) { s.vx = ai.lx; s.vy = ai.ly; } // MOVE-less leap: keep the arc (ground friction would eat it)
      if (!ai.hit && t > W + 3 && shapeTouches(s, p, 50)) shapeBonk(s, p);
      if (t > W + 4 && s.z <= 0) {
        s.state = 'IDLE'; s.stateTimer = 0; s.vx = 0; s.vy = 0;
        ai.cd = Math.round((50 + simRand() * 40) / s.pace);
      }
    }

    // Circle: back up + spin wind-up (20f) -> rolling charge (16f) -> skid
    function circleAttack(s, p, ux, uy, dist) {
      const t = s.stateTimer, ai = s.ai, W = Math.round(20 / s.pace);
      if (t < W) {
        s.facing = Math.atan2(uy, ux);
        s.vx = -ux * 1.1; s.vy = -uy * 1.1;
        s.rollA -= 0.35;
        if (t === 2) spawnCallout(s.x, s.y, 60 * s.bodyScale, '!', '#fde047', 0.9);
        return;
      }
      if (t === W) { ai.lx = Math.cos(s.facing); ai.ly = Math.sin(s.facing); }
      if (t < W + 16) {
        const sp = 11.5 * Math.min(1.15, s.pace);
        s.vx = ai.lx * sp; s.vy = ai.ly * sp;
        if (s.animTime % 3 === 0) spawnHitSparks(s.x, s.y, 6, '#fff7ed', 2, 3);
        if (!ai.hit && shapeTouches(s, p, 44)) shapeBonk(s, p);
        return;
      }
      s.vx *= 0.8; s.vy *= 0.8;
      if (t > W + 28) { s.state = 'IDLE'; s.stateTimer = 0; ai.cd = Math.round((55 + simRand() * 45) / s.pace); }
    }

    function shapeTouches(s, p, r) {
      return Math.hypot(p.x - s.x, p.y - s.y) < r * s.bodyScale + 20 && Math.abs(p.z - s.z) < 60 * s.bodyScale;
    }

    // The basic attack landing on you: dodge i-frames, perfect parry and guard all work like vs. a fighter
    function shapeBonk(s, p) {
      s.ai.hit = true;
      if (p.state === 'KO') return;
      const ang = Math.atan2(p.y - s.y, p.x - s.x);
      if (p.iframeTimer > 0) {
        spawnCallout(p.x, p.y, p.z + 35, '💨 DODGED!', '#38bdf8', 1.0);
        return;
      }
      if (p.state === 'GUARD' && p.stateTimer <= 11) {
        sfx.play('parry');
        hitStopOn(12, [s, p]);
        p.state = 'PARRY_SUCCESS'; p.stateTimer = 0; p.stateDuration = 18;
        gainSpirit(p, 14);
        s.state = 'HITSTUN'; s.stateTimer = 0; s.stateDuration = 50;
        s.vx = -Math.cos(ang) * 9; s.vy = -Math.sin(ang) * 9;
        spawnHitSparks(s.x, s.y, 40, '#f5c542', 18, 9);
        spawnCallout(p.x, p.y, p.z + 30, '⚡ PERFECT PARRY!', '#f5c542', 1.2);
        return;
      }
      if (p.state === 'GUARD') {
        sfx.play('hit');
        p.vx = Math.cos(ang) * 6; p.vy = Math.sin(ang) * 6;
        s.vx = -Math.cos(ang) * 5; s.vy = -Math.sin(ang) * 5;
        spawnHitSparks(p.x, p.y, p.z + 35, '#38bdf8', 8, 5);
        spawnCallout(p.x, p.y, p.z + 15, 'GUARDED', '#38bdf8', 0.9);
        return;
      }
      sfx.play('hit');
      if (pveRun) pveRun.hitsTaken++;
      spawnHitSparks(p.x, p.y, p.z + 40, s.shapeColor, 12, 7);
      camera.shake = Math.max(camera.shake, s.big ? 12 : 6);
      spawnCallout(p.x, p.y, p.z + 50, s.shapeKind === 'CUBE' ? 'BONK!' : 'BOINK!', '#fda4af', 1.0);
      // Low stakes: it only knocks you back when you are just standing / walking (attacks keep going)
      const ultBusy = (typeof isUltState === 'function' && isUltState(p.state)) || p.ultArmor;
      if (!ultBusy && p.z < 6 && ['IDLE', 'MOVE'].includes(p.state)) {
        p.state = 'HITSTUN'; p.stateTimer = 0; p.stateDuration = s.big ? 20 : 12;
        p.vx = Math.cos(ang) * (s.big ? 9 : 6); p.vy = Math.sin(ang) * (s.big ? 9 : 6);
      }
      hitStopOn(5, [s, p]);
      applyDamage(p, s.shapeDmg);
    }

    // ---------- HUD ----------
    // Right-side bar = the whole wave's remaining HP
    function pveHudProxy() {
      const shapes = fighters.filter(f => f.isShape);
      const maxHp = shapes.reduce((a, f) => a + f.maxHp, 0) || 1;
      const hp = shapes.reduce((a, f) => a + Math.max(0, f.state === 'KO' ? 0 : f.hp), 0);
      const disp = shapes.reduce((a, f) => a + Math.max(0, f.state === 'KO' ? 0 : f.displayDamageHp), 0);
      return { hp, maxHp, displayDamageHp: disp, shieldHp: 0, spirit: 0, roundsWon: 0, comboCounter: 0, comboDamage: 0,
        specialCooldown: 0, comboBreakCooldown: 0, ultRecastTimer: 0, ultMageTimer: 0, state: 'IDLE', classObj: { id: 'SHAPE' } };
    }
    function updatePveHud() {
      if (!pveRun) return;
      const st = pveStageDef();
      const left = pveAliveShapes().length;
      const set = (id, t) => { const el = document.getElementById(id); if (el && el.textContent !== t) el.textContent = t; };
      const wave = pveIsEndless() ? `ROUND ${pveRun.round}` : `WAVE ${pveWave + 1}/${st.waves.length}`;
      set('hudP2Name', wave);
      set('hudP2Class', `${left} shape${left === 1 ? '' : 's'} left`);
      set('hudP2HpText', `${left} LEFT`);
      set('hudRoundText', wave);
      set('hudTimer', `🪙${pveRun.coins}`);
      set('hudTopP2', 'SHAPES');
    }

    // ---------- Coin display (title + Shapes Land screen) ----------
    function updateCoinBadges() {
      document.querySelectorAll('.coin-count').forEach(el => { el.textContent = pveCoins.toLocaleString(); });
    }

    // ---------- Menus ----------
    function openPve() {
      sfx.play('ui');
      hideAllScreens();
      if (currentArena !== 'SHAPES') pveSavedArena = currentArena;
      currentArena = 'SHAPES';
      enterMenuScene();
      gameMode = 'PVE';
      is2v2 = false; isFFA = false;
      uiScreen = 'PVE';
      _setShown('pveScreen', true);
      renderPveStages();
    }
    function leavePve() {
      if (currentArena === 'SHAPES') currentArena = pveSavedArena || 'SHRINE';
      pveRun = null;
      gameMode = 'AI';
    }

    function renderPveStages() {
      updateCoinBadges();
      const box = document.getElementById('pveStageList');
      if (!box) return;
      box.innerHTML = PVE_STAGES.map((st, i) => {
        const open = pveUnlocked(i), done = !!pveCleared[i];
        const total = st.waves.reduce((a, w) => a + w[0] + w[1] + w[2] + w[3], 0);
        const bigs = st.waves.reduce((a, w) => a + w[2] + w[3], 0);
        const icons = '🟥'.repeat(Math.min(3, Math.ceil(i / 2) + 1));
        return `<button class="pve-stage ${open ? '' : 'locked'} ${done ? 'done' : ''}" ${open ? `onclick="startPveStage(${i})"` : 'disabled'}>
          <span class="pve-stage-num">${i + 1}</span>
          <span class="pve-stage-body">
            <span class="pve-stage-name">${st.name}</span>
            <span class="pve-stage-sub">${st.waves.length} waves · ${total} shapes${bigs ? ` · ${bigs} 👑 big` : ''} · ${icons}</span>
          </span>
          <span class="pve-stage-reward">${open ? (done ? `<b>✓ Cleared</b><small>+${st.bonus} 🪙 clear bonus</small>` : `<b>+${st.bonus + st.first} 🪙</b><small>first clear bonus</small>`) : '<b>🔒</b><small>Clear stage ' + i + '</small>'}</span>
        </button>`;
      }).join('') + (() => {
        const open = pveEndlessUnlocked();
        return `<button class="pve-stage pve-endless ${open ? '' : 'locked'}" ${open ? `onclick="startPveStage(${PVE_ENDLESS_INDEX})"` : 'disabled'}>
          <span class="pve-stage-num">∞</span>
          <span class="pve-stage-body">
            <span class="pve-stage-name">Endless</span>
            <span class="pve-stage-sub">One wave per round · keep going or cash out · slowly harder · ✨ rare Golden Triangle (+100)</span>
          </span>
          <span class="pve-stage-reward">${open ? '<b>Farm 🪙</b><small>coins per shape</small>' : '<b>🔒</b><small>Clear every stage</small>'}</span>
        </button>`;
      })();
    }

    function renderPveResults() {
      const r = pveRun.result, st = pveStageDef(), k = pveRun.kills, endless = pveIsEndless();
      const row = (label, n, each, extra) => `<tr><td>${label}</td><td>${n !== null ? '×' + n : ''}</td><td class="pve-coin">${extra !== undefined ? extra : '+' + n * each} 🪙</td></tr>`;
      const rows = [
        row('🟥 Cubes smashed', k.CUBE, SHAPE_TYPES.CUBE.coins),
        row('🟢 Circles popped', k.CIRCLE, SHAPE_TYPES.CIRCLE.coins),
        k.BIG ? row('👑 Big shapes toppled', k.BIG, BIG_SHAPE.coins) : '',
        k.TRIANGLE ? row('✨ Golden Triangles', k.TRIANGLE, SHAPE_TYPES.TRIANGLE.coins) : '',
        r.clear ? row('🏁 Stage clear bonus', null, 0, '+' + r.bonus) : '',
        r.firstClear ? row('⭐ First clear bonus', null, 0, '+' + r.first) : ''
      ].join('');
      const secs = Math.round(pveRun.frames / 60);
      const roundsDone = pveRun.round - (r.clear ? 0 : 1);
      document.getElementById('pveResultsKicker').textContent = endless ? 'Endless' : `Stage ${pveStage + 1} · ${st.name}`;
      document.getElementById('pveResultsTitle').textContent = endless ? (r.clear ? 'CASHED OUT!' : 'SQUASHED BY SHAPES') : r.clear ? 'STAGE CLEAR!' : 'SQUASHED BY SHAPES';
      document.getElementById('pveResultsSub').textContent = endless
        ? `${roundsDone} round${roundsDone === 1 ? '' : 's'} cleared · ${secs}s${r.clear ? '' : ' · you keep the coins you earned'}`
        : r.clear
        ? `${secs}s · ${pveRun.hitsTaken} bonk${pveRun.hitsTaken === 1 ? '' : 's'} taken`
        : `Reached wave ${pveWave + 1} of ${st.waves.length} · you keep the coins you earned`;
      document.getElementById('pveResultsTable').innerHTML = rows + `<tr class="pve-total"><td>Total</td><td></td><td class="pve-coin">+${r.total} 🪙</td></tr>`;
      document.getElementById('pveResultsWallet').innerHTML = `Wallet: <b>${r.before.toLocaleString()}</b> → <b class="coin-up">${r.after.toLocaleString()}</b> 🪙`;
      const next = document.getElementById('pveNextBtn');
      const hasNext = !endless && r.clear && pveStage + 1 < PVE_STAGES.length;
      next.style.display = hasNext ? '' : 'none';
      _setShown('pveResults', true);
    }
    // Endless: after each round, choose to keep going or cash out
    function pveEndlessPrompt(show) {
      let el = document.getElementById('pveEndlessPrompt');
      if (!show) { if (el) el.classList.add('hidden'); return; }
      if (!el) { el = document.createElement('div'); el.id = 'pveEndlessPrompt'; el.className = 'pve-endless-prompt donghua-panel'; document.body.appendChild(el); }
      const next = pveRun.round + 1, preview = pveEndlessWave(next), n = preview.waves[0].reduce((a, b) => a + b, 0);
      el.innerHTML = `<div class="pep-kicker">Endless</div><h3 class="font-cinzel">ROUND ${pveRun.round} CLEARED</h3>
        <p>Coins this run: <b>${pveRun.coins} 🪙</b></p>
        <div class="pep-btns"><button class="pep-go" onclick="pveEndlessContinue()">▶ Round ${next} <small>${n} shapes</small></button>
        <button class="pep-stop" onclick="pveEndlessStop()">💰 Cash out</button></div>`;
      el.classList.remove('hidden');
    }
    function pveEndlessContinue() {
      if (!pveRun || !pveRun.awaitChoice || pveRun.done) return;
      sfx.play('ui'); pveEndlessPrompt(false);
      pveRun.awaitChoice = false; pveRun.round++; pveWave = 0;
      pveSpawnWave(false);
    }
    function pveEndlessStop() {
      if (!pveRun || !pveRun.awaitChoice || pveRun.done) return;
      pveEndlessPrompt(false);
      pveFinish(true);
    }
    function pveRetry() { _setShown('pveResults', false); startPveStage(pveStage); }
    function pveNext() { _setShown('pveResults', false); startPveStage(Math.min(PVE_STAGES.length - 1, pveStage + 1)); }
    function pveToStages() { _setShown('pveResults', false); openPve(); }
    function pveToTitle() { _setShown('pveResults', false); leavePve(); openTitle(); }

    // Leaving PvE through other menus puts the Battle arena back
    (function () {
      const _openTitle = openTitle, _openSetup = openSetup, _quitMatch = quitMatch;
      openTitle = function (silent) {
        if (gameMode === 'PVE') leavePve();
        _setShown('pveScreen', false); _setShown('pveResults', false);
        _openTitle(silent);
        updateCoinBadges();
      };
      openSetup = function (mode, source, twoVtwo) {
        if (gameMode === 'PVE' || currentArena === 'SHAPES') leavePve();
        _setShown('pveScreen', false); _setShown('pveResults', false);
        _openSetup(mode, source, twoVtwo);
      };
      quitMatch = function () {
        if (gameMode === 'PVE') { pveEndlessPrompt(false); pveRun = null; openPve(); return; }
        _quitMatch();
      };
      const _hideAll = hideAllScreens;
      hideAllScreens = function () { _hideAll(); _setShown('pveScreen', false); _setShown('pveResults', false); pveEndlessPrompt(false); };
    })();
    updateCoinBadges();
