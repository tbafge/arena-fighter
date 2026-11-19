    // ============================================================================
    // 12U. SHRINE LANDMARKS: rear Myōjin torii gate + the two sakura trees
    // Drawn right after the (graded) floor pass, so they keep their own day / night colours,
    // and always behind the fighters (they stand on the back wall).
    // ============================================================================

    function _lmRand(seed) {
      const x = Math.sin(seed * 45.164 + 93.989) * 43758.5453;
      return x - Math.floor(x);
    }

    const SHRINE_TREES = [
      { x: -SHRINE_HALF_W + 75, y: -SHRINE_HALF_H + 120, flip: 1, s: 1.08, seed: 11 },
      { x: 500, y: -SHRINE_HALF_H + 40, flip: 1, s: 0.98, seed: 37 }   // right of the gate, clear of its pillars
    ];

    const SHRINE_BACK_BRAZIERS = [
      { x: -SHRINE_HALF_W, y: 0, idx: 7 }, { x: -SHRINE_HALF_W, y: -SHRINE_HALF_H, idx: 0 }, { x: 0, y: -SHRINE_HALF_H, idx: 1 }, { x: SHRINE_HALF_W, y: -SHRINE_HALF_H, idx: 2 }
    ];
    function drawShrineLandmarks(ctx) {
      const night = isNightNow();
      // the gate stands on the wall line; the trees are a little in front of it
      // braziers on the two back walls stand behind everything here (they're never in front of a fighter)
      for (const bz of SHRINE_BACK_BRAZIERS) drawCornerBrazier(ctx, bz);
      drawRearTorii(ctx, night);
      SHRINE_TREES.forEach(tr => drawSakuraTree(ctx, tr, night));
    }

    // ---------------------------------------------------------------------------
    // SAKURA TREE
    // ---------------------------------------------------------------------------
    // Branch skeleton in local units (x right, y up = negative). Each branch: [x0, y0, x1, y1, width, bend]
    const SAKURA_BRANCHES = [
      [0, 0, 6, -78, 26, -10],          // trunk
      [6, -78, -52, -136, 14, 14],      // left limb
      [6, -78, 18, -160, 15, -12],      // center limb
      [6, -78, 74, -128, 13, -10],      // right limb
      [-52, -136, -96, -150, 7, 8],
      [-52, -136, -46, -184, 6, -8],
      [18, -160, -8, -204, 7, 10],
      [18, -160, 46, -206, 7, -6],
      [74, -128, 112, -150, 6, -6],
      [74, -128, 78, -176, 6, 8]
    ];
    // Blossom clump centres (branch tips + fillers) and radii
    const SAKURA_CLUMPS = [
      [-96, -152, 34], [-70, -168, 30], [-46, -190, 34], [-14, -210, 36], [18, -222, 34], [48, -210, 36],
      [80, -184, 34], [110, -158, 32], [96, -132, 26], [-84, -128, 24], [-22, -176, 34], [26, -184, 36],
      [58, -160, 32], [-50, -152, 30], [6, -150, 26], [40, -136, 22], [-110, -138, 20], [124, -142, 18]
    ];

    function _sakuraPalette(night) {
      return night
        ? { outline: '#2a0a22', shade: '#7d1d5c', mid: '#b83a86', light: '#e77ab8', hi: '#ffc2e4', bark: '#2b1a24', barkHi: '#4d3040', barkLo: '#140a12', speck: '#ffe3f3' }
        : { outline: '#5c1f3d', shade: '#d16d9b', mid: '#ef9cc0', light: '#fcc4da', hi: '#fff0f6', bark: '#5a3a35', barkHi: '#8a6257', barkLo: '#3a2522', speck: '#ffffff' };
    }

    function _branchPath(ctx, b) {
      const [x0, y0, x1, y1, , bend] = b;
      const mx = (x0 + x1) / 2 + bend, my = (y0 + y1) / 2;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(mx, my, x1, y1);
    }

    function drawSakuraTree(ctx, tr, night) {
      const P = _sakuraPalette(night);
      const base = toIso(tr.x, tr.y, 0);
      const t = Date.now() * 0.001;
      ctx.save();
      ctx.translate(base.isoX, base.isoY);

      // ground shadow + fallen-petal carpet (not mirrored, sits on the floor)
      ctx.save();
      ctx.scale(1, 0.5);
      const sh = ctx.createRadialGradient(10, 0, 8, 10, 0, 120 * tr.s);
      sh.addColorStop(0, 'rgba(20, 8, 20, 0.42)'); sh.addColorStop(1, 'rgba(20, 8, 20, 0)');
      ctx.fillStyle = sh;
      ctx.beginPath(); ctx.arc(10, 0, 120 * tr.s, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 46; i++) {
        const a = _lmRand(tr.seed + i) * Math.PI * 2, d = Math.sqrt(_lmRand(tr.seed + i + 50)) * 105 * tr.s;
        ctx.fillStyle = i % 3 ? P.light : P.hi;
        ctx.globalAlpha = 0.75;
        ctx.beginPath(); ctx.ellipse(Math.cos(a) * d, Math.sin(a) * d, 3.2, 2.2, a, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      ctx.scale(tr.flip * tr.s, tr.s);
      const sway = Math.sin(t * 0.6 + tr.seed) * 1.6;

      // trunk + limbs as ONE shape: all outlines first, then every fill on top, so no inner seams show
      const outlineCol = night ? '#0a0508' : '#2a1714';
      const limbs = SAKURA_BRANCHES.slice(1);
      const trunk = new Path2D();
      trunk.moveTo(-31, 4);
      trunk.quadraticCurveTo(-17, -2, -13, -16);
      trunk.bezierCurveTo(-10, -32, -12, -52, -8, -66);
      trunk.quadraticCurveTo(-6, -76, -2, -82);
      trunk.quadraticCurveTo(5, -86, 12, -82);
      trunk.quadraticCurveTo(13, -70, 13, -56);
      trunk.bezierCurveTo(13, -38, 12, -22, 17, -11);
      trunk.quadraticCurveTo(22, -1, 36, 5);
      trunk.quadraticCurveTo(24, 8, 17, 4);
      trunk.quadraticCurveTo(9, 9, 2, 5);
      trunk.quadraticCurveTo(-8, 10, -16, 5);
      trunk.quadraticCurveTo(-24, 8, -31, 4);
      trunk.closePath();
      const lit = tr.flip > 0;
      const tg = ctx.createLinearGradient(-16, 0, 20, 0);
      tg.addColorStop(0, lit ? P.barkHi : P.barkLo); tg.addColorStop(0.35, lit ? P.barkHi : P.bark);
      tg.addColorStop(0.6, P.bark); tg.addColorStop(1, lit ? P.barkLo : P.barkHi);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      // 1) outline layer
      for (const b of limbs) { _branchPath(ctx, b); ctx.strokeStyle = outlineCol; ctx.lineWidth = b[4] + 4.8; ctx.stroke(); }
      ctx.strokeStyle = outlineCol; ctx.lineWidth = 4.8; ctx.stroke(trunk);
      // 2) fill layer: trunk, then limbs painted with the same gradient so they flow out of it
      ctx.fillStyle = tg; ctx.fill(trunk);
      for (const b of limbs) { _branchPath(ctx, b); ctx.strokeStyle = tg; ctx.lineWidth = b[4]; ctx.stroke(); }
      // lit edge on the upper side of the limbs (stops short of the joint)
      ctx.save(); ctx.translate(-2.2 * tr.flip, -1.2);
      for (const b of limbs.slice(3)) { _branchPath(ctx, b); ctx.strokeStyle = P.barkHi; ctx.lineWidth = Math.max(1.3, b[4] * 0.25); ctx.stroke(); }
      ctx.restore();

      ctx.save(); ctx.clip(trunk);
      // bark: long ridges that follow the trunk + cherry-bark lenticel bands
      ctx.strokeStyle = P.barkLo; ctx.lineWidth = 1.3;
      for (const k of [-0.45, 0.1, 0.5]) {
        ctx.beginPath(); ctx.moveTo(-18 + (k + 1) * 24, 4);
        ctx.bezierCurveTo(-12 + (k + 1) * 14, -24, -10 + (k + 1) * 12, -56, -5 + (k + 1) * 10, -86); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255, 235, 220, 0.14)'; ctx.lineWidth = 2.2;   // a few soft cherry-bark bands
      for (const y of [-22, -44, -64]) { ctx.beginPath(); ctx.moveTo(-10, y); ctx.quadraticCurveTo(2, y - 2, 12, y + 1); ctx.stroke(); }
      // a knot
      ctx.fillStyle = P.barkLo; ctx.beginPath(); ctx.ellipse(4, -40, 3.2, 5, 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // canopy (clumps sway a touch at the top)
      const clumps = SAKURA_CLUMPS.map(([x, y, r], i) => [x + sway * (-y / 220), y, r, i]);
      // 1) outline silhouette
      ctx.fillStyle = P.outline;
      for (const [x, y, r] of clumps) { ctx.beginPath(); ctx.arc(x, y, r + 3, 0, Math.PI * 2); ctx.fill(); }
      // 2) shaded underside
      ctx.fillStyle = P.shade;
      for (const [x, y, r] of clumps) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
      // 3) mid tone, shifted up-left
      ctx.fillStyle = P.mid;
      for (const [x, y, r] of clumps) { ctx.beginPath(); ctx.arc(x - r * 0.12, y - r * 0.16, r * 0.84, 0, Math.PI * 2); ctx.fill(); }
      // 4) light tone
      ctx.fillStyle = P.light;
      for (const [x, y, r] of clumps) { ctx.beginPath(); ctx.arc(x - r * 0.24, y - r * 0.3, r * 0.58, 0, Math.PI * 2); ctx.fill(); }
      // 5) scalloped petal edge on the lit side of each clump
      ctx.fillStyle = P.hi;
      for (const [x, y, r, i] of clumps) {
        for (let k = 0; k < 4; k++) {
          const a = -2.4 + k * 0.38 + _lmRand(tr.seed * 3 + i * 7 + k) * 0.2;
          ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.16, 0, Math.PI * 2); ctx.fill();
        }
      }
      // 6) twigs peeking out of the canopy
      ctx.strokeStyle = P.bark; ctx.lineWidth = 2.2;
      for (const [x0, y0, x1, y1] of [[-96, -150, -122, -162], [110, -156, 132, -170], [48, -210, 58, -238], [-14, -208, -26, -236]]) {
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 + sway * 0.5, y1); ctx.stroke();
      }
      // 7) individual blossoms (five dots around a centre) across the canopy
      for (let i = 0; i < 34; i++) {
        const c = clumps[i % clumps.length];
        const a = _lmRand(tr.seed + i * 13) * Math.PI * 2, d = _lmRand(tr.seed + i * 17) * c[2] * 0.85;
        const bx = c[0] + Math.cos(a) * d, by = c[1] + Math.sin(a) * d;
        ctx.fillStyle = P.speck;
        for (let k = 0; k < 5; k++) { const pa = k * 1.2566 + i; ctx.beginPath(); ctx.arc(bx + Math.cos(pa) * 2.6, by + Math.sin(pa) * 2.6, 1.7, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = night ? '#ff5fb0' : '#e0457f';
        ctx.beginPath(); ctx.arc(bx, by, 1.1, 0, Math.PI * 2); ctx.fill();
      }
      // night: faint glow around the blossoms
      if (night) {
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(10, -175, 10, 10, -175, 150);
        g.addColorStop(0, 'rgba(255, 120, 200, 0.16)'); g.addColorStop(1, 'rgba(255, 120, 200, 0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(10, -175, 150, 0, Math.PI * 2); ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.restore();
    }

    // ---------------------------------------------------------------------------
    // REAR TORII GATE (Myōjin style) on the back wall plane y = -H
    // ---------------------------------------------------------------------------
    // Run fn with the canvas mapped onto the plane y = yPlane: u = world x, v = -z (so negative v is up)
    function _toriiPlane(ctx, yPlane, fn) {
      ctx.save();
      const o = toIso(0, yPlane, 0);
      ctx.translate(o.isoX, o.isoY);
      ctx.transform(COS30, 0.5, 0, Z_SCALE, 0, 0);
      fn(ctx);
      ctx.restore();
    }

    function drawRearTorii(ctx, night) {
      const H = SHRINE_HALF_H;
      const t = Date.now() * 0.001;
      const C = night
        ? { red: '#a3242b', redHi: '#d24a45', redLo: '#5e1218', black: '#121019', blackHi: '#3a3550', gold: '#e3b341', stone: '#4a4658', stoneHi: '#6a6680', line: '#07050c' }
        : { red: '#d8392f', redHi: '#f4705a', redLo: '#8e1d1b', black: '#1b1820', blackHi: '#4b4658', gold: '#f2c14e', stone: '#9b958c', stoneHi: '#c7c1b6', line: '#1a0d0d' };
      const PX = 196;           // pillar centre offset
      const PR = 17;            // pillar radius
      const HT = 238;           // pillar height (to the shimaki)
      const lean = 6;           // pillars lean slightly inward (u offset at the top)

      // Pillar side faces (depth along y) so the pillars read as round posts
      for (const side of [-1, 1]) {
        const cx = side * PX;
        // stone footing (box)
        _lmBox(ctx, cx - 26, -H - 22, cx + 26, -H + 22, 0, 14, C.stoneHi, C.stone, _lmShade(C.stone, -18), C.line);
        // black base sleeve (kamaki)
        _lmCylinder(ctx, cx, -H, 14, 40, PR + 3, 0, C.black, C.blackHi, C.line);
        // vermilion pillar, tapering
        _lmCylinder(ctx, cx, -H, 54, HT, PR, side * -lean, C.red, C.redHi, C.line, C.redLo);
      }

      // 3D beams (extruded along y): NUKI tie beam, SHIMAKI, then the black KASAGI with upswept ends
      const flat = (z) => () => z;
      _lmBeam(ctx, -PX - 44, PX + 44, flat(HT - 67), flat(HT - 49), -H, 20, C.red, C.redHi, C.redLo, C.line);
      _lmBeam(ctx, -PX - 60, PX + 60, flat(HT + 2), flat(HT + 28), -H, 28, C.red, C.redHi, C.redLo, C.line);
      const S = PX + 98;
      const lift = (u) => 30 * Math.pow(Math.min(1, Math.abs(u) / S), 2.4);
      _lmBeam(ctx, -S, S, (u) => HT + 28 + lift(u), (u) => HT + 58 + lift(u) * 1.12, -H, 32, C.black, _lmShade(C.black, 26), _lmShade(C.black, -6), C.line, C.gold);

      _toriiPlane(ctx, -H + PR, (c) => {
        c.lineJoin = 'round';
        const nukiV = -HT + 58;
        // GAKUZUKA strut + plaque
        c.fillStyle = C.red; c.fillRect(-7, -HT - 2, 14, 52);
        c.strokeRect(-7, -HT - 2, 14, 52);
        const pw = 46, ph = 58, py = -HT + 2;
        c.fillStyle = C.black; c.strokeStyle = C.gold; c.lineWidth = 3;
        c.beginPath(); c.rect(-pw / 2, py, pw, ph); c.fill(); c.stroke();
        c.strokeStyle = C.line; c.lineWidth = 1.5; c.strokeRect(-pw / 2 - 2.5, py - 2.5, pw + 5, ph + 5);
        c.fillStyle = C.gold;
        c.font = '900 22px "Cinzel Decorative", serif';
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('武', 0, py + 17); c.fillText('神', 0, py + 41);

        // SHIMENAWA rope sagging between the pillars, with zig-zag shide paper and chochin lanterns
        const r0 = -PX + PR + 2, r1 = PX - PR - 2, rv = nukiV + 30;
        c.strokeStyle = night ? '#8d7a52' : '#d9c48c'; c.lineWidth = 7;
        c.beginPath(); c.moveTo(r0, rv); c.quadraticCurveTo(0, rv + 30, r1, rv); c.stroke();
        c.strokeStyle = night ? '#5f5236' : '#a8925a'; c.lineWidth = 1.5;
        for (let u = r0 + 6; u < r1 - 6; u += 9) {
          const k = (u - r0) / (r1 - r0), y = rv + 4 * k * (1 - k) * 30;
          c.beginPath(); c.moveTo(u - 3, y - 3); c.lineTo(u + 3, y + 3); c.stroke();
        }
        for (const k of [0.2, 0.4, 0.6, 0.8]) {
          const u = r0 + (r1 - r0) * k, y = rv + 4 * k * (1 - k) * 30 + 3;
          c.fillStyle = '#ffffff'; c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 0.8;
          c.beginPath(); c.moveTo(u - 4, y); c.lineTo(u + 4, y); c.lineTo(u + 4, y + 7); c.lineTo(u - 2, y + 7); c.lineTo(u - 2, y + 14); c.lineTo(u + 4, y + 14); c.lineTo(u + 4, y + 21); c.lineTo(u - 4, y + 21); c.closePath(); c.fill(); c.stroke();
        }
        // lanterns hanging from the nuki
        for (const k of [0.1, 0.3, 0.7, 0.9]) {
          const u = -PX + (2 * PX) * k, top = nukiV + 9;
          const sw = Math.sin(t * 1.8 + k * 9) * 2.2;
          c.strokeStyle = C.gold; c.lineWidth = 1.2;
          c.beginPath(); c.moveTo(u, top); c.lineTo(u + sw, top + 12); c.stroke();
          if (night) {
            const g = c.createRadialGradient(u + sw, top + 24, 2, u + sw, top + 24, 34);
            g.addColorStop(0, 'rgba(255, 140, 90, 0.45)'); g.addColorStop(1, 'rgba(255, 140, 90, 0)');
            c.fillStyle = g; c.beginPath(); c.arc(u + sw, top + 24, 34, 0, Math.PI * 2); c.fill();
          }
          c.fillStyle = C.black; c.fillRect(u + sw - 5, top + 11, 10, 3); c.fillRect(u + sw - 5, top + 34, 10, 3);
          const lg = c.createLinearGradient(u + sw - 8, 0, u + sw + 8, 0);
          lg.addColorStop(0, night ? '#c2410c' : '#b91c1c'); lg.addColorStop(0.5, night ? '#fdba74' : '#ef4444'); lg.addColorStop(1, night ? '#9a3412' : '#7f1d1d');
          c.fillStyle = lg; c.strokeStyle = C.line; c.lineWidth = 1.2;
          c.beginPath(); c.ellipse(u + sw, top + 24, 8.5, 10.5, 0, 0, Math.PI * 2); c.fill(); c.stroke();
          c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 0.8;
          for (const dy of [-5, 0, 5]) { c.beginPath(); c.moveTo(u + sw - 7.5, top + 24 + dy); c.lineTo(u + sw + 7.5, top + 24 + dy); c.stroke(); }
        }
      });
    }

    // Beam from u0..u1 (world x) centred on world y = yC with the given depth; zb/zt give bottom/top heights along it
    function _lmBeam(ctx, u0, u1, zb, zt, yC, depth, front, top, end, line, trim) {
      const N = 28, yF = yC + depth / 2, yB = yC - depth / 2;
      const us = Array.from({ length: N + 1 }, (_, i) => u0 + (u1 - u0) * i / N);
      ctx.save();
      ctx.lineJoin = 'round'; ctx.strokeStyle = line; ctx.lineWidth = 2;
      // top face
      _lmPoly(ctx, us.map(u => [u, yF, zt(u)]).concat(us.slice().reverse().map(u => [u, yB, zt(u)])));
      ctx.fillStyle = top; ctx.fill(); ctx.stroke();
      // right end face (+x side faces the camera)
      _lmPoly(ctx, [[u1, yB, zt(u1)], [u1, yF, zt(u1)], [u1, yF, zb(u1)], [u1, yB, zb(u1)]]);
      ctx.fillStyle = end; ctx.fill(); ctx.stroke();
      // front face
      _lmPoly(ctx, us.map(u => [u, yF, zt(u)]).concat(us.slice().reverse().map(u => [u, yF, zb(u)])));
      ctx.fillStyle = front; ctx.fill(); ctx.stroke();
      // soft highlight band just under the top edge + shadow band at the bottom
      const band = (h0, h1, col) => {
        _lmPoly(ctx, us.map(u => [u, yF, zt(u) - h0]).concat(us.slice().reverse().map(u => [u, yF, zt(u) - h1])));
        ctx.fillStyle = col; ctx.fill();
      };
      band(2, 6, top);
      _lmPoly(ctx, us.map(u => [u, yF, zb(u) + 5]).concat(us.slice().reverse().map(u => [u, yF, zb(u) + 1])));
      ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fill();
      if (trim) { // gold end caps on the kasagi
        for (const u of [u0 + 3, u1 - 3]) {
          _lmPoly(ctx, [[u, yF + 0.5, zb(u) + 3], [u + (u < 0 ? 6 : -6), yF + 0.5, zb(u) + 3], [u + (u < 0 ? 6 : -6), yF + 0.5, zt(u) - 3], [u, yF + 0.5, zt(u) - 3]]);
          ctx.fillStyle = trim; ctx.fill();
        }
      }
      ctx.restore();
    }

    function _lmShade(hex, amt) {
      const n = parseInt(hex.slice(1), 16);
      const f = v => Math.max(0, Math.min(255, v + amt));
      return '#' + [f(n >> 16), f((n >> 8) & 255), f(n & 255)].map(v => v.toString(16).padStart(2, '0')).join('');
    }
    function _lmPoly(ctx, pts) {
      ctx.beginPath();
      pts.forEach((p, i) => { const q = toIso(p[0], p[1], p[2] || 0); if (i) ctx.lineTo(q.isoX, q.isoY); else ctx.moveTo(q.isoX, q.isoY); });
      ctx.closePath();
    }
    function _lmBox(ctx, x0, y0, x1, y1, z0, h, top, left, right, line) {
      const z1 = z0 + h;
      ctx.strokeStyle = line; ctx.lineWidth = 1.5;
      _lmPoly(ctx, [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]]); ctx.fillStyle = left; ctx.fill(); ctx.stroke();
      _lmPoly(ctx, [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]]); ctx.fillStyle = right; ctx.fill(); ctx.stroke();
      _lmPoly(ctx, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]); ctx.fillStyle = top; ctx.fill(); ctx.stroke();
    }
    // Vertical round post: screen-space cylinder with a lit stripe; topShift = sideways lean (world u) at the top
    function _lmCylinder(ctx, x, y, z0, z1, r, topShift, col, hi, line, lo) {
      const b = toIso(x, y, z0), tp = toIso(x + topShift * 0.5, y - topShift * 0.5, z1);
      const rb = r * 1.05, rt = r * 0.86;
      ctx.save();
      const g = ctx.createLinearGradient(b.isoX - rb, 0, b.isoX + rb, 0);
      g.addColorStop(0, lo || _lmShade(col, -40)); g.addColorStop(0.32, hi); g.addColorStop(0.55, col); g.addColorStop(1, lo || _lmShade(col, -50));
      ctx.fillStyle = g; ctx.strokeStyle = line; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(b.isoX - rb, b.isoY);
      ctx.lineTo(tp.isoX - rt, tp.isoY);
      ctx.ellipse(tp.isoX, tp.isoY, rt, rt * 0.5, 0, Math.PI, 0, false);
      ctx.lineTo(b.isoX + rb, b.isoY);
      ctx.ellipse(b.isoX, b.isoY, rb, rb * 0.5, 0, 0, Math.PI, false);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }
