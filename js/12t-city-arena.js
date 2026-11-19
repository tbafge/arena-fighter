    // ============================================================================
    // 12T. CITY ARENA: "NEON CROSSING" (rectangular street plaza, shop facades, crates / barriers as cover)
    // Gameplay data (CITY_OBSTACLES, CITY_HALF_W/H, cover helpers) lives in 04-arena-data.js.
    // ============================================================================

    function _cityRand(seed) {
      const x = Math.sin(seed * 78.233 + 12.9898) * 43758.5453;
      return x - Math.floor(x);
    }

    // Neon palette (shared by signs, puddle reflections and floor glows)
    const CITY_NEON = ['#ff3d9a', '#22d3ee', '#a78bfa', '#facc15', '#34d399', '#fb7185'];

    // Building fronts along the two back edges. axis 'X' = wall at y = -H running along x; 'Y' = wall at x = -W running along y.
    function _cityBuildRow(seedBase, length) {
      const out = [];
      let u = 0, i = 0;
      const signs = ['RAMEN', 'ARCADE', '24/7', 'HOTEL', 'KARAOKE', 'NOODLE', 'BAR', 'GAMES', 'TEA', 'DOJO'];
      while (u < length) {
        let w = Math.min(length - u, 190 + Math.floor(_cityRand(seedBase + i) * 150));
        if (length - u - w < 190) w = length - u; // never leave a sliver of a building at the corner
        out.push({
          u, w,
          h: 250 + Math.floor(_cityRand(seedBase + i + 40) * 170),
          tone: Math.floor(_cityRand(seedBase + i + 80) * 4),
          sign: signs[Math.floor(_cityRand(seedBase + i + 120) * signs.length)],
          neon: CITY_NEON[Math.floor(_cityRand(seedBase + i + 160) * CITY_NEON.length)],
          shutter: _cityRand(seedBase + i + 200) < 0.4,
          vertSign: _cityRand(seedBase + i + 240) < 0.55,
          seed: seedBase + i * 7
        });
        u += w; i++;
      }
      return out;
    }
    const CITY_ROW_X = _cityBuildRow(10, CITY_HALF_W * 2);
    const CITY_ROW_Y = _cityBuildRow(300, CITY_HALF_H * 2);

    // Street furniture on the open (front) edges, depth-sorted with fighters
    const CITY_EDGE_PROPS = (() => {
      const W = CITY_HALF_W, H = CITY_HALF_H, out = [];
      [[W + 18, -380], [W + 18, 0], [W + 18, 380], [-460, H + 18], [0, H + 18], [460, H + 18]].forEach(([x, y], i) => out.push({ kind: 'LAMP', x, y, idx: i }));
      for (let y = -H + 90; y <= H - 60; y += 125) if (Math.abs(y) > 50 && Math.abs(Math.abs(y) - 380) > 50) out.push({ kind: 'BOLLARD', x: W + 16, y });
      for (let x = -W + 90; x <= W - 60; x += 125) if (Math.abs(x) > 50 && Math.abs(Math.abs(x) - 460) > 50) out.push({ kind: 'BOLLARD', x, y: H + 16 });
      out.push({ kind: 'CONE', x: W - 70, y: H - 150 }, { kind: 'CONE', x: W - 130, y: H - 70 }, { kind: 'HYDRANT', x: W + 14, y: H + 14 });
      return out;
    })();
    function getCityEdgeProps() { return CITY_EDGE_PROPS; }

    // ---------------------------------------------------------------------------
    // Small iso helpers
    // ---------------------------------------------------------------------------
    function _cityPoly(ctx, pts) {
      ctx.beginPath();
      pts.forEach((p, i) => { const q = toIso(p[0], p[1], p[2] || 0); if (i) ctx.lineTo(q.isoX, q.isoY); else ctx.moveTo(q.isoX, q.isoY); });
      ctx.closePath();
    }
    // Box from (x0,y0) to (x1,y1), z0..z0+h. Returns nothing; draws the three faces the camera sees.
    function _cityBox(ctx, x0, y0, x1, y1, z0, h, top, left, right, edge) {
      const z1 = z0 + h;
      _cityPoly(ctx, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]]); ctx.fillStyle = left; ctx.fill();   // +y face (screen left)
      if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = 1.2; ctx.stroke(); }
      _cityPoly(ctx, [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]]); ctx.fillStyle = right; ctx.fill();  // +x face (screen right)
      if (edge) ctx.stroke();
      _cityPoly(ctx, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]); ctx.fillStyle = top; ctx.fill();
      if (edge) ctx.stroke();
    }
    // Run fn with the canvas mapped onto a vertical wall plane: u = along the wall (screen-right), v = down from zTop (world units)
    function _cityOnWall(ctx, axis, fixed, uStart, zTop, fn) {
      ctx.save();
      if (axis === 'X') {          // wall plane y = fixed, u along +x
        const o = toIso(uStart, fixed, zTop);
        ctx.translate(o.isoX, o.isoY);
        ctx.transform(COS30, 0.5, 0, Z_SCALE, 0, 0);
      } else {                     // wall plane x = fixed, u along -y (so it reads left-to-right on screen)
        const o = toIso(fixed, uStart, zTop);
        ctx.translate(o.isoX, o.isoY);
        ctx.transform(COS30, -0.5, 0, Z_SCALE, 0, 0);
      }
      fn(ctx);
      ctx.restore();
    }
    // Same idea for the floor plane: (u, v) = world (x, y) offsets from (x0, y0)
    function _cityOnFloor(ctx, x0, y0, fn) {
      ctx.save();
      const o = toIso(x0, y0, 0);
      ctx.translate(o.isoX, o.isoY);
      ctx.transform(COS30, 0.5, -COS30, 0.5, 0, 0);
      fn(ctx);
      ctx.restore();
    }

    // ---------------------------------------------------------------------------
    // SKY + SKYLINE BACKDROP (screen space)
    // ---------------------------------------------------------------------------
    function drawCityBackdrop(ctx, W, H) {
      const night = isNightNow();
      const now = Date.now() * 0.001;
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      if (night) {
        sky.addColorStop(0, '#07051a'); sky.addColorStop(0.38, '#1a0f3d'); sky.addColorStop(0.62, '#3b1550'); sky.addColorStop(0.8, '#14092a'); sky.addColorStop(1, '#05030d');
      } else {
        sky.addColorStop(0, '#3f8fd8'); sky.addColorStop(0.42, '#8cc4ef'); sky.addColorStop(0.62, '#d9ecf7'); sky.addColorStop(0.8, '#9aa7b8'); sky.addColorStop(1, '#4a5363');
      }
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      if (night) {
        ctx.save();
        for (let i = 0; i < 70; i++) {
          ctx.globalAlpha = 0.2 + 0.4 * (0.5 + 0.5 * Math.sin(now * 1.3 + i * 2.1));
          ctx.fillStyle = '#e9e4ff';
          ctx.fillRect(_cityRand(i) * W, _cityRand(i + 99) * H * 0.35, 1.5, 1.5);
        }
        ctx.restore();
        // city glow on the horizon
        const glow = ctx.createRadialGradient(W * 0.5, H * 0.62, 10, W * 0.5, H * 0.62, Math.max(W, H) * 0.7);
        glow.addColorStop(0, 'rgba(255, 61, 154, 0.32)'); glow.addColorStop(0.45, 'rgba(124, 58, 237, 0.16)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
      } else {
        // sun + soft clouds
        const sx = W * 0.78, sy = H * 0.14;
        const sun = ctx.createRadialGradient(sx, sy, 6, sx, sy, Math.min(W, H) * 0.3);
        sun.addColorStop(0, 'rgba(255, 252, 230, 1)'); sun.addColorStop(0.08, 'rgba(255, 244, 200, 0.9)'); sun.addColorStop(0.3, 'rgba(255, 236, 190, 0.25)'); sun.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = sun; ctx.fillRect(0, 0, W, H);
        ctx.save();
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        for (let i = 0; i < 6; i++) {
          const cx = ((_cityRand(i + 7) * W * 1.4 + now * (6 + i * 2)) % (W * 1.4)) - W * 0.2;
          const cy = H * (0.06 + _cityRand(i + 17) * 0.22);
          for (let k = 0; k < 5; k++) {
            ctx.beginPath();
            ctx.ellipse(cx + (k - 2) * 34, cy + Math.sin(k * 1.7) * 6, 42 - Math.abs(k - 2) * 7, 16 - Math.abs(k - 2) * 2, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }

      // Three parallax skyline layers
      const par = (typeof camera !== 'undefined' ? camera.x : 0);
      const layers = night
        ? [['#2a1748', 0.5, 0.08, 0.35], ['#1c1033', 0.58, 0.14, 0.6], ['#0f0820', 0.66, 0.2, 1]]
        : [['#a9b8cc', 0.5, 0.08, 0.35], ['#8394ab', 0.58, 0.14, 0.6], ['#5f6d82', 0.66, 0.2, 1]];
      layers.forEach(([col, base, amp, pf], li) => {
        const off = -par * 0.05 * pf;
        const baseY = H * base;
        let x = -((off % 90) + 90) - 120;
        let i = 0;
        ctx.fillStyle = col;
        while (x < W + 120) {
          const seed = li * 500 + Math.floor((x - off) / 1) + i;
          const bw = 40 + _cityRand(li * 97 + i) * 70;
          const bh = H * (0.06 + _cityRand(li * 131 + i * 3) * amp);
          const top = baseY - bh;
          ctx.fillRect(x, top, bw + 1, H - top);
          if (_cityRand(li * 7 + i) < 0.25) ctx.fillRect(x + bw * 0.45, top - 18, 3, 18); // antenna
          if (night) {
            // lit windows
            ctx.save();
            for (let wy = top + 8; wy < baseY + H * 0.1; wy += 11) {
              for (let wx = x + 5; wx < x + bw - 5; wx += 9) {
                const r = _cityRand(Math.floor(wx * 3.1 + wy * 7.7) + li * 13);
                if (r < 0.28) {
                  ctx.fillStyle = r < 0.05 ? '#ff7ac3' : (r < 0.1 ? '#7de7ff' : '#ffd88a');
                  ctx.globalAlpha = 0.35 + 0.35 * pf;
                  ctx.fillRect(wx, wy, 3.5, 4.5);
                }
              }
            }
            ctx.restore();
            ctx.fillStyle = col;
          }
          x += bw + 2 + _cityRand(li * 53 + i) * 8;
          i++;
          void seed;
        }
      });

      // Haze over the lower part
      const haze = ctx.createLinearGradient(0, H * 0.55, 0, H);
      haze.addColorStop(0, night ? 'rgba(80, 20, 90, 0)' : 'rgba(220, 230, 240, 0)');
      haze.addColorStop(1, night ? 'rgba(20, 6, 30, 0.85)' : 'rgba(70, 80, 95, 0.75)');
      ctx.fillStyle = haze;
      ctx.fillRect(0, H * 0.55, W, H * 0.45);
    }

    // ---------------------------------------------------------------------------
    // FLOOR: raised street plaza with sidewalks, crosswalks, markings, puddles; facades on the back edges
    // ---------------------------------------------------------------------------
    function drawCityStreetArena(ctx) {
      const W = CITY_HALF_W, H = CITY_HALF_H, night = isNightNow();
      const SLAB = 70;

      // 1. Slab sides (front edges drop down to the street below)
      _cityPoly(ctx, [[W, -H, 0], [W, H, 0], [W, H, -SLAB], [W, -H, -SLAB]]);
      ctx.fillStyle = night ? '#1b1626' : '#6b7280'; ctx.fill();
      _cityPoly(ctx, [[-W, H, 0], [W, H, 0], [W, H, -SLAB], [-W, H, -SLAB]]);
      ctx.fillStyle = night ? '#241d33' : '#7d8593'; ctx.fill();
      // hazard band along the slab top + a neon underglow strip at night
      for (const [axis, fixed, len] of [['X', H, 2 * W], ['Y', W, 2 * H]]) {
        _cityOnWall(ctx, axis, fixed, axis === 'X' ? -W : H, 0, (c) => {
          c.fillStyle = night ? '#2c2440' : '#9aa1ad';
          c.fillRect(0, 0, len, 14);
          for (let u = 0; u < len; u += 36) { c.fillStyle = '#facc15'; c.beginPath(); c.moveTo(u, 0); c.lineTo(u + 16, 0); c.lineTo(u + 4, 14); c.lineTo(u - 12, 14); c.closePath(); c.fill(); }
          if (night) {
            c.fillStyle = 'rgba(34, 211, 238, 0.85)'; c.fillRect(0, SLAB - 10, len, 3);
            c.fillStyle = 'rgba(34, 211, 238, 0.18)'; c.fillRect(0, SLAB - 22, len, 26);
          }
        });
      }

      // 2. Sidewalk ring + asphalt
      _cityPoly(ctx, [[-W, -H], [W, -H], [W, H], [-W, H]]);
      ctx.fillStyle = night ? '#3a3846' : '#b9b4aa'; ctx.fill();
      const SW = 70; // sidewalk width
      _cityPoly(ctx, [[-W + SW, -H + SW], [W - SW, -H + SW], [W - SW, H - SW], [-W + SW, H - SW]]);
      ctx.fillStyle = night ? '#1d1c26' : '#4b4f58'; ctx.fill();

      _cityOnFloor(ctx, -W, -H, (c) => {
        // sidewalk paving joints
        c.strokeStyle = night ? 'rgba(0,0,0,0.35)' : 'rgba(80,72,60,0.35)';
        c.lineWidth = 2;
        for (let x = 0; x <= 2 * W; x += 70) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, SW); c.moveTo(x, 2 * H - SW); c.lineTo(x, 2 * H); c.stroke(); }
        for (let y = 0; y <= 2 * H; y += 70) { c.beginPath(); c.moveTo(0, y); c.lineTo(SW, y); c.moveTo(2 * W - SW, y); c.lineTo(2 * W, y); c.stroke(); }
        // curb line
        c.strokeStyle = night ? '#55536a' : '#d9d4c8';
        c.lineWidth = 6;
        c.strokeRect(SW, SW, 2 * W - 2 * SW, 2 * H - 2 * SW);

        // asphalt grain
        c.fillStyle = night ? 'rgba(255,255,255,0.035)' : 'rgba(255,255,255,0.05)';
        for (let i = 0; i < 260; i++) c.fillRect(SW + _cityRand(i + 1) * (2 * W - 2 * SW), SW + _cityRand(i + 501) * (2 * H - 2 * SW), 3, 3);

        // Lane markings: dashed white center line along x, yellow double line along y (both stop at the crossings)
        c.fillStyle = night ? 'rgba(240,240,240,0.55)' : 'rgba(250,250,250,0.85)';
        for (let x = SW + 40; x < 2 * W - SW - 40; x += 110) { if (Math.abs(x + 30 - W) > 330) c.fillRect(x, H - 4, 60, 8); }
        c.fillStyle = night ? 'rgba(250, 204, 21, 0.6)' : 'rgba(250, 204, 21, 0.9)';
        for (let y = SW + 40; y < 2 * H - SW - 40; y += 110) { if (Math.abs(y + 30 - H) > 330) { c.fillRect(W - 9, y, 6, 60); c.fillRect(W + 3, y, 6, 60); } }

        // Four zebra crossings around the intersection
        c.fillStyle = night ? 'rgba(235,235,245,0.55)' : 'rgba(250,250,250,0.88)';
        for (const side of [-1, 1]) {
          for (let k = -6; k <= 6; k++) c.fillRect(W + side * 265 - 35, H + k * 28 - 7, 70, 14);   // across the x-road
          for (let k = -6; k <= 6; k++) c.fillRect(W + k * 28 - 7, H + side * 265 - 35, 14, 70);   // across the y-road
        }
        // Center emblem: painted ring with a diamond
        c.strokeStyle = night ? 'rgba(255, 61, 154, 0.6)' : 'rgba(225, 29, 72, 0.65)';
        c.lineWidth = 8;
        c.beginPath(); c.arc(W, H, 150, 0, Math.PI * 2); c.stroke();
        c.lineWidth = 3;
        c.beginPath(); c.arc(W, H, 128, 0, Math.PI * 2); c.stroke();
        c.beginPath(); c.moveTo(W, H - 70); c.lineTo(W + 70, H); c.lineTo(W, H + 70); c.lineTo(W - 70, H); c.closePath(); c.stroke();

        // Manholes
        for (const [mx, my] of [[W - 360, H + 120], [W + 400, H - 140], [W + 120, H - 380]]) {
          c.fillStyle = night ? '#121119' : '#34373e';
          c.beginPath(); c.arc(mx, my, 26, 0, Math.PI * 2); c.fill();
          c.strokeStyle = night ? '#2c2a38' : '#5b5f68'; c.lineWidth = 2;
          for (let r = 8; r < 26; r += 7) { c.beginPath(); c.arc(mx, my, r, 0, Math.PI * 2); c.stroke(); }
        }
        // Cracks & oil stains
        c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = 1.6;
        for (let i = 0; i < 9; i++) {
          let x = SW + 60 + _cityRand(i + 900) * (2 * W - 2 * SW - 120), y = SW + 60 + _cityRand(i + 950) * (2 * H - 2 * SW - 120);
          c.beginPath(); c.moveTo(x, y);
          for (let k = 0; k < 4; k++) { x += (_cityRand(i * 9 + k) - 0.5) * 70; y += (_cityRand(i * 11 + k + 3) - 0.5) * 70; c.lineTo(x, y); }
          c.stroke();
        }
        for (let i = 0; i < 6; i++) {
          c.fillStyle = 'rgba(0,0,0,0.22)';
          c.beginPath(); c.ellipse(SW + 80 + _cityRand(i + 1200) * (2 * W - 300), SW + 80 + _cityRand(i + 1250) * (2 * H - 300), 30 + _cityRand(i) * 30, 18 + _cityRand(i + 5) * 14, _cityRand(i + 9) * 3, 0, Math.PI * 2); c.fill();
        }

        // Night: wet puddles reflecting neon + light pools under the lamps
        if (night) {
          const t = Date.now() * 0.001;
          for (let i = 0; i < 7; i++) {
            const px = SW + 100 + _cityRand(i + 1400) * (2 * W - 2 * SW - 200), py = SW + 100 + _cityRand(i + 1450) * (2 * H - 2 * SW - 200);
            const col = CITY_NEON[i % CITY_NEON.length];
            const g = c.createRadialGradient(px, py, 2, px, py, 70);
            g.addColorStop(0, col + '55'); g.addColorStop(0.6, col + '22'); g.addColorStop(1, col + '00');
            c.fillStyle = 'rgba(40, 40, 70, 0.55)';
            c.beginPath(); c.ellipse(px, py, 62, 34, _cityRand(i + 3) * 3, 0, Math.PI * 2); c.fill();
            c.fillStyle = g; c.fill();
            c.strokeStyle = `rgba(255,255,255,${0.12 + 0.08 * Math.sin(t * 2 + i)})`; c.lineWidth = 1;
            c.beginPath(); c.ellipse(px, py, 20 + (t * 14 + i * 9) % 40, 11 + ((t * 14 + i * 9) % 40) * 0.55, _cityRand(i + 3) * 3, 0, Math.PI * 2); c.stroke();
          }
          // neon spill from the shop fronts along the back edges
          CITY_ROW_X.forEach(b => { const g = c.createLinearGradient(0, 0, 0, 160); g.addColorStop(0, b.neon + '40'); g.addColorStop(1, b.neon + '00'); c.fillStyle = g; c.fillRect(b.u + 20, 0, b.w - 40, 160); });
          CITY_ROW_Y.forEach(b => { const g = c.createLinearGradient(0, 0, 160, 0); g.addColorStop(0, b.neon + '40'); g.addColorStop(1, b.neon + '00'); c.fillStyle = g; c.fillRect(0, 2 * H - b.u - b.w + 20, 160, b.w - 40); });
          // street-lamp pools on the front edges
          CITY_EDGE_PROPS.filter(p => p.kind === 'LAMP').forEach(p => {
            const lx = p.x + (p.x > W ? -70 : 0) + W, ly = p.y + (p.x > W ? 0 : -70) + H;
            const g = c.createRadialGradient(lx, ly, 4, lx, ly, 190);
            g.addColorStop(0, 'rgba(255, 220, 160, 0.32)'); g.addColorStop(1, 'rgba(255, 220, 160, 0)');
            c.fillStyle = g; c.beginPath(); c.arc(lx, ly, 190, 0, Math.PI * 2); c.fill();
          });
        } else {
          // Daylight: long building shadow along the back edges
          const g1 = c.createLinearGradient(0, 0, 0, 220); g1.addColorStop(0, 'rgba(20, 24, 40, 0.38)'); g1.addColorStop(1, 'rgba(20,24,40,0)');
          c.fillStyle = g1; c.fillRect(0, 0, 2 * W, 220);
          const g2 = c.createLinearGradient(0, 0, 160, 0); g2.addColorStop(0, 'rgba(20, 24, 40, 0.3)'); g2.addColorStop(1, 'rgba(20,24,40,0)');
          c.fillStyle = g2; c.fillRect(0, 0, 160, 2 * H);
        }
      });

      // 3. Building facades on the two back edges (drawn as part of the floor pass: always behind fighters)
      _drawCityFacades(ctx, 'Y', CITY_ROW_Y);
      _drawCityFacades(ctx, 'X', CITY_ROW_X);
    }

    function _drawCityFacades(ctx, axis, row) {
      const W = CITY_HALF_W, H = CITY_HALF_H, night = isNightNow();
      const t = Date.now() * 0.001;
      const tonesDay = axis === 'X' ? ['#c9b8a6', '#a9b3bf', '#d6c7b3', '#9aa0aa'] : ['#b5a493', '#959fab', '#c2b39f', '#878d97'];
      const tonesNight = axis === 'X' ? ['#2d2440', '#262b44', '#35283f', '#222035'] : ['#251e36', '#20243a', '#2d2236', '#1c1a2d'];
      for (const b of row) {
        const fixed = axis === 'X' ? -H : -W;
        const uStart = axis === 'X' ? -W + b.u : H - b.u;
        _cityOnWall(ctx, axis, fixed, uStart, b.h, (c) => {
          // body
          c.fillStyle = (night ? tonesNight : tonesDay)[b.tone];
          c.fillRect(0, 0, b.w, b.h);
          // cornice + side pilasters
          c.fillStyle = night ? 'rgba(0,0,0,0.35)' : 'rgba(0,0,0,0.16)';
          c.fillRect(0, 0, b.w, 10); c.fillRect(0, 0, 6, b.h); c.fillRect(b.w - 6, 0, 6, b.h);
          // windows
          const cols = Math.max(2, Math.floor((b.w - 30) / 42));
          const gap = (b.w - 30) / cols;
          for (let r = 0; r * 52 + 30 < b.h - 110; r++) {
            for (let k = 0; k < cols; k++) {
              const wx = 15 + k * gap + gap * 0.18, wy = 26 + r * 52, ww = gap * 0.64, wh = 30;
              const lit = _cityRand(b.seed + r * 13 + k * 3) < (night ? 0.55 : 0);
              if (night) {
                c.fillStyle = lit ? (_cityRand(b.seed + r + k) < 0.2 ? '#ffb3dd' : '#ffd994') : '#151325';
              } else {
                c.fillStyle = (r + k) % 3 === 0 ? '#dcecf7' : '#8fb2cc';
              }
              c.fillRect(wx, wy, ww, wh);
              if (!night) { c.fillStyle = 'rgba(255,255,255,0.45)'; c.fillRect(wx + 2, wy + 2, ww * 0.3, wh - 4); }
              c.fillStyle = night ? 'rgba(0,0,0,0.4)' : 'rgba(60,60,70,0.35)';
              c.fillRect(wx - 2, wy + wh, ww + 4, 3);
            }
          }
          // ground floor: shop front (glass or shutter) + awning
          const sy = b.h - 82;
          c.fillStyle = night ? '#0e0b18' : '#3b3f48';
          c.fillRect(10, sy, b.w - 20, 82);
          if (b.shutter) {
            c.fillStyle = night ? '#3a3a4a' : '#9ca3af';
            c.fillRect(16, sy + 8, b.w - 32, 74);
            c.strokeStyle = night ? '#2a2a38' : '#7b818b'; c.lineWidth = 1.5;
            for (let y = sy + 12; y < b.h; y += 6) { c.beginPath(); c.moveTo(16, y); c.lineTo(b.w - 16, y); c.stroke(); }
            // graffiti tag
            c.save(); c.globalAlpha = 0.85; c.font = 'bold 22px Teko, sans-serif'; c.fillStyle = CITY_NEON[(b.tone + 2) % 6];
            c.fillText(['KO!', 'ZEN', 'RYU', 'GG'][b.tone], b.w * 0.35, sy + 52); c.restore();
          } else {
            const glass = c.createLinearGradient(0, sy, 0, b.h);
            glass.addColorStop(0, night ? b.neon + '66' : '#a8d2ea'); glass.addColorStop(1, night ? '#1a1030' : '#5d7c93');
            c.fillStyle = glass; c.fillRect(16, sy + 10, b.w - 32, 72);
            c.fillStyle = night ? 'rgba(0,0,0,0.5)' : 'rgba(40,40,50,0.5)';
            for (let x = 16; x < b.w - 16; x += 60) c.fillRect(x, sy + 10, 3, 72);
          }
          // awning
          c.fillStyle = b.neon; c.globalAlpha = night ? 0.75 : 0.9;
          c.fillRect(8, sy - 12, b.w - 16, 12);
          c.globalAlpha = 1;
          for (let x = 8; x < b.w - 8; x += 20) { c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(x, sy - 12, 10, 12); }

          // neon sign (horizontal over the shop, plus an optional vertical blade sign)
          const flick = night ? (0.82 + 0.18 * Math.sin(t * 9 + b.seed) * (Math.sin(t * 0.7 + b.seed) > 0.95 ? 1 : 0.15)) : 1;
          c.save();
          c.font = '900 30px Teko, sans-serif';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          const signY = sy - 34;
          c.fillStyle = night ? 'rgba(10, 6, 20, 0.85)' : 'rgba(30, 30, 40, 0.85)';
          // shrink the lettering so the sign always fits on its own building
          const maxText = b.w - 56;
          const natural = c.measureText(b.sign).width;
          if (natural > maxText) c.font = `900 ${Math.max(14, Math.floor(30 * maxText / natural))}px Teko, sans-serif`;
          const tw = Math.min(b.w - 30, c.measureText(b.sign).width + 26);
          c.fillRect(b.w / 2 - tw / 2, signY - 18, tw, 36);
          if (night) { c.shadowColor = b.neon; c.shadowBlur = 16; }
          c.globalAlpha = flick;
          c.fillStyle = night ? '#ffffff' : b.neon;
          c.fillText(b.sign, b.w / 2, signY + 2);
          c.strokeStyle = b.neon; c.lineWidth = 2;
          c.strokeRect(b.w / 2 - tw / 2 + 3, signY - 15, tw - 6, 30);
          if (b.vertSign && b.h > 300 && b.w > 170) {
            const vx = b.w - 40, vy = 30, vh = Math.min(170, b.h - 180);
            c.shadowBlur = 0; c.globalAlpha = 1;
            c.fillStyle = night ? 'rgba(10, 6, 20, 0.9)' : 'rgba(30, 30, 40, 0.9)';
            c.fillRect(vx, vy, 28, vh);
            if (night) { c.shadowColor = CITY_NEON[(b.tone + 1) % 6]; c.shadowBlur = 14; }
            c.globalAlpha = flick;
            c.fillStyle = CITY_NEON[(b.tone + 1) % 6];
            c.font = '900 20px Teko, sans-serif';
            const letters = b.sign.replace('/', '').slice(0, Math.floor(vh / 24));
            for (let i = 0; i < letters.length; i++) c.fillText(letters[i], vx + 14, vy + 16 + i * 24);
          }
          c.restore();
          // AC units / fire escape hint
          if (b.tone % 2 === 0 && b.h > 280) {
            c.fillStyle = night ? '#3b3950' : '#c5c9cf';
            c.fillRect(20, 120, 34, 22);
            c.fillStyle = night ? '#24223a' : '#8b9099';
            c.beginPath(); c.arc(37, 131, 8, 0, Math.PI * 2); c.fill();
          }
        });
      }
    }

    // ---------------------------------------------------------------------------
    // COVER OBSTACLES
    // ---------------------------------------------------------------------------
    function drawCityObstacle(ctx, ob) {
      const night = isNightNow();
      const x0 = ob.x - ob.w / 2, x1 = ob.x + ob.w / 2, y0 = ob.y - ob.d / 2, y1 = ob.y + ob.d / 2;
      // contact shadow
      ctx.save();
      _cityPoly(ctx, [[x0 - 8, y0 - 8], [x1 + 12, y0 - 8], [x1 + 18, y1 + 18], [x0 - 8, y1 + 12]]);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)'; ctx.fill();
      ctx.restore();

      if (ob.kind === 'CRATES' || ob.kind === 'CRATE') {
        const stack = ob.kind === 'CRATES' ? [[0, 0, ob.ht * 0.5], [0.08, 0.08, ob.ht * 0.5]] : [[0, 0, ob.ht]];
        let z = 0;
        stack.forEach(([inset, shift, h], i) => {
          const ix = ob.w * inset, iy = ob.d * inset;
          const sx = i ? (_cityRand(ob.seed) - 0.5) * 10 : 0;
          const a0 = x0 + ix + sx, a1 = x1 - ix + sx, b0 = y0 + iy, b1 = y1 - iy;
          const wood = (ob.seed + i) % 2 ? ['#c48a4a', '#a3703a', '#83582c'] : ['#b9844f', '#97693d', '#7a5330'];
          const tint = night ? ['#7d5f52', '#5f4740', '#4b3734'] : wood;
          _cityBox(ctx, a0, b0, a1, b1, z, h, tint[0], tint[1], tint[2], 'rgba(40, 24, 12, 0.7)');
          // planks + X brace on both visible faces
          for (const face of ['Y', 'X']) {
            ctx.save();
            ctx.strokeStyle = 'rgba(50, 30, 14, 0.75)'; ctx.lineWidth = 2.2;
            const P = (u, v) => face === 'Y' ? toIso(a0 + (a1 - a0) * u, b1, z + h * v) : toIso(a1, b0 + (b1 - b0) * u, z + h * v);
            const line = (u0, v0, u1, v1) => { const p = P(u0, v0), q = P(u1, v1); ctx.beginPath(); ctx.moveTo(p.isoX, p.isoY); ctx.lineTo(q.isoX, q.isoY); ctx.stroke(); };
            line(0.08, 0.1, 0.92, 0.9); line(0.08, 0.9, 0.92, 0.1);
            ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(60, 36, 16, 0.8)';
            line(0, 0.08, 1, 0.08); line(0, 0.92, 1, 0.92); line(0.05, 0, 0.05, 1); line(0.95, 0, 0.95, 1);
            ctx.restore();
          }
          // stencil mark on the left face of the bottom crate
          if (i === 0) {
            const p = toIso((a0 + a1) / 2, b1, z + h * 0.5);
            ctx.save(); ctx.translate(p.isoX, p.isoY); ctx.transform(1, 0.577, 0, 1, 0, 0);
            ctx.font = 'bold 13px Teko, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(30, 18, 8, 0.7)';
            ctx.fillText(ob.seed % 2 ? 'FRAGILE' : 'NC-07', 0, 4); ctx.restore();
          }
          z += h;
        });
        if (night) _cityRim(ctx, x0, y0, x1, y1, ob.ht);
      } else if (ob.kind === 'BARRIER') {
        // concrete jersey barrier: wide base, narrower top
        const inX = ob.w < ob.d ? ob.w * 0.22 : 0, inY = ob.d < ob.w ? ob.d * 0.22 : 0;
        const c = night ? ['#5d5b6e', '#45435a', '#37354a'] : ['#d4d0c8', '#b3aea4', '#97928a'];
        _cityBox(ctx, x0, y0, x1, y1, 0, ob.ht * 0.32, c[0], c[1], c[2], 'rgba(0,0,0,0.25)');
        _cityBox(ctx, x0 + inX, y0 + inY, x1 - inX, y1 - inY, ob.ht * 0.32, ob.ht * 0.68, c[0], c[1], c[2], 'rgba(0,0,0,0.25)');
        // red / white reflective stripes on the visible long face
        const along = ob.w > ob.d;
        ctx.save();
        for (let k = 0; k < 4; k++) {
          const u0 = 0.06 + k * 0.24, u1 = u0 + 0.12;
          const pts = along
            ? [[x0 + inX + (x1 - x0) * u0, y1 - inY, ob.ht * 0.55], [x0 + inX + (x1 - x0) * u1, y1 - inY, ob.ht * 0.55], [x0 + inX + (x1 - x0) * u1, y1 - inY, ob.ht * 0.82], [x0 + inX + (x1 - x0) * u0, y1 - inY, ob.ht * 0.82]]
            : [[x1 - inX, y0 + (y1 - y0) * u0, ob.ht * 0.55], [x1 - inX, y0 + (y1 - y0) * u1, ob.ht * 0.55], [x1 - inX, y0 + (y1 - y0) * u1, ob.ht * 0.82], [x1 - inX, y0 + (y1 - y0) * u0, ob.ht * 0.82]];
          _cityPoly(ctx, pts);
          ctx.fillStyle = k % 2 ? '#f8fafc' : '#e11d48';
          ctx.fill();
        }
        // blinking warning light on top
        const tp = toIso(ob.x, ob.y, ob.ht + 6);
        const on = Math.sin(Date.now() * 0.006 + ob.x * 0.01) > 0;
        ctx.fillStyle = on ? '#fbbf24' : '#78350f';
        if (on && night) { ctx.shadowColor = '#fbbf24'; ctx.shadowBlur = 14; }
        ctx.beginPath(); ctx.arc(tp.isoX, tp.isoY, 4, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (ob.kind === 'DUMPSTER') {
        const c = night ? ['#1f4b45', '#18393a', '#122c2f'] : ['#2f7d5c', '#25634a', '#1c4c39'];
        _cityBox(ctx, x0, y0, x1, y1, 10, ob.ht - 22, c[0], c[1], c[2], 'rgba(0,0,0,0.4)');
        // lid (slightly raised and tilted look)
        _cityBox(ctx, x0 - 3, y0 - 3, x1 + 3, y1 + 3, ob.ht - 12, 8, night ? '#2b2d3c' : '#3f4350', night ? '#20222e' : '#30333e', night ? '#1a1c26' : '#272a33');
        // wheels
        for (const [wx, wy] of [[x0 + 12, y1], [x1 - 12, y1], [x1, y0 + 12]]) {
          const p = toIso(wx, wy, 5);
          ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(p.isoX, p.isoY, 5, 0, Math.PI * 2); ctx.fill();
        }
        // recycling stencil
        const p = toIso(ob.x, y1, ob.ht * 0.5);
        ctx.save(); ctx.translate(p.isoX, p.isoY); ctx.transform(1, 0.577, 0, 1, 0, 0);
        ctx.font = 'bold 15px Teko, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.fillText('♻ CITY WASTE', 0, 5); ctx.restore();
        if (night) _cityRim(ctx, x0, y0, x1, y1, ob.ht);
      }
    }
    // thin neon rim light on the top edge (night)
    function _cityRim(ctx, x0, y0, x1, y1, h) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 61, 154, 0.55)'; ctx.lineWidth = 1.6;
      const a = toIso(x0, y1, h), b = toIso(x1, y1, h), c = toIso(x1, y0, h);
      ctx.beginPath(); ctx.moveTo(a.isoX, a.isoY); ctx.lineTo(b.isoX, b.isoY); ctx.stroke();
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.55)';
      ctx.beginPath(); ctx.moveTo(b.isoX, b.isoY); ctx.lineTo(c.isoX, c.isoY); ctx.stroke();
      ctx.restore();
    }

    // ---------------------------------------------------------------------------
    // STREET FURNITURE (front edges)
    // ---------------------------------------------------------------------------
    function drawCityEdgeProp(ctx, p) {
      const night = isNightNow();
      if (p.kind === 'BOLLARD') {
        _cityBox(ctx, p.x - 7, p.y - 7, p.x + 7, p.y + 7, 0, 42, '#facc15', night ? '#3f3a4e' : '#4b5563', night ? '#2f2b3c' : '#374151');
        const b = toIso(p.x + 7, p.y + 7, 30);
        ctx.fillStyle = '#facc15'; ctx.fillRect(b.isoX - 12, b.isoY - 3, 12, 5);
      } else if (p.kind === 'CONE') {
        const base = toIso(p.x, p.y, 0), top = toIso(p.x, p.y, 44);
        ctx.fillStyle = '#1f2937';
        ctx.beginPath(); ctx.ellipse(base.isoX, base.isoY, 16, 8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f97316';
        ctx.beginPath(); ctx.moveTo(base.isoX - 11, base.isoY - 2); ctx.lineTo(top.isoX, top.isoY); ctx.lineTo(base.isoX + 11, base.isoY - 2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(base.isoX - 7, base.isoY - 20, 14, 5);
      } else if (p.kind === 'HYDRANT') {
        _cityBox(ctx, p.x - 9, p.y - 9, p.x + 9, p.y + 9, 0, 34, '#ef4444', '#dc2626', '#b91c1c');
        const t = toIso(p.x, p.y, 40);
        ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(t.isoX, t.isoY, 8, 0, Math.PI * 2); ctx.fill();
      } else if (p.kind === 'LAMP') {
        const base = toIso(p.x, p.y, 0), top = toIso(p.x, p.y, 240);
        // arm reaches back over the arena
        const inward = p.x > CITY_HALF_W ? [-70, 0] : [0, -70];
        const head = toIso(p.x + inward[0], p.y + inward[1], 236);
        ctx.save();
        ctx.strokeStyle = night ? '#2c2a3a' : '#374151'; ctx.lineCap = 'round';
        ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(base.isoX, base.isoY); ctx.lineTo(top.isoX, top.isoY); ctx.stroke();
        ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(top.isoX, top.isoY); ctx.quadraticCurveTo(top.isoX, top.isoY - 14, head.isoX, head.isoY); ctx.stroke();
        ctx.fillStyle = night ? '#1f1d2b' : '#4b5563';
        ctx.fillRect(base.isoX - 9, base.isoY - 10, 18, 12);
        // lamp head
        ctx.fillStyle = night ? '#fff3cf' : '#e5e7eb';
        if (night) { ctx.shadowColor = '#ffd28a'; ctx.shadowBlur = 24; }
        ctx.beginPath(); ctx.ellipse(head.isoX, head.isoY + 4, 13, 6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        if (night) {
          // light cone
          const floor = toIso(p.x + inward[0], p.y + inward[1], 0);
          const g = ctx.createLinearGradient(head.isoX, head.isoY, floor.isoX, floor.isoY);
          g.addColorStop(0, 'rgba(255, 225, 170, 0.22)'); g.addColorStop(1, 'rgba(255, 225, 170, 0)');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.moveTo(head.isoX - 8, head.isoY + 6); ctx.lineTo(head.isoX + 8, head.isoY + 6);
          ctx.lineTo(floor.isoX + 70, floor.isoY); ctx.lineTo(floor.isoX - 70, floor.isoY); ctx.closePath(); ctx.fill();
        }
        // banner flag on two lamps
        if (p.idx % 3 === 1) {
          const f1 = toIso(p.x, p.y, 200), f2 = toIso(p.x, p.y, 140);
          ctx.fillStyle = p.idx < 3 ? '#e11d48' : '#7c3aed';
          ctx.beginPath(); ctx.moveTo(f1.isoX, f1.isoY); ctx.lineTo(f1.isoX + 26, f1.isoY + 4 + Math.sin(Date.now() * 0.003 + p.idx) * 3); ctx.lineTo(f2.isoX + 26, f2.isoY + 4); ctx.lineTo(f2.isoX, f2.isoY); ctx.closePath(); ctx.fill();
        }
      }
    }

    // Ambient particles: drizzle at night, drifting dust / paper scraps by day
    function drawCityMote(ctx, pet) {
      if (isNightNow()) {
        ctx.strokeStyle = 'rgba(190, 210, 255, 0.35)';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-3, pet.size * 3.2); ctx.stroke();
      } else if (Math.abs(Math.round(pet.size * 10)) % 4 === 0) {
        ctx.rotate(pet.rot);
        ctx.fillStyle = 'rgba(245, 245, 240, 0.85)';
        ctx.fillRect(-pet.size * 0.6, -pet.size * 0.4, pet.size * 1.2, pet.size * 0.8);
      } else {
        ctx.fillStyle = 'rgba(255, 250, 230, 0.35)';
        ctx.beginPath(); ctx.arc(0, 0, pet.size * 0.35, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Depth for a box obstacle in the render sort: decided against the nearest fighter so long props sort correctly
    function cityObstacleDepth(ob) {
      const center = ob.x + ob.y;
      if (!fighters || !fighters.length || gameState === 'MENU') return center;
      let best = null, bd = Infinity;
      for (const f of fighters) { const d = Math.hypot(f.x - ob.x, f.y - ob.y); if (d < bd) { bd = d; best = f; } }
      if (!best || bd > ob.radius + 160) return center;
      const fd = best.x + best.y;
      const front = best.x > ob.x + ob.w / 2 || best.y > ob.y + ob.d / 2;
      const behind = best.x < ob.x - ob.w / 2 || best.y < ob.y - ob.d / 2;
      if (front && !behind) return Math.min(center, fd - 1);
      if (behind && !front) return Math.max(center, fd + 1);
      return center;
    }
