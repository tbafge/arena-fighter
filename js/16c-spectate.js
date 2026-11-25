    // ============================================================================
    // 16C. SPECTATING an online match.
    //   Spectators never connect to the players and nobody waits for them: every player sends its own FINAL inputs
    //   to the room server, which relays them here (16 / server/worker.js). This computer runs the same match from
    //   the same setup + inputs (the sim is deterministic) about 1 second behind live, so every input has already
    //   arrived: no prediction, no rollback. Joining mid-match: the room sends the whole input log so far and we
    //   fast-forward through it (silently) to 1 s behind live.
    // ============================================================================
    const SPEC_DELAY = 60;        // frames behind the newest input we have from every player (1 s)
    const SPEC_SLACK = 15;        // +/- frames we let it drift before speeding up / waiting
    let specSession = null;
    const _SPEC_EMPTY = [0, 0, 0, 0, 0];

    function specStart(setup) {
      if (netSession) netStop();
      const modal = document.getElementById('victoryModal'); if (modal) { modal.classList.add('hidden'); modal.classList.remove('flex'); }
      onlineMatchSetup = setup;
      gameMode = 'AI';
      is2v2 = !!setup.is2v2;
      isFFA = is2v2 && !!setup.ffa;
      aiDifficulty = setup.difficulty;
      arenaTime[setup.arena] = setup.time;
      setArena(setup.arena);
      nextMatchSeed = setup.seed;
      startMatch();
      const humans = setup.humans.slice();
      localSlot = humans.length ? humans[0] : 0;             // whose view (HUD) the spectator gets
      for (let s = 0; s < 4; s++) simHuman[s] = humans.includes(s);
      specSession = { setup, humans, inputs: Object.fromEntries(humans.map(s => [s, []])), playing: false, stats: { stalls: 0, fast: 0 } };
      simInputHook = _specInputsFor;
      if (typeof netBackgroundTicker === 'function') netBackgroundTicker(true); // keeps up while the tab is hidden (14)
      _specBanner(true);
    }

    function specStop() {
      if (!specSession) return;
      specSession = null;
      simInputHook = null;
      if (typeof netBackgroundTicker === 'function' && !netSession) netBackgroundTicker(false);
      simReplaying = false;
      localSlot = 0;
      simHuman[0] = true; simHuman[1] = simHuman[2] = simHuman[3] = false;
      _specBanner(false);
    }

    function specReceive(m) {
      const S = specSession;
      if (!S || m.m !== S.setup.seed || !S.inputs[m.s] || !Array.isArray(m.in)) return;
      const arr = S.inputs[m.s], f0 = m.f0 | 0;
      if (f0 > arr.length + 1) return;                          // never happens (the server sends them in order)
      for (let i = arr.length + 1 - f0; i < m.in.length; i++) arr.push(m.in[i]);
    }

    function _specInputsFor(frame) {
      const S = specSession;
      for (const s of S.humans) {
        const r = S.inputs[s][frame - 1] || _SPEC_EMPTY;
        const o = simInputs[s];
        o.move = r[0] | 0; o.ax = r[1] | 0; o.ay = r[2] | 0; o.held = r[3] | 0; o.press = r[4] | 0;
      }
    }

    // newest frame we have every player's input for
    function _specAvail() {
      const S = specSession;
      let a = Infinity;
      for (const s of S.humans) a = Math.min(a, S.inputs[s].length);
      return a === Infinity ? 0 : a;
    }

    // one 60 Hz tick (the main loop calls this instead of updateGamePhysics while spectating)
    function specTick() {
      const S = specSession;
      if (!S) return;
      if (gameState === 'MATCH_OVER') { updateGamePhysics(); return; } // victory screen: nothing left to sync
      const behind = _specAvail() - simFrame;
      if (!S.playing) { if (behind < SPEC_DELAY) { S.stats.stalls++; return; } S.playing = true; }
      let steps;
      if (behind > SPEC_DELAY + 240) steps = Math.min(behind - SPEC_DELAY, 60);  // joined late: fast-forward
      else if (behind > SPEC_DELAY + SPEC_SLACK) steps = Math.min(6, 2 + Math.floor((behind - SPEC_DELAY - SPEC_SLACK) / 40)); // drifted: catch up
      else if (behind < 1) steps = 0;                                            // no input yet (a player hiccup)
      else if (behind < SPEC_DELAY - SPEC_SLACK) steps = (S.tick = (S.tick || 0) + 1) % 2; // ahead: half speed
      else steps = 1;
      if (!steps) { S.stats.stalls++; return; }
      const silent = steps > 2;
      if (silent) { S.stats.fast += steps; simReplaying = true; }
      try { for (let i = 0; i < steps && simFrame < _specAvail(); i++) updateGamePhysics(); }
      finally { if (silent) simReplaying = false; }
    }

    function _specBanner(on) {
      let el = document.getElementById('specBanner');
      if (!on) { if (el) el.remove(); return; }
      if (!el) {
        el = document.createElement('div'); el.id = 'specBanner';
        el.style.cssText = 'position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:60;padding:5px 14px;border-radius:999px;' +
          'background:rgba(15,10,30,0.78);border:1px solid rgba(165,180,252,0.5);color:#e0e7ff;font:700 13px system-ui,sans-serif;pointer-events:none';
        document.body.appendChild(el);
      }
      el.textContent = `👁 Spectating · Room ${typeof onlineRoomCode !== 'undefined' ? onlineRoomCode : ''} · 1 s delay`;
    }
