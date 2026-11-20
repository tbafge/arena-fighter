    // ============================================================================
    // 12W. SHAPES LAND ART (PvE map, sunset only) + THE SHAPE ENEMIES (cubes & circles with eyes)
    //   Map: a floating 12-sided pastel platform at sunset, pinwheel tiles, four big geometric figures as
    //   cover, giant shapes floating in the sky. Enemies: iso cubes that turn to face you and spheres that
    //   roll, both with big cartoon eyes; squash & stretch, hit flash, tumble when launched, pop on KO.
    // ============================================================================
    const _SL = {
      ink: '#2a1638',
      L: (dx, dy, z) => ({ x: (dx - dy) * COS30, y: (dx + dy) * SIN30 - z * Z_SCALE }) // iso offset of a world vector
    };
    function _slRand(i) { const x = Math.sin(i * 91.17 + 3.71) * 43758.5453; return x - Math.floor(x); }

    // ---------------------------------------------------------------------------
    // BACKDROP (screen space): sunset sky, striped retro sun, low-poly hills, floating shapes, cloud sea
    // ---------------------------------------------------------------------------
    function drawShapesBackdrop(ctx, W, H) {
      const now = Date.now() * 0.001;
      const hz = H * 0.44;
      const sky = ctx.createLinearGradient(0, 0, 0, hz);
      sky.addColorStop(0, '#2b1b5e');
      sky.addColorStop(0.35, '#6a2c84');
      sky.addColorStop(0.62, '#d9487a');
      sky.addColorStop(0.84, '#ff8a5b');
      sky.addColorStop(1, '#ffd27a');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, hz + 2);

      // stars in the violet band
      ctx.fillStyle = '#fff3e0';
      for (let i = 0; i < 36; i++) {
        ctx.globalAlpha = 0.25 + 0.3 * (0.5 + 0.5 * Math.sin(now * 1.4 + i * 2.1));
        ctx.fillRect(_slRand(i) * W, _slRand(i + 50) * hz * 0.35, 1.6, 1.6);
      }
      ctx.globalAlpha = 1;

      // retro striped sun
      const sunX = W * 0.5, sunR = Math.min(W, H) * 0.14, sunY = hz - sunR * 0.18;
      const halo = ctx.createRadialGradient(sunX, sunY, sunR * 0.6, sunX, sunY, Math.max(W, H) * 0.5);
      halo.addColorStop(0, 'rgba(255, 210, 130, 0.6)');
      halo.addColorStop(0.3, 'rgba(255, 120, 120, 0.22)');
      halo.addColorStop(1, 'rgba(255, 100, 140, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, W, hz + 2);
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, W, hz); ctx.clip();
      const sg = ctx.createLinearGradient(0, sunY - sunR, 0, sunY + sunR);
      sg.addColorStop(0, '#fff6b8'); sg.addColorStop(0.5, '#ffb35c'); sg.addColorStop(1, '#ff5e7e');
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d9487a';
      for (let k = 0; k < 6; k++) {
        const y = sunY + sunR * (0.05 + k * 0.16);
        ctx.fillRect(sunX - sunR, y, sunR * 2, 2 + k * 1.4);
      }
      ctx.restore();

      // low-poly hills on the horizon (two layers of triangles)
      const hills = (seed, h, col, n) => {
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.moveTo(0, hz + 2);
        for (let i = 0; i <= n; i++) {
          const x = (i / n) * W;
          const y = hz - (i % 2 ? h * (0.45 + _slRand(seed + i) * 0.55) : h * 0.12 * _slRand(seed + i * 3));
          ctx.lineTo(x, y);
        }
        ctx.lineTo(W, hz + 2); ctx.closePath(); ctx.fill();
      };
      hills(10, H * 0.07, '#8a3a7e', 14);
      hills(40, H * 0.045, '#5a2668', 22);

      // giant floating shapes in the sky (slow bob + spin), drawn as soft flat silhouettes
      const sky3 = [
        { x: 0.12, y: 0.16, s: 0.07, k: 'tri', c: 'rgba(255, 196, 120, 0.55)', sp: 0.12 },
        { x: 0.84, y: 0.12, s: 0.06, k: 'sq', c: 'rgba(160, 140, 255, 0.5)', sp: -0.09 },
        { x: 0.3, y: 0.07, s: 0.035, k: 'ring', c: 'rgba(255, 170, 210, 0.6)', sp: 0 },
        { x: 0.7, y: 0.27, s: 0.04, k: 'tri', c: 'rgba(120, 230, 210, 0.45)', sp: -0.15 },
        { x: 0.94, y: 0.33, s: 0.03, k: 'dot', c: 'rgba(255, 240, 170, 0.6)', sp: 0 },
        { x: 0.05, y: 0.34, s: 0.03, k: 'sq', c: 'rgba(255, 150, 150, 0.5)', sp: 0.2 }
      ];
      for (let i = 0; i < sky3.length; i++) {
        const o = sky3[i], r = Math.min(W, H) * o.s;
        const x = o.x * W + Math.sin(now * 0.2 + i) * 10, y = o.y * H + Math.sin(now * 0.5 + i * 1.7) * 8;
        ctx.save(); ctx.translate(x, y); ctx.rotate(now * o.sp + i);
        ctx.fillStyle = o.c; ctx.strokeStyle = o.c; ctx.lineWidth = r * 0.28;
        ctx.beginPath();
        if (o.k === 'tri') { ctx.moveTo(0, -r); ctx.lineTo(r * 0.87, r * 0.5); ctx.lineTo(-r * 0.87, r * 0.5); ctx.closePath(); ctx.fill(); }
        else if (o.k === 'sq') { ctx.rect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4); ctx.fill(); }
        else if (o.k === 'ring') { ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); }
        else { ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
      }

      // below the horizon: a warm cloud sea with a soft retro grid
      const sea = ctx.createLinearGradient(0, hz, 0, H);
      sea.addColorStop(0, '#ff9a6b'); sea.addColorStop(0.18, '#c8507e'); sea.addColorStop(0.6, '#5b2a78'); sea.addColorStop(1, '#2a1a52');
      ctx.fillStyle = sea;
      ctx.fillRect(0, hz, W, H - hz);
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 190, 220, 0.18)'; ctx.lineWidth = 1.2;
      for (let i = 1; i < 14; i++) {
        const t = ((i + (now * 0.25) % 1) / 14);
        const y = hz + (H - hz) * t * t;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }
      for (let i = -12; i <= 12; i++) {
        ctx.beginPath(); ctx.moveTo(W / 2 + i * W * 0.02, hz); ctx.lineTo(W / 2 + i * W * 0.16, H); ctx.stroke();
      }
      ctx.restore();
      // puffy cloud band along the horizon
      ctx.fillStyle = 'rgba(255, 214, 200, 0.55)';
      for (let i = 0; i < 16; i++) {
        const span = W * 1.2;
        const cx = ((_slRand(i + 200) * span + now * 6) % span) - W * 0.1, cy = hz + 10 + _slRand(i + 300) * H * 0.06;
        const r = H * (0.025 + _slRand(i + 400) * 0.03);
        ctx.beginPath(); ctx.ellipse(cx, cy, r * 2.2, r, 0, 0, Math.PI * 2); ctx.fill();
      }
    }

    // ---------------------------------------------------------------------------
    // FLOOR (world space): floating dodecagon, pinwheel tiles, rings, centre emblem, back-row shapes
    // ---------------------------------------------------------------------------
    const SL_SIDES = 12;
    function _slVert(i, r) { const a = (i + 0.5) * Math.PI * 2 / SL_SIDES; const R = r / Math.cos(Math.PI / SL_SIDES); return [Math.cos(a) * R, Math.sin(a) * R]; }
    function _slPoly(ctx, pts, z = 0) {
      ctx.beginPath();
      pts.forEach((p, i) => { const q = toIso(p[0], p[1], p.length > 2 ? p[2] : z); if (i) ctx.lineTo(q.isoX, q.isoY); else ctx.moveTo(q.isoX, q.isoY); });
      ctx.closePath();
    }

    function drawShapesLandArena(ctx) {
      const now = Date.now() * 0.001;
      const R = SHAPES_RADIUS, T = 70;

      // giant background figures beyond the back edge (drawn first: always behind the platform)
      _slBackFigures(ctx, now);

      // platform sides (only the faces turned toward the camera)
      for (let i = 0; i < SL_SIDES; i++) {
        const a = _slVert(i, R), b = _slVert(i + 1, R);
        const nx = (a[0] + b[0]) / 2, ny = (a[1] + b[1]) / 2;
        if (nx + ny <= 0) continue;
        const lit = ny / R - nx / R;
        _slPoly(ctx, [[a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], -T], [a[0], a[1], -T]]);
        ctx.fillStyle = shadeHexColor('#9b6fd0', lit * 0.18 - 0.08);
        ctx.fill();
        ctx.strokeStyle = _SL.ink; ctx.lineWidth = 2; ctx.stroke();
        // a band of colour along the top lip
        _slPoly(ctx, [[a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], -16], [a[0], a[1], -16]]);
        ctx.fillStyle = i % 2 ? '#ffb4c8' : '#8de1d6';
        ctx.fill(); ctx.stroke();
      }
      // dripping crystal underside tips on the front faces
      for (let i = 0; i < SL_SIDES; i++) {
        const a = _slVert(i, R * 0.9), b = _slVert(i + 1, R * 0.9);
        if (a[0] + a[1] + b[0] + b[1] <= 0) continue;
        const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        const tip = toIso(mx, my, -T - 70 - (i % 3) * 25), l = toIso(a[0], a[1], -T), r = toIso(b[0], b[1], -T);
        ctx.fillStyle = i % 2 ? '#6d4aa8' : '#7f5bbd';
        ctx.beginPath(); ctx.moveTo(l.isoX, l.isoY); ctx.lineTo(r.isoX, r.isoY); ctx.lineTo(tip.isoX, tip.isoY); ctx.closePath();
        ctx.fill(); ctx.strokeStyle = _SL.ink; ctx.lineWidth = 1.6; ctx.stroke();
      }

      // top surface: pinwheel wedges
      const verts = []; for (let i = 0; i < SL_SIDES; i++) verts.push(_slVert(i, R));
      for (let i = 0; i < SL_SIDES; i++) {
        const a = verts[i], b = verts[(i + 1) % SL_SIDES];
        _slPoly(ctx, [[0, 0], a, b]);
        ctx.fillStyle = i % 2 ? '#ffe3c4' : '#ffd0cf';
        ctx.fill();
      }
      // rim tiles
      const Ri = R - 60;
      for (let i = 0; i < SL_SIDES; i++) {
        const a = verts[i], b = verts[(i + 1) % SL_SIDES], ai = _slVert(i, Ri), bi = _slVert(i + 1, Ri);
        for (let k = 0; k < 4; k++) {
          const t0 = k / 4, t1 = (k + 1) / 4, L = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
          _slPoly(ctx, [L(a, b, t0), L(a, b, t1), L(ai, bi, t1), L(ai, bi, t0)]);
          ctx.fillStyle = ['#8de1d6', '#c5b4ff', '#ffb4c8', '#ffe08a'][(i + k) % 4];
          ctx.fill();
          ctx.strokeStyle = 'rgba(42, 22, 56, 0.35)'; ctx.lineWidth = 1.2; ctx.stroke();
        }
      }
      // outline of the platform
      _slPoly(ctx, verts);
      ctx.strokeStyle = _SL.ink; ctx.lineWidth = 3; ctx.stroke();

      // concentric guide rings + centre emblem (circle, triangle, square)
      ctx.save();
      const c = toIso(0, 0, 0);
      ctx.translate(c.isoX, c.isoY); ctx.scale(1.2247, 0.7071);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 420, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([18, 14]); ctx.lineDashOffset = -now * 10;
      ctx.strokeStyle = 'rgba(217, 72, 122, 0.35)';
      ctx.beginPath(); ctx.arc(0, 0, 220, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.beginPath(); ctx.arc(0, 0, 120, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 7; ctx.lineJoin = 'round';
      ctx.strokeStyle = '#ff7aa8';
      ctx.beginPath(); ctx.arc(0, 0, 92, 0, Math.PI * 2); ctx.stroke();
      ctx.rotate(Math.PI / 4);
      ctx.strokeStyle = '#4fc8b8';
      ctx.beginPath(); ctx.moveTo(0, -70); ctx.lineTo(61, 35); ctx.lineTo(-61, 35); ctx.closePath(); ctx.stroke();
      ctx.strokeStyle = '#8b6ff0';
      ctx.strokeRect(-36, -36, 72, 72);
      ctx.restore();

      // little flat confetti decals scattered on the tiles
      for (let i = 0; i < 26; i++) {
        const a = _slRand(i + 600) * Math.PI * 2, r = 160 + _slRand(i + 700) * 440;
        const x = Math.cos(a) * r, y = Math.sin(a) * r;
        const p = toIso(x, y, 0);
        ctx.save(); ctx.translate(p.isoX, p.isoY); ctx.scale(1, 0.58); ctx.rotate(_slRand(i) * 6);
        ctx.fillStyle = ['rgba(141, 225, 214, 0.55)', 'rgba(197, 180, 255, 0.55)', 'rgba(255, 180, 200, 0.6)'][i % 3];
        const s = 9 + _slRand(i + 800) * 8;
        ctx.beginPath();
        if (i % 3 === 0) ctx.arc(0, 0, s * 0.7, 0, Math.PI * 2);
        else if (i % 3 === 1) ctx.rect(-s / 2, -s / 2, s, s);
        else { ctx.moveTo(0, -s * 0.7); ctx.lineTo(s * 0.6, s * 0.4); ctx.lineTo(-s * 0.6, s * 0.4); ctx.closePath(); }
        ctx.fill(); ctx.restore();
      }

      // back-edge corner posts: alternating mini cube / sphere / cone on the far vertices
      for (let i = 0; i < SL_SIDES; i++) {
        const v = _slVert(i, R - 24);
        if (v[0] + v[1] > -200) continue;
        _slMiniFigure(ctx, v[0], v[1], i, now);
      }
    }

    function _slMiniFigure(ctx, x, y, i, now) {
      const bob = Math.sin(now * 1.5 + i) * 4;
      const col = ['#ff7aa8', '#4fc8b8', '#8b6ff0', '#ffb347'][i % 4];
      const k = i % 3;
      _vShadow(ctx, x, y, 30, 0.3, 4);
      if (k === 0) { _vBox(ctx, x, y, 16, 16, 18 + bob, 32, col, _SL.ink, 1.6); }
      else if (k === 1) { _slSphere(ctx, x, y, 34 + bob, 18, col); }
      else { _slCone(ctx, x, y, 18, 18 + bob, 58 + bob, col); }
    }

    // big background figures behind the far edge
    function _slBackFigures(ctx, now) {
      const bob = (k) => Math.sin(now * 0.6 + k) * 10;
      _slPyramid(ctx, -620, -980, 150, 0, 300, '#c76b9e');
      _slSphere(ctx, 120, -1080, 230 + bob(1), 120, '#ffb06b');
      _vBox(ctx, -1060, -180, 85, 85, 40 + bob(2), 170, '#7b6fd8', _SL.ink, 2);
      _slCone(ctx, 780, -900, 90, 0, 260, '#4fc8b8');
    }

    // ---------- primitive solids ----------
    function _slSphere(ctx, x, y, z, r, col) {
      const c = toIso(x, y, z);
      const rs = r * 1.1;
      const g = ctx.createRadialGradient(c.isoX - rs * 0.35, c.isoY - rs * 0.4, rs * 0.1, c.isoX, c.isoY, rs);
      g.addColorStop(0, shadeHexColor(col, 0.45)); g.addColorStop(0.45, col); g.addColorStop(1, shadeHexColor(col, -0.4));
      ctx.fillStyle = g; ctx.strokeStyle = _SL.ink; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(c.isoX, c.isoY, rs, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      return { c, rs };
    }
    function _slCone(ctx, x, y, r, z0, z1, col) {
      const b = toIso(x, y, z0), t = toIso(x, y, z1);
      const rx = r * 1.2247, ry = r * 0.7071;
      const g = ctx.createLinearGradient(b.isoX - rx, 0, b.isoX + rx, 0);
      g.addColorStop(0, shadeHexColor(col, -0.1)); g.addColorStop(0.3, shadeHexColor(col, 0.25)); g.addColorStop(1, shadeHexColor(col, -0.4));
      ctx.fillStyle = g; ctx.strokeStyle = _SL.ink; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(t.isoX, t.isoY);
      ctx.lineTo(b.isoX + rx, b.isoY);
      ctx.ellipse(b.isoX, b.isoY, rx, ry, 0, 0, Math.PI, false);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    function _slPyramid(ctx, x, y, hw, z0, h, col) {
      const P = (dx, dy, z) => toIso(x + dx, y + dy, z);
      const apex = P(0, 0, z0 + h);
      const faces = [ // [corner a, corner b, shade]
        [[-hw, hw], [hw, hw], 0.05],   // +y (lit)
        [[hw, -hw], [hw, hw], -0.3]    // +x (shade)
      ];
      ctx.strokeStyle = _SL.ink; ctx.lineWidth = 2; ctx.lineJoin = 'round';
      for (const [a, b, k] of faces) {
        const pa = P(a[0], a[1], z0), pb = P(b[0], b[1], z0);
        ctx.beginPath(); ctx.moveTo(pa.isoX, pa.isoY); ctx.lineTo(pb.isoX, pb.isoY); ctx.lineTo(apex.isoX, apex.isoY); ctx.closePath();
        ctx.fillStyle = shadeHexColor(col, k); ctx.fill(); ctx.stroke();
      }
      return apex;
    }

    // ---------------------------------------------------------------------------
    // COVER FIGURES (obstacles, depth-sorted with fighters)
    // ---------------------------------------------------------------------------
    function drawShapesObstacle(ctx, ob) {
      const now = Date.now() * 0.001;
      const X = ob.x, Y = ob.y;
      _vShadow(ctx, X, Y, ob.radius * 1.5, 0.35, 10);
      if (ob.kind === 'PYRAMID') {
        _vBox(ctx, X, Y, 52, 52, 0, 10, '#e9d5ff', _SL.ink, 1.6);
        const apex = _slPyramid(ctx, X, Y, 46, 10, 130, '#ff8fb1');
        _slPyramidLady(ctx, X, Y, 46, 10, apex, now);
      } else if (ob.kind === 'CUBE_STACK') {
        _vBox(ctx, X, Y, 42, 42, 0, 62, '#7fd8cb', _SL.ink, 1.8);
        _vBox(ctx, X - 4, Y + 6, 30, 30, 62, 46, '#a99bff', _SL.ink, 1.8);
        _vBox(ctx, X + 2, Y - 2, 18, 18, 108, 30, '#ffd36b', _SL.ink, 1.8);
      } else if (ob.kind === 'ORB') {
        _vCyl(ctx, X, Y, 30, 0, 26, '#c5b4ff', { rTop: 24, ink: _SL.ink });
        const s = _slSphere(ctx, X, Y, 26 + 46 + Math.sin(now * 1.6) * 5, 42, '#ffb35c');
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(s.c.isoX, s.c.isoY, s.rs * 1.45, s.rs * 0.4, -0.2, 0, Math.PI * 2); ctx.stroke();
      } else {
        _vCyl(ctx, X, Y, 34, 0, 120, '#4fc8b8', { ink: _SL.ink });
        _vCyl(ctx, X, Y, 35, 40, 56, '#ff8fb1', { ink: _SL.ink, cap: false });
        _vCyl(ctx, X, Y, 35, 84, 98, '#ffe08a', { ink: _SL.ink, cap: false });
        _slCone(ctx, X, Y, 26, 120, 175, '#8b6ff0');
      }
    }

    // The pyramid is a classy lady having a nap: face painted in the plane of the lit (+y) face, so it follows
    // the slope; z's drift up from the tip.
    function _slPyramidLady(ctx, X, Y, hw, z0, apex, now) {
      const bl = toIso(X - hw, Y + hw, z0), br = toIso(X + hw, Y + hw, z0);
      const mx = (bl.isoX + br.isoX) / 2, my = (bl.isoY + br.isoY) / 2;
      ctx.save();
      // local frame: u across the face (-0.5..0.5 at the base), v from base (0) to tip (1)
      ctx.transform(br.isoX - bl.isoX, br.isoY - bl.isoY, apex.isoX - mx, apex.isoY - my, mx, my);
      const breathe = 1 + Math.sin(now * 1.3) * 0.012;
      ctx.scale(breathe, breathe);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const ink = '#3b1530';
      // blush
      ctx.fillStyle = 'rgba(255, 80, 130, 0.38)';
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 0.2, 0.25, 0.075, 0.035, 0, 0, Math.PI * 2); ctx.fill(); }
      // closed eyes (lids curve down) with three long lashes each
      ctx.strokeStyle = ink; ctx.lineWidth = 0.022;
      for (const s of [-1, 1]) {
        const ex = s * 0.15, ey = 0.33;
        ctx.beginPath(); ctx.moveTo(ex - 0.075, ey); ctx.quadraticCurveTo(ex, ey - 0.05, ex + 0.075, ey); ctx.stroke();
        ctx.lineWidth = 0.014;
        for (let k = 0; k < 3; k++) {
          const t = 0.25 + k * 0.25, lx = ex - 0.075 + 0.15 * t, ly = ey - 0.05 * 2 * t * (1 - t) * 2;
          const out = (k - 1) * 0.016 + s * 0.008; // fan out the same way on both eyes
          ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + out, ly - 0.032); ctx.stroke();
        }
        ctx.lineWidth = 0.022;
      }
      // small rosy smile
      ctx.strokeStyle = '#b4234f'; ctx.lineWidth = 0.02;
      ctx.beginPath(); ctx.moveTo(-0.045, 0.19); ctx.quadraticCurveTo(0, 0.155, 0.045, 0.19); ctx.stroke();
      // bow near the tip
      ctx.save(); ctx.translate(-0.075, 0.62); ctx.rotate(0.25);
      ctx.fillStyle = '#ffe3ef'; ctx.strokeStyle = ink; ctx.lineWidth = 0.012;
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(s * 0.09, 0.04); ctx.lineTo(s * 0.09, -0.04); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = '#ff5f9a';
      ctx.beginPath(); ctx.ellipse(0, 0, 0.022, 0.024, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
      ctx.restore();
      // z z z: three letters rising and fading from the tip, in a loop
      ctx.save();
      ctx.textAlign = 'center';
      for (let i = 0; i < 3; i++) {
        const k = ((now * 0.35 + i / 3) % 1);
        const size = 11 + k * 12;
        ctx.globalAlpha = Math.sin(k * Math.PI) * 0.95;
        ctx.font = `italic 700 ${size}px "Cinzel Decorative", serif`;
        const zx = apex.isoX + 10 + k * 34 + Math.sin(k * 6 + i) * 4, zy = apex.isoY - 6 - k * 46;
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(59, 21, 48, 0.85)'; ctx.strokeText('z', zx, zy);
        ctx.fillStyle = '#fff1f7'; ctx.fillText('z', zx, zy);
      }
      ctx.restore();
    }

    // ambient confetti (uses the shared sakura petal drift)
    function drawShapesMote(ctx, pet) {
      const k = Math.abs(Math.round(pet.size * 10)) % 3;
      ctx.rotate(pet.rot);
      ctx.fillStyle = ['rgba(255, 143, 177, 0.85)', 'rgba(127, 216, 203, 0.85)', 'rgba(255, 224, 138, 0.9)'][k];
      const s = pet.size * 0.8;
      ctx.beginPath();
      if (k === 0) ctx.rect(-s / 2, -s / 2, s, s);
      else if (k === 1) ctx.arc(0, 0, s * 0.5, 0, Math.PI * 2);
      else { ctx.moveTo(0, -s * 0.6); ctx.lineTo(s * 0.55, s * 0.4); ctx.lineTo(-s * 0.55, s * 0.4); ctx.closePath(); }
      ctx.fill();
    }

    // ---------------------------------------------------------------------------
    // THE SHAPE ENEMIES
    // ---------------------------------------------------------------------------
    const SHAPE_HURT_STATES = ['HITSTUN', 'LAUNCHED', 'WALL_SPLAT', 'GROUND_BOUNCE', 'DUNK_VICTIM_DIVE', 'DUNK_CRATER'];

    function drawShapeEnemy(ctx, f, sx, sy) {
      const bs = f.bodyScale || 1;
      const ko = f.state === 'KO';
      const pop = ko ? Math.min(1, f.popT / 26) : 0;
      if (pop >= 1) return;
      const hurt = SHAPE_HURT_STATES.includes(f.state);
      const flash = hurt && f.stateTimer < 4;

      // ground shadow + ring
      const g = toIso(f.x, f.y, 0);
      const sh = Math.max(0.35, 1 - f.z / 320);
      ctx.save();
      ctx.translate(g.isoX, g.isoY); ctx.scale(1, 0.5);
      ctx.fillStyle = `rgba(42, 12, 40, ${0.42 * (1 - pop)})`;
      ctx.beginPath(); ctx.arc(0, 0, 30 * bs * sh, 0, Math.PI * 2); ctx.fill();
      if (!ko) {
        ctx.strokeStyle = 'rgba(251, 113, 133, 0.85)'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(0, 0, 34 * bs * sh, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();

      ctx.save();
      ctx.translate(sx, sy);
      // squash & stretch around the feet; pop = puff up and fade
      const sq = f.squash || 0;
      let kx = 1 + sq * 0.32, ky = 1 - sq * 0.32;
      if (ko) { kx *= 1 + pop * 0.5; ky *= 1 + pop * 0.5; ctx.globalAlpha = 1 - pop; }
      // tumble while launched / slammed
      const tumble = (f.state === 'LAUNCHED' || f.state === 'DUNK_VICTIM_DIVE' || (ko && f.z > 2)) ? f.animTime * 0.22 * (f.slot % 2 ? 1 : -1) : 0;
      const half = (f.shapeKind === 'CUBE' ? 24 : 23) * bs;
      if (tumble) { ctx.translate(0, -half); ctx.rotate(tumble); ctx.translate(0, half); }
      ctx.scale(kx, ky);

      const col = flash ? '#ffffff' : f.shapeColor;
      const mood = ko ? 'ko' : (hurt ? 'hurt' : (f.state === 'SHAPE_ATK' ? 'mad' : 'calm'));
      if (f.shapeKind === 'CUBE') _drawCubeBody(ctx, f, half, col, mood);
      else if (f.shapeKind === 'TRIANGLE') _drawTriangleBody(ctx, f, half, col, mood);
      else _drawCircleBody(ctx, f, half, col, mood);
      ctx.restore();

      // pop confetti ring
      if (ko && pop > 0) {
        ctx.save();
        ctx.globalAlpha = 1 - pop;
        for (let i = 0; i < 8; i++) {
          const a = i * Math.PI / 4 + f.slot;
          const d = (20 + pop * 70) * bs;
          ctx.fillStyle = i % 2 ? f.shapeColor : '#fde68a';
          ctx.fillRect(sx + Math.cos(a) * d - 3, sy - half + Math.sin(a) * d * 0.7 - 3, 6, 6);
        }
        ctx.restore();
      }

      // HP bar once damaged
      if (!ko && f.hp < f.maxHp) {
        const w = 44 * bs, y = sy - half * 2 - 22 - (f.big ? 16 : 0);
        ctx.fillStyle = 'rgba(20, 8, 30, 0.8)';
        ctx.fillRect(sx - w / 2 - 1, y - 1, w + 2, 7);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(sx - w / 2, y, w * Math.max(0, f.displayDamageHp / f.maxHp), 5);
        ctx.fillStyle = '#fb7185';
        ctx.fillRect(sx - w / 2, y, w * Math.max(0, f.hp / f.maxHp), 5);
      }
      if (f.big && !ko) {
        ctx.font = `900 ${12}px "Rajdhani", sans-serif`; ctx.textAlign = 'center';
        ctx.lineWidth = 3; ctx.strokeStyle = '#1a0b24';
        const ny = sy - half * 2 - 28;
        ctx.strokeText(f.name, sx, ny); ctx.fillStyle = '#fde68a'; ctx.fillText(f.name, sx, ny);
      }
    }

    // Iso cube that turns to face its target; eyes painted on the front face
    function _drawCubeBody(ctx, f, h, col, mood) {
      const a = f.facing;
      const ca = Math.cos(a), sa = Math.sin(a);
      // corners (world offsets) around the vertical axis, counter-clockwise
      const C = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([u, v]) => [(u * ca - v * sa) * h, (u * sa + v * ca) * h]);
      const H2 = h * 2;
      const faces = [];
      for (let i = 0; i < 4; i++) {
        const p = C[i], q = C[(i + 1) % 4];
        const nx = (p[0] + q[0]) / 2 / h, ny = (p[1] + q[1]) / 2 / h;
        if (nx + ny <= 0.001) continue; // faces turned away from the camera
        faces.push({ p, q, nx, ny, depth: nx + ny });
      }
      faces.sort((m, n) => m.depth - n.depth);
      // the eyes go on the visible face that points most the way the cube is looking (always visible)
      let eyeFace = null, best = -Infinity;
      for (const fc of faces) { const d = fc.nx * ca + fc.ny * sa; if (d > best) { best = d; eyeFace = fc; } }
      ctx.lineJoin = 'round';
      ctx.strokeStyle = _SL.ink; ctx.lineWidth = 2.4;
      const L = _SL.L;
      for (const fc of faces) {
        const b0 = L(fc.p[0], fc.p[1], 0), b1 = L(fc.q[0], fc.q[1], 0), t1 = L(fc.q[0], fc.q[1], H2), t0 = L(fc.p[0], fc.p[1], H2);
        ctx.beginPath(); ctx.moveTo(b0.x, b0.y); ctx.lineTo(b1.x, b1.y); ctx.lineTo(t1.x, t1.y); ctx.lineTo(t0.x, t0.y); ctx.closePath();
        ctx.fillStyle = col === '#ffffff' ? col : shadeHexColor(col, 0.06 * fc.ny - 0.3 * Math.max(0, fc.nx) - 0.02);
        ctx.fill(); ctx.stroke();
        if (fc === eyeFace) {
          // pupils lean toward the side it is really looking at (face tangent = edge direction p -> q)
          const tx = (fc.q[0] - fc.p[0]) / (2 * h), ty = (fc.q[1] - fc.p[1]) / (2 * h);
          _faceOnQuad(ctx, b0, b1, t0, mood, f, Math.max(-1, Math.min(1, (tx * ca + ty * sa) * 1.6)));
        }
      }
      // top
      ctx.beginPath();
      C.forEach((c, i) => { const t = L(c[0], c[1], H2); if (i) ctx.lineTo(t.x, t.y); else ctx.moveTo(t.x, t.y); });
      ctx.closePath();
      ctx.fillStyle = col === '#ffffff' ? col : shadeHexColor(col, 0.22);
      ctx.fill(); ctx.stroke();
      // shine
      const tc = L(0, 0, H2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.beginPath(); ctx.ellipse(tc.x - h * 0.3, tc.y, h * 0.35, h * 0.14, -0.3, 0, Math.PI * 2); ctx.fill();
      if (f.big) _drawCrown(ctx, tc.x, tc.y + 2, h * 0.9);
    }

    // eyes + mouth drawn in the face's own plane (b0 = bottom-left, b1 = bottom-right, t0 = top-left)
    function _faceOnQuad(ctx, b0, b1, t0, mood, f, look = 0) {
      ctx.save();
      ctx.transform(b1.x - b0.x, b1.y - b0.y, t0.x - b0.x, t0.y - b0.y, b0.x, b0.y);
      // unit square: u right, v up (v=1 is the top edge) -> flip v so we draw with y up
      ctx.translate(0, 1); ctx.scale(1, -1);
      _drawEyes(ctx, 0.5 + look * 0.08, 0.62, 0.17, 0.2, mood, f, 0.03, look);
      ctx.restore();
    }

    // Two cartoon eyes centred at (cx, cy) in a local frame where y points UP (unit = face size)
    function _drawEyes(ctx, cx, cy, gap, r, mood, f, lw, look = 0) {
      ctx.lineWidth = lw; ctx.strokeStyle = _SL.ink; ctx.lineCap = 'round';
      for (const s of [-1, 1]) {
        const ex = cx + s * gap;
        if (mood === 'ko') { // X X
          ctx.beginPath();
          ctx.moveTo(ex - r * 0.55, cy - r * 0.55); ctx.lineTo(ex + r * 0.55, cy + r * 0.55);
          ctx.moveTo(ex - r * 0.55, cy + r * 0.55); ctx.lineTo(ex + r * 0.55, cy - r * 0.55);
          ctx.stroke(); continue;
        }
        if (mood === 'hurt') { // > <
          ctx.beginPath();
          ctx.moveTo(ex - s * r * 0.6, cy + r * 0.5); ctx.lineTo(ex + s * r * 0.4, cy); ctx.lineTo(ex - s * r * 0.6, cy - r * 0.5);
          ctx.stroke(); continue;
        }
        const blink = f.blinkTimer < 0;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.ellipse(ex, cy, r * 0.62, blink ? r * 0.12 : r * 0.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        if (!blink) {
          ctx.fillStyle = _SL.ink;
          const wob = Math.sin(f.animTime * 0.07 + s) * r * 0.08;
          const px = ex + s * r * 0.08 * (1 - Math.abs(look)) + look * r * 0.3 + wob;
          ctx.beginPath(); ctx.ellipse(px, cy - r * 0.12, r * 0.3, r * 0.4, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(px - r * 0.1, cy, r * 0.11, 0, Math.PI * 2); ctx.fill();
        }
        if (mood === 'mad') { // angry brows
          ctx.beginPath(); ctx.moveTo(ex - s * r * 0.7, cy + r * 1.15); ctx.lineTo(ex + s * r * 0.5, cy + r * 0.75); ctx.stroke();
        }
      }
      // mouth
      ctx.beginPath();
      if (mood === 'mad') { ctx.moveTo(cx - gap * 0.6, cy - r * 1.45); ctx.lineTo(cx + gap * 0.6, cy - r * 1.45); }
      else if (mood === 'ko' || mood === 'hurt') { ctx.ellipse(cx, cy - r * 1.5, gap * 0.35, r * 0.35, 0, 0, Math.PI * 2); }
      else { ctx.arc(cx, cy - r * 1.05, gap * 0.45, Math.PI * 1.15, Math.PI * 1.85); }
      ctx.stroke();
    }

    // Sphere that rolls: shaded ball, a rolling band, eyes where it is facing
    function _drawCircleBody(ctx, f, R, col, mood) {
      const L = _SL.L;
      const c = L(0, 0, R);
      const rs = R * 1.12;
      const g = ctx.createRadialGradient(c.x - rs * 0.38, c.y - rs * 0.42, rs * 0.08, c.x, c.y, rs);
      if (col === '#ffffff') { g.addColorStop(0, '#fff'); g.addColorStop(1, '#f1f5f9'); }
      else { g.addColorStop(0, shadeHexColor(col, 0.5)); g.addColorStop(0.45, col); g.addColorStop(1, shadeHexColor(col, -0.38)); }
      ctx.fillStyle = g; ctx.strokeStyle = _SL.ink; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(c.x, c.y, rs, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // rolling band: a great circle across the direction of travel, phase = roll angle
      ctx.save();
      ctx.beginPath(); ctx.arc(c.x, c.y, rs - 1, 0, Math.PI * 2); ctx.clip();
      const dir = L(Math.cos(f.facing), Math.sin(f.facing), 0);
      const sAng = Math.atan2(dir.y, dir.x);
      ctx.translate(c.x, c.y); ctx.rotate(sAng);
      const ph = Math.cos(f.rollA || 0);
      ctx.strokeStyle = col === '#ffffff' ? '#e2e8f0' : shadeHexColor(col, 0.3);
      ctx.lineWidth = rs * 0.22;
      ctx.beginPath(); ctx.ellipse(rs * Math.sin(f.rollA || 0) * 0.15, 0, Math.max(1, rs * Math.abs(ph)), rs, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      // eyes on the side it faces (hidden when it faces away from you)
      // eyes sit where it looks, pulled toward the camera so they never vanish behind the ball
      const fa = Math.cos(f.facing), fb = Math.sin(f.facing);
      const toward = (fa + fb) / Math.SQRT2; // >0: facing the camera
      const pull = toward < 0.35 ? (0.35 - toward) * 0.9 : 0;
      let ea = fa + pull / Math.SQRT2 * 1.4, eb = fb + pull / Math.SQRT2 * 1.4;
      const el = Math.hypot(ea, eb) || 1; ea /= el; eb /= el;
      const e = L(ea * R * 0.62, eb * R * 0.62, R * 1.1);
      const side = (fa - fb) / Math.SQRT2; // screen-horizontal component of the look direction
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.scale(R * 1.15 * (0.75 + 0.25 * Math.max(0, toward)), -R * 1.15);
      _drawEyes(ctx, 0, 0, 0.36, 0.32, mood, f, 0.06, Math.max(-1, Math.min(1, side * 1.2)));
      ctx.restore();
      // glossy highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.beginPath(); ctx.ellipse(c.x - rs * 0.4, c.y - rs * 0.5, rs * 0.22, rs * 0.12, -0.6, 0, Math.PI * 2); ctx.fill();
      if (f.big) _drawCrown(ctx, c.x, c.y - rs + 4, R * 0.8);
    }

    // Endless' rare Golden Triangle: a shiny gold pyramid with a glow, sparkles and eyes (worth 100 coins)
    function _drawTriangleBody(ctx, f, R, col, mood) {
      const t = f.animTime || 0, bob = Math.sin(t * 0.12) * 2;
      const top = -R * 2.5 + bob, w = R * 1.25, base = -2 + bob * 0.3;
      ctx.save();
      ctx.shadowColor = '#fde047'; ctx.shadowBlur = 18 + Math.sin(t * 0.1) * 6;
      const g = ctx.createLinearGradient(-w, top, w, base);
      if (col === '#ffffff') { g.addColorStop(0, '#fff'); g.addColorStop(1, '#fef9c3'); }
      else { g.addColorStop(0, '#fff7c2'); g.addColorStop(0.35, '#facc15'); g.addColorStop(0.7, '#eab308'); g.addColorStop(1, '#a16207'); }
      ctx.fillStyle = g; ctx.strokeStyle = _SL.ink; ctx.lineWidth = 2.4; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(0, top); ctx.lineTo(w, base); ctx.lineTo(-w, base); ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = _SL.ink; ctx.lineWidth = 2.4; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(0, top); ctx.lineTo(w, base); ctx.lineTo(-w, base); ctx.closePath(); ctx.stroke();
      ctx.fillStyle = 'rgba(161, 98, 7, 0.35)'; // shaded right face
      ctx.beginPath(); ctx.moveTo(0, top); ctx.lineTo(w, base); ctx.lineTo(w * 0.25, base); ctx.closePath(); ctx.fill();
      ctx.save(); // a shine sweeping across
      ctx.beginPath(); ctx.moveTo(0, top); ctx.lineTo(w, base); ctx.lineTo(-w, base); ctx.closePath(); ctx.clip();
      const sx = ((t * 1.6) % (w * 5)) - w * 2.5;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)'; ctx.beginPath(); ctx.moveTo(sx, top); ctx.lineTo(sx + 6, top); ctx.lineTo(sx - 14, base); ctx.lineTo(sx - 20, base); ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.save(); ctx.translate(0, base - R * 0.75); ctx.scale(R * 1.0, -R * 1.0);
      _drawEyes(ctx, 0, 0, 0.32, 0.28, mood, f, 0.06, 0);
      ctx.restore();
      for (let k = 0; k < 4; k++) { // sparkles
        const a = t * 0.05 + k * Math.PI / 2, x = Math.cos(a) * w * 1.3, y = top * 0.55 + Math.sin(a * 1.3) * R;
        const r = 2.5 + (k % 2) * 1.5;
        ctx.fillStyle = k % 2 ? '#ffffff' : '#fde047'; ctx.beginPath();
        ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r); ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill();
      }
    }

    function _drawCrown(ctx, x, y, w) {
      ctx.save();
      ctx.fillStyle = '#facc15'; ctx.strokeStyle = _SL.ink; ctx.lineWidth = 2; ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(x - w / 2, y); ctx.lineTo(x - w / 2, y - w * 0.32); ctx.lineTo(x - w / 4, y - w * 0.12);
      ctx.lineTo(x, y - w * 0.45); ctx.lineTo(x + w / 4, y - w * 0.12); ctx.lineTo(x + w / 2, y - w * 0.32); ctx.lineTo(x + w / 2, y);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f472b6';
      ctx.beginPath(); ctx.arc(x, y - w * 0.12, w * 0.07, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Shapes are Fighters for the game logic, but they are drawn here instead of with the humanoid rig
    drawDonghuaFighter = (function (base) {
      return function (ctx, f, x, y, scale, isGhost) {
        if (f && f.isShape) { if (!isGhost) drawShapeEnemy(ctx, f, x, y); return; }
        return base.apply(this, arguments);
      };
    })(drawDonghuaFighter);
