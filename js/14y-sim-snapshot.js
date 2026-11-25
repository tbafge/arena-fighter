    // ============================================================================
    // 14Y. SIM SNAPSHOTS + REPLAY (online step 2, rollback netcode — ONLINE_PLAN.md section 3)
    //   simSave()      -> a snapshot of the whole simulation (fighters, projectiles, ground effects, round flow,
    //                     RNG, frame counter... plus the visual arrays so effects don't double up after a rollback).
    //   simLoad(snap)  -> puts the simulation back exactly as it was (a snapshot can be loaded many times).
    //   simInputHook   -> when set, updateGamePhysics asks it for the frame's input records instead of reading the
    //                     local keyboard / mouse (netplay + replays).
    //   simReplaying   -> true while frames are being re-simulated after a rollback: sounds are muted.
    //   Deep copy rules: Fighter objects are kept by identity (their fields are copied separately), plain objects /
    //   arrays / Maps / Sets are copied (shared references stay shared), anything else (canvases, DOM, static
    //   class / perk data) is kept by reference.
    // ============================================================================
    let simInputHook = null;
    let simReplaying = false;

    // scalar / replaceable globals of the simulation: [get, set]
    const SIM_GLOBALS = {
      gameState: [() => gameState, v => { gameState = v; }],
      gameMode: [() => gameMode, v => { gameMode = v; }],
      currentArena: [() => currentArena, v => { currentArena = v; }],
      is2v2: [() => is2v2, v => { is2v2 = v; }],
      isFFA: [() => isFFA, v => { isFFA = v; }],
      aiDifficulty: [() => aiDifficulty, v => { aiDifficulty = v; }],
      roundNumber: [() => roundNumber, v => { roundNumber = v; }],
      roundTimer: [() => roundTimer, v => { roundTimer = v; }],
      roundTimerTick: [() => roundTimerTick, v => { roundTimerTick = v; }],
      countdownFrames: [() => countdownFrames, v => { countdownFrames = v; }],
      hitStopFrames: [() => hitStopFrames, v => { hitStopFrames = v; }],
      roundOverFrames: [() => roundOverFrames, v => { roundOverFrames = v; }],
      frozenThisFrame: [() => _frozenThisFrame, v => { _frozenThisFrame = v; }],
      actingFighter: [() => _actingFighter, v => { _actingFighter = v; }],
      matchStats: [() => matchStats, v => { matchStats = v; }],
      roundStats: [() => roundStats, v => { roundStats = v; }],
      ultCutIn: [() => ultCutIn, v => { ultCutIn = v; }],
      pveStage: [() => pveStage, v => { pveStage = v; }],
      pveWave: [() => pveWave, v => { pveWave = v; }],
      pveRun: [() => pveRun, v => { pveRun = v; }],
      fighters: [() => fighters, v => { fighters = v; }],
      rng: [() => _simRngState, v => { _simRngState = v; }],
      frame: [() => simFrame, v => { simFrame = v; }]
    };
    // arrays other code holds on to: restored in place
    const SIM_ARRAYS = {
      projectiles: () => projectiles, groundAoEs: () => groundAoEs, healingFields: () => healingFields,
      ultWaves: () => ultWaves, fanTrails: () => fanTrails,
      particles: () => particles, shockwaves: () => shockwaves, callouts: () => callouts
    };

    function _snapCopy(v, memo) {
      if (v === null || typeof v !== 'object') return v;
      if (v instanceof Fighter) return v; // identity; its fields are saved on their own
      if (memo.has(v)) return memo.get(v);
      let out;
      if (Array.isArray(v)) {
        out = new Array(v.length); memo.set(v, out);
        for (let i = 0; i < v.length; i++) out[i] = _snapCopy(v[i], memo);
        return out;
      }
      if (v instanceof Map) { out = new Map(); memo.set(v, out); for (const [k, x] of v) out.set(_snapCopy(k, memo), _snapCopy(x, memo)); return out; }
      if (v instanceof Set) { out = new Set(); memo.set(v, out); for (const x of v) out.add(_snapCopy(x, memo)); return out; }
      const proto = Object.getPrototypeOf(v);
      if (proto !== Object.prototype && proto !== null) return v; // canvas, DOM, typed data: by reference
      out = {}; memo.set(v, out);
      for (const k in v) out[k] = _snapCopy(v[k], memo);
      return out;
    }
    // static per-fighter data that never changes during a match (kept by reference, not copied)
    const _SNAP_FIGHTER_REF = new Set(['config', 'classObj', 'perkObj']);
    function _snapFighter(f, memo) {
      const props = {};
      for (const k of Object.keys(f)) props[k] = _SNAP_FIGHTER_REF.has(k) ? f[k] : _snapCopy(f[k], memo);
      return props;
    }

    function simSave() {
      const memo = new Map();
      const snap = { g: {}, a: {}, f: [] };
      // every fighter the sim can reach: the current list + anything referenced from it
      const seen = new Set();
      const addF = f => { if (f && f instanceof Fighter && !seen.has(f)) { seen.add(f); snap.f.push([f, _snapFighter(f, memo)]); } };
      for (const f of fighters) addF(f);
      for (const k in SIM_GLOBALS) snap.g[k] = _snapCopy(SIM_GLOBALS[k][0](), memo);
      for (const k in SIM_ARRAYS) snap.a[k] = _snapCopy(SIM_ARRAYS[k](), memo);
      return snap;
    }

    function simLoad(snap) {
      const memo = new Map(); // fresh copies so the snapshot stays reusable
      for (const [f, props] of snap.f) {
        for (const k of Object.keys(f)) if (!(k in props)) delete f[k];
        for (const k in props) f[k] = _SNAP_FIGHTER_REF.has(k) ? props[k] : _snapCopy(props[k], memo);
      }
      for (const k in SIM_GLOBALS) SIM_GLOBALS[k][1](_snapCopy(snap.g[k], memo));
      for (const k in SIM_ARRAYS) {
        const arr = SIM_ARRAYS[k](), src = _snapCopy(snap.a[k], memo);
        arr.length = 0;
        for (const x of src) arr.push(x);
      }
    }

    // Sounds are muted while re-simulating (they already played, or belong to a corrected past)
    (function () {
      const play = sfx.play.bind(sfx);
      sfx.play = function () { if (simReplaying) return; return play.apply(null, arguments); };
    })();
