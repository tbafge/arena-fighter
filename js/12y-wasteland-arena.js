    // ============================================================================
    // 12Y. WASTELANDS (post-apocalyptic arena, day = scorched / night = ashen)
    //   Backdrop: hazy dust sky with a pale sun (day) or dark teal sky with horizon fires (night), a ruined city
    //   skyline (broken towers, exposed floors, a leaning tower, a dead billboard), drifting smoke columns, dust bands.
    //   Floor: cracked dry earth (rough round bowl), a broken highway strip with faded lane lines, sand drifts,
    //   oil stains, rubble; rim of broken concrete and rebar. Cover: rusted car wreck, oil drums (one burning at
    //   night), broken concrete pillar with rebar, tire stack. Motes: dust (day) / ash + embers (night).
    // ============================================================================
    function _wRand(i) { const x = Math.sin(i * 73.17 + 11.3) * 43758.5453; return x - Math.floor(x); }
    function _wPal() {
      return isNightNow()
        ? { earth: '#4a4a44', earth2: '#3a3b37', earthDark: '#2a2b28', crack: '#151614', drift: 'rgba(120, 130, 120, 0.22)', asphalt: '#2b2d2e', asphalt2: '#232526', line: 'rgba(200, 190, 120, 0.45)', rust: '#6b3b26', rust2: '#4a2a1d', metal: '#4c5250', concrete: '#6a6c68', concrete2: '#565854', ink: '#0d0f10' }
        : { earth: '#b68d5c', earth2: '#a27a4c', earthDark: '#7b5a37', crack: '#4a3420', drift: 'rgba(240, 210, 160, 0.30)', asphalt: '#4a4643', asphalt2: '#3d3a38', line: 'rgba(240, 210, 110, 0.7)', rust: '#9a4f2c', rust2: '#6e3820', metal: '#7d7a72', concrete: '#a39a8a', concrete2: '#8a8272', ink: '#1d140e' };
    }

    // ---------------------------------------------------------------------------
    // BACKDROP (screen space)
    // ---------------------------------------------------------------------------
    function drawWastelandBackdrop(ctx, W, H) {
      const night = isNightNow(), t = Date.now() * 0.001, hz = H * 0.46;
      const sky = ctx.createLinearGradient(0, 0, 0, hz);
      if (night) { sky.addColorStop(0, '#070b0e'); sky.addColorStop(0.55, '#14211f'); sky.addColorStop(0.85, '#2b2a22'); sky.addColorStop(1, '#4a3221'); }
      else { sky.addColorStop(0, '#4a3326'); sky.addColorStop(0.45, '#8a5a36'); sky.addColorStop(0.8, '#c98a4f'); sky.addColorStop(1, '#e6b878'); }
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, hz + 2);
      if (night) { // a few faint stars through the smog + a sickly moon
        ctx.fillStyle = '#cfd8d0';
        for (let i = 0; i < 28; i++) { ctx.globalAlpha = 0.15 + 0.25 * (0.5 + 0.5 * Math.sin(t + i * 2.3)); ctx.fillRect(_wRand(i) * W, _wRand(i + 40) * hz * 0.45, 1.4, 1.4); }
        ctx.globalAlpha = 1;
        const mx = W * 0.78, my = H * 0.12, mr = Math.min(W, H) * 0.035;
        const mg = ctx.createRadialGradient(mx, my, mr * 0.4, mx, my, mr * 4); mg.addColorStop(0, 'rgba(190, 220, 170, 0.25)'); mg.addColorStop(1, 'rgba(190, 220, 170, 0)');
        ctx.fillStyle = mg; ctx.fillRect(mx - mr * 4, my - mr * 4, mr * 8, mr * 8);
        ctx.fillStyle = '#c9d6b4'; ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
      } else { // pale sun behind the dust
        const sx = W * 0.3, sy = hz * 0.55, sr = Math.min(W, H) * 0.06;
        const sg = ctx.createRadialGradient(sx, sy, sr * 0.3, sx, sy, sr * 6); sg.addColorStop(0, 'rgba(255, 236, 200, 0.55)'); sg.addColorStop(0.2, 'rgba(255, 200, 140, 0.18)'); sg.addColorStop(1, 'rgba(255, 180, 120, 0)');
        ctx.fillStyle = sg; ctx.fillRect(0, 0, W, hz);
        ctx.fillStyle = 'rgba(255, 240, 215, 0.85)'; ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
      }
      // horizon glow (fires at night, heat haze by day)
      const hg = ctx.createLinearGradient(0, hz - H * 0.12, 0, hz);
      hg.addColorStop(0, 'rgba(0,0,0,0)'); hg.addColorStop(1, night ? 'rgba(220, 90, 40, 0.35)' : 'rgba(255, 210, 150, 0.35)');
      ctx.fillStyle = hg; ctx.fillRect(0, hz - H * 0.12, W, H * 0.12);

      // ruined skyline: two layers of broken towers
      const towers = (seed, n, base, maxH, col, winCol) => {
        for (let i = 0; i < n; i++) {
          const w = W / n * (0.55 + _wRand(seed + i) * 0.5), x = (i + 0.2 * _wRand(seed + i * 3)) * W / n;
          const h = maxH * (0.35 + _wRand(seed + i * 7) * 0.65), lean = (_wRand(seed + i * 11) - 0.5) * (i % 4 === 0 ? 0.18 : 0.03);
          ctx.save(); ctx.translate(x + w / 2, base); ctx.rotate(lean);
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.lineTo(-w / 2, -h);
          // broken jagged top
          const steps = 4 + Math.floor(_wRand(seed + i * 13) * 3);
          for (let k = 1; k <= steps; k++) ctx.lineTo(-w / 2 + w * k / steps, -h + (k === steps ? _wRand(seed + i + k) * h * 0.35 : _wRand(seed + i * k) * h * 0.25));
          ctx.lineTo(w / 2, 0); ctx.closePath(); ctx.fill();
          // exposed floors / holes
          ctx.fillStyle = winCol;
          for (let fy = 0.15; fy < 0.85; fy += 0.12) for (let fx = 0.15; fx < 0.85; fx += 0.22) {
            if (_wRand(seed + i * 31 + fy * 100 + fx * 10) < 0.45) ctx.fillRect(-w / 2 + w * fx, -h * (1 - fy) + h * 0.05, w * 0.12, h * 0.05);
          }
          ctx.restore();
        }
      };
      towers(100, 11, hz + 2, H * 0.2, night ? '#1a1d1c' : '#6e4a32', night ? 'rgba(10, 12, 12, 0.9)' : 'rgba(60, 38, 26, 0.85)');
      towers(200, 16, hz + 4, H * 0.12, night ? '#101312' : '#56392a', night ? 'rgba(220, 120, 50, 0.25)' : 'rgba(40, 26, 18, 0.8)');
      // a dead billboard on stilts
      ctx.save(); ctx.translate(W * 0.62, hz - H * 0.02);
      ctx.fillStyle = night ? '#151817' : '#4c3326'; ctx.fillRect(-2, -H * 0.06, 3, H * 0.06); ctx.fillRect(W * 0.05, -H * 0.06, 3, H * 0.06);
      ctx.fillRect(-W * 0.01, -H * 0.1, W * 0.075, H * 0.045); ctx.restore();

      // smoke columns drifting
      for (let i = 0; i < 3; i++) {
        const bx = W * (0.15 + i * 0.34 + _wRand(i + 70) * 0.08), by = hz;
        for (let k = 0; k < 9; k++) {
          const u = ((t * 0.04 + k / 9 + i * 0.3) % 1), y = by - u * H * 0.32, x = bx + Math.sin(u * 4 + i) * 20 + u * W * 0.06;
          const r = 10 + u * Math.min(W, H) * 0.06;
          ctx.fillStyle = night ? `rgba(40, 42, 40, ${0.35 * (1 - u)})` : `rgba(70, 50, 40, ${0.32 * (1 - u)})`;
          ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
        }
        if (night) { // fire at the base
          const fg = ctx.createRadialGradient(bx, by - 2, 1, bx, by - 2, 28 + Math.sin(t * 7 + i) * 4);
          fg.addColorStop(0, 'rgba(255, 190, 90, 0.9)'); fg.addColorStop(0.4, 'rgba(240, 90, 30, 0.45)'); fg.addColorStop(1, 'rgba(240, 90, 30, 0)');
          ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(bx, by - 2, 32, 0, Math.PI * 2); ctx.fill();
        }
      }
      // plain below the horizon
      const pl = ctx.createLinearGradient(0, hz, 0, H);
      if (night) { pl.addColorStop(0, '#2a2620'); pl.addColorStop(0.4, '#1a1b18'); pl.addColorStop(1, '#0c0e0d'); }
      else { pl.addColorStop(0, '#c08a55'); pl.addColorStop(0.4, '#8f6440'); pl.addColorStop(1, '#4e3424'); }
      ctx.fillStyle = pl; ctx.fillRect(0, hz, W, H - hz);
      // dust bands
      for (let i = 0; i < 5; i++) {
        const y = hz + (H - hz) * (0.1 + i * 0.18), x = ((t * (6 + i * 3) + i * 300) % (W * 1.6)) - W * 0.3;
        ctx.fillStyle = night ? 'rgba(90, 100, 95, 0.10)' : 'rgba(240, 200, 150, 0.14)';
        ctx.beginPath(); ctx.ellipse(x, y, W * 0.35, H * 0.03, 0, 0, Math.PI * 2); ctx.fill();
      }
    }

    // ---------------------------------------------------------------------------
    // FLOOR (world space)
    // ---------------------------------------------------------------------------
    function _wPoly(ctx, pts) { ctx.beginPath(); pts.forEach((p, i) => { const q = toIso(p[0], p[1], p[2] || 0); if (i) ctx.lineTo(q.isoX, q.isoY); else ctx.moveTo(q.isoX, q.isoY); }); ctx.closePath(); }
    function drawWastelandArena(ctx) {
      const P = _wPal(), night = isNightNow(), N = 72;
      const edge = []; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, r = getArenaRadiusAtAngle(a); edge.push([Math.cos(a) * r, Math.sin(a) * r]); }
      // cliff edge (front faces drop away)
      for (let i = 0; i < N; i++) {
        const a = edge[i], b = edge[(i + 1) % N];
        if (a[0] + a[1] + b[0] + b[1] <= 0) continue;
        const d = 34 + _wRand(i) * 16;
        _wPoly(ctx, [[a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], -d], [a[0], a[1], -d - 6]]);
        ctx.fillStyle = i % 3 ? P.earthDark : P.earth2; ctx.fill();
      }
      // ground
      const c = toIso(0, 0, 0);
      const g = ctx.createRadialGradient(c.isoX, c.isoY, 30, c.isoX, c.isoY, 900);
      g.addColorStop(0, P.earth); g.addColorStop(0.7, P.earth2); g.addColorStop(1, P.earthDark);
      _wPoly(ctx, edge); ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = P.ink; ctx.lineWidth = 2.5; ctx.stroke();

      // broken highway strip across the arena (along world x + y diagonal)
      const roadW = 150, L = 820;
      const along = (s, o) => [s * 0.7071 - o * 0.7071, s * 0.7071 + o * 0.7071]; // s along the road, o across it
      const road = [];
      for (let k = 0; k <= 16; k++) { const s = -L + 2 * L * k / 16; road.push(along(s, -roadW / 2 + (_wRand(k) - 0.5) * 22)); }
      for (let k = 16; k >= 0; k--) { const s = -L + 2 * L * k / 16; road.push(along(s, roadW / 2 + (_wRand(k + 50) - 0.5) * 22)); }
      ctx.save(); _wPoly(ctx, edge); ctx.clip();
      _wPoly(ctx, road); ctx.fillStyle = P.asphalt; ctx.fill();
      // missing chunks of asphalt (earth showing through)
      for (let i = 0; i < 6; i++) {
        const s = -600 + i * 230 + _wRand(i + 7) * 60, o = (_wRand(i + 9) - 0.5) * 90, r = 26 + _wRand(i + 3) * 30;
        const pts = []; for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2, rr = r * (0.6 + _wRand(i * 7 + k) * 0.6); const q = along(s + Math.cos(a) * rr, o + Math.sin(a) * rr * 0.7); pts.push(q); }
        _wPoly(ctx, pts); ctx.fillStyle = P.earth2; ctx.fill();
      }
      // faded dashed center line + edge line
      for (let k = -9; k <= 9; k++) {
        if (_wRand(k + 30) < 0.3) continue;
        const s = k * 85; _wPoly(ctx, [along(s - 22, -3), along(s + 22, -3), along(s + 22, 3), along(s - 22, 3)]);
        ctx.fillStyle = P.line; ctx.fill();
      }
      ctx.strokeStyle = night ? 'rgba(200, 200, 200, 0.15)' : 'rgba(240, 235, 220, 0.3)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); for (let k = 0; k <= 10; k++) { const q = toIso(...along(-L + 2 * L * k / 10, roadW / 2 - 12), 0); if (k) ctx.lineTo(q.isoX, q.isoY); else ctx.moveTo(q.isoX, q.isoY); } ctx.stroke();
      // cracks across everything
      ctx.strokeStyle = P.crack; ctx.lineCap = 'round';
      for (let i = 0; i < 26; i++) {
        let x = (_wRand(i) - 0.5) * 1200, y = (_wRand(i + 99) - 0.5) * 1200, a = _wRand(i + 7) * Math.PI * 2;
        ctx.lineWidth = 1.6 + _wRand(i + 5) * 1.4;
        ctx.beginPath(); let q = toIso(x, y, 0); ctx.moveTo(q.isoX, q.isoY);
        for (let k = 0; k < 5; k++) { a += (_wRand(i * 9 + k) - 0.5) * 1.4; x += Math.cos(a) * 34; y += Math.sin(a) * 34; q = toIso(x, y, 0); ctx.lineTo(q.isoX, q.isoY); }
        ctx.stroke();
      }
      // sand drifts + oil stains
      ctx.fillStyle = P.drift;
      for (let i = 0; i < 9; i++) { const q = toIso((_wRand(i + 300) - 0.5) * 1100, (_wRand(i + 400) - 0.5) * 1100, 0); ctx.beginPath(); ctx.ellipse(q.isoX, q.isoY, 70 + _wRand(i) * 60, 22 + _wRand(i + 1) * 14, -0.15, 0, Math.PI * 2); ctx.fill(); }
      for (let i = 0; i < 6; i++) {
        const q = toIso((_wRand(i + 500) - 0.5) * 800, (_wRand(i + 600) - 0.5) * 800, 0), rx = 22 + _wRand(i) * 26;
        const og = ctx.createRadialGradient(q.isoX - rx * 0.3, q.isoY - 3, 1, q.isoX, q.isoY, rx);
        og.addColorStop(0, night ? 'rgba(80, 120, 120, 0.35)' : 'rgba(110, 90, 140, 0.35)'); og.addColorStop(0.35, 'rgba(15, 12, 10, 0.55)'); og.addColorStop(1, 'rgba(15, 12, 10, 0)');
        ctx.fillStyle = og; ctx.beginPath(); ctx.ellipse(q.isoX, q.isoY, rx, rx * 0.5, 0, 0, Math.PI * 2); ctx.fill();
      }
      // rubble pebbles
      for (let i = 0; i < 70; i++) {
        const a = _wRand(i + 700) * Math.PI * 2, r = 120 + _wRand(i + 800) * 560, q = toIso(Math.cos(a) * r, Math.sin(a) * r, 0), s = 2 + _wRand(i) * 4;
        ctx.fillStyle = i % 3 ? P.concrete2 : P.rust2;
        ctx.beginPath(); ctx.moveTo(q.isoX - s, q.isoY); ctx.lineTo(q.isoX - s * 0.2, q.isoY - s * 0.7); ctx.lineTo(q.isoX + s, q.isoY - s * 0.2); ctx.lineTo(q.isoX + s * 0.4, q.isoY + s * 0.5); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      // rim: broken concrete slabs + bent rebar along the far edge (low, so fighters never hide behind them)
      for (let i = 0; i < 18; i++) {
        const a = Math.PI * 1.25 + (i / 18 - 0.5) * Math.PI * 1.1, r = getArenaRadiusAtAngle(a) - 6;
        const x = Math.cos(a) * r, y = Math.sin(a) * r;
        if (x + y > -150) continue;
        const hw = 10 + _wRand(i) * 12;
        _vBox(ctx, x, y, hw, hw * 0.7, 0, 6 + _wRand(i + 2) * 12, i % 2 ? P.concrete : P.concrete2, P.ink, 1.2);
        if (i % 3 === 0) { const b = toIso(x, y, 14), tp = toIso(x + 6, y - 4, 36); ctx.strokeStyle = P.rust; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(b.isoX, b.isoY); ctx.quadraticCurveTo(b.isoX + 8, b.isoY - 12, tp.isoX, tp.isoY); ctx.stroke(); }
      }
    }

    // ---------------------------------------------------------------------------
    // COVER (depth-sorted obstacles)
    // ---------------------------------------------------------------------------
    function _wDrum(ctx, x, y, z0, col, P, band) {
      _vCyl(ctx, x, y, 13, z0, z0 + 34, col, { ink: P.ink });
      _vCyl(ctx, x, y, 13.4, z0 + 9, z0 + 12, shadeHexColor(col, -0.25), { ink: P.ink, cap: false });
      _vCyl(ctx, x, y, 13.4, z0 + 23, z0 + 26, shadeHexColor(col, -0.25), { ink: P.ink, cap: false });
      if (band) { const q = toIso(x + 9, y + 9, z0 + 17); ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.moveTo(q.isoX, q.isoY - 5); ctx.lineTo(q.isoX + 5, q.isoY + 4); ctx.lineTo(q.isoX - 5, q.isoY + 4); ctx.closePath(); ctx.fill(); ctx.strokeStyle = P.ink; ctx.lineWidth = 1; ctx.stroke(); ctx.fillStyle = P.ink; ctx.fillRect(q.isoX - 0.6, q.isoY - 1.5, 1.2, 3.2); }
    }
    function drawWasteObstacle(ctx, ob) {
      const P = _wPal(), night = isNightNow(), X = ob.x, Y = ob.y, t = Date.now() * 0.001;
      _vShadow(ctx, X, Y, ob.radius * 1.6, 0.45, 10);
      if (ob.kind === 'WRECK') {
        // rusted sedan along the world x axis, sunk on flat tires
        [[-34, -22], [34, -22], [-34, 22], [34, 22]].forEach(([dx, dy]) => { const q = toIso(X + dx, Y + dy, 6); ctx.fillStyle = '#141414'; ctx.beginPath(); ctx.ellipse(q.isoX, q.isoY, 8, 5, 0, 0, Math.PI * 2); ctx.fill(); });
        _vBox(ctx, X, Y, 56, 26, 6, 20, P.rust, P.ink, 1.6);                 // body
        _vBox(ctx, X - 6, Y, 30, 23, 26, 16, shadeHexColor(P.rust, -0.12), P.ink, 1.6); // cabin
        // smashed windows (dark) on the lit side + rust holes
        const w = (a, b, z0, z1) => { _wPoly(ctx, [[X + a, Y + 23.2, z0], [X + b, Y + 23.2, z0], [X + b, Y + 23.2, z1], [X + a, Y + 23.2, z1]]); ctx.fillStyle = '#121414'; ctx.fill(); };
        w(-32, -10, 29, 39); w(-6, 20, 29, 39);
        ctx.fillStyle = 'rgba(20, 12, 8, 0.75)';
        [[24, 26, 14], [-44, 26, 12], [40, 8, 26]].forEach(([dx, dy, z]) => { const q = toIso(X + dx, Y + dy, z); ctx.beginPath(); ctx.ellipse(q.isoX, q.isoY, 4, 2.4, 0.3, 0, Math.PI * 2); ctx.fill(); });
        // crumpled hood + a stray tire leaning on it
        const h = toIso(X + 50, Y - 4, 27); ctx.strokeStyle = P.ink; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(h.isoX - 12, h.isoY - 2); ctx.lineTo(h.isoX - 4, h.isoY - 6); ctx.lineTo(h.isoX + 4, h.isoY - 1); ctx.stroke();
      } else if (ob.kind === 'DRUMS') {
        _wDrum(ctx, X - 14, Y - 12, 0, '#3f6b4a', P, false);
        _wDrum(ctx, X + 16, Y - 6, 0, P.rust, P, true);
        _wDrum(ctx, X - 2, Y + 16, 0, '#2f4f6b', P, true);
        if (night) { // burning drum: flames + glow
          const q = toIso(X + 16, Y - 6, 34);
          const gl = ctx.createRadialGradient(q.isoX, q.isoY, 2, q.isoX, q.isoY, 70); gl.addColorStop(0, 'rgba(255, 170, 70, 0.45)'); gl.addColorStop(1, 'rgba(255, 120, 40, 0)');
          ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(q.isoX, q.isoY, 70, 0, Math.PI * 2); ctx.fill();
          for (let k = 0; k < 3; k++) {
            const fh = 18 + Math.sin(t * 9 + k * 2) * 5, fx = q.isoX + (k - 1) * 5;
            ctx.fillStyle = k === 1 ? '#fde68a' : '#f97316';
            ctx.beginPath(); ctx.moveTo(fx - 5, q.isoY); ctx.quadraticCurveTo(fx - 4, q.isoY - fh * 0.6, fx + Math.sin(t * 6 + k) * 2, q.isoY - fh); ctx.quadraticCurveTo(fx + 4, q.isoY - fh * 0.6, fx + 5, q.isoY); ctx.closePath(); ctx.fill();
          }
        } else { // oil slick around the drums
          const q = toIso(X + 26, Y + 20, 0); ctx.fillStyle = 'rgba(20, 16, 14, 0.55)'; ctx.beginPath(); ctx.ellipse(q.isoX, q.isoY, 18, 7, 0.2, 0, Math.PI * 2); ctx.fill();
        }
      } else if (ob.kind === 'PILLAR') {
        // broken concrete column, chipped top, rebar sticking out
        _vBox(ctx, X, Y, 26, 26, 0, 10, P.concrete2, P.ink, 1.5);
        _vBox(ctx, X, Y, 18, 18, 10, 64, P.concrete, P.ink, 1.5);
        // chipped crown
        const top = [[-18, -18], [18, -18], [18, 18], [-18, 18]];
        ctx.fillStyle = shadeHexColor(P.concrete, -0.2);
        _wPoly(ctx, [[X - 18, Y + 18, 74], [X - 4, Y + 18, 74], [X - 10, Y + 18, 86], [X - 18, Y + 18, 82]]); ctx.fill(); ctx.strokeStyle = P.ink; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.strokeStyle = P.rust; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
        [[-8, -6, 92, 6], [6, 4, 98, -8], [10, -10, 88, 10]].forEach(([dx, dy, z, bend]) => {
          const a = toIso(X + dx, Y + dy, 74), b = toIso(X + dx + bend * 0.4, Y + dy, z);
          ctx.beginPath(); ctx.moveTo(a.isoX, a.isoY); ctx.quadraticCurveTo(a.isoX + bend, (a.isoY + b.isoY) / 2, b.isoX + bend, b.isoY); ctx.stroke();
        });
        // cracks + spray-painted mark on the lit face
        const f = toIso(X, Y + 18, 40); ctx.strokeStyle = P.ink; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(f.isoX - 10, f.isoY - 18); ctx.lineTo(f.isoX - 4, f.isoY - 8); ctx.lineTo(f.isoX - 8, f.isoY + 4); ctx.stroke();
        ctx.strokeStyle = night ? '#4ade80' : '#dc2626'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(f.isoX + 2, f.isoY - 4); ctx.lineTo(f.isoX + 12, f.isoY + 4); ctx.moveTo(f.isoX + 12, f.isoY - 4); ctx.lineTo(f.isoX + 2, f.isoY + 4); ctx.stroke();
      } else { // TIRES: stack of 4 + one leaning
        for (let k = 0; k < 4; k++) {
          const z = k * 9, ox = (k % 2 ? 2 : -2);
          _vCyl(ctx, X + ox, Y, 20, z, z + 9, '#232323', { ink: P.ink, capColor: '#1a1a1a' });
          const q = toIso(X + ox, Y, z + 9); ctx.fillStyle = '#0b0b0b'; ctx.beginPath(); ctx.ellipse(q.isoX, q.isoY, 10, 5.6, 0, 0, Math.PI * 2); ctx.fill();
        }
        const l = toIso(X + 26, Y + 14, 14); ctx.save(); ctx.translate(l.isoX, l.isoY); ctx.rotate(0.35);
        ctx.fillStyle = '#262626'; ctx.strokeStyle = P.ink; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.ellipse(0, 0, 9, 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#0b0b0b'; ctx.beginPath(); ctx.ellipse(0, 0, 4, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
    }

    // dust (day) / ash + embers (night)
    function drawWasteMote(ctx, pet) {
      const night = isNightNow(), k = Math.abs(Math.round(pet.size * 10)) % 4;
      if (night && k === 0) {
        const fl = 0.5 + 0.5 * Math.sin(Date.now() * 0.01 + pet.x);
        ctx.fillStyle = `rgba(251, 146, 60, ${0.5 + 0.4 * fl})`; ctx.beginPath(); ctx.arc(0, 0, pet.size * 0.35, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.rotate(pet.rot);
        ctx.fillStyle = night ? 'rgba(180, 185, 180, 0.45)' : 'rgba(230, 200, 160, 0.5)';
        ctx.fillRect(-pet.size * 0.4, -pet.size * 0.25, pet.size * 0.8, pet.size * 0.5);
      }
    }
