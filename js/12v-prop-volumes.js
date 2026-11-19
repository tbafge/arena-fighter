    // ============================================================================
    // 12V. VOLUMETRIC PROPS: Shrine pillars, stone lanterns, corner braziers + Grove landmarks & foliage
    // Same "2.5D" approach as the City crates and the torii gate: man-made pieces are real iso volumes
    // (boxes, cylinders, pyramids) whose visible faces are filled with fixed per-face shading; organic pieces
    // are layered paintings lit from the upper left. These definitions replace the older flat versions
    // (later function declarations win), gameplay data is untouched.
    // ============================================================================

    // light comes from the upper left: +y faces (screen left) are lit, +x faces (screen right) are in shade
    const _V = {
      ink: '#0b0710',
      // offsets of a world point relative to an anchor, in iso pixels (no anchor needed when drawing locally)
      L: (dx, dy, z) => ({ x: (dx - dy) * COS30, y: (dx + dy) * SIN30 - z * Z_SCALE })
    };
    function _vRand(seed) { const x = Math.sin(seed * 51.73 + 7.13) * 43758.5453; return x - Math.floor(x); }
    function _vShade(hex, amt) { return shadeHexColor(hex, amt); }

    // iso box around world (wx, wy): half sizes hw (x) / hd (y), from z0 up h
    function _vBox(ctx, wx, wy, hw, hd, z0, h, base, ink = _V.ink, lw = 1.4) {
      const P = (x, y, z) => toIso(wx + x, wy + y, z);
      const poly = (pts) => { ctx.beginPath(); pts.forEach((p, i) => { const q = P(p[0], p[1], p[2]); if (i) ctx.lineTo(q.isoX, q.isoY); else ctx.moveTo(q.isoX, q.isoY); }); ctx.closePath(); };
      const z1 = z0 + h;
      ctx.strokeStyle = ink; ctx.lineWidth = lw; ctx.lineJoin = 'round';
      poly([[-hw, hd, z0], [hw, hd, z0], [hw, hd, z1], [-hw, hd, z1]]); ctx.fillStyle = _vShade(base, -0.08); ctx.fill(); ctx.stroke();   // +y (left, lit side)
      poly([[hw, -hd, z0], [hw, hd, z0], [hw, hd, z1], [hw, -hd, z1]]); ctx.fillStyle = _vShade(base, -0.32); ctx.fill(); ctx.stroke();  // +x (right, shade)
      poly([[-hw, -hd, z1], [hw, -hd, z1], [hw, hd, z1], [-hw, hd, z1]]); ctx.fillStyle = _vShade(base, 0.18); ctx.fill(); ctx.stroke(); // top
    }

    // vertical cylinder at world (wx, wy) radius r from z0 to z1 (optionally tapering to rTop); round shading
    function _vCyl(ctx, wx, wy, r, z0, z1, base, opts = {}) {
      const rTop = opts.rTop || r, ink = opts.ink || _V.ink;
      const b = toIso(wx, wy, z0), t = toIso(wx, wy, z1);
      const rxB = r * 1.2247, ryB = r * 0.7071, rxT = rTop * 1.2247, ryT = rTop * 0.7071;
      const g = ctx.createLinearGradient(b.isoX - rxB, 0, b.isoX + rxB, 0);
      g.addColorStop(0, _vShade(base, -0.18)); g.addColorStop(0.28, _vShade(base, 0.22)); g.addColorStop(0.5, base);
      g.addColorStop(0.82, _vShade(base, -0.34)); g.addColorStop(1, _vShade(base, -0.45));
      ctx.fillStyle = g; ctx.strokeStyle = ink; ctx.lineWidth = opts.lw || 1.6;
      ctx.beginPath();
      ctx.moveTo(t.isoX - rxT, t.isoY);
      ctx.lineTo(b.isoX - rxB, b.isoY);
      ctx.ellipse(b.isoX, b.isoY, rxB, ryB, 0, Math.PI, 0, true);
      ctx.lineTo(t.isoX + rxT, t.isoY);
      ctx.ellipse(t.isoX, t.isoY, rxT, ryT, 0, 0, Math.PI, false);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      if (opts.cap !== false) {
        ctx.fillStyle = opts.capColor || _vShade(base, 0.12);
        ctx.beginPath(); ctx.ellipse(t.isoX, t.isoY, rxT, ryT, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      return { b, t, rxB, ryB, rxT, ryT };
    }

    // soft ground shadow (iso ellipse)
    function _vShadow(ctx, wx, wy, r, a = 0.45, off = 8) {
      const b = toIso(wx, wy, 0);
      ctx.save(); ctx.translate(b.isoX + off, b.isoY + off * 0.5); ctx.scale(1, 0.55);
      const g = ctx.createRadialGradient(0, 0, r * 0.15, 0, 0, r);
      g.addColorStop(0, `rgba(5, 2, 10, ${a})`); g.addColorStop(1, 'rgba(5, 2, 10, 0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // ---------------------------------------------------------------------------
    // SHRINE: vermilion torii pillar (obstacle)
    // ---------------------------------------------------------------------------
    function drawToriiPillar(ctx, pil) {
      const night = isNightNow();
      const t = Date.now() * 0.001;
      const X = pil.x, Y = pil.y;
      _vShadow(ctx, X, Y, 72, 0.55);
      // rune seal ring on the floor
      const b0 = toIso(X, Y, 0);
      ctx.save(); ctx.translate(b0.isoX, b0.isoY); ctx.scale(1, 0.58);
      ctx.strokeStyle = night ? 'rgba(56, 189, 248, 0.5)' : 'rgba(56, 189, 248, 0.32)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, 0, 60, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([6, 7]); ctx.lineDashOffset = -t * 8;
      ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      ctx.restore();
      // two-tier stone plinth
      _vBox(ctx, X, Y, 30, 30, 0, 9, '#4b5568');
      _vBox(ctx, X, Y, 22, 22, 9, 8, '#5b6478');
      // black lacquer foot (kamaki) + vermilion shaft
      _vCyl(ctx, X, Y, 17, 17, 40, '#1b1822', { cap: false });
      const shaft = _vCyl(ctx, X, Y, 15.5, 40, 200, '#c8281f', { rTop: 14.5, cap: false });
      // vertical wood grain + gloss streak on the lit side
      ctx.save();
      ctx.strokeStyle = 'rgba(70, 8, 8, 0.32)'; ctx.lineWidth = 1;
      for (const k of [-0.55, -0.15, 0.25, 0.6]) {
        ctx.beginPath(); ctx.moveTo(shaft.b.isoX + shaft.rxB * k, shaft.b.isoY - 4); ctx.lineTo(shaft.t.isoX + shaft.rxT * k, shaft.t.isoY + 6); ctx.stroke();
      }
      const hl = ctx.createLinearGradient(0, shaft.b.isoY, 0, shaft.t.isoY);
      hl.addColorStop(0, 'rgba(255, 220, 200, 0)'); hl.addColorStop(0.55, 'rgba(255, 235, 215, 0.42)'); hl.addColorStop(1, 'rgba(255, 220, 200, 0.08)');
      ctx.fillStyle = hl; ctx.fillRect(shaft.b.isoX - shaft.rxB * 0.45, shaft.t.isoY + 10, 3.2, shaft.b.isoY - shaft.t.isoY - 18);
      ctx.restore();
      // gold collars (thin cylinders)
      _vCyl(ctx, X, Y, 17.5, 38, 44, '#e3b341', { cap: false, lw: 1.2 });
      _vCyl(ctx, X, Y, 16.5, 190, 197, '#e3b341', { cap: false, lw: 1.2 });
      // shimenawa rope wrapped around the front half + shide papers
      const rp = toIso(X, Y, 128), rrx = 16.5 * 1.2247, rry = 16.5 * 0.7071;
      ctx.save();
      ctx.strokeStyle = _V.ink; ctx.lineWidth = 8; ctx.beginPath(); ctx.ellipse(rp.isoX, rp.isoY, rrx, rry, 0, 0, Math.PI); ctx.stroke();
      ctx.strokeStyle = night ? '#bfa25e' : '#e8cf8f'; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(rp.isoX, rp.isoY, rrx, rry, 0, 0, Math.PI); ctx.stroke();
      ctx.strokeStyle = 'rgba(120, 85, 20, 0.7)'; ctx.lineWidth = 1;
      for (let a = 0.15; a < Math.PI; a += 0.32) { const x = rp.isoX + Math.cos(a) * rrx, y = rp.isoY + Math.sin(a) * rry; ctx.beginPath(); ctx.moveTo(x - 2.5, y - 2.5); ctx.lineTo(x + 2.5, y + 2.5); ctx.stroke(); }
      for (const a of [0.55, Math.PI / 2, 2.6]) {
        const x = rp.isoX + Math.cos(a) * rrx, y = rp.isoY + Math.sin(a) * rry + 3;
        ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = _V.ink; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.moveTo(x - 3, y); ctx.lineTo(x + 3, y); ctx.lineTo(x + 3, y + 7); ctx.lineTo(x - 1, y + 7); ctx.lineTo(x - 1, y + 13); ctx.lineTo(x + 3, y + 13); ctx.lineTo(x + 3, y + 20); ctx.lineTo(x - 3, y + 20); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
      // capital: square bracket block + black cap slab
      _vBox(ctx, X, Y, 22, 22, 198, 9, '#9b1c1c');
      _vBox(ctx, X, Y, 26, 26, 207, 7, '#1d1a26');
      // twin hanging lanterns from the cap corners (+y and +x corners face the camera)
      const sw = Math.sin(t * 4 + pil.y) * 2.2;
      for (const [cx, cy] of [[-22, 22], [22, -22]]) {
        const top = toIso(X + cx, Y + cy, 206);
        const lx = top.isoX + sw, ly = top.isoY + 16;
        ctx.strokeStyle = '#e3b341'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(top.isoX, top.isoY); ctx.lineTo(lx, ly); ctx.stroke();
        if (night) { const g = ctx.createRadialGradient(lx, ly + 7, 1, lx, ly + 7, 22); g.addColorStop(0, 'rgba(255, 120, 90, 0.5)'); g.addColorStop(1, 'rgba(255, 120, 90, 0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, ly + 7, 22, 0, Math.PI * 2); ctx.fill(); }
        const lg = ctx.createLinearGradient(lx - 6, 0, lx + 6, 0);
        lg.addColorStop(0, '#9f1239'); lg.addColorStop(0.4, '#fb7185'); lg.addColorStop(1, '#881337');
        ctx.fillStyle = lg; ctx.strokeStyle = _V.ink; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.ellipse(lx, ly + 7, 5.6, 7.4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#1b1822'; ctx.fillRect(lx - 3.5, ly - 1.5, 7, 2.4); ctx.fillRect(lx - 3.5, ly + 13.2, 7, 2.4);
      }
      // floating spirit flame above the cap
      const top = toIso(X, Y, 214);
      const fy = top.isoY - 20 + Math.sin(t * 5 + pil.x) * 5;
      const fg = ctx.createRadialGradient(top.isoX, fy, 2, top.isoX, fy, 26);
      fg.addColorStop(0, '#ffffff'); fg.addColorStop(0.4, '#38bdf8'); fg.addColorStop(0.75, '#0284c7'); fg.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(top.isoX, fy, 26, 0, Math.PI * 2); ctx.fill();
    }

    // ---------------------------------------------------------------------------
    // SHRINE: stone lantern (tōrō)
    // ---------------------------------------------------------------------------
    function drawStoneLantern(ctx, obs) {
      const night = isNightNow();
      const t = Date.now() * 0.001;
      const X = obs.x, Y = obs.y;
      const isFront = (X + Y) > 450;
      ctx.save();
      if (isFront) ctx.globalAlpha = 0.78;
      _vShadow(ctx, X, Y, 54, 0.5);
      const stone = '#8a8296';
      _vBox(ctx, X, Y, 22, 22, 0, 9, stone);                 // base plinth (kiso)
      _vBox(ctx, X, Y, 15, 15, 9, 7, _vShade(stone, 0.04));  // step
      _vCyl(ctx, X, Y, 7.5, 16, 58, stone, { cap: false });   // round shaft (sao)
      _vCyl(ctx, X, Y, 8.6, 34, 38, _vShade(stone, 0.06), { cap: false, lw: 1.1 }); // carved ring
      _vBox(ctx, X, Y, 17, 17, 58, 7, stone);                 // platform (chūdai)
      // firebox (hibukuro) with windows on both visible faces
      const fz0 = 65, fz1 = 92, hw = 12;
      _vBox(ctx, X, Y, hw, hw, fz0, fz1 - fz0, _vShade(stone, 0.02));
      const flick = 0.82 + Math.sin(t * 9 + X) * 0.1 + Math.sin(t * 13) * 0.05;
      const lit = night ? 1 : 0.5;
      for (const face of ['Y', 'X']) {
        const q = (u, z) => face === 'Y' ? toIso(X + u, Y + hw + 0.5, z) : toIso(X + hw + 0.5, Y + u, z);
        const p = [q(-6, fz0 + 6), q(6, fz0 + 6), q(6, fz1 - 6), q(-6, fz1 - 6)];
        ctx.fillStyle = `rgba(255, ${face === 'Y' ? 196 : 170}, 96, ${0.95 * lit * flick})`;
        ctx.strokeStyle = _V.ink; ctx.lineWidth = 1.2;
        ctx.beginPath(); p.forEach((v, i) => i ? ctx.lineTo(v.isoX, v.isoY) : ctx.moveTo(v.isoX, v.isoY)); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      if (night) {
        const c = toIso(X, Y, (fz0 + fz1) / 2);
        const g = ctx.createRadialGradient(c.isoX, c.isoY, 2, c.isoX, c.isoY, 54);
        g.addColorStop(0, `rgba(255, 196, 110, ${0.42 * flick})`); g.addColorStop(1, 'rgba(255, 150, 60, 0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c.isoX, c.isoY, 54, 0, Math.PI * 2); ctx.fill();
      }
      // hipped roof (kasa): four sloped faces from a wide eave up to a small top, with upturned corner tips
      const ez = 92, rz = 108, ew = 26, tw = 6;
      const R = (x, y, z) => toIso(X + x, Y + y, z);
      const face = (pts, col) => { ctx.beginPath(); pts.forEach((p, i) => { const q = R(p[0], p[1], p[2]); if (i) ctx.lineTo(q.isoX, q.isoY); else ctx.moveTo(q.isoX, q.isoY); }); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = _V.ink; ctx.lineWidth = 1.4; ctx.stroke(); };
      face([[-ew, -ew, ez], [ew, -ew, ez], [tw, -tw, rz], [-tw, -tw, rz]], _vShade(stone, 0.05));   // back (-y)
      face([[-ew, -ew, ez], [-ew, ew, ez], [-tw, tw, rz], [-tw, -tw, rz]], _vShade(stone, 0.12));   // back (-x)
      face([[-ew, ew, ez], [ew, ew, ez], [tw, tw, rz], [-tw, tw, rz]], _vShade(stone, 0.2));        // front-left (+y, lit)
      face([[ew, -ew, ez], [ew, ew, ez], [tw, tw, rz], [tw, -tw, rz]], _vShade(stone, -0.22));      // front-right (+x)
      // eave thickness along the two front edges
      face([[-ew, ew, ez], [ew, ew, ez], [ew, ew, ez - 3], [-ew, ew, ez - 3]], _vShade(stone, -0.12));
      face([[ew, -ew, ez], [ew, ew, ez], [ew, ew, ez - 3], [ew, -ew, ez - 3]], _vShade(stone, -0.36));
      for (const [x, y] of [[-ew, ew], [ew, ew], [ew, -ew]]) {         // warabi-te curls
        const q = R(x, y, ez + 1);
        ctx.fillStyle = _vShade(stone, 0.1); ctx.strokeStyle = _V.ink; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(q.isoX - 3, q.isoY); ctx.quadraticCurveTo(q.isoX, q.isoY - 8, q.isoX + (x > 0 ? 3 : -3) + (y > 0 ? -1 : 2), q.isoY - 9); ctx.lineTo(q.isoX + 3, q.isoY); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      // finial (hōju): a shaded sphere with a point
      const fq = R(0, 0, rz + 7);
      const sg = ctx.createRadialGradient(fq.isoX - 2, fq.isoY - 2, 1, fq.isoX, fq.isoY, 7);
      sg.addColorStop(0, _vShade(stone, 0.35)); sg.addColorStop(1, _vShade(stone, -0.3));
      ctx.fillStyle = sg; ctx.strokeStyle = _V.ink; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(fq.isoX - 6, fq.isoY + 1); ctx.quadraticCurveTo(fq.isoX - 6, fq.isoY - 8, fq.isoX, fq.isoY - 13); ctx.quadraticCurveTo(fq.isoX + 6, fq.isoY - 8, fq.isoX + 6, fq.isoY + 1); ctx.quadraticCurveTo(fq.isoX, fq.isoY + 5, fq.isoX - 6, fq.isoY + 1); ctx.fill(); ctx.stroke();
      // moss on the tops
      ctx.fillStyle = 'rgba(86, 150, 92, 0.85)';
      for (const [x, y, z, r] of [[-14, 14, 9, 5], [10, 16, 9, 4], [-18, 16, ez + 2, 4], [6, 20, ez + 3, 3], [-6, 10, 65, 3]]) {
        const q = R(x, y, z); ctx.beginPath(); ctx.ellipse(q.isoX, q.isoY, r * 1.5, r * 0.75, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // ---------------------------------------------------------------------------
    // SHRINE (and the Grove uses the same placement): corner brazier
    // ---------------------------------------------------------------------------
    function drawCornerBrazier(ctx, bData) {
      const isForest = currentArena === 'FOREST';
      const X = bData.x, Y = bData.y;
      const isFront = (X + Y) > 450;
      const t = Date.now() * 0.008 + bData.idx;
      ctx.save();
      if (isFront) ctx.globalAlpha = 0.75;
      // warm light pool
      const b = toIso(X, Y, 0);
      ctx.save(); ctx.translate(b.isoX, b.isoY); ctx.scale(1, 0.5);
      const pg = ctx.createRadialGradient(0, 0, 4, 0, 0, 72);
      pg.addColorStop(0, isForest ? 'rgba(52, 211, 153, 0.3)' : 'rgba(245, 197, 66, 0.3)');
      pg.addColorStop(0.55, isForest ? 'rgba(163, 230, 53, 0.12)' : 'rgba(225, 29, 72, 0.12)');
      pg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(0, 0, 72, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      const stone = isForest ? '#4a3324' : '#4b5568', trim = isForest ? '#34d399' : '#e3b341';
      _vBox(ctx, X, Y, 15, 15, 0, 8, stone);
      _vBox(ctx, X, Y, 10, 10, 8, 40, _vShade(stone, 0.06));
      _vBox(ctx, X, Y, 12.5, 12.5, 48, 4, trim, _V.ink, 1.1);
      // flared bronze / jade bowl (truncated cone) with glowing coals
      const bowlCol = isForest ? '#0f5f48' : '#3b3150';
      const bw = _vCyl(ctx, X, Y, 9, 52, 64, bowlCol, { rTop: 17, cap: false });
      ctx.fillStyle = '#120a0a'; ctx.strokeStyle = _V.ink; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.ellipse(bw.t.isoX, bw.t.isoY, bw.rxT, bw.ryT, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      const cg = ctx.createRadialGradient(bw.t.isoX, bw.t.isoY, 1, bw.t.isoX, bw.t.isoY, bw.rxT);
      cg.addColorStop(0, isForest ? 'rgba(217, 249, 157, 0.95)' : 'rgba(255, 220, 120, 0.95)'); cg.addColorStop(1, isForest ? 'rgba(16, 185, 129, 0.2)' : 'rgba(225, 29, 72, 0.25)');
      ctx.fillStyle = cg; ctx.beginPath(); ctx.ellipse(bw.t.isoX, bw.t.isoY, bw.rxT * 0.8, bw.ryT * 0.75, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = trim; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(bw.t.isoX, bw.t.isoY, bw.rxT, bw.ryT, 0, 0, Math.PI); ctx.stroke();
      // flame
      const fx = bw.t.isoX, fy = bw.t.isoY;
      const flick = Math.sin(t) * 4;
      const fg = ctx.createRadialGradient(fx, fy - 18, 2, fx, fy - 20, 30);
      fg.addColorStop(0, '#ffffff'); fg.addColorStop(0.35, isForest ? '#a3e635' : '#f5c542'); fg.addColorStop(0.7, isForest ? '#10b981' : '#e11d48'); fg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(fx, fy - 18, 30, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = isForest ? '#d9f99d' : '#fde047';
      ctx.beginPath(); ctx.moveTo(fx - 9, fy - 2); ctx.quadraticCurveTo(fx - 11, fy - 22, fx + flick, fy - 38); ctx.quadraticCurveTo(fx + 11, fy - 22, fx + 9, fy - 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(fx - 4, fy - 2); ctx.quadraticCurveTo(fx - 5, fy - 12, fx + flick * 0.5, fy - 22); ctx.quadraticCurveTo(fx + 5, fy - 12, fx + 4, fy - 2); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    // ---------------------------------------------------------------------------
    // GROVE foliage: lumpy, layered leaf clusters lit from the upper left (used by the hollow tree + bushes)
    // ---------------------------------------------------------------------------
    function _gvLeafBall(ctx, x, y, r, dark, mid, light, seed) {
      const puffs = [];
      const n = 6;
      for (let k = 0; k < n; k++) {
        const a = k / n * Math.PI * 2 + _vRand(seed + k) * 0.6;
        const d = r * (0.42 + _vRand(seed + k + 20) * 0.18);
        puffs.push([x + Math.cos(a) * d, y + Math.sin(a) * d * 0.85, r * (0.5 + _vRand(seed + k + 40) * 0.16)]);
      }
      puffs.push([x, y, r * 0.62]);
      const outline = _vShade(dark, -0.45);
      ctx.fillStyle = outline;
      for (const [px, py, pr] of puffs) { ctx.beginPath(); ctx.arc(px, py, pr + 2.2, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = dark;
      for (const [px, py, pr] of puffs) { ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = mid;
      for (const [px, py, pr] of puffs) { ctx.beginPath(); ctx.arc(px - pr * 0.16, py - pr * 0.2, pr * 0.8, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = light;
      for (const [px, py, pr] of puffs) { ctx.beginPath(); ctx.arc(px - pr * 0.3, py - pr * 0.36, pr * 0.46, 0, Math.PI * 2); ctx.fill(); }
      // leaf-tip highlights on the lit edge
      ctx.fillStyle = _vShade(light, 0.28);
      for (let k = 0; k < 7; k++) {
        const p = puffs[k % puffs.length], a = -2.5 + _vRand(seed + k * 3) * 1.3;
        const lx = p[0] + Math.cos(a) * p[2] * 0.72, ly = p[1] + Math.sin(a) * p[2] * 0.72;
        ctx.beginPath(); ctx.ellipse(lx, ly, p[2] * 0.17, p[2] * 0.09, a + 1.2, 0, Math.PI * 2); ctx.fill();
      }
      // a few dark leaf notches in the shade
      ctx.strokeStyle = _vShade(dark, -0.3); ctx.lineWidth = 1;
      for (let k = 0; k < 5; k++) {
        const p = puffs[(k * 2) % puffs.length], a = 0.5 + _vRand(seed + k * 5) * 1.6;
        ctx.beginPath(); ctx.arc(p[0] + Math.cos(a) * p[2] * 0.55, p[1] + Math.sin(a) * p[2] * 0.55, p[2] * 0.2, 0.3, 2.2); ctx.stroke();
      }
    }

    // ---------------------------------------------------------------------------
    // GROVE landmarks (local coordinates: origin = the obstacle's floor point)
    // ---------------------------------------------------------------------------
    const _vRuneFoot = [[-25, -10], [3, -25], [25, -8], [20, 18], [-15, 19]];
    function _drawGroveObstacleLocal(ctx, obs) {
      const t = Date.now() * 0.001;
      const night = isNightNow();
      const L = _V.L, ink = '#0d140f';
      ctx.save();
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      // contact shadow + moss ring with tufts
      ctx.fillStyle = 'rgba(5, 12, 7, 0.42)';
      ctx.beginPath(); ctx.ellipse(10, 5, obs.radius + 28, (obs.radius + 28) * 0.42, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2a5233';
      ctx.beginPath(); ctx.ellipse(0, 0, obs.radius + 8, (obs.radius + 8) * 0.45, 0, 0, Math.PI * 2); ctx.fill();
      for (let k = 0; k < 10; k++) {
        const a = k / 10 * Math.PI * 2;
        const x = Math.cos(a) * (obs.radius + 6), y = Math.sin(a) * (obs.radius + 6) * 0.45;
        ctx.strokeStyle = k % 2 ? '#3f8240' : '#2f6a35'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(x - 3, y); ctx.lineTo(x - 5, y - 9); ctx.moveTo(x, y); ctx.lineTo(x + 1, y - 12); ctx.moveTo(x + 3, y); ctx.lineTo(x + 6, y - 8); ctx.stroke();
      }

      if (obs.kind === 'RUNESTONE') {
        // an irregular standing stone built as a prism: 5-sided footprint, narrower top ring, pointed crown
        const H = 112, crown = [3, -2, 142];
        const top = _vRuneFoot.map(([x, y], i) => [x * 0.68 + 2, y * 0.66 - 1, H + (i % 2 ? 6 : -4)]);
        const base = '#7a838d';
        const sides = [];
        for (let i = 0; i < 5; i++) {
          const j = (i + 1) % 5;
          const [x0, y0] = _vRuneFoot[i], [x1, y1] = _vRuneFoot[j];
          let nx = y1 - y0, ny = -(x1 - x0); const nl = Math.hypot(nx, ny); nx /= nl; ny /= nl;
          const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; if (nx * cx + ny * cy < 0) { nx = -nx; ny = -ny; }
          const facing = nx + ny;                        // toward the camera (+x+y)
          const lit = 0.25 * nx + 0.95 * ny;             // light from +y (screen left / upper left)
          sides.push({ i, j, facing, lit, depth: cx + cy });
        }
        const poly = (pts) => { ctx.beginPath(); pts.forEach((p, k) => { const q = L(p[0], p[1], p[2]); if (k) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y); }); ctx.closePath(); };
        // crown facets (all visible from above), then the visible side faces back to front
        for (let i = 0; i < 5; i++) {
          const j = (i + 1) % 5, s = sides[i];
          poly([top[i], top[j], crown]); ctx.fillStyle = _vShade(base, 0.12 + s.lit * 0.14); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.6; ctx.stroke();
        }
        sides.filter(s => s.facing > -0.05).sort((a, b) => a.depth - b.depth).forEach(s => {
          poly([[..._vRuneFoot[s.i], 0], [..._vRuneFoot[s.j], 0], top[s.j], top[s.i]]);
          ctx.fillStyle = _vShade(base, -0.28 + s.lit * 0.32); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.stroke();
        });
        // cracks + lichen on the visible faces
        ctx.strokeStyle = 'rgba(13, 20, 15, 0.5)'; ctx.lineWidth = 1.1;
        const C = (x, y, z) => L(x, y, z);
        ctx.beginPath(); let q = C(14, 6, 20); ctx.moveTo(q.x, q.y); q = C(13, 8, 44); ctx.lineTo(q.x, q.y); q = C(11, 9, 52); ctx.lineTo(q.x, q.y);
        q = C(-6, 14, 70); ctx.moveTo(q.x, q.y); q = C(-4, 12, 92); ctx.lineTo(q.x, q.y); ctx.stroke();
        for (const [x, y, z, c] of [[16, 4, 18, '#b5c45a'], [12, 9, 64, '#d4a43a'], [-8, 14, 36, '#9cb050'], [4, 12, 96, '#b5c45a'], [-2, 14, 60, '#c48a2c']]) {
          const p = C(x, y, z); ctx.fillStyle = c; ctx.globalAlpha = 0.8;
          ctx.beginPath(); ctx.ellipse(p.x, p.y, 4, 2.4, 0.4, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(p.x + 3, p.y + 2, 2, 1.4, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
        // carved glowing spiral rune on the most lit face (mapped onto its plane)
        const best = sides.filter(s => s.facing > 0).sort((a, b) => b.lit - a.lit)[0];
        if (best) {
          const [x0, y0] = _vRuneFoot[best.i], [x1, y1] = _vRuneFoot[best.j];
          const len = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / len, uy = (y1 - y0) / len;
          const o = L((x0 + x1) / 2, (y0 + y1) / 2, 62);
          const ax = (ux - uy) * COS30, ay = (ux + uy) * SIN30;     // iso step per unit along the face
          ctx.save();
          ctx.translate(o.x, o.y); ctx.transform(ax, ay, 0, Z_SCALE, 0, 0);
          const pulse = 0.55 + 0.45 * Math.sin(t * 2);
          ctx.shadowColor = '#34d399'; ctx.shadowBlur = night ? 14 : 8;
          ctx.strokeStyle = `rgba(110, 255, 200, ${pulse * (night ? 1 : 0.8)})`; ctx.lineWidth = 2.2;
          ctx.beginPath();
          for (let a = 0; a < Math.PI * 4; a += 0.25) { const r = 1 + a * 1.4; const x = Math.cos(a) * r, y = -12 + Math.sin(a) * r; if (a === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
          ctx.stroke();
          ctx.beginPath(); ctx.moveTo(-5, 16); ctx.lineTo(5, 16); ctx.moveTo(0, 10); ctx.lineTo(0, 24); ctx.moveTo(-6, 34); ctx.lineTo(5, 42); ctx.stroke();
          ctx.restore();
        }
        // moss cap over the crown with hanging strands
        const cp = L(2, -1, 126);
        ctx.save(); ctx.translate(cp.x - 3, cp.y); ctx.scale(1.25, 0.62);   // moss draped flat over the crown
        _gvLeafBall(ctx, 0, 0, 16, '#2f6a3a', '#3f8a4a', '#62ad62', 77);
        ctx.restore();
        ctx.strokeStyle = '#4f9655'; ctx.lineWidth = 1.5;
        for (const [dx, l] of [[-12, 16], [-4, 26], [8, 14], [14, 10]]) { ctx.beginPath(); ctx.moveTo(cp.x + dx, cp.y + 4); ctx.quadraticCurveTo(cp.x + dx + 2, cp.y + 4 + l * 0.5, cp.x + dx - 1 + Math.sin(t + dx) * 1.5, cp.y + 4 + l); ctx.stroke(); }
        for (const [x, r] of [[-32, 7], [28, 6], [-16, 4]]) { _vPebble(ctx, x, 3, r); }
        _gvFern(ctx, -26, 3, 0.6, t, 3);
        _gvFern(ctx, 28, 5, 0.5, t, 7);

      } else if (obs.kind === 'HOLLOW_TREE') {
        const bark = '#5a3822', ink2 = '#140a05';
        // flared roots (shaded wedges)
        for (const [ex, ey, w] of [[-58, 10, 12], [-30, 22, 10], [44, 16, 12], [62, -2, 9], [8, 26, 9]]) {
          ctx.fillStyle = ex < 0 ? _vShade(bark, 0.08) : _vShade(bark, -0.22);
          ctx.beginPath(); ctx.moveTo(ex * 0.25 - w, -6); ctx.quadraticCurveTo(ex * 0.6, ey * 0.2 - 10, ex, ey); ctx.quadraticCurveTo(ex * 0.6, ey * 0.2 + 2, ex * 0.25 + w, -2); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = ink2; ctx.lineWidth = 1.6; ctx.stroke();
        }
        // trunk: rounded body with lit left side, shadowed right
        const tg = ctx.createLinearGradient(-34, 0, 34, 0);
        tg.addColorStop(0, _vShade(bark, -0.1)); tg.addColorStop(0.28, _vShade(bark, 0.25)); tg.addColorStop(0.55, bark); tg.addColorStop(0.85, _vShade(bark, -0.4)); tg.addColorStop(1, _vShade(bark, -0.5));
        ctx.fillStyle = tg;
        ctx.beginPath();
        ctx.moveTo(-34, 0); ctx.quadraticCurveTo(-24, -40, -24, -90); ctx.quadraticCurveTo(-26, -140, -18, -168);
        ctx.lineTo(20, -168); ctx.quadraticCurveTo(26, -130, 24, -90); ctx.quadraticCurveTo(24, -40, 36, 0);
        ctx.quadraticCurveTo(0, 8, -34, 0);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = ink2; ctx.lineWidth = 2.4; ctx.stroke();
        // bark ridges following the curve of the trunk
        ctx.strokeStyle = 'rgba(20, 10, 4, 0.5)'; ctx.lineWidth = 1.5;
        for (const x of [-17, -9, -1, 7, 15]) {
          ctx.beginPath(); ctx.moveTo(x * 1.3, -2);
          for (let s = 1; s <= 8; s++) ctx.lineTo(x * (1 - s * 0.02) + Math.sin(s * 1.4 + x) * 2.2, -s * 20);
          ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(255, 215, 160, 0.3)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-20, -6); ctx.quadraticCurveTo(-15, -70, -14, -150); ctx.stroke();
        // glowing hollow with a recessed rim
        const hp = 0.6 + 0.4 * Math.sin(t * 2.5);
        ctx.fillStyle = _vShade(bark, -0.5);
        ctx.beginPath(); ctx.ellipse(-1, -64, 14, 22, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#100803';
        ctx.beginPath(); ctx.ellipse(1, -63, 10, 18, 0, 0, Math.PI * 2); ctx.fill();
        const hg = ctx.createRadialGradient(1, -64, 2, 1, -64, 30);
        hg.addColorStop(0, `rgba(250, 255, 190, ${0.9 * hp})`); hg.addColorStop(0.5, `rgba(120, 230, 150, ${0.45 * hp})`); hg.addColorStop(1, 'rgba(40, 120, 80, 0)');
        ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(1, -64, 30, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = ink2; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(-1, -64, 14, 22, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(1 + Math.sin(t * 1.7) * 3, -66 + Math.cos(t * 2.1) * 4, 2.6, 0, Math.PI * 2); ctx.fill();
        // limbs (outlined, lit edge)
        for (const [w, col] of [[12, ink2], [9, bark]]) {
          ctx.strokeStyle = col; ctx.lineWidth = w;
          ctx.beginPath(); ctx.moveTo(-14, -150); ctx.quadraticCurveTo(-40, -170, -62, -188); ctx.moveTo(12, -156); ctx.quadraticCurveTo(38, -176, 60, -192); ctx.moveTo(0, -164); ctx.quadraticCurveTo(-4, -200, -2, -228); ctx.stroke();
        }
        ctx.strokeStyle = _vShade(bark, 0.3); ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(-15, -153); ctx.quadraticCurveTo(-40, -174, -60, -191); ctx.stroke();
        // canopy (fades when in front of the action)
        const isFront = (obs.x + obs.y) > 420;
        if (isFront) ctx.globalAlpha = 0.5;
        const sway = Math.sin(t * 0.9) * 2;
        [[-62, -196, 32], [60, -202, 34], [-30, -226, 40], [28, -232, 40], [0, -204, 36], [-4, -262, 34], [36, -262, 26], [-40, -258, 24]]
          .sort((a, b) => a[1] - b[1])
          .forEach(([x, y, r], k) => _gvLeafBall(ctx, x + sway * (-y / 230), y, r, '#1a4428', '#2a6340', '#4d9a58', 300 + k * 11));
        // hanging vines with glowing cocoons
        ctx.strokeStyle = '#2f6b3a'; ctx.lineWidth = 1.6;
        for (const [x, l] of [[-50, 46], [-20, 34], [36, 52], [58, 30]]) {
          const vs = Math.sin(t * 1.2 + x) * 3;
          ctx.beginPath(); ctx.moveTo(x, -186); ctx.quadraticCurveTo(x + vs, -186 + l * 0.5, x + vs * 1.4, -186 + l); ctx.stroke();
          ctx.fillStyle = `rgba(250, 240, 150, ${0.6 + 0.4 * Math.sin(t * 2 + x)})`;
          ctx.beginPath(); ctx.ellipse(x + vs * 1.4, -182 + l, 3, 4.5, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;

      } else if (obs.kind === 'MUSHROOM_CLUSTER') {
        // mossy fallen log: a lying cylinder (rounded body + cut end showing rings)
        const lg = ctx.createLinearGradient(0, -18, 0, 14);
        lg.addColorStop(0, '#8a5a36'); lg.addColorStop(0.4, '#5a3822'); lg.addColorStop(1, '#2e1b10');
        ctx.fillStyle = lg;
        ctx.beginPath(); ctx.moveTo(-46, -6); ctx.lineTo(30, -18); ctx.quadraticCurveTo(42, -6, 32, 8); ctx.lineTo(-44, 14); ctx.quadraticCurveTo(-54, 4, -46, -6); ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#c99a68'; ctx.beginPath(); ctx.ellipse(32, -5, 7, 12.5, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#8a5a36'; ctx.lineWidth = 1;
        for (const k of [0.65, 0.35]) { ctx.beginPath(); ctx.ellipse(32, -5, 7 * k, 12.5 * k, 0.2, 0, Math.PI * 2); ctx.stroke(); }
        _gvLeafBall(ctx, -14, -12, 13, '#2f6a3a', '#3f8a4a', '#62ad62', 91);
        // mushrooms: shaded stalks + domed caps with visible gills underneath
        const pulse = 0.6 + 0.4 * Math.sin(t * 1.8);
        [[-20, -6, 1.15], [8, -12, 0.9], [-36, 2, 0.7], [24, -4, 0.5], [-4, 6, 0.45]].forEach(([x, y, s]) => {
          const h = 46 * s, capR = 20 * s, capY = y - h;
          const g = ctx.createRadialGradient(x, capY, 2, x, capY, capR * 2.6);
          g.addColorStop(0, `rgba(94, 234, 212, ${(night ? 0.5 : 0.25) * pulse})`); g.addColorStop(1, 'rgba(45, 212, 191, 0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, capY, capR * 2.6, 0, Math.PI * 2); ctx.fill();
          // stalk (round shading)
          const sg = ctx.createLinearGradient(x - 5 * s, 0, x + 5 * s, 0);
          sg.addColorStop(0, '#d8cdb8'); sg.addColorStop(0.3, '#fbf7ee'); sg.addColorStop(1, '#a89b84');
          ctx.fillStyle = sg;
          ctx.beginPath(); ctx.moveTo(x - 4.5 * s, y); ctx.quadraticCurveTo(x - 3 * s, y - h * 0.5, x - 3.5 * s, capY); ctx.lineTo(x + 3.5 * s, capY); ctx.quadraticCurveTo(x + 4 * s, y - h * 0.5, x + 5.5 * s, y); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.3; ctx.stroke();
          ctx.fillStyle = '#efe7d6'; ctx.beginPath(); ctx.ellipse(x, y - h * 0.62, 6 * s, 2 * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          // underside with gills (seen from slightly above: a flat ellipse)
          ctx.fillStyle = '#0f5f57';
          ctx.beginPath(); ctx.ellipse(x, capY + 1, capR, capR * 0.32, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = 'rgba(140, 255, 230, 0.35)'; ctx.lineWidth = 0.8;
          ctx.beginPath(); for (let k = -6; k <= 6; k++) { ctx.moveTo(x, capY + 1); ctx.lineTo(x + capR * 0.95 * k / 6, capY + 1 + capR * 0.3 * Math.sqrt(1 - (k / 6.5) ** 2)); } ctx.stroke();
          // domed cap lit from the upper left
          const cg = ctx.createRadialGradient(x - capR * 0.35, capY - capR * 0.7, 1, x, capY - capR * 0.2, capR * 1.2);
          cg.addColorStop(0, '#c9fff4'); cg.addColorStop(0.35, '#5eead4'); cg.addColorStop(0.75, '#0d9488'); cg.addColorStop(1, '#0b5d55');
          ctx.fillStyle = cg;
          ctx.beginPath(); ctx.moveTo(x - capR, capY + 1); ctx.bezierCurveTo(x - capR, capY - capR * 1.15, x + capR, capY - capR * 1.15, x + capR, capY + 1);
          ctx.ellipse(x, capY + 1, capR, capR * 0.32, 0, 0, Math.PI, false); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.5; ctx.stroke();
          ctx.fillStyle = '#f0fdfa';
          for (const [dx, dy, r] of [[-0.45, -0.55, 0.15], [0.12, -0.8, 0.11], [0.5, -0.38, 0.12], [-0.12, -0.32, 0.08]]) { ctx.beginPath(); ctx.ellipse(x + capR * dx, capY + capR * dy, capR * r, capR * r * 0.75, 0, 0, Math.PI * 2); ctx.fill(); }
        });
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
        _vBoulder(ctx, -14, 0, 34, 28, 5);
        _vBoulder(ctx, -8, -36, 24, 20, 9);
        _vBoulder(ctx, -12, -64, 15, 13, 13);
        ctx.strokeStyle = 'rgba(190, 245, 255, 0.85)'; ctx.lineWidth = 3;
        ctx.setLineDash([6, 5]); ctx.lineDashOffset = -t * 40;
        ctx.beginPath(); ctx.moveTo(-4, -78); ctx.quadraticCurveTo(10, -60, 12, -40); ctx.quadraticCurveTo(14, -20, 22, 4); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(240, 255, 255, 0.8)';
        for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(20 + k * 3, 4 + Math.sin(t * 6 + k) * 1.5, 2, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = '#1f7a4a'; ctx.beginPath(); ctx.ellipse(36, 12, 9, 4, 0, 0.3, Math.PI * 2 - 0.2); ctx.fill();
        ctx.fillStyle = '#f9a8d4'; ctx.beginPath(); ctx.arc(36, 9, 3.6, 0, Math.PI * 2); ctx.fill();
        _gvFern(ctx, -44, 4, 0.6, t, 11);
      }
      ctx.restore();
    }

    // rounded boulder: outline, shadowed body, lit upper-left mass, rim highlight, moss cap
    function _vBoulder(ctx, x, y, rx, ry, seed) {
      const ink = '#0d140f';
      const path = () => {
        ctx.beginPath(); ctx.moveTo(x - rx, y);
        ctx.bezierCurveTo(x - rx * 1.02, y - ry * 1.45, x + rx * 0.75, y - ry * 1.55, x + rx, y - ry * 0.2);
        ctx.quadraticCurveTo(x + rx * 0.85, y + ry * 0.35, x, y + ry * 0.32);
        ctx.quadraticCurveTo(x - rx * 0.92, y + ry * 0.32, x - rx, y); ctx.closePath();
      };
      path();
      const g = ctx.createRadialGradient(x - rx * 0.35, y - ry * 0.95, 2, x, y - ry * 0.4, rx * 1.25);
      g.addColorStop(0, '#9aa2a8'); g.addColorStop(0.45, '#6a7278'); g.addColorStop(1, '#30363b');
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.stroke();
      ctx.save(); path(); ctx.clip();
      ctx.strokeStyle = 'rgba(220, 228, 232, 0.35)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x - rx * 0.85, y - ry * 0.4); ctx.quadraticCurveTo(x - rx * 0.6, y - ry * 1.2, x, y - ry * 1.3); ctx.stroke();
      ctx.strokeStyle = 'rgba(20, 24, 28, 0.35)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x + rx * 0.2, y - ry * 0.7); ctx.lineTo(x + rx * 0.45, y - ry * 0.35); ctx.lineTo(x + rx * 0.4, y); ctx.stroke();
      ctx.restore();
      _gvLeafBall(ctx, x - rx * 0.28, y - ry * 1.08, Math.max(6, rx * 0.36), '#2f6a3a', '#3f8a4a', '#62ad62', seed * 13);
    }
    function _vPebble(ctx, x, y, r) {
      const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.5, 0.5, x, y, r * 1.4);
      g.addColorStop(0, '#9aa2a8'); g.addColorStop(1, '#40464b');
      ctx.fillStyle = g; ctx.strokeStyle = '#0d140f'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.ellipse(x, y, r * 1.3, r * 0.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    // ---------------------------------------------------------------------------
    // GROVE: the elder world-tree at the back of the glade, with its mossy crag and twin waterfalls.
    // Drawn inside the floor pass (so night gets the floor's per-colour grade). Origin = world (-495, -495).
    // ---------------------------------------------------------------------------
    function drawElderWorldTree(ctx, now) {
      const o = toIso(-495, -495, 0);
      const ink = '#08100b';
      ctx.save();
      ctx.translate(o.isoX, o.isoY);
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';

      // 1. crag: ONE continuous stone mass behind the tree (single outline, no inner seams), lit from the upper left
      const crag = new Path2D();
      crag.moveTo(-322, 22);
      crag.bezierCurveTo(-330, -60, -300, -150, -238, -222);
      crag.bezierCurveTo(-180, -278, -90, -292, 0, -292);
      crag.bezierCurveTo(90, -292, 180, -278, 238, -222);
      crag.bezierCurveTo(300, -150, 330, -60, 322, 22);
      crag.quadraticCurveTo(0, 34, -322, 22);
      crag.closePath();
      const cgr = ctx.createLinearGradient(-300, -280, 300, 20);
      cgr.addColorStop(0, '#5b6a5d'); cgr.addColorStop(0.4, '#36463b'); cgr.addColorStop(0.75, '#222e27'); cgr.addColorStop(1, '#131b16');
      ctx.fillStyle = cgr; ctx.fill(crag);
      ctx.save(); ctx.clip(crag);
      // soft facets / strata instead of separate boulders
      ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
      for (const [x, y, rx, ry, rot] of [[-250, -60, 70, 110, 0.25], [250, -60, 70, 110, -0.25], [-150, -170, 90, 50, 0.3], [150, -170, 90, 50, -0.3]]) {
        ctx.beginPath(); ctx.ellipse(x + 30 * Math.sign(x), y + 20, rx, ry, rot, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = 'rgba(175, 205, 180, 0.2)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(-300, -40); ctx.bezierCurveTo(-290, -140, -240, -220, -150, -262); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-268, -10); ctx.quadraticCurveTo(-262, -90, -226, -150); ctx.stroke();
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)'; ctx.lineWidth = 1.6;
      for (const sd of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(sd * 290, -120); ctx.quadraticCurveTo(sd * 262, -80, sd * 270, -30); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(sd * 220, -40); ctx.lineTo(sd * 236, -8); ctx.lineTo(sd * 228, 18); ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = ink; ctx.lineWidth = 2.6; ctx.stroke(crag);

      // 2. one wide waterfall curtain pouring off the crag behind the tree (shows on both sides of the trunk)
      {
        // starts right at the crag's top edge (it follows the crag silhouette, mostly hidden by the crown)
        const top = -262, bot = 12, L0 = -178, R0 = 186;
        const cur = new Path2D();
        cur.moveTo(L0, top + 8);
        cur.quadraticCurveTo(0, top - 56, R0, top + 8);
        cur.quadraticCurveTo(R0 + 12, (top + bot) / 2, R0 + 22, bot);
        cur.quadraticCurveTo(0, bot + 10, L0 - 22, bot);
        cur.quadraticCurveTo(L0 - 12, (top + bot) / 2, L0, top + 8);
        cur.closePath();
        // cleft in the stone the water pours from (recessed, no outline)
        const wg = ctx.createLinearGradient(0, top, 0, bot);
        wg.addColorStop(0, '#ebfffc'); wg.addColorStop(0.5, '#99e3da'); wg.addColorStop(1, '#4fb3b3');   // opaque: nothing shows through
        ctx.fillStyle = wg; ctx.fill(cur);
        ctx.save(); ctx.clip(cur);
        // darker sheets between the bright falling ribbons
        ctx.fillStyle = 'rgba(30, 120, 130, 0.18)';
        for (let x = L0 - 10; x < R0 + 20; x += 34) { ctx.beginPath(); ctx.ellipse(x + 17, (top + bot) / 2, 7, 140, 0, 0, Math.PI * 2); ctx.fill(); }
        // falling streaks across the whole width
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)'; ctx.lineWidth = 1.6;
        for (let k = 0; k < 30; k++) {
          const lx = L0 - 12 + k * 13 + Math.sin(k * 2.7) * 3, ph = ((now * 0.85 + _vRand(k + 3) ) % 1);
          const y0 = top + ph * (bot - top) * 1.25 - 50;
          ctx.beginPath(); ctx.moveTo(lx, y0); ctx.lineTo(lx, y0 + 26 + _vRand(k) * 20); ctx.stroke();
        }
        // lip where the water spills over the rock edge
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(L0, top + 11); ctx.quadraticCurveTo(0, top - 52, R0, top + 11); ctx.stroke();
        ctx.restore();
        ctx.strokeStyle = 'rgba(8, 40, 40, 0.45)'; ctx.lineWidth = 1.5; ctx.stroke(cur);
        // foam + mist along the base
        for (let k = 0; k < 22; k++) {
          const fx = L0 - 18 + k * 18, fy = bot - 1 + Math.sin(now * 5 + k * 1.7) * 2;
          ctx.fillStyle = 'rgba(240, 255, 252, 0.85)'; ctx.beginPath(); ctx.ellipse(fx, fy, 11, 5, 0, 0, Math.PI * 2); ctx.fill();
        }
        for (const mx of [L0 + 30, R0 - 30]) {
          const mg = ctx.createRadialGradient(mx, bot - 10, 4, mx, bot - 10, 80);
          mg.addColorStop(0, 'rgba(230, 255, 250, 0.42)'); mg.addColorStop(1, 'rgba(230, 255, 250, 0)');
          ctx.fillStyle = mg; ctx.beginPath(); ctx.ellipse(mx, bot - 10, 80, 40, 0, 0, Math.PI * 2); ctx.fill();
        }

        // ground moss at the foot of the crag (both sides)
        for (const [x, y, r, k] of [[-300, 14, 24, 0], [-250, 20, 18, 1], [300, 14, 24, 2], [252, 20, 18, 3]]) {
          ctx.save(); ctx.translate(x, y); ctx.scale(1.6, 0.5); _gvLeafBall(ctx, 0, 0, r, '#1d4a2b', '#2e6b3e', '#4f9a5a', 620 + k * 9); ctx.restore();
        }
      }

      // 3. trunk: massive, round-shaded, splitting into two root legs that arch around the hollow
      const trunk = new Path2D();
      trunk.moveTo(-150, 20);
      trunk.bezierCurveTo(-110, 6, -92, -40, -86, -100);
      trunk.bezierCurveTo(-80, -150, -96, -200, -128, -246);
      trunk.bezierCurveTo(-140, -262, -120, -300, -90, -312);     // the trunk keeps going up into the crown (no gap under the leaves)
      trunk.bezierCurveTo(-40, -330, 40, -330, 90, -312);
      trunk.bezierCurveTo(120, -300, 140, -262, 128, -246);
      trunk.bezierCurveTo(96, -200, 80, -150, 86, -100);
      trunk.bezierCurveTo(92, -40, 110, 6, 150, 20);
      trunk.quadraticCurveTo(110, 26, 70, 18);
      trunk.quadraticCurveTo(52, -20, 44, -70);       // inner edge of the right root leg
      trunk.quadraticCurveTo(0, -150, -44, -70);      // top of the arch
      trunk.quadraticCurveTo(-52, -20, -70, 18);
      trunk.quadraticCurveTo(-110, 26, -150, 20);
      trunk.closePath();
      const tg = ctx.createLinearGradient(-120, 0, 120, 0);
      tg.addColorStop(0, '#3a2416'); tg.addColorStop(0.22, '#7a5236'); tg.addColorStop(0.5, '#4f321f'); tg.addColorStop(0.8, '#2e1c11'); tg.addColorStop(1, '#1d120b');
      ctx.fillStyle = tg; ctx.fill(trunk);
      ctx.save(); ctx.clip(trunk);
      // bark ridges sweeping up the trunk and around the arch
      ctx.strokeStyle = 'rgba(18, 9, 4, 0.55)'; ctx.lineWidth = 2.2;
      for (const k of [-118, -98, -78, -60, 60, 78, 98, 118]) {
        ctx.beginPath(); ctx.moveTo(k, 22);
        ctx.bezierCurveTo(k * 0.82, -60, k * 0.72, -150, k * 0.95 + Math.sign(k) * 10, -250); ctx.stroke();
      }
      for (const k of [-24, 0, 24]) { ctx.beginPath(); ctx.moveTo(k * 2, -105); ctx.bezierCurveTo(k * 1.2, -160, k * 0.8, -200, k, -246); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(255, 215, 165, 0.22)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-104, 10); ctx.bezierCurveTo(-90, -60, -86, -150, -110, -240); ctx.stroke();
      // moss patches
      ctx.fillStyle = 'rgba(70, 140, 80, 0.75)';
      for (const [x, y, rx] of [[-100, -150, 16], [-70, -210, 12], [92, -120, 14], [40, -228, 12], [-118, 4, 18], [120, 6, 16]]) { ctx.beginPath(); ctx.ellipse(x, y, rx, rx * 0.45, -0.3, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
      ctx.strokeStyle = ink; ctx.lineWidth = 3; ctx.stroke(trunk);

      // 4. the hollow: dark recess, inner glow, light shafts and the floating heart crystal
      const hol = new Path2D();
      hol.moveTo(-66, 18); hol.quadraticCurveTo(-52, -20, -44, -70); hol.quadraticCurveTo(0, -150, 44, -70); hol.quadraticCurveTo(52, -20, 66, 18); hol.closePath();
      const hg = ctx.createRadialGradient(0, -50, 6, 0, -40, 90);
      hg.addColorStop(0, '#f5fff0'); hg.addColorStop(0.25, '#6ee7b7'); hg.addColorStop(0.6, '#0b6b4c'); hg.addColorStop(1, '#03170f');
      ctx.fillStyle = hg; ctx.fill(hol);
      ctx.save(); ctx.clip(hol);
      ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 4; k++) {
        const a = -0.35 + k * 0.23 + Math.sin(now * 0.4 + k) * 0.03;
        ctx.fillStyle = 'rgba(190, 255, 220, 0.07)';
        ctx.beginPath(); ctx.moveTo(0, -120); ctx.lineTo(Math.sin(a) * 160 - 12, 30); ctx.lineTo(Math.sin(a) * 160 + 12, 30); ctx.closePath(); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.restore();
      ctx.strokeStyle = '#34d399'; ctx.lineWidth = 2; ctx.stroke(hol);
      const hy = -58 + Math.sin(now * 1.6) * 7;
      const cg = ctx.createRadialGradient(0, hy, 2, 0, hy, 34);
      cg.addColorStop(0, 'rgba(254, 249, 195, 0.75)'); cg.addColorStop(1, 'rgba(110, 231, 183, 0)');
      ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(0, hy, 34, 0, Math.PI * 2); ctx.fill();
      // faceted crystal: lit left facets, shaded right facets
      const facet = (pts, col) => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1] + hy) : ctx.moveTo(p[0], p[1] + hy)); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); };
      facet([[0, -24], [-13, -2], [0, 0]], '#fffbe0'); facet([[0, -24], [13, -2], [0, 0]], '#facc15');
      facet([[-13, -2], [0, 24], [0, 0]], '#fde68a'); facet([[13, -2], [0, 24], [0, 0]], '#ca8a04');
      ctx.strokeStyle = '#065f46'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, hy - 24); ctx.lineTo(13, hy - 2); ctx.lineTo(0, hy + 24); ctx.lineTo(-13, hy - 2); ctx.closePath(); ctx.stroke();

      // 5. canopy crown: lumpy layered clusters, back row first
      const sway = Math.sin(now * 0.5) * 2;
      const crown = [
        [-230, -265, 42], [230, -265, 42], [-175, -305, 50], [175, -305, 50], [-95, -340, 56], [95, -340, 56], [0, -368, 58],
        [-200, -250, 36], [200, -250, 36], [-130, -278, 48], [130, -278, 48], [-50, -300, 52], [50, -300, 52], [0, -330, 50],
        [-150, -350, 40], [150, -350, 40], [-60, -390, 42], [60, -392, 42]
      ].sort((a, b) => a[1] - b[1]);
      crown.forEach(([x, y, r], k) => _gvLeafBall(ctx, x + sway * (-y / 330), y, r, '#0f3d26', '#1d6b42', '#3fa364', 700 + k * 13));

      // 6. glowing spirit cocoons hanging from the boughs
      [-160, -95, 95, 160].forEach((cx, cIdx) => {
        const cy = -232 + (cIdx % 2) * 16;
        const cs = Math.sin(now * 1.7 + cIdx) * 4;
        ctx.strokeStyle = '#4d7c0f'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(cx, cy - 22); ctx.quadraticCurveTo(cx + cs * 0.5, cy - 6, cx + cs, cy + 8); ctx.stroke();
        const g = ctx.createRadialGradient(cx + cs, cy + 16, 2, cx + cs, cy + 16, 22);
        g.addColorStop(0, 'rgba(254, 240, 138, 0.9)'); g.addColorStop(0.5, 'rgba(52, 211, 153, 0.45)'); g.addColorStop(1, 'rgba(16, 185, 129, 0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx + cs, cy + 16, 22, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ecfccb'; ctx.strokeStyle = '#3f6212'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(cx + cs, cy + 16, 5.5, 9.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      });
      ctx.restore();
    }
