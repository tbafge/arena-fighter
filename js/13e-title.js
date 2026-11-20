    // ============================================================================
    // 13E. TITLE SCREEN
    //   - Own animated backdrop (no arena): deep dusk gradient, pulsing glow + slowly turning rune circle
    //     behind the logo, light shafts, drifting ink mist, rising embers, falling petals, and an
    //     occasional gold sword-slash streak across the screen.
    //   - "Press any key" splash on first load (any key / click / tap; also unlocks audio).
    //   - Class emblem row, graphics chip.
    // ============================================================================
    const titleFx = { embers: [], petals: [], slash: null, nextSlash: 0, last: 0 };
    let titleSplash = true; // until the first key / click on the title

    function _titleSeedParticles(W, H) {
      titleFx.embers = Array.from({ length: 70 }, () => _newEmber(W, H, true));
      titleFx.petals = Array.from({ length: 34 }, () => _newPetal(W, H, true));
      titleFx.W = W; titleFx.H = H;
    }
    function _newEmber(W, H, anywhere) {
      return { x: Math.random() * W, y: anywhere ? Math.random() * H : H + 10, vy: 0.35 + Math.random() * 0.9, sway: Math.random() * 6.28,
        r: 0.8 + Math.random() * 2.2, hue: Math.random() < 0.7 ? 'gold' : 'red', life: 0.4 + Math.random() * 0.6 };
    }
    function _newPetal(W, H, anywhere) {
      return { x: anywhere ? Math.random() * W : -20 - Math.random() * W * 0.3, y: anywhere ? Math.random() * H : Math.random() * H * 0.7 - 40,
        vx: 0.5 + Math.random() * 0.8, vy: 0.35 + Math.random() * 0.5, rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.05, s: 3 + Math.random() * 4 };
    }

    function drawTitleBackdrop(ctx, W, H) {
      const now = performance.now();
      const t = now * 0.001;
      const dt = titleFx.last ? Math.min(3, (now - titleFx.last) / 16.7) : 1;
      titleFx.last = now;
      if (titleFx.W !== W || titleFx.H !== H) _titleSeedParticles(W, H);
      const cx = W * 0.5, cy = H * 0.3, M = Math.min(W, H);

      // 1. base: deep indigo dusk fading into wine at the bottom
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#0e0820'); bg.addColorStop(0.45, '#1f1036'); bg.addColorStop(0.8, '#3a1232'); bg.addColorStop(1, '#260a1e');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

      // 2. light shafts from above, slowly swaying
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 5; i++) {
        const a = -0.5 + i * 0.25 + Math.sin(t * 0.15 + i * 1.7) * 0.05;
        const x0 = cx + (i - 2) * W * 0.08;
        const len = H * 1.1, wid = W * (0.05 + 0.02 * Math.sin(t * 0.3 + i));
        const g = ctx.createLinearGradient(x0, 0, x0 + Math.sin(a) * len, len);
        g.addColorStop(0, `rgba(255, 200, 120, ${0.07 + 0.03 * Math.sin(t * 0.5 + i)})`); g.addColorStop(1, 'rgba(255, 120, 120, 0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(x0 - wid * 0.2, -10); ctx.lineTo(x0 + wid * 0.2, -10);
        ctx.lineTo(x0 + Math.sin(a) * len + wid, len); ctx.lineTo(x0 + Math.sin(a) * len - wid, len); ctx.closePath(); ctx.fill();
      }
      ctx.restore();

      // 3. pulsing crimson / gold glow behind the logo
      const pulse = 0.85 + 0.15 * Math.sin(t * 1.1);
      const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, M * 0.75);
      glow.addColorStop(0, `rgba(225, 29, 72, ${0.42 * pulse})`); glow.addColorStop(0.35, `rgba(245, 158, 11, ${0.16 * pulse})`); glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);

      // 4. rune circle, slowly turning (two rings in opposite directions)
      ctx.save();
      ctx.translate(cx, cy);
      const R = M * 0.36;
      ctx.strokeStyle = 'rgba(253, 230, 138, 0.16)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, R * 0.82, 0, Math.PI * 2); ctx.stroke();
      ctx.save(); ctx.rotate(t * 0.05);
      for (let i = 0; i < 72; i++) {
        const a = i / 72 * Math.PI * 2, long = i % 6 === 0;
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * R, Math.sin(a) * R); ctx.lineTo(Math.cos(a) * (R - (long ? 16 : 7)), Math.sin(a) * (R - (long ? 16 : 7))); ctx.stroke();
      }
      ctx.restore();
      ctx.save(); ctx.rotate(-t * 0.08);
      ctx.strokeStyle = 'rgba(251, 113, 133, 0.14)'; ctx.lineWidth = 2;
      for (let k = 0; k < 2; k++) { // hexagram
        ctx.beginPath();
        for (let i = 0; i <= 3; i++) { const a = k * Math.PI / 3 + i * Math.PI * 2 / 3 - Math.PI / 2; const x = Math.cos(a) * R * 0.8, y = Math.sin(a) * R * 0.8; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
        ctx.stroke();
      }
      ctx.setLineDash([4, 10]);
      ctx.beginPath(); ctx.arc(0, 0, R * 1.12, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      ctx.restore();

      // 5. ink mist drifting along the bottom (soft layered ellipses)
      for (let i = 0; i < 9; i++) {
        const span = W * 1.6;
        const x = ((i * 0.37 * span + t * (10 + i * 3)) % span) - W * 0.3;
        const y = H * (0.78 + (i % 3) * 0.08);
        const r = M * (0.22 + (i % 4) * 0.05);
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, i % 2 ? 'rgba(90, 30, 80, 0.32)' : 'rgba(40, 20, 70, 0.38)'); g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }

      // 6. falling sakura petals
      ctx.fillStyle = 'rgba(253, 164, 175, 0.75)';
      for (const p of titleFx.petals) {
        p.x += (p.vx + Math.sin(t + p.rot) * 0.3) * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
        if (p.y > H + 20 || p.x > W + 20) Object.assign(p, _newPetal(W, H, false));
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.beginPath(); ctx.ellipse(0, 0, p.s, p.s * 0.55, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // 7. rising embers (additive glow)
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const e of titleFx.embers) {
        e.y -= e.vy * dt; e.x += Math.sin(t * 1.3 + e.sway) * 0.35 * dt;
        if (e.y < -10) Object.assign(e, _newEmber(W, H, false));
        const fade = Math.min(1, e.y / (H * 0.35)) * e.life * (0.6 + 0.4 * Math.sin(t * 4 + e.sway));
        ctx.fillStyle = e.hue === 'gold' ? `rgba(253, 200, 90, ${fade})` : `rgba(251, 90, 90, ${fade})`;
        ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 2.2, 0, Math.PI * 2); ctx.globalAlpha = 0.25; ctx.fill();
        ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 0.8, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      // 8. sword slash: every ~6s a gold streak cuts across the screen and fades
      if (!titleFx.nextSlash) titleFx.nextSlash = now + 2500;
      if (!titleFx.slash && now > titleFx.nextSlash) {
        const fromLeft = Math.random() < 0.5;
        const y0 = H * (0.15 + Math.random() * 0.6);
        titleFx.slash = { t0: now, x0: fromLeft ? -W * 0.1 : W * 1.1, y0, x1: fromLeft ? W * 1.1 : -W * 0.1, y1: y0 + (Math.random() - 0.3) * H * 0.5 };
        titleFx.nextSlash = now + 5000 + Math.random() * 3000;
      }
      if (titleFx.slash) {
        const s = titleFx.slash, k = (now - s.t0) / 700;
        if (k >= 1) titleFx.slash = null;
        else {
          const head = Math.min(1, k * 3.2), tail = Math.max(0, k * 2 - 0.6);
          const P = u => [s.x0 + (s.x1 - s.x0) * u, s.y0 + (s.y1 - s.y0) * u];
          const [hx, hy] = P(head), [tx, ty] = P(tail);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.lineCap = 'round';
          const a = 1 - k;
          ctx.strokeStyle = `rgba(245, 158, 11, ${0.35 * a})`; ctx.lineWidth = 14;
          ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();
          ctx.strokeStyle = `rgba(255, 247, 214, ${0.9 * a})`; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();
          ctx.restore();
        }
      }

      // 9. vignette
      const v = ctx.createRadialGradient(cx, H * 0.45, M * 0.3, cx, H * 0.45, Math.max(W, H) * 0.8);
      v.addColorStop(0, 'rgba(0, 0, 0, 0)'); v.addColorStop(1, 'rgba(0, 0, 0, 0.45)');
      ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
    }

    // ---------- "Press any key" splash ----------
    function titleDismissSplash() {
      if (!titleSplash) return;
      titleSplash = false;
      const ts = document.getElementById('titleScreen');
      if (ts) ts.classList.remove('splash');
      sfx.play('justDunk');
      titleFx.slash = null; titleFx.nextSlash = performance.now(); // a slash right as the menu opens
    }
    const _acctOpen = () => typeof acctOverlayOpen === 'function' && acctOverlayOpen(); // login screen on top: it gets the input
    window.addEventListener('keydown', (e) => {
      if (!titleSplash || uiScreen !== 'TITLE' || _acctOpen()) return;
      if (['F3', 'F5', 'F11', 'F12'].includes(e.code)) return;
      e.preventDefault(); e.stopImmediatePropagation();
      titleDismissSplash();
    }, true);
    window.addEventListener('pointerdown', (e) => {
      if (!titleSplash || uiScreen !== 'TITLE' || _acctOpen()) return;
      e.preventDefault(); e.stopPropagation();
      titleFx.swallowClick = true; // the menu appears under the pointer: don't let this click press a button
      titleDismissSplash();
    }, true);
    window.addEventListener('click', (e) => { // the click that dismissed the splash must not press a menu button
      if (titleFx.swallowClick) { titleFx.swallowClick = false; e.stopPropagation(); e.preventDefault(); }
    }, true);

    // Inside a frame (e.g. the artifact viewer) keys only reach the game once it has focus: say "Click" until then
    try { window.focus(); } catch (e) { /* not allowed */ }
    function titlePressLabel() {
      if (!titleSplash) return;
      const el = document.querySelector('.title-press');
      if (!el) return;
      let focused = true;
      try { focused = document.hasFocus(); } catch (e) { /* ignore */ }
      const t = focused ? 'Press any key' : 'Click to start';
      if (el.textContent !== t) el.textContent = t;
    }

    // Same cycle as the G key: HIGH -> MEDIUM -> LOW -> AUTO
    function titleCycleGfx() {
      const order = ['HIGH', 'MEDIUM', 'LOW'];
      if (GFX.auto) setGfxLevel('HIGH', false);
      else if (GFX.level === 'LOW') setGfxLevel('HIGH', true);
      else setGfxLevel(order[order.indexOf(GFX.level) + 1], false);
      try { if (GFX.auto) localStorage.removeItem('afge_gfx'); else localStorage.setItem('afge_gfx', GFX.level); } catch (err) { /* ignore */ }
      sfx.play('ui');
      titleGfxLabel();
    }
    function titleGfxLabel() {
      const g = document.getElementById('titleGfxBtn');
      if (g) { const t = `🖥 ${GFX.auto ? 'AUTO' : GFX.level}`; if (g.textContent !== t) g.textContent = t; }
    }

    (function () {
      const box = document.getElementById('titleEmblems');
      if (box) box.innerHTML = CLASSES.map((c, i) => `<span class="title-emb" style="--e:${(i * 0.18).toFixed(2)}s" title="${c.name}">${CLASS_ICONS[c.id] || '⚔️'}</span>`).join('');
      const ts = document.getElementById('titleScreen');
      if (ts) ts.classList.add('splash');

      // The title has its own backdrop (arena snapshots for the setup cards still render arenas)
      const _render = renderArenaAndScene;
      renderArenaAndScene = function (ctx, W, H) {
        if (gameState === 'MENU' && uiScreen === 'TITLE' && !menuPreviewCamera) { drawTitleBackdrop(ctx, W, H); titleGfxLabel(); titlePressLabel(); return; }
        return _render.apply(this, arguments);
      };
      // Leaving a match / Training: the Combo Trials panel only updates during matches, so hide it with the screens
      const _hide = hideAllScreens;
      hideAllScreens = function () {
        _hide();
        const tp = document.getElementById('trialPanel'); if (tp) tp.classList.add('hidden');
      };
    })();
