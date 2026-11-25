    // ============================================================================
    // 14. MAIN ANIMATION LOOP & RESIZE HANDLER
    //   Fixed game clock: the simulation always runs exactly 60 steps per second (every timing in the game is
    //   written for 60), no matter the screen's refresh rate. On 120/144/165 Hz screens the game used to run
    //   too fast, and slow down whenever frames couldn't keep up (e.g. 2v2); now speed is always the same.
    //   Drawing happens once per frame in which the game advanced.
    // ============================================================================
    function resizeCanvas() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    window.addEventListener('resize', resizeCanvas);

    const SIM_STEP_MS = 1000 / 60;
    const MAX_STEPS_PER_FRAME = 8;   // keeps game speed correct down to ~8 fps (beyond that it slows rather than freeze)
    let _lastFrameAt = null;
    let _simBacklog = 0;

    // ---- Graphics quality: HIGH (original) / MEDIUM / LOW; AUTO steps down when the frame rate stays low ----
    const GFX_LEVELS = {
      HIGH: { supersample: 1.45, outlineCopies: 8, fineDetail: true },
      MEDIUM: { supersample: 1.15, outlineCopies: 8, fineDetail: true },
      LOW: { supersample: 1.0, outlineCopies: 4, fineDetail: false }   // LOW: no hair strand texture / stitching / patterns / ponytail physics
    };
    function setGfxLevel(level, auto) {
      GFX.level = level;
      Object.assign(GFX, GFX_LEVELS[level]);
      if (auto !== undefined) GFX.auto = auto;
    }
    try { // remembered manual choice (G key)
      const saved = localStorage.getItem('afge_gfx');
      if (saved && GFX_LEVELS[saved]) setGfxLevel(saved, false);
    } catch (e) { /* storage blocked */ }

    const perfMeter = { show: false, frames: 0, steps: 0, windowStart: 0, fps: 60, sps: 60, slowSince: 0, lastDrop: 0, workMs: 0, gapMs: 16.7 };

    function updatePerfMeter(now, steps, workMs) {
      if (!perfMeter.windowStart) perfMeter.windowStart = now;
      perfMeter.frames += steps > 0 ? 1 : 0;
      perfMeter.steps += steps;
      perfMeter.workMs = perfMeter.workMs * 0.9 + workMs * 0.1;
      if (perfMeter._lastNow) perfMeter.gapMs = perfMeter.gapMs * 0.9 + (now - perfMeter._lastNow) * 0.1;
      perfMeter._lastNow = now;
      if (now - perfMeter.windowStart >= 1000) {
        const secs = (now - perfMeter.windowStart) / 1000;
        perfMeter.fps = Math.round(perfMeter.frames / secs);
        perfMeter.sps = Math.round(perfMeter.steps / secs);
        perfMeter.frames = perfMeter.steps = 0;
        perfMeter.windowStart = now;
        // AUTO quality: if we draw fewer than ~48 frames a second for 2 seconds during a fight, lower the quality
        // AUTO: works on every screen except the Forge; very slow frames (< 30 fps) drop right away
        if (GFX.auto && gameState !== 'FORGE' && GFX.level !== 'LOW') {
          if (perfMeter.fps < 48) {
            if (!perfMeter.slowSince) perfMeter.slowSince = now;
            const needed = perfMeter.fps < 30 ? 1000 : 2000;
            if (now - perfMeter.slowSince >= needed && now - perfMeter.lastDrop > 1500) {
              setGfxLevel(GFX.level === 'HIGH' ? 'MEDIUM' : 'LOW');
              perfMeter.lastDrop = now;
              perfMeter.slowSince = 0;
            }
          } else {
            perfMeter.slowSince = 0;
          }
        }
      }
    }

    function drawPerfMeter(ctx) {
      if (!perfMeter.show) return;
      const lines = [
        `${perfMeter.fps} FPS · game ${perfMeter.sps}/s`,
        `CPU work ${perfMeter.workMs.toFixed(1)} ms · frame ${perfMeter.gapMs.toFixed(0)} ms (browser/GPU ${Math.max(0, perfMeter.gapMs - perfMeter.workMs).toFixed(0)} ms)`,
        `Graphics: ${GFX.level}${GFX.auto ? ' (auto)' : ''} · [G] change`
      ];
      if (netSession) { // online: what the connection is doing (for testing with friends)
        const n = netSession, st = n.stats;
        const ping = typeof onlineMaxRtt === 'function' ? Math.round(onlineMaxRtt()) : Math.round(n.rtt);
        let ahead = 0; for (const s of n.remotes) ahead = Math.max(ahead, simFrame - n.confirmed[s]);
        lines.push(`Online: ping ${ping} ms · input delay ${n.delay} · guessing ${ahead} frames ahead`);
        lines.push(`Freezes ${st.stalls} · sync waits ${st.timeSyncWaits} · skipped draws ${st.drawsSkipped || 0} · desyncs ${st.desyncs}`);
        lines.push(`Corrections ${st.rollbacks} (biggest ${st.maxDepth} frames) · ${(st.replayed / Math.max(1, simFrame)).toFixed(2)} replayed per frame`);
      }
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.font = '700 12px "Rajdhani", monospace';
      ctx.fillStyle = 'rgba(9, 6, 18, 0.78)';
      const boxH = 8 + lines.length * 16, boxW = lines.length > 3 ? 470 : 330;
      const bottom = canvas.height - (typeof uiScreen !== 'undefined' && uiScreen === 'MATCH' ? 76 : 8); // above the skill bar
      ctx.fillRect(8, bottom - boxH, boxW, boxH);
      ctx.fillStyle = perfMeter.fps >= 55 ? '#86efac' : (perfMeter.fps >= 40 ? '#fde68a' : '#fca5a5');
      lines.forEach((l, i) => ctx.fillText(l, 16, bottom - boxH + 14 + i * 16));
      ctx.restore();
    }

    window.addEventListener('keydown', (e) => {
      if (e.code === 'F3') {
        e.preventDefault();
        perfMeter.show = !perfMeter.show;
      } else if (e.code === 'KeyG' && !e.repeat && !(e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) {
        // G: cycle HIGH -> MEDIUM -> LOW -> AUTO (back to HIGH with automatic drops)
        const order = ['HIGH', 'MEDIUM', 'LOW'];
        if (GFX.auto) setGfxLevel('HIGH', false);
        else if (GFX.level === 'LOW') setGfxLevel('HIGH', true);
        else setGfxLevel(order[order.indexOf(GFX.level) + 1], false);
        try { if (GFX.auto) localStorage.removeItem('afge_gfx'); else localStorage.setItem('afge_gfx', GFX.level); } catch (err) { /* ignore */ }
        perfMeter.show = true;
      }
    });

    // Online matches: the other players' games wait for ours, so a slow PC must keep the GAME on time even if it can't
    // keep the PICTURE on time. Online we never throw time away (up to 1 s), allow more catch-up steps per frame, and
    // skip drawing while we are behind (at least one picture every 200 ms). Offline nothing changes.
    const NET_MAX_STEPS_PER_FRAME = 30;
    let _lastDrawAt = 0;
    function _simSteps(now) {
      if (_lastFrameAt === null) _lastFrameAt = now - SIM_STEP_MS;
      let dt = now - _lastFrameAt;
      _lastFrameAt = now;
      if (netSession || specSession) { if (dt > 1000) dt = 1000; } // online (playing or watching): never drop time
      else if (dt > 250) dt = SIM_STEP_MS; // tab was in the background: don't fast-forward
      _simBacklog += dt;
      const maxSteps = netSession || specSession ? NET_MAX_STEPS_PER_FRAME : MAX_STEPS_PER_FRAME;
      let steps = 0;
      while (_simBacklog >= SIM_STEP_MS && steps < maxSteps) {
        if (netSession) netTick(); else if (specSession) specTick(); else updateGamePhysics(); // online: rollback (15) / spectating (16c)
        _simBacklog -= SIM_STEP_MS;
        steps++;
      }
      if (steps === maxSteps) _simBacklog = 0;
      return steps;
    }
    // behind = more than 2 frames of game time still to simulate, or the others are clearly ahead of us
    function _netBehind() {
      if (!netSession) return false;
      if (_simBacklog >= SIM_STEP_MS * 2) return true;
      for (const s of netSession.remotes) if ((netSession.peerFrame[s] || 0) > simFrame + 3) return true;
      return false;
    }

    function gameLoop(now) {
      if (typeof now !== 'number') now = performance.now();
      const t0 = performance.now();
      const steps = _simSteps(now);
      // online + behind: catch up first, draw later (but never freeze the picture for more than 200 ms)
      const skipDraw = steps > 0 && _netBehind() && now - _lastDrawAt < 200;
      if (skipDraw && netSession) netSession.stats.drawsSkipped = (netSession.stats.drawsSkipped || 0) + 1;

      // Draw when the game advanced (menus animate every frame)
      if (!skipDraw && (steps > 0 || gameState === 'MENU')) {
        _lastDrawAt = now;
        const ctx = canvas.getContext('2d');
        renderArenaAndScene(ctx, canvas.width, canvas.height);
        if (steps > 0) drawMenuPreviews();
        drawPerfMeter(ctx);
      }
      updatePerfMeter(now, steps, performance.now() - t0);
      requestAnimationFrame(gameLoop);
    }

    // Hidden tab (alt-tab to Discord...): the browser stops calling requestAnimationFrame, which would freeze an online
    // match for everyone. A tiny worker timer keeps the game logic running (no drawing) while the tab is hidden.
    let _bgTicker = null;
    function netBackgroundTicker(on) {
      if (on && !_bgTicker) {
        try {
          _bgTicker = new Worker(URL.createObjectURL(new Blob(['setInterval(function(){postMessage(0)},16)'], { type: 'text/javascript' })));
          _bgTicker.onmessage = () => { if (document.hidden && (netSession || specSession)) _simSteps(performance.now()); };
        } catch (e) { _bgTicker = null; } // workers blocked (e.g. inside an artifact): nothing to do
      } else if (!on && _bgTicker) { _bgTicker.terminate(); _bgTicker = null; }
    }

    window.onload = function () {
      resizeCanvas();
      initForgeUI();
      openTitle(true);
      requestAnimationFrame(gameLoop);
    };
