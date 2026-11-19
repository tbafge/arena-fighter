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
      HIGH: { supersample: 1.45, outlineCopies: 8 },
      MEDIUM: { supersample: 1.15, outlineCopies: 8 },
      LOW: { supersample: 1.0, outlineCopies: 4 }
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
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.font = '700 12px "Rajdhani", monospace';
      ctx.fillStyle = 'rgba(9, 6, 18, 0.78)';
      ctx.fillRect(8, canvas.height - 64, 330, 56);
      ctx.fillStyle = perfMeter.fps >= 55 ? '#86efac' : (perfMeter.fps >= 40 ? '#fde68a' : '#fca5a5');
      lines.forEach((l, i) => ctx.fillText(l, 16, canvas.height - 46 + i * 16));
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

    function gameLoop(now) {
      if (typeof now !== 'number') now = performance.now();
      if (_lastFrameAt === null) _lastFrameAt = now - SIM_STEP_MS;
      let dt = now - _lastFrameAt;
      _lastFrameAt = now;
      if (dt > 250) dt = SIM_STEP_MS; // tab was in the background: don't fast-forward
      _simBacklog += dt;

      const t0 = performance.now();
      let steps = 0;
      while (_simBacklog >= SIM_STEP_MS && steps < MAX_STEPS_PER_FRAME) {
        if (netSession) netTick(); else updateGamePhysics(); // online: the rollback session drives the sim (15)
        _simBacklog -= SIM_STEP_MS;
        steps++;
      }
      if (steps === MAX_STEPS_PER_FRAME) _simBacklog = 0;

      // Draw when the game advanced (menus animate every frame)
      if (steps > 0 || gameState === 'MENU') {
        const ctx = canvas.getContext('2d');
        renderArenaAndScene(ctx, canvas.width, canvas.height);
        if (steps > 0) drawMenuPreviews();
        drawPerfMeter(ctx);
      }
      updatePerfMeter(now, steps, performance.now() - t0);
      requestAnimationFrame(gameLoop);
    }

    window.onload = function () {
      resizeCanvas();
      initForgeUI();
      openTitle(true);
      requestAnimationFrame(gameLoop);
    };
