    // ============================================================================
    // 00S. SIMULATION CORE — determinism helpers (online step 1, see ONLINE_PLAN.md section 4)
    //   simRand()   : seeded gameplay RNG (Mulberry32). Anything that changes what HAPPENS in a match
    //                 (AI choices, spawn spots, gameplay rolls) must use it. Its state is part of the sim state.
    //   fxRand()    : visual-only randomness (sparks, particles, petals...). Never feeds back into gameplay,
    //                 so graphics settings / particle counts can't desync two players.
    //   simSeed(n)  : reseed at match start (online: the seed comes from the room).
    //   simFrame    : frame counter of the running match (advanced once per sim step).
    //   simChecksum(): 32-bit hash of the whole simulation state (desync detection + twin-sim test).
    // ============================================================================
    let _simRngState = 0x9e3779b9 >>> 0;
    let simFrame = 0;
    function simSeed(seed) { _simRngState = (seed >>> 0) || 1; simFrame = 0; }
    function simRand() {
      let t = (_simRngState = (_simRngState + 0x6D2B79F5) >>> 0);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    const fxRand = Math.random.bind(Math);
    let onlineMatchSetup = null; // the host's setup while an online match runs (js/16-online.js)
    let nextMatchSeed = null; // set by the online lobby / tests before a match starts; otherwise a fresh random seed
    function seedMatch() { simSeed(nextMatchSeed !== null ? nextMatchSeed : newMatchSeed()); nextMatchSeed = null; _simOnce.clear(); }
    // Real-world side effects inside the sim (coin payouts, saves) must happen once per match even though rollback
    // can simulate the same frame several times: simOnce runs fn the first time and returns its cached result after.
    const _simOnce = new Map();
    function simOnce(key, fn) { if (!_simOnce.has(key)) _simOnce.set(key, fn()); return _simOnce.get(key); }
    function newMatchSeed() { return (Math.random() * 4294967296) >>> 0; }

    // ---------- checksum ----------
    // FNV-1a over a canonical walk of the sim state. Numbers hash their exact float64 bits.
    const _ckBuf = new DataView(new ArrayBuffer(8));
    let _ck = 0;
    function _ckByte(b) { _ck = Math.imul(_ck ^ b, 16777619) >>> 0; }
    function _ckNum(n) {
      _ckBuf.setFloat64(0, n);
      for (let i = 0; i < 8; i++) _ckByte(_ckBuf.getUint8(i));
    }
    function _ckStr(s) { for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); _ckByte(c & 255); _ckByte(c >> 8); } _ckByte(0); }
    // fields that are static data or pure visuals (never read by gameplay). muzzleOff is captured by the
    // renderer; tracers are cosmetic (gun hits resolve in checkHitDetection) and start at that drawn muzzle.
    const SIM_HASH_SKIP = new Set(['config', 'classObj', 'perkObj', 'gender', 'name', 'blinkTimer', 'muzzleOff', 'lastTracer', 'visIso',
      'trailPts', 'trailTick', 'seraphTick', 'warTick']); // gacha cosmetics (visual, random jitter)
    function _ckVal(v, depth, seen) {
      if (v === null || v === undefined) { _ckByte(v === null ? 1 : 2); return; }
      const t = typeof v;
      if (t === 'number') { _ckByte(3); _ckNum(v); return; }
      if (t === 'boolean') { _ckByte(v ? 4 : 5); return; }
      if (t === 'string') { _ckByte(6); _ckStr(v); return; }
      if (t !== 'object' || depth > 6) { _ckByte(7); return; }
      if (typeof Fighter === 'function' && v instanceof Fighter && depth > 0) { _ckByte(8); _ckNum(v.slot); return; } // reference
      if (typeof Node !== 'undefined' && v instanceof Node) { _ckByte(9); return; }
      if (seen.has(v)) { _ckByte(10); return; }
      seen.add(v);
      if (Array.isArray(v)) { _ckByte(11); _ckNum(v.length); for (const x of v) _ckVal(x, depth + 1, seen); return; }
      if (v instanceof Map) { _ckByte(12); for (const [k, x] of v) { _ckVal(k, depth + 1, seen); _ckVal(x, depth + 1, seen); } return; }
      if (v instanceof Set) { _ckByte(13); for (const x of v) _ckVal(x, depth + 1, seen); return; }
      _ckByte(14);
      for (const k of Object.keys(v)) {
        if (SIM_HASH_SKIP.has(k) || typeof v[k] === 'function') continue;
        _ckStr(k); _ckVal(v[k], depth + 1, seen);
      }
    }
    // the list of sim-state roots; files that add sim state register it here (name -> getter)
    const SIM_STATE = {};
    function simChecksum(parts) {
      _ck = 2166136261;
      const seen = new Set();
      _ckNum(_simRngState); _ckNum(simFrame);
      for (const k of Object.keys(SIM_STATE)) {
        if (parts && !parts.includes(k)) continue;
        _ckStr(k); _ckVal(SIM_STATE[k](), 0, seen);
      }
      return _ck >>> 0;
    }
    // Sim-state roots (globals from later files; read at call time). Visual-only state (particles, shockwaves,
    // callouts, camera, ultCutIn, afterimages...) is deliberately NOT here.
    Object.assign(SIM_STATE, {
      flow: () => [gameState, gameMode, currentArena, is2v2, isFFA, aiDifficulty, roundNumber, roundTimer, roundTimerTick,
        countdownFrames, hitStopFrames, typeof roundOverFrames === 'number' ? roundOverFrames : 0],
      fighters: () => fighters,
      projectiles: () => projectiles.filter(p => p.kind !== 'tracer'),
      groundAoEs: () => groundAoEs,
      healingFields: () => healingFields,
      ultWaves: () => ultWaves,
      fanTrails: () => fanTrails,
      pve: () => [pveStage, pveWave, pveRun],
      stats: () => [matchStats, roundStats]
    });
