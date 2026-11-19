    // ============================================================================
    // 12M. SPIRIT GROVE DETAIL PASS
    //   Swaying grass, wildflowers, fallen leaves, dappled light, roots, pebbled banks,
    //   reeds & stepping stones, a grassy rim, edge foliage and fully redrawn landmarks.
    // ============================================================================
    function _gvRand(seed) {
      const x = Math.sin(seed * 63.7 + 41.3) * 43758.5453;
      return x - Math.floor(x);
    }

    // River centerline in the floor's flattened (scale 1, 0.5) space, matching drawForestGladeArena
    function groveRiverX(y2) {
      const u = y2 / 790;
      return Math.sin(u * 2.6) * 155 + u * 95;
    }
    // World point -> flattened floor space
    function _gvFlat(wx, wy) { const p = toIso(wx, wy, 0); return { x: p.isoX, y: p.isoY * 2 }; }
    function _gvNearRiver(wx, wy, margin) {
      const f = _gvFlat(wx, wy);
      return Math.abs(f.x - groveRiverX(f.y)) < margin || Math.hypot(f.x, f.y) < 125; // channel or bridge
    }
    function _gvBlocked(wx, wy, extra) {
      for (const o of FOREST_OBSTACLES) if (Math.hypot(wx - o.x, wy - o.y) < o.radius + extra) return true;
      if (Math.hypot(wx + 240, wy - 200) < 72 || Math.hypot(wx - 240, wy + 200) < 72) return true; // spawn clearings
      return false;
    }

    // Deterministic scatter of world points inside the glade
    function _gvScatter(count, seed, inset) {
      const out = [];
      for (let i = 0; i < count; i++) {
        const a = _gvRand(seed + i) * Math.PI * 2;
        const rr = Math.sqrt(_gvRand(seed + 5000 + i)) * (getArenaRadiusAtAngle(a) - inset);
        out.push({ x: Math.cos(a) * rr, y: Math.sin(a) * rr, r: _gvRand(seed + 9000 + i) });
      }
      return out;
    }
    let _gvCache = null;
    function _gvData() {
      if (_gvCache) return _gvCache;
      _gvCache = {
        tufts: _gvScatter(340, 100, 30).filter(p => !_gvNearRiver(p.x, p.y, 84) && !_gvBlocked(p.x, p.y, 8)),
        leaves: _gvScatter(110, 700, 40).filter(p => !_gvNearRiver(p.x, p.y, 80)),
        flowers: _gvScatter(70, 1300, 50).filter(p => !_gvNearRiver(p.x, p.y, 90) && !_gvBlocked(p.x, p.y, 12)),
        clover: _gvScatter(14, 1900, 80).filter(p => !_gvNearRiver(p.x, p.y, 110) && !_gvBlocked(p.x, p.y, 30)),
        light: _gvScatter(16, 2500, 120)
      };
      return _gvCache;
    }

    // --------------------------------------------------------------------------
    // FLAT GROUND DETAIL (inside the floor's scale(1, 0.5) space, before the river)
    // --------------------------------------------------------------------------
    function drawGroveFloorFlats(ctx) {
      const t = Date.now() * 0.001;
      const D = _gvData();
      const night = isNightNow();
      // dappled sun (or moon) light through the canopy
      for (let i = 0; i < D.light.length; i++) {
        const p = _gvFlat(D.light[i].x + Math.sin(t * 0.25 + i) * 14, D.light[i].y + Math.cos(t * 0.2 + i) * 10);
        const r = 60 + D.light[i].r * 70;
        const g = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, r);
        g.addColorStop(0, night ? 'rgba(170, 205, 255, 0.10)' : 'rgba(230, 255, 170, 0.11)');
        g.addColorStop(1, 'rgba(200, 255, 160, 0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
      }
      // exposed roots snaking in from the rim
      const roots = [[-2.2, 0.55], [-0.4, 0.5], [1.4, 0.55], [2.6, 0.5], [-1.2, 0.45], [3.6, 0.5]];
      roots.forEach(([ang, len], k) => {
        const R0 = getArenaRadiusAtAngle(ang) + 10;
        const pts = [];
        for (let s = 0; s <= 6; s++) {
          const rr = R0 * (1 - len * s / 6);
          const a = ang + Math.sin(s * 1.3 + k) * 0.06;
          pts.push(_gvFlat(Math.cos(a) * rr, Math.sin(a) * rr));
        }
        if (pts.some((p, i) => i > 1 && Math.abs(p.x - groveRiverX(p.y)) < 80)) return;
        for (const [w, col] of [[26, '#26170f'], [19, '#4a2e1c'], [5, 'rgba(150, 110, 70, 0.6)']]) {
          ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
          for (let s = 1; s < pts.length - 1; s++) ctx.quadraticCurveTo(pts[s].x, pts[s].y, (pts[s].x + pts[s + 1].x) / 2, (pts[s].y + pts[s + 1].y) / 2);
          ctx.stroke();
        }
      });
      // clover & moss patches
      for (const c of D.clover) {
        const p = _gvFlat(c.x, c.y);
        ctx.fillStyle = 'rgba(70, 140, 70, 0.32)';
        ctx.beginPath(); ctx.ellipse(p.x, p.y, 34 + c.r * 22, 26 + c.r * 14, c.r * 3, 0, Math.PI * 2); ctx.fill();
        for (let k = 0; k < 9; k++) {
          const lx = p.x + (_gvRand(c.x + k) - 0.5) * 50, ly = p.y + (_gvRand(c.y + k) - 0.5) * 36;
          ctx.fillStyle = k % 2 ? '#5fa152' : '#4c8a42';
          for (let l = 0; l < 3; l++) { ctx.beginPath(); ctx.arc(lx + Math.cos(l * 2.1) * 3.4, ly + Math.sin(l * 2.1) * 3.4, 3.2, 0, Math.PI * 2); ctx.fill(); }
        }
      }
      // fallen leaves
      const leafCols = ['#b45309', '#d97706', '#65a30d', '#a16207', '#9a3412'];
      for (let i = 0; i < D.leaves.length; i++) {
        const lf = D.leaves[i];
        const p = _gvFlat(lf.x, lf.y);
        ctx.save();
        ctx.translate(p.x, p.y); ctx.rotate(lf.r * 6.28);
        ctx.fillStyle = leafCols[i % leafCols.length];
        ctx.beginPath(); ctx.moveTo(-8, 0); ctx.quadraticCurveTo(0, -6, 8, 0); ctx.quadraticCurveTo(0, 6, -8, 0); ctx.fill();
        ctx.strokeStyle = 'rgba(40, 20, 8, 0.6)'; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(8, 0); ctx.stroke();
        ctx.restore();
      }
      // pebbled river banks
      for (let y2 = -800; y2 <= 800; y2 += 22) {
        for (const side of [-1, 1]) {
          const s = y2 * 0.37 + side * 11;
          const x = groveRiverX(y2) + side * (76 + _gvRand(s) * 12);
          const r = 4 + _gvRand(s + 3) * 5;
          ctx.fillStyle = ['#5f5a54', '#77706a', '#4c4844'][Math.floor(_gvRand(s + 5) * 3)];
          ctx.beginPath(); ctx.ellipse(x, y2 + (_gvRand(s + 7) - 0.5) * 10, r * 1.3, r, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
          ctx.beginPath(); ctx.ellipse(x - r * 0.3, y2 - r * 0.3, r * 0.5, r * 0.35, 0, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    // --------------------------------------------------------------------------
    // RIVER EXTRAS (flattened space, after lilies): stepping stones with foam + flow glints
    // --------------------------------------------------------------------------
    function drawGroveRiverExtras(ctx) {
      const t = Date.now() * 0.001;
      [[-560, -14, 20], [-520, 24, 15], [420, -22, 18], [470, 18, 16], [640, 4, 19]].forEach(([y2, off, r], k) => {
        const x = groveRiverX(y2) + off;
        const fo = 1 + Math.sin(t * 3 + k) * 0.08;
        ctx.strokeStyle = 'rgba(220, 255, 245, 0.55)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(x, y2 + 4, r * 1.45 * fo, r * 1.15 * fo, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#5b5f62';
        ctx.beginPath(); ctx.ellipse(x, y2, r * 1.2, r, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#7d8286';
        ctx.beginPath(); ctx.ellipse(x - r * 0.2, y2 - r * 0.3, r * 0.85, r * 0.6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(80, 150, 80, 0.8)';
        ctx.beginPath(); ctx.ellipse(x + r * 0.3, y2 - r * 0.45, r * 0.45, r * 0.25, 0, 0, Math.PI * 2); ctx.fill();
      });
      for (let k = 0; k < 40; k++) {
        const y2 = -780 + ((k * 41 + t * 60) % 1560);
        const x = groveRiverX(y2) + (_gvRand(k) - 0.5) * 70;
        ctx.fillStyle = `rgba(230, 255, 250, ${0.25 + 0.35 * Math.max(0, Math.sin(t * 3 + k))})`;
        ctx.fillRect(x - 5, y2, 10, 2);
      }
    }

    // --------------------------------------------------------------------------
    // UPRIGHT GROUND DETAIL (unscaled, still inside the glade clip): grass, flowers, reeds
    // --------------------------------------------------------------------------
    function drawGroveUprights(ctx) {
      const t = Date.now() * 0.001;
      const D = _gvData();
      ctx.save();
      ctx.lineCap = 'round';
      // grass tufts swaying in the breeze
      for (let i = 0; i < D.tufts.length; i++) {
        const g = D.tufts[i];
        const p = toIso(g.x, g.y, 0);
        const sway = Math.sin(t * 1.6 + g.x * 0.012 + g.y * 0.008) * 2.2;
        const n = 3 + Math.floor(g.r * 3), h = 9 + g.r * 9;
        for (let b = 0; b < n; b++) {
          const bx = p.isoX + (b - n / 2) * 2.4;
          const lean = (b - n / 2) * 1.6 + sway;
          ctx.strokeStyle = b % 2 ? '#2f6a35' : '#3f8240';
          ctx.lineWidth = 1.9;
          ctx.beginPath(); ctx.moveTo(bx, p.isoY); ctx.quadraticCurveTo(bx + lean * 0.4, p.isoY - h * 0.6, bx + lean, p.isoY - h - (b % 2) * 3); ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(160, 215, 110, 0.7)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(p.isoX, p.isoY - h * 0.5); ctx.lineTo(p.isoX + sway, p.isoY - h - 2); ctx.stroke();
      }
      // wildflowers on stems: daisies, bluebells, poppies
      for (let i = 0; i < D.flowers.length; i++) {
        const f = D.flowers[i];
        const p = toIso(f.x, f.y, 0);
        const sway = Math.sin(t * 1.4 + f.x * 0.02) * 1.6;
        const h = 12 + f.r * 8;
        const hx = p.isoX + sway, hy = p.isoY - h;
        ctx.strokeStyle = '#3b7a3a'; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.moveTo(p.isoX, p.isoY); ctx.quadraticCurveTo(p.isoX, p.isoY - h * 0.5, hx, hy); ctx.stroke();
        const kind = i % 3;
        if (kind === 0) {
          ctx.fillStyle = '#f8fafc';
          for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.ellipse(hx + Math.cos(k * 1.05) * 3, hy + Math.sin(k * 1.05) * 2, 2, 1.3, k * 1.05, 0, Math.PI * 2); ctx.fill(); }
          ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(hx, hy, 1.7, 0, Math.PI * 2); ctx.fill();
        } else if (kind === 1) {
          ctx.fillStyle = '#818cf8';
          for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.ellipse(hx + 2 + k * 1.5, hy + k * 3, 1.8, 2.6, 0.3, 0, Math.PI * 2); ctx.fill(); }
        } else {
          ctx.fillStyle = '#f43f5e';
          ctx.beginPath(); ctx.arc(hx, hy, 3.4, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#1c1917'; ctx.beginPath(); ctx.arc(hx, hy, 1.1, 0, Math.PI * 2); ctx.fill();
        }
      }
      // reeds & cattails along both river banks
      for (let k = 0; k < 30; k++) {
        const y2 = -700 + k * 48 + (_gvRand(k + 40) - 0.5) * 20;
        if (Math.abs(y2) < 150) continue; // keep the bridge clear
        const side = k % 2 ? 1 : -1;
        const x = groveRiverX(y2) + side * (66 + _gvRand(k + 60) * 10);
        const bx = x, by = y2 * 0.5;
        const sway = Math.sin(t * 1.2 + k) * 2.5;
        for (let s = 0; s < 3; s++) {
          const h = 26 + _gvRand(k * 3 + s) * 16;
          const ox = (s - 1) * 4;
          ctx.strokeStyle = s === 1 ? '#4d7c3a' : '#3c6a30'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(bx + ox, by); ctx.quadraticCurveTo(bx + ox, by - h * 0.6, bx + ox + sway, by - h); ctx.stroke();
          if (s !== 1) {
            ctx.fillStyle = '#6b3f1f';
            ctx.beginPath(); ctx.ellipse(bx + ox + sway * 0.95, by - h + 7, 2.4, 6, 0, 0, Math.PI * 2); ctx.fill();
          }
        }
        // a long bent leaf
        ctx.strokeStyle = '#5a8f45'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx - side * 6, by - 18, bx - side * 14 + sway, by - 12); ctx.stroke();
      }
      ctx.restore();
    }

    // --------------------------------------------------------------------------
    // RIM: soften the outline with a grassy, flowery fringe
    // --------------------------------------------------------------------------
    function drawGroveRimFringe(ctx, rimPts) {
      const t = Date.now() * 0.001;
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 0; i < 160; i++) {
        const ang = (i / 160) * Math.PI * 2;
        const R = getArenaRadiusAtAngle(ang) + 2 + (_gvRand(i) - 0.5) * 10;
        const p = toIso(Math.cos(ang) * R, Math.sin(ang) * R, 4);
        const sway = Math.sin(t * 1.5 + i * 0.7) * 2;
        const h = 9 + _gvRand(i + 7) * 10;
        for (let b = -2; b <= 2; b++) {
          ctx.strokeStyle = (b + i) % 2 ? '#2f6a35' : '#4c8a42';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(p.isoX + b * 3, p.isoY); ctx.quadraticCurveTo(p.isoX + b * 3.5, p.isoY - h * 0.6, p.isoX + b * 5 + sway, p.isoY - h); ctx.stroke();
        }
        if (i % 9 === 0) {
          ctx.fillStyle = i % 2 ? '#fde68a' : '#f9a8d4';
          ctx.beginPath(); ctx.arc(p.isoX + sway, p.isoY - h - 2, 2.6, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();
    }

    // --------------------------------------------------------------------------
    // EDGE FOLIAGE (depth-sorted props just outside the walkable glade)
    // --------------------------------------------------------------------------
    let _gvEdge = null;
    function getGroveEdgeProps() {
      if (_gvEdge) return _gvEdge;
      _gvEdge = [];
      const kinds = ['FERN', 'BUSH', 'BOULDER', 'SAPLING', 'FERN', 'FLOWERBUSH'];
      for (let i = 0; i < 26; i++) {
        const ang = -Math.PI + (i / 26) * Math.PI * 2 + 0.05;
        if ((ang > -2.95 && ang < -2.0) || (ang > 0.22 && ang < 0.86)) continue; // rear world-tree & front waterfall
        const R = getArenaRadiusAtAngle(ang) + 16;
        _gvEdge.push({ x: Math.cos(ang) * R, y: Math.sin(ang) * R, kind: kinds[i % kinds.length], idx: i });
      }
      return _gvEdge;
    }

    function _gvFern(ctx, x, y, s, t, seed) {
      for (let f = 0; f < 7; f++) {
        const a = -Math.PI * 0.95 + f * (Math.PI * 0.9 / 6);
        const len = (34 + (f % 3) * 8) * s;
        const sway = Math.sin(t * 1.3 + seed + f) * 0.05;
        const ex = x + Math.cos(a + sway) * len, ey = y + Math.sin(a + sway) * len * 0.75 + 6 * s;
        const cx = x + Math.cos(a) * len * 0.5, cy = y + Math.sin(a) * len * 0.6 - 10 * s;
        ctx.strokeStyle = '#1d4d2c'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(cx, cy, ex, ey); ctx.stroke();
        ctx.strokeStyle = f % 2 ? '#3c8a48' : '#4fa055'; ctx.lineWidth = 1.6;
        for (let k = 1; k < 7; k++) {
          const u = k / 7;
          const px = (1 - u) * (1 - u) * x + 2 * (1 - u) * u * cx + u * u * ex;
          const py = (1 - u) * (1 - u) * y + 2 * (1 - u) * u * cy + u * u * ey;
          const l = (1 - u) * 9 * s;
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - l * 0.6, py - l); ctx.moveTo(px, py); ctx.lineTo(px + l * 0.6, py - l * 0.4); ctx.stroke();
        }
      }
    }

    function _gvLeafBall(ctx, x, y, r, dark, mid, light, seed) {
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = mid;
      ctx.beginPath(); ctx.arc(x + r * 0.15, y - r * 0.15, r * 0.78, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = light;
      ctx.beginPath(); ctx.arc(x + r * 0.3, y - r * 0.35, r * 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(10, 30, 15, 0.5)'; ctx.lineWidth = 1;
      for (let k = 0; k < 6; k++) {
        const a = _gvRand(seed + k) * 6.28, d = _gvRand(seed + k + 9) * r * 0.8;
        ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.22, 0.2, 2.2); ctx.stroke();
      }
    }

    // Draw a prop through the current time-of-day floor grade (so props match the moonlit ground).
    // drawLocal(ctx) draws with its anchor at the origin; w/h/below describe its box in world-iso pixels.
    // Graded with the floor's per-colour time-of-day grade (12k withFloorGrade): no offscreen relight needed
    function drawGradedProp(ctx, anchor, w, h, below, drawLocal) {
      ctx.save(); ctx.translate(anchor.isoX, anchor.isoY);
      withFloorGrade(() => drawLocal(ctx));
      ctx.restore();
    }

    function drawGroveEdgeProp(ctx, p) {
      drawGradedProp(ctx, toIso(p.x, p.y, 0), 130, 150, 24, (c) => _drawGroveEdgePropLocal(c, p), 'edge' + p.idx);
    }

    function _drawGroveEdgePropLocal(ctx, p) {
      const t = Date.now() * 0.001;
      const isFront = (p.x + p.y) > 420;
      ctx.save();
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.fillStyle = 'rgba(5, 15, 8, 0.35)';
      ctx.beginPath(); ctx.ellipse(4, 2, 34, 11, 0, 0, Math.PI * 2); ctx.fill();
      if (isFront) ctx.globalAlpha = 0.55;
      if (p.kind === 'FERN') {
        _gvFern(ctx, 0, 0, 1, t, p.idx);
      } else if (p.kind === 'BUSH' || p.kind === 'FLOWERBUSH') {
        _gvLeafBall(ctx, -14, -16, 18, '#183d24', '#25563a', '#3b7a4a', p.idx * 10);
        _gvLeafBall(ctx, 12, -18, 20, '#1b4428', '#2b5f3d', '#4a8a52', p.idx * 10 + 3);
        _gvLeafBall(ctx, 0, -30, 18, '#1d482b', '#2f6741', '#55985a', p.idx * 10 + 6);
        const col = p.kind === 'FLOWERBUSH' ? ['#f9a8d4', '#fde68a', '#f8fafc'] : ['#dc2626', '#b91c1c', '#ef4444'];
        for (let k = 0; k < 9; k++) {
          ctx.fillStyle = col[k % 3];
          ctx.beginPath(); ctx.arc(-24 + _gvRand(p.idx + k) * 46, -40 + _gvRand(p.idx + k + 30) * 32, p.kind === 'FLOWERBUSH' ? 2.8 : 2.2, 0, Math.PI * 2); ctx.fill();
        }
      } else if (p.kind === 'BOULDER') {
        ctx.fillStyle = '#3f4448';
        ctx.beginPath(); ctx.moveTo(-28, 0); ctx.bezierCurveTo(-30, -30, 18, -38, 28, -6); ctx.quadraticCurveTo(26, 4, 0, 4); ctx.quadraticCurveTo(-24, 4, -28, 0); ctx.fill();
        ctx.strokeStyle = '#141a14'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#5b6166';
        ctx.beginPath(); ctx.moveTo(-6, -28); ctx.bezierCurveTo(12, -32, 24, -18, 24, -8); ctx.quadraticCurveTo(10, -16, -6, -28); ctx.fill();
        ctx.fillStyle = '#3f7a45';
        ctx.beginPath(); ctx.ellipse(-8, -24, 18, 7, -0.2, 0, Math.PI * 2); ctx.fill();
        // little glowing toadstools
        for (const [x, s] of [[-24, 1], [20, 0.8], [26, 0.6]]) {
          ctx.fillStyle = '#e7dccb'; ctx.fillRect(x - 1.2 * s, -8 * s, 2.4 * s, 8 * s);
          ctx.fillStyle = '#2dd4bf'; ctx.beginPath(); ctx.ellipse(x, -8 * s, 5 * s, 3 * s, 0, Math.PI, 0); ctx.fill();
        }
      } else if (p.kind === 'SAPLING') {
        const sway = Math.sin(t * 1.1 + p.idx) * 2;
        ctx.strokeStyle = '#3b2518'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-3, -40, sway, -70); ctx.stroke();
        ctx.strokeStyle = '#6b4529'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(1.5, -2); ctx.quadraticCurveTo(-1, -40, sway + 1.5, -68); ctx.stroke();
        _gvLeafBall(ctx, sway - 14, -72, 20, '#163b22', '#22543a', '#3f8550', p.idx * 7);
        _gvLeafBall(ctx, sway + 14, -78, 22, '#183f25', '#275c3d', '#4a9156', p.idx * 7 + 2);
        _gvLeafBall(ctx, sway, -96, 20, '#1a4428', '#2c6442', '#55a05e', p.idx * 7 + 4);
        _gvFern(ctx, 0, 0, 0.55, t, p.idx);
      }
      ctx.restore();
    }

    // --------------------------------------------------------------------------
    // LANDMARKS (redrawn): runestone, hollow spirit-tree, mushroom colony, spring boulders
    // --------------------------------------------------------------------------
    function drawGroveObstacle(ctx, obs) {
      const anchor = toIso(obs.x, obs.y, 0);
      drawGradedProp(ctx, anchor, 220, 330, 40, (c) => _drawGroveObstacleLocal(c, obs), 'obs' + obs.kind);
      if (isNightNow()) {
        // let the magical parts keep glowing through the night grade
        const glowAt = { RUNESTONE: [8, -78, 40, '110, 255, 200'], HOLLOW_TREE: [-2, -66, 46, '250, 255, 190'], MUSHROOM_CLUSTER: [-10, -40, 70, '94, 234, 212'], SPRING_BOULDER: [18, 6, 40, '150, 230, 255'] }[obs.kind];
        if (glowAt) {
          const t = Date.now() * 0.001;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const g = ctx.createRadialGradient(anchor.isoX + glowAt[0], anchor.isoY + glowAt[1], 2, anchor.isoX + glowAt[0], anchor.isoY + glowAt[1], glowAt[2]);
          g.addColorStop(0, `rgba(${glowAt[3]}, ${0.35 + 0.12 * Math.sin(t * 2)})`);
          g.addColorStop(1, `rgba(${glowAt[3]}, 0)`);
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(anchor.isoX + glowAt[0], anchor.isoY + glowAt[1], glowAt[2], 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }
    }

    function _drawGroveObstacleLocal(ctx, obs) {
      const t = Date.now() * 0.001;
      const isFront = (obs.x + obs.y) > 420;
      const night = isNightNow();
      ctx.save();
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      // contact shadow + moss ring with a few tufts
      ctx.fillStyle = 'rgba(5, 12, 7, 0.4)';
      ctx.beginPath(); ctx.ellipse(8, 4, obs.radius + 26, (obs.radius + 26) * 0.38, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2a5233';
      ctx.beginPath(); ctx.ellipse(0, 0, obs.radius + 8, (obs.radius + 8) * 0.4, 0, 0, Math.PI * 2); ctx.fill();
      for (let k = 0; k < 10; k++) {
        const a = k / 10 * Math.PI * 2;
        const x = Math.cos(a) * (obs.radius + 6), y = Math.sin(a) * (obs.radius + 6) * 0.4;
        ctx.strokeStyle = k % 2 ? '#3f8240' : '#2f6a35'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(x - 3, y); ctx.lineTo(x - 5, y - 9); ctx.moveTo(x, y); ctx.lineTo(x + 1, y - 12); ctx.moveTo(x + 3, y); ctx.lineTo(x + 6, y - 8); ctx.stroke();
      }
      const ink = '#0d140f';

      if (obs.kind === 'RUNESTONE') {
        // tall standing stone with a lit face and a shadowed face
        ctx.fillStyle = '#3f4652';
        ctx.beginPath();
        ctx.moveTo(-22, 0); ctx.lineTo(-26, -58); ctx.lineTo(-18, -116); ctx.lineTo(2, -134); ctx.lineTo(20, -112); ctx.lineTo(24, -52); ctx.lineTo(20, 0);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#69737f';
        ctx.beginPath();
        ctx.moveTo(2, -134); ctx.lineTo(20, -112); ctx.lineTo(24, -52); ctx.lineTo(20, 0); ctx.lineTo(0, 0); ctx.lineTo(-3, -60); ctx.lineTo(-4, -118);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-22, 0); ctx.lineTo(-26, -58); ctx.lineTo(-18, -116); ctx.lineTo(2, -134); ctx.lineTo(20, -112); ctx.lineTo(24, -52); ctx.lineTo(20, 0);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(13, 20, 15, 0.5)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(-3, -60); ctx.lineTo(-4, -118); ctx.moveTo(8, -30); ctx.lineTo(14, -44); ctx.lineTo(11, -56); ctx.moveTo(-16, -84); ctx.lineTo(-10, -96); ctx.stroke();
        // lichen
        for (const [x, y, c] of [[14, -20, '#b5c45a'], [18, -70, '#d4a43a'], [-14, -40, '#9cb050'], [6, -96, '#b5c45a'], [-20, -70, '#c48a2c']]) {
          ctx.fillStyle = c; ctx.globalAlpha = 0.75 * (isFront ? 0.6 : 1);
          ctx.beginPath(); ctx.ellipse(x, y, 4, 2.5, 0.4, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(x + 3, y + 2, 2, 1.5, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
        // carved glowing spiral runes
        const pulse = 0.55 + 0.45 * Math.sin(t * 2);
        const glowA = night ? 1 : 0.75;
        ctx.save();
        ctx.shadowColor = '#34d399'; ctx.shadowBlur = night ? 14 : 8;
        ctx.strokeStyle = `rgba(110, 255, 200, ${pulse * glowA})`; ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let a = 0; a < Math.PI * 4; a += 0.25) { const r = 1 + a * 1.6; const x = 8 + Math.cos(a) * r, y = -78 + Math.sin(a) * r; if (a === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
        ctx.stroke();
        ctx.beginPath(); ctx.moveTo(4, -48); ctx.lineTo(12, -48); ctx.moveTo(8, -54); ctx.lineTo(8, -40); ctx.moveTo(3, -30); ctx.lineTo(13, -22); ctx.stroke();
        ctx.restore();
        // moss cap draped over the shoulder, with hanging strands
        ctx.fillStyle = '#3d7a45';
        ctx.beginPath(); ctx.moveTo(-20, -112); ctx.quadraticCurveTo(-6, -142, 18, -114); ctx.quadraticCurveTo(10, -104, 0, -110); ctx.quadraticCurveTo(-10, -102, -20, -112); ctx.fill();
        ctx.strokeStyle = '#1e4a28'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.strokeStyle = '#4f9655'; ctx.lineWidth = 1.6;
        for (const [x, l] of [[-14, 16], [-6, 24], [8, 14], [14, 10]]) { ctx.beginPath(); ctx.moveTo(x, -108); ctx.quadraticCurveTo(x + 2, -108 + l * 0.5, x - 1 + Math.sin(t + x) * 1.5, -108 + l); ctx.stroke(); }
        // stones & ferns at the foot
        for (const [x, r] of [[-30, 7], [26, 6], [-14, 4]]) { ctx.fillStyle = '#5b6166'; ctx.beginPath(); ctx.ellipse(x, 2, r * 1.3, r * 0.8, 0, 0, Math.PI * 2); ctx.fill(); }
        _gvFern(ctx, -24, 2, 0.6, t, 3);
        _gvFern(ctx, 26, 4, 0.5, t, 7);

      } else if (obs.kind === 'HOLLOW_TREE') {
        // flared roots
        const bark = '#4a2e1c', barkDark = '#2e1b10', barkLight = '#7a5232';
        for (const [ex, ey, w] of [[-58, 10, 12], [-30, 22, 10], [44, 16, 12], [62, -2, 9], [8, 26, 9]]) {
          ctx.fillStyle = bark;
          ctx.beginPath(); ctx.moveTo(ex * 0.25 - w, -6); ctx.quadraticCurveTo(ex * 0.6, ey * 0.2 - 8, ex, ey); ctx.quadraticCurveTo(ex * 0.6, ey * 0.2 + 2, ex * 0.25 + w, -2); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.6; ctx.stroke();
        }
        // trunk
        const tg = ctx.createLinearGradient(-32, 0, 32, 0);
        tg.addColorStop(0, barkDark); tg.addColorStop(0.55, bark); tg.addColorStop(1, barkLight);
        ctx.fillStyle = tg;
        ctx.beginPath();
        ctx.moveTo(-34, 0); ctx.quadraticCurveTo(-24, -40, -24, -90); ctx.quadraticCurveTo(-26, -140, -18, -168);
        ctx.lineTo(20, -168); ctx.quadraticCurveTo(26, -130, 24, -90); ctx.quadraticCurveTo(24, -40, 36, 0);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = 2.4; ctx.stroke();
        // bark ridges
        ctx.strokeStyle = 'rgba(20, 10, 4, 0.55)'; ctx.lineWidth = 1.6;
        for (const x of [-16, -6, 6, 15]) {
          ctx.beginPath(); ctx.moveTo(x * 1.3, -2);
          for (let s = 1; s <= 8; s++) ctx.lineTo(x + Math.sin(s * 1.4 + x) * 2.5, -s * 20);
          ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(255, 200, 140, 0.35)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(30, -4); ctx.quadraticCurveTo(21, -60, 22, -150); ctx.stroke();
        // glowing hollow with a wisp
        const hp = 0.6 + 0.4 * Math.sin(t * 2.5);
        const hg = ctx.createRadialGradient(-2, -66, 2, -2, -66, 30);
        hg.addColorStop(0, `rgba(250, 255, 190, ${0.9 * hp})`); hg.addColorStop(0.5, `rgba(120, 230, 150, ${0.5 * hp})`); hg.addColorStop(1, 'rgba(40, 120, 80, 0)');
        ctx.fillStyle = '#120a05';
        ctx.beginPath(); ctx.ellipse(-2, -64, 11, 19, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = hg;
        ctx.beginPath(); ctx.arc(-2, -66, 30, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(-2, -64, 11, 19, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(-2 + Math.sin(t * 1.7) * 3, -66 + Math.cos(t * 2.1) * 4, 2.6, 0, Math.PI * 2); ctx.fill();
        // branches
        ctx.strokeStyle = bark; ctx.lineWidth = 9;
        ctx.beginPath(); ctx.moveTo(-14, -150); ctx.quadraticCurveTo(-40, -170, -62, -188); ctx.moveTo(12, -156); ctx.quadraticCurveTo(38, -176, 60, -192); ctx.stroke();
        // canopy (fades when in front of the action)
        if (isFront) ctx.globalAlpha = 0.5;
        const sway = Math.sin(t * 0.9) * 2;
        [[-58, -200, 34], [56, -206, 36], [-26, -228, 40], [24, -236, 42], [0, -200, 38], [-4, -262, 34]].forEach(([x, y, r], k) => {
          _gvLeafBall(ctx, x + sway, y, r, '#163a22', '#215237', '#3b7d4c', 300 + k * 11);
        });
        // hanging vines with glowing cocoons
        ctx.strokeStyle = '#2f6b3a'; ctx.lineWidth = 1.6;
        for (const [x, l] of [[-50, 46], [-20, 34], [36, 52], [58, 30]]) {
          const vs = Math.sin(t * 1.2 + x) * 3;
          ctx.beginPath(); ctx.moveTo(x, -190); ctx.quadraticCurveTo(x + vs, -190 + l * 0.5, x + vs * 1.4, -190 + l); ctx.stroke();
          ctx.fillStyle = `rgba(250, 240, 150, ${0.6 + 0.4 * Math.sin(t * 2 + x)})`;
          ctx.beginPath(); ctx.ellipse(x + vs * 1.4, -186 + l, 3, 4.5, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;

      } else if (obs.kind === 'MUSHROOM_CLUSTER') {
        // mossy fallen log
        ctx.fillStyle = '#4a2e1c';
        ctx.beginPath(); ctx.moveTo(-46, -4); ctx.lineTo(30, -16); ctx.quadraticCurveTo(40, -6, 32, 6); ctx.lineTo(-44, 14); ctx.quadraticCurveTo(-52, 6, -46, -4); ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#a7774c';
        ctx.beginPath(); ctx.ellipse(32, -5, 6, 11, 0.2, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#6b4529'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(32, -5, 3, 6, 0.2, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#3d7a45';
        ctx.beginPath(); ctx.ellipse(-12, -8, 26, 6, -0.15, 0, Math.PI * 2); ctx.fill();
        // three big glowing mushrooms + small ones
        const pulse = 0.6 + 0.4 * Math.sin(t * 1.8);
        [[-20, -6, 1.15], [8, -12, 0.9], [-36, 2, 0.7], [24, -4, 0.5], [-4, 6, 0.45]].forEach(([x, y, s], k) => {
          const h = 46 * s, capR = 20 * s;
          // glow halo
          const g = ctx.createRadialGradient(x, y - h, 2, x, y - h, capR * 2.6);
          g.addColorStop(0, `rgba(94, 234, 212, ${(night ? 0.5 : 0.28) * pulse})`); g.addColorStop(1, 'rgba(45, 212, 191, 0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - h, capR * 2.6, 0, Math.PI * 2); ctx.fill();
          // stalk
          ctx.fillStyle = '#e9e0cf';
          ctx.beginPath(); ctx.moveTo(x - 4.5 * s, y); ctx.quadraticCurveTo(x - 3 * s, y - h * 0.5, x - 3.5 * s, y - h); ctx.lineTo(x + 3.5 * s, y - h); ctx.quadraticCurveTo(x + 4 * s, y - h * 0.5, x + 5.5 * s, y); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.4; ctx.stroke();
          ctx.fillStyle = 'rgba(120, 100, 80, 0.35)'; ctx.fillRect(x - 3.5 * s, y - h * 0.9, 2.5 * s, h * 0.8);
          ctx.fillStyle = '#f5efe2';
          ctx.beginPath(); ctx.ellipse(x, y - h * 0.62, 6 * s, 2 * s, 0, 0, Math.PI * 2); ctx.fill();
          // cap
          const cg = ctx.createLinearGradient(x, y - h - capR, x, y - h);
          cg.addColorStop(0, '#7af5e0'); cg.addColorStop(0.6, '#14b8a6'); cg.addColorStop(1, '#0f766e');
          ctx.fillStyle = cg;
          ctx.beginPath(); ctx.moveTo(x - capR, y - h + 2); ctx.bezierCurveTo(x - capR, y - h - capR * 1.1, x + capR, y - h - capR * 1.1, x + capR, y - h + 2); ctx.quadraticCurveTo(x, y - h + 6 * s, x - capR, y - h + 2); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.6; ctx.stroke();
          ctx.strokeStyle = 'rgba(15, 80, 70, 0.8)'; ctx.lineWidth = 1;
          ctx.beginPath(); for (let gx = -0.8; gx <= 0.8; gx += 0.2) { ctx.moveTo(x + capR * gx, y - h + 3); ctx.lineTo(x + capR * gx * 0.4, y - h + 1); } ctx.stroke();
          ctx.fillStyle = '#f0fdfa';
          for (const [dx, dy, r] of [[-0.45, -0.55, 0.16], [0.15, -0.8, 0.12], [0.5, -0.4, 0.13], [-0.1, -0.35, 0.09]]) { ctx.beginPath(); ctx.arc(x + capR * dx, y - h + capR * dy, capR * r, 0, Math.PI * 2); ctx.fill(); }
        });
        // drifting glowing spores
        for (let k = 0; k < 8; k++) {
          const ph = (t * 0.25 + k / 8) % 1;
          ctx.fillStyle = `rgba(167, 243, 208, ${0.8 * (1 - ph)})`;
          ctx.beginPath(); ctx.arc(-20 + Math.sin(k * 2.3 + t) * 22, -60 - ph * 70, 1.8, 0, Math.PI * 2); ctx.fill();
        }

      } else if (obs.kind === 'SPRING_BOULDER') {
        // spring pool
        ctx.fillStyle = '#2f8fa3';
        ctx.beginPath(); ctx.ellipse(18, 10, 36, 13, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#5b6166'; ctx.lineWidth = 3; ctx.stroke();
        ctx.fillStyle = 'rgba(190, 245, 255, 0.4)';
        ctx.beginPath(); ctx.ellipse(10, 6, 16, 3, 0, 0, Math.PI * 2); ctx.fill();
        const rp = (t * 0.6) % 1;
        ctx.strokeStyle = `rgba(230, 255, 255, ${0.6 * (1 - rp)})`; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(22, 10, 6 + rp * 20, (6 + rp * 20) * 0.35, 0, 0, Math.PI * 2); ctx.stroke();
        // stacked boulders
        const rock = (x, y, rx, ry, k) => {
          ctx.fillStyle = '#464c52';
          ctx.beginPath(); ctx.moveTo(x - rx, y); ctx.bezierCurveTo(x - rx, y - ry * 1.4, x + rx * 0.7, y - ry * 1.5, x + rx, y - ry * 0.2); ctx.quadraticCurveTo(x + rx * 0.8, y + ry * 0.3, x, y + ry * 0.3); ctx.quadraticCurveTo(x - rx * 0.9, y + ry * 0.3, x - rx, y); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.stroke();
          ctx.fillStyle = '#6c737a';
          ctx.beginPath(); ctx.moveTo(x, y - ry * 1.2); ctx.bezierCurveTo(x + rx * 0.6, y - ry * 1.3, x + rx * 0.95, y - ry * 0.7, x + rx * 0.9, y - ry * 0.25); ctx.quadraticCurveTo(x + rx * 0.4, y - ry * 0.55, x, y - ry * 1.2); ctx.fill();
          ctx.fillStyle = '#3f7a45';
          ctx.beginPath(); ctx.ellipse(x - rx * 0.25, y - ry * 1.05, rx * 0.55, ry * 0.25, -0.2, 0, Math.PI * 2); ctx.fill();
        };
        rock(-14, 0, 34, 28, 0);
        rock(-8, -36, 24, 20, 1);
        rock(-12, -64, 15, 13, 2);
        // trickling water down the stones into the pool
        ctx.strokeStyle = 'rgba(190, 245, 255, 0.85)'; ctx.lineWidth = 3;
        ctx.setLineDash([6, 5]); ctx.lineDashOffset = -t * 40;
        ctx.beginPath(); ctx.moveTo(-4, -78); ctx.quadraticCurveTo(10, -60, 12, -40); ctx.quadraticCurveTo(14, -20, 22, 4); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(240, 255, 255, 0.8)';
        for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(20 + k * 3, 4 + Math.sin(t * 6 + k) * 1.5, 2, 0, Math.PI * 2); ctx.fill(); }
        // lotus on the pool + ferns
        ctx.fillStyle = '#1f7a4a'; ctx.beginPath(); ctx.ellipse(36, 12, 9, 4, 0, 0.3, Math.PI * 2 - 0.2); ctx.fill();
        ctx.fillStyle = '#f9a8d4'; ctx.beginPath(); ctx.arc(36, 9, 3.6, 0, Math.PI * 2); ctx.fill();
        _gvFern(ctx, -44, 4, 0.6, t, 11);
      }
      ctx.restore();
    }
