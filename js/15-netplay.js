    // ============================================================================
    // 15. NETPLAY — rollback netcode session (online step 2, ONLINE_PLAN.md section 3)
    //   Transport-agnostic: netStart({ send }) gets a function that delivers a message to the other players, and
    //   whatever receives their messages calls netReceive(msg). Every computer runs the whole match; only input
    //   records travel. While netplay runs, the main loop calls netTick() at 60 Hz instead of updateGamePhysics().
    //
    //   Each tick:
    //    1. a remote input arrived that differs from what we guessed  -> load the snapshot before that frame and
    //       re-simulate up to the present with the corrected inputs (simReplaying = true: no sounds)
    //    2. if we are too far ahead of what the others confirmed (> NET_MAX_PREDICTION frames), or ahead of them in
    //       time, wait this tick (stall) instead of guessing further
    //    3. read the local keyboard / mouse into the record for frame (now + delay) and send our recent inputs
    //       (several frames per packet, so a lost packet is covered by the next one)
    //    4. simulate one frame: local + confirmed remote inputs; missing remote inputs are predicted (last known
    //       movement / aim / held buttons, no new presses)
    //   Every NET_CHECK_EVERY frames the confirmed state's checksum is exchanged: a mismatch = desync (reported).
    // ============================================================================
    const NET_MAX_PREDICTION = 12; // frames we may run ahead of the slowest confirmed remote input (~200 ms: a slow
                                   // PC's hiccup or a Wi-Fi burst makes corrections a bit bigger instead of freezing)
    const NET_CHECK_EVERY = 30;    // checksum exchange interval (frames)
    const NET_SNAPSHOTS = 24;      // how many past frames can be rolled back to (> prediction window + delay)
    const NET_MAX_RESEND = 24;     // max input frames per packet

    let netSession = null;

    // Input delay from the round-trip time measured in the lobby: hides most of the one-way trip so rollbacks
    // stay short (~1 frame on a nearby link, 3-4 for Mexico <-> Argentina).
    // ~80% of the one-way trip: ping 30 ms -> 1 frame, 60 -> 2, 100 -> 3, 150 -> 4, 200+ -> 5
    function netAutoDelay(rttMs) { return Math.max(1, Math.min(5, Math.round((rttMs / 2) / (1000 / 60) * 0.8 + 0.5))); }

    function _netRec(r) { return [r.move | 0, r.ax | 0, r.ay | 0, r.held | 0, r.press | 0]; }
    function _netObj(a) { return { move: a[0], ax: a[1], ay: a[2], held: a[3], press: a[4] }; }
    function _netSame(a, b) { return a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3] && a[4] === b[4]; }
    const _NET_EMPTY = [0, 0, 0, 0, 0];

    // opts: { localSlot, humans: [slots driven by people], delay (frames), send(msg), onDesync(info) }
    function netStart(opts) {
      if (simFrame !== 0) throw new Error('netStart: the match must be on frame 0 (start it in the same task)');
      const humans = opts.humans.slice();
      localSlot = opts.localSlot;
      for (let s = 0; s < 4; s++) simHuman[s] = humans.includes(s);
      const remotes = humans.filter(s => s !== localSlot);
      netSession = {
        localSlot, humans, remotes,
        delay: Math.max(0, opts.delay | 0),
        send: opts.send, onDesync: opts.onDesync || null,
        local: new Map(),                                   // frame -> input array
        remote: Object.fromEntries(remotes.map(s => [s, new Map()])),
        confirmed: Object.fromEntries(remotes.map(s => [s, 0])), // last frame with all inputs received (contiguous)
        lastKnown: Object.fromEntries(remotes.map(s => [s, _NET_EMPTY])),
        used: new Map(),                                    // frame -> { slot: input array used (maybe predicted) }
        snaps: new Map(),                                   // frame -> state after that frame
        rollbackTo: null,                                   // earliest frame that must be re-simulated
        peerAck: Object.fromEntries(remotes.map(s => [s, 0])),   // newest of OUR frames each peer has
        peerFrame: Object.fromEntries(remotes.map(s => [s, 0])), // their sim frame (last report)
        peerAdv: Object.fromEntries(remotes.map(s => [s, 0])),
        sums: new Map(), peerSums: new Map(), checkedTo: 0, lastCheckSent: 0,
        rtt: 0, waitFrames: 0, tick: 0,
        stats: { rollbacks: 0, replayed: 0, maxDepth: 0, stalls: 0, timeSyncWaits: 0, predictedFrames: 0, desyncs: 0, packetsIn: 0, packetsOut: 0 }
      };
      // frames before the first delayed input: everyone agrees they're empty
      for (let f = 1; f <= netSession.delay; f++) netSession.local.set(simFrame + f, _NET_EMPTY);
      netSession.snaps.set(simFrame, simSave());
      simInputHook = _netInputsFor;
      if (typeof netBackgroundTicker === 'function') netBackgroundTicker(true); // keep running in a hidden tab (14)
      return netSession;
    }

    function netStop() {
      if (typeof netBackgroundTicker === 'function') netBackgroundTicker(false);
      simInputHook = null;
      netSession = null;
      localSlot = 0;
      simHuman[0] = true; simHuman[1] = simHuman[2] = simHuman[3] = false;
    }

    // simInputHook while netplay runs: the records for frame `frame`
    function _netInputsFor(frame) {
      const n = netSession;
      const used = {};
      Object.assign(simInputs[n.localSlot], _netObj(n.local.get(frame) || _NET_EMPTY));
      for (const s of n.remotes) {
        let rec = n.remote[s].get(frame);
        if (!rec) { // predict: keep moving / aiming / holding like last time, but no new button presses
          const k = _netLastKnownBefore(s, frame);
          rec = [k[0], k[1], k[2], k[3], 0];
          if (!simReplaying) n.stats.predictedFrames++;
        }
        used[s] = rec;
        Object.assign(simInputs[s], _netObj(rec));
      }
      n.used.set(frame, used);
    }

    // newest confirmed input of slot s at or before frame f (what we predict from)
    function _netLastKnownBefore(s, f) {
      const n = netSession, m = n.remote[s];
      for (let g = Math.min(f, n.confirmed[s]); g > n.confirmed[s] - 64 && g > 0; g--) { const r = m.get(g); if (r) return r; }
      return n.lastKnown[s];
    }

    function netReceive(msg) {
      const n = netSession;
      if (!n || !msg) return;
      if (msg.t === 'in') {
        const s = msg.s;
        if (!n.remote[s]) return;
        n.stats.packetsIn++;
        const m = n.remote[s];
        for (let i = 0; i < msg.in.length; i++) {
          const f = msg.f0 + i;
          if (m.has(f)) continue;
          const rec = msg.in[i];
          m.set(f, rec);
          // already simulated this frame with a guess that turned out wrong -> roll back to it
          const used = n.used.get(f);
          if (f <= simFrame && used && used[s] && !_netSame(used[s], rec)) {
            if (n.rollbackTo === null || f < n.rollbackTo) n.rollbackTo = f;
          }
        }
        while (m.has(n.confirmed[s] + 1)) n.confirmed[s]++;
        n.lastKnown[s] = m.get(n.confirmed[s]) || n.lastKnown[s];
        if (msg.ack > n.peerAck[s]) n.peerAck[s] = msg.ack;
        n.peerFrame[s] = msg.fr;
        n.peerAdv[s] = msg.adv;
        if (msg.echo && msg.echo !== n._echoUsed) { // each echoed timestamp measures one round trip, once
          n._echoUsed = msg.echo;
          const r = performance.now() - msg.echo; n.rtt = n.rtt ? n.rtt * 0.9 + r * 0.1 : r;
        }
        n._echo = msg.ts;
      } else if (msg.t === 'ck') {
        n.peerSums.set(msg.frame, msg.sum);
        _netCompareSums();
      }
    }

    function _netMinConfirmed() {
      const n = netSession;
      let m = Infinity;
      for (const s of n.remotes) m = Math.min(m, n.confirmed[s]);
      return m === Infinity ? simFrame : m;
    }

    function _netCompareSums() {
      const n = netSession;
      for (const [f, theirs] of n.peerSums) {
        if (!n.sums.has(f) || f > n.checkedTo) continue;
        n.peerSums.delete(f);
        if (n.sums.get(f) !== theirs) {
          n.stats.desyncs++;
          if (n.onDesync) n.onDesync({ frame: f, mine: n.sums.get(f), theirs });
        }
      }
    }

    function _netSend() {
      const n = netSession;
      if (!n.remotes.length) return; // nobody to send to
      // all our inputs the slowest peer hasn't acknowledged yet (capped)
      let from = Infinity;
      for (const s of n.remotes) from = Math.min(from, n.peerAck[s] + 1);
      let newest = from; while (n.local.has(newest)) newest++; newest--;
      from = Math.max(from, newest - NET_MAX_RESEND + 1);
      const ins = [];
      for (let f = from; f <= newest; f++) ins.push(n.local.get(f));
      const minConf = _netMinConfirmed();
      n.send({ t: 'in', s: n.localSlot, f0: from, in: ins, ack: minConf, fr: simFrame, adv: simFrame - minConf,
        ts: performance.now(), echo: n._echo || 0 });
      n.stats.packetsOut++;
    }

    function _netRollback() {
      const n = netSession;
      const to = n.rollbackTo;
      n.rollbackTo = null;
      if (to === null || to > simFrame) return;
      const snap = n.snaps.get(to - 1);
      if (!snap) { // too old to correct: nothing we can do but report it (should not happen within the window)
        n.stats.desyncs++;
        if (n.onDesync) n.onDesync({ frame: to, reason: 'rollback beyond snapshot window' });
        return;
      }
      const target = simFrame;
      const depth = target - to + 1;
      n.stats.rollbacks++;
      n.stats.maxDepth = Math.max(n.stats.maxDepth, depth);
      simLoad(snap);
      simReplaying = true;
      try {
        while (simFrame < target) { updateGamePhysics(); _netAfterFrame(); n.stats.replayed++; }
      } finally { simReplaying = false; }
    }

    function _netAfterFrame() {
      const n = netSession;
      n.snaps.set(simFrame, simSave());
      n.snaps.delete(simFrame - NET_SNAPSHOTS);
      if (simFrame % NET_CHECK_EVERY === 0) n.sums.set(simFrame, simChecksum());
    }

    // one 60 Hz tick of the session (replaces updateGamePhysics in the main loop)
    function netTick() {
      const n = netSession;
      if (!n) return;
      n.tick++;

      // 1. corrections
      if (n.rollbackTo !== null) _netRollback();

      // checksums of frames that are now final (every input up to them confirmed, no correction pending)
      const minConf = _netMinConfirmed();
      while (n.lastCheckSent + NET_CHECK_EVERY <= Math.min(minConf, simFrame)) {
        n.lastCheckSent += NET_CHECK_EVERY;
        const f = n.lastCheckSent;
        if (n.sums.has(f)) n.send({ t: 'ck', frame: f, sum: n.sums.get(f) });
      }
      n.checkedTo = Math.min(minConf, simFrame);
      _netCompareSums();
      // forget what can never be rolled back to again
      const keepFrom = Math.min(minConf, simFrame) - 2;
      for (const k of n.used.keys()) { if (k < keepFrom) n.used.delete(k); else break; }
      for (const k of n.local.keys()) { if (k < keepFrom - 600) n.local.delete(k); else break; } // 10 s kept: the spectator feed (16) sends them
      for (const s of n.remotes) for (const k of n.remote[s].keys()) { if (k < keepFrom - 64) n.remote[s].delete(k); else break; }
      for (const k of n.sums.keys()) { if (k < keepFrom - 600) n.sums.delete(k); else break; }

      // 2. too far ahead of confirmed remote inputs -> wait (keep sending so they can catch up)
      if (simFrame + 1 - minConf > NET_MAX_PREDICTION) {
        n.stats.stalls++; n.stallRun = (n.stallRun || 0) + 1;
        // who we are waiting for (the slot with the oldest confirmed input) — shown by 16-online after a moment
        let w = null; for (const s of n.remotes) if (w === null || n.confirmed[s] < n.confirmed[w]) w = s;
        n.waitingFor = w;
        _netSend(); return;
      }
      n.stallRun = 0;
      // time sync: if we are ahead of the others on average, give up a tick now and then (GGPO-style)
      // spread out: at most one skipped tick every 4 ticks (a single 16 ms frame is invisible; 4 in a row is a hitch)
      if (n.waitFrames > 0 && n.tick % 4 === 0) { n.waitFrames--; n.stats.timeSyncWaits++; _netSend(); return; }
      if (n.tick % 30 === 0) {
        let worst = 0;
        for (const s of n.remotes) worst = Math.max(worst, ((simFrame - n.confirmed[s]) - (n.peerAdv[s] || 0)) / 2);
        n.waitFrames = worst >= 1.5 ? Math.min(3, Math.floor(worst)) : 0;
      }

      // 3. local input for (now + delay), then send
      simGatherLocalInput();
      n.local.set(simFrame + 1 + n.delay, _netRec(simInputs[n.localSlot]));
      _netSend();

      // 4. simulate one frame (predicting what is missing)
      updateGamePhysics();
      _netAfterFrame();
    }
