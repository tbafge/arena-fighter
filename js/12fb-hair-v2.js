    // ============================================================================
    // 12FB. HAIR V2 (male, behind ART_UPGRADE.hairV2): much more detailed hair on every hairstyle.
    //   The hairstyles are built from shared pieces (12f drawCelLock / drawSoftFringe); upgrading those pieces
    //   details all of them at once:
    //   - every lock: ~12 fine strands from the roots to the tip in 3 tones, a darker root, a jagged anime shine
    //     band about a third of the way down, and 1-2 flyaway hairs escaping at the tip;
    //   - fringes: 4 strands per clump, shine streaks, thin wisps hanging between the clumps;
    //   - big hair masses drawn as plain shapes (crowns, caps): a fine strand texture (12n hair fill pass).
    //   Then individual hairstyles get reshaped one by one (more locks / bangs) on top of this.
    // ============================================================================
    Object.assign(ART_UPGRADE, { hairV2: false });
    function _hairV2On() { return typeof ART_UPGRADE !== 'undefined' && ART_UPGRADE.hairV2 && _artMaleDraw; }
    // tiny deterministic jitter per strand (no randomness: the same every frame)
    const _hv2j = k => (Math.sin(k * 12.9898 + 4.1) * 43758.5453) % 1;

    // One lock: root edge A -> B, tip T. Strands fan from the root edge to the tip.
    function _hairV2Lock(ctx, path, ax, ay, bx, by, tx, ty, C) {
      ctx.save();
      ctx.clip(path);
      ctx.lineCap = 'round';
      const mx = (ax + bx) / 2, my = (ay + by) / 2;
      // darker roots fading toward the tip
      const rg = ctx.createLinearGradient(mx, my, tx, ty);
      rg.addColorStop(0, C.deep + 'b0'); rg.addColorStop(0.3, C.deep + '00');
      ctx.fillStyle = rg; ctx.fill(path);
      const N = 12;
      for (let k = 1; k < N; k++) {
        const s = k / N, j = _hv2j(k) - 0.5;
        const rx = ax + (bx - ax) * s, ry = ay + (by - ay) * s;
        const ex = tx + (bx - ax) * (s - 0.5) * 0.3 + j * 0.8, ey = ty + (by - ay) * (s - 0.5) * 0.3 + j * 0.5;
        const cx = (rx + ex) / 2 + (k % 2 ? 1.4 : -1.4) + j * 1.2, cy = (ry + ey) / 2;
        const tone = k % 3;
        ctx.strokeStyle = tone === 0 ? C.deep : tone === 1 ? C.dark : C.light;
        ctx.globalAlpha = tone === 2 ? 0.32 : 0.5;
        ctx.lineWidth = tone === 2 ? 0.3 : 0.38 + (k % 2) * 0.1;
        ctx.beginPath(); ctx.moveTo(rx, ry); ctx.quadraticCurveTo(cx, cy, ex, ey); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    }

    // Fringe (inside its clip): more strands per clump + shine streaks near the top
    function _hairV2Fringe(ctx, tips, notches, sweep, top, x0, x1, C) {
      ctx.lineCap = 'round';
      tips.forEach((t, i) => {
        const tx = t[0] + sweep * 0.6;
        [-1.5, -0.5, 0.5, 1.4].forEach((off, k) => {
          const tone = (i + k) % 3;
          ctx.strokeStyle = tone === 0 ? C.deep : tone === 1 ? C.dark : C.light;
          ctx.globalAlpha = tone === 2 ? 0.35 : 0.5; ctx.lineWidth = tone === 2 ? 0.3 : 0.4;
          ctx.beginPath();
          ctx.moveTo(tx + off - sweep * 0.8 - (tx - (x0 + x1) / 2) * 0.25, top + 1.2);
          ctx.quadraticCurveTo(tx + off * 0.8 - sweep * 0.2 + (k % 2 ? 0.6 : -0.6), (top + t[1]) / 2, tx + off * 0.4 + sweep * 0.1, t[1] - 0.6);
          ctx.stroke();
        });
        // shine streaks
        for (let k = 0; k < 3; k++) {
          const x = tx - 1.2 + k * 1.1 - sweep * 0.5 - (tx - (x0 + x1) / 2) * 0.2, y = top + 3.0 + (k % 2) * 0.7;
          ctx.strokeStyle = k === 1 ? 'rgba(255, 255, 255, 0.5)' : C.light; ctx.globalAlpha = 0.6; ctx.lineWidth = 0.5;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + sweep * 0.08 + 0.15, y + 1.5 + (k % 2) * 0.5); ctx.stroke();
        }
      });
      ctx.globalAlpha = 1;
    }
    // thin wisps hanging between the fringe clumps (outside the clip)
    function _hairV2Wisps(ctx, tips, notches, sweep, ink) {
      ctx.save(); ctx.strokeStyle = ink; ctx.lineCap = 'round'; ctx.lineWidth = 0.32; ctx.globalAlpha = 0.75;
      ctx.beginPath();
      for (let i = 1; i < notches.length - 1; i += 2) {
        const [x, y] = notches[i];
        ctx.moveTo(x, y + 0.6); ctx.quadraticCurveTo(x + sweep * 0.2 + 0.4, y + 2.4, x + sweep * 0.35 - 0.2, y + 4.2);
      }
      ctx.stroke(); ctx.restore();
    }

    // Strands flowing out from the crown (head frame: crown at about (-1, -15)), for plain hair masses — used by
    // the 12n hair fill pass, clipped to each mass. Outward and downward, gently curving, in 3 tones.
    function hairV2CrownStrands(ctx, base) {
      const deep = shadeHexColor(base, -0.3), dark = shadeHexColor(base, -0.15), light = shadeHexColor(base, 0.3);
      ctx.lineCap = 'round';
      // never past the head: some hair fills are thin open shapes, and a long strand clipped to one shows as a stray line
      ctx.beginPath(); ctx.arc(-1, -6, 17, 0, Math.PI * 2); ctx.clip();
      const N = 16;
      for (let k = 0; k < N; k++) {
        const j = _hv2j(k + 40) - 0.5;
        const a = Math.PI * (0.06 + 0.88 * k / (N - 1)) + j * 0.08;   // right ... down ... left
        const r0 = 2.5 + (k % 3), r1 = 34 + j * 10;
        const cx0 = -1 + Math.cos(a) * r0, cy0 = -15 + Math.sin(a) * r0 * 0.6;
        const ex = -1 + Math.cos(a) * r1, ey = -15 + Math.sin(a) * r1;
        const bend = (k % 2 ? 1 : -1) * 2.2;
        const tone = k % 3;
        ctx.strokeStyle = tone === 0 ? deep : tone === 1 ? dark : light;
        ctx.globalAlpha = tone === 2 ? 0.3 : 0.42; ctx.lineWidth = tone === 2 ? 0.32 : 0.42;
        ctx.beginPath(); ctx.moveTo(cx0, cy0);
        ctx.quadraticCurveTo((cx0 + ex) / 2 - Math.sin(a) * bend, (cy0 + ey) / 2 + Math.cos(a) * bend, ex, ey);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // ---------- PER-STYLE EXTRA LOCKS (male, FRONT layer, head frame) ----------
    // A tapered lock along a curved centre line (root -> control -> tip): gradient fill (darker root, lighter tip),
    // 2-3 inner strands, inked sides (never across the root), a shine streak.
    function _hv2Taper(ctx, x0, y0, cx, cy, x1, y1, w, C, ink, lw = 0.6) {
      const N = 12, L = [], R = [];
      const P = t => [(1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1, (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1];
      for (let i = 0; i <= N; i++) {
        const t = i / N, [px, py] = P(t), [qx, qy] = P(Math.min(1, t + 0.02)), [rx, ry] = P(Math.max(0, t - 0.02));
        let dx = qx - rx, dy = qy - ry; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
        const ww = w * (1 - t * 0.92) * (t < 0.15 ? 0.8 + t * 1.3 : 1);
        L.push([px - dy * ww, py + dx * ww]); R.push([px + dy * ww, py - dx * ww]);
      }
      const path = new Path2D(); path.moveTo(L[0][0], L[0][1]);
      L.forEach(p => path.lineTo(p[0], p[1])); for (let i = R.length - 1; i >= 0; i--) path.lineTo(R[i][0], R[i][1]); path.closePath();
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, C.dark); g.addColorStop(0.45, C.base); g.addColorStop(1, C.light);
      ctx.fillStyle = g; ctx.fill(path);
      ctx.save(); ctx.clip(path); ctx.lineCap = 'round';
      [-0.4, 0.15, 0.55].forEach((o, k) => {
        ctx.strokeStyle = k === 1 ? C.light : C.deep; ctx.globalAlpha = k === 1 ? 0.45 : 0.5; ctx.lineWidth = 0.28;
        ctx.beginPath();
        for (let i = 1; i <= N; i++) { const t = i / N, a = L[i], b = R[i], f = 0.5 + o * (1 - t); const x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f; if (i === 1) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
        ctx.stroke();
      });
      ctx.restore();
      ctx.strokeStyle = ink; ctx.lineWidth = lw; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(L[1][0], L[1][1]); for (let i = 2; i < L.length; i++) ctx.lineTo(L[i][0], L[i][1]);
      for (let i = R.length - 1; i >= 1; i--) ctx.lineTo(R[i][0], R[i][1]); ctx.stroke();
    }

    // [rootX, rootY, ctrlX, ctrlY, tipX, tipY, width]; tips follow the hair sway
    const HAIR_V2_MALE_LOCKS = {
      0: [ // Shaggy Wolf-Cut: choppy bangs, temple strands, crown spikes
        [-6, -11, -6.5, -6, -7, 0, 1.3], [-3.5, -11.5, -3.8, -6, -4.6, 1.5, 1.4], [-1, -12, -1, -6, -1.6, -0.5, 1.3], [1.5, -12, 2, -6, 1.8, 1.8, 1.4],
        [4, -11.5, 4.6, -6, 5, 0.5, 1.3], [6.5, -11, 7.4, -6, 8, -0.5, 1.2], [8.6, -10, 9.6, -5, 10.2, 1.5, 1.0],
        [-9, -6, -10.2, 0, -9.6, 6, 1.2], [9.6, -6, 10.8, 0, 10.4, 5, 1.0], [-2, -14, -4, -17, -7, -18.5, 1.2], [1, -14.5, 2, -18, 0, -20, 1.1]],
      1: [ // High Warrior Tail: centre-parted face-framing strands
        [-1, -12, -6, -6, -8.4, 9, 1.6], [0.5, -12, -4, -5, -6.2, 5, 1.2], [2.5, -12, 7.5, -6, 9.6, 8, 1.5], [1.6, -12, 5, -5, 6.2, 3, 1.1], [0.8, -11, 0.2, -5, 1.2, 0, 0.6]],
      2: [ // Wuxia Half-Up Crown: parted bangs + long side strands
        [-1.5, -12, -7.5, -5, -9.4, 14, 1.5], [2.8, -12, 8.6, -4, 10.4, 13, 1.4], [0.2, -11.5, -2, -6, -3, -1, 0.9], [1.6, -11.5, 3.6, -6, 4.6, -0.5, 0.9]],
      3: [ // Layered Curtain Fade: centre part, curtains sweeping out to the temples
        [0.5, -12.5, -3, -9, -7, -3, 1.5], [0.5, -12.5, -1, -8, -4.5, -0.5, 1.2], [1.5, -12.5, 5, -9, 8.6, -3, 1.5], [1.5, -12.5, 3, -8, 6, -0.5, 1.2], [-0.2, -12, -0.6, -8, -1.6, -3, 0.8]],
      4: [ // Long Sovereign Mane: long wavy face framing + a few bangs + fuller ahoge
        [-2, -12, -8, -4, -9.6, 12, 1.7], [3, -12, 9, -3, 10.6, 12, 1.6], [0, -12, -2, -7, -3.2, -1, 1.1], [1.8, -12, 4, -7, 5.2, -1.5, 1.1], [0, -15, 2, -20, 5, -21, 0.9]],
      5: [ // Samurai Topknot Bun: slicked, a few loose wisps + sideburn
        [-4, -11, -5.5, -6, -5, -1, 0.6], [5.5, -11, 6.6, -6, 6.2, -1.5, 0.55], [-8.6, -6, -9.4, -2, -9, 2.2, 1.0]],
      6: [ // Two-Block Undercut: textured short fringe on top
        [-4, -12, -4.4, -8, -5, -5, 1.3], [-1.2, -12.5, -1.2, -8.5, -1.6, -4.5, 1.3], [1.6, -12.5, 2, -8.5, 2, -4, 1.3], [4.4, -12, 5.2, -8, 5.8, -4.6, 1.2], [7, -11.5, 8, -8, 8.6, -5.2, 1.0]],
      8: [ // Slicked Protagonist Flow: swept back, two loose hero strands over the forehead
        [1.4, -5.8, -0.6, -2.0, -1.0, 2.6, 1.0], [2.6, -5.8, 2.4, -1.6, 1.4, 3.4, 0.75]],
      9: [ // Modern Mullet Wolf-Fade: choppy short bangs
        [-5, -11.5, -5.4, -7, -6, -2, 1.3], [-2.2, -12, -2.4, -7, -3, -1, 1.3], [0.6, -12, 0.8, -7, 0.6, -1.5, 1.3], [3.4, -12, 4, -7, 4.4, -1, 1.2], [6.2, -11.5, 7, -7, 7.6, -2, 1.1]]
    };
    function hairV2StyleExtras(ctx, hId, sway, breeze, C) {
      if (HAIR_V2_FRONTS[hId]) return;   // seamless front styles carry everything themselves
      const locks = HAIR_V2_MALE_LOCKS[hId];
      if (!locks) return;
      ctx.save(); ctx.lineCap = 'round';
      const sw = sway * 0.12 + breeze * 0.25;
      for (const [x0, y0, cx, cy, x1, y1, w] of locks) {
        const reach = Math.max(0, Math.min(1, (y1 - y0) / 20)); // longer locks swing more
        _hv2Taper(ctx, x0, y0, cx + sw * 0.5 * reach, cy, x1 + sw * reach, y1, w, C, C.ink);
      }
      // shaved sides (undercut / mullet fade): short dashes above the ear
      if (hId === 6 || hId === 9) {
        ctx.strokeStyle = C.deep; ctx.globalAlpha = 0.55; ctx.lineWidth = 0.3;
        ctx.beginPath();
        for (let k = 0; k < 14; k++) { const x = -9.6 + (k % 7) * 0.45, y = -7 + Math.floor(k / 7) * 2.2 + (k % 2) * 0.6; ctx.moveTo(x, y); ctx.lineTo(x - 0.15, y + 1.1); }
        ctx.stroke();
      }
      ctx.restore();
    }

    // ---------- MALE 7 · TOUSLED STREET FLOW (HAIR V2): no rounded quiff domes — a crown of separate pointed locks
    // flicking in different directions (breaking the round silhouette), messy uneven bangs (from the extras list),
    // strands over the temples flicking out. Airy and loose.
    // ---------- SEAMLESS FRONT (HAIR V2, male): the Tousled Street Flow recipe shared by every reworked style.
    // One smooth crown clips everything (an even top); soft crown locks; ONE connected fringe whose lower edge is a
    // row of rounded points joined by dips (no loose spikes); soft strand lines inside; side locks hugging the head;
    // the top contour drawn last at full ink. Each style only changes its fringe points / dips and side locks.
    function hairV2Front(ctx, sway, breeze, C, spec) {
      const s = sway * 0.1 + breeze * 0.3;
      const line = 'rgba(27, 20, 36, 0.78)';
      const blend = Object.assign({}, C, { dark: C.base });                        // roots match the hair under them
      const back = Object.assign({}, C, { base: C.dark, dark: C.dark, light: C.base });
      const lock = (a, col) => _hv2Taper(ctx, a[0], a[1], a[2] + s * 0.3, a[3], a[4] + s * 0.8, a[5], a[6], col || blend, line, 0.77);
      const dome = new Path2D();
      dome.moveTo(-13.4, 8); dome.lineTo(-11.8, 5.0);
      dome.bezierCurveTo(-14.4, -4.2, -13.8, -17.8, -0.4, -17.5);
      dome.bezierCurveTo(11.6, -17.2, 12.8, -9.2, 11.4, -3.8);
      dome.lineTo(13.6, 8); dome.closePath();
      ctx.save(); ctx.clip(dome);
      [[-7.2, -14.6, -12.4, -11.4, -12.0, -3.0, 3.0], [5.8, -14.4, 11.2, -11.4, 10.8, -3.4, 2.6]]   // no ink: they run along the contour
        .forEach(a => _hv2Taper(ctx, a[0], a[1], a[2] + s * 0.3, a[3], a[4] + s * 0.8, a[5], a[6], back, 'rgba(0, 0, 0, 0)', 0.1));
      // the crown: different per style (messy locks, a visible part, swept back toward a tail, or a whorl)
      const crown = spec.crown || 'messy';
      if (crown !== 'messy') {
        // crown locks of the seamless styles: flat colour + faint edges, so their ends melt into the fringe
        const flat = Object.assign({}, C, { dark: C.base, light: C.base });
        var lockC = (a) => _hv2Taper(ctx, a[0], a[1], a[2] + s * 0.3, a[3], a[4] + s * 0.8, a[5], a[6], flat, 'rgba(27, 20, 36, 0.32)', 0.5);
      }
      if (crown === 'messy') {
        [[-2.2, -15.6, -9.2, -15.0, -10.2, -8.0, 2.9], [2.4, -15.6, 8.6, -15.2, 9.2, -8.4, 2.8]].forEach(a => lock(a));
      } else if (crown === 'choppy') {          // short layered pieces all over the top
        [[-6.4, -16.2, -9.6, -13.8, -11.0, -9.6, 1.9], [-2.0, -17.2, -4.6, -14.6, -6.2, -10.8, 1.9], [2.2, -17.2, 4.4, -14.8, 5.4, -11.0, 1.9],
         [6.4, -16.0, 9.0, -13.4, 10.4, -9.8, 1.8], [0.2, -17.4, -0.6, -15.0, -1.2, -12.2, 1.6]].forEach(a => lockC(a));
      } else if (crown === 'part') {            // a clean part line; the hair falls away from it to both sides
        const p = spec.part || 0, lean = spec.lean || 0;
        [[p - 0.4, -17.0, p - 6.0 - lean, -17.2, p - 11.0, -9.0, 3.0], [p + 0.4, -17.0, p + 6.0 - lean, -17.2, p + 10.6, -9.4, 3.0],
         [p - 0.3, -15.0, p - 4.6, -13.6, p - 8.0, -8.6, 2.2], [p + 0.3, -15.0, p + 4.6, -13.6, p + 7.6, -8.8, 2.2]].forEach(a => lockC(a));
        ctx.strokeStyle = C.deep; ctx.globalAlpha = 0.85; ctx.lineWidth = 0.7; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p, -17.6); ctx.quadraticCurveTo(p - 0.2, -15.6, p + 0.1, -13.4); ctx.stroke();
        ctx.strokeStyle = C.light; ctx.globalAlpha = 0.45; ctx.lineWidth = 0.4;
        ctx.beginPath(); ctx.moveTo(p + 0.6, -17.4); ctx.quadraticCurveTo(p + 0.5, -15.6, p + 0.8, -13.8); ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (crown === 'volume') {          // one big comma swoop rolling over to the front (two-block volume on top)
        [[1.6, -16.8, -5.2, -17.6, -11.0, -10.0, 3.2], [2.2, -17.4, 9.4, -17.2, 10.8, -8.6, 3.6], [3.0, -15.0, 8.2, -14.2, 8.8, -10.4, 1.8]]
          .forEach(a => lockC(a));
      } else if (crown === 'back') {            // pulled back toward the tail: long locks sweeping from the hairline over the top
        [[9.4, -9.4, 4.0, -18.6, -11.6, -11.0, 2.8], [8.0, -6.8, 0.6, -16.4, -12.4, -6.4, 2.6], [5.0, -5.6, -3.0, -12.6, -12.4, -1.6, 2.2]]
          .forEach(a => lockC(a));
      } else if (crown === 'whorl') {           // a crown whorl at the back of the head, locks spiralling out of it
        const wx = -5.6, wy = -14.2;
        for (let k = 0; k < 6; k++) {
          const a0 = -2.6 + k * 0.62, r = 7.5 + (k % 2) * 2.5;
          lockC([wx, wy, wx + Math.cos(a0) * r * 0.7 - Math.sin(a0) * 3, wy + Math.sin(a0) * r * 0.7 + Math.cos(a0) * 3,
                wx + Math.cos(a0 + 0.5) * r * 1.2, wy + Math.sin(a0 + 0.5) * r * 1.2 + 2, 2.2]);
        }
      }
      (spec.under || []).forEach(a => lock(a));                                    // locks tucked under the fringe
      const sx = s * 0.8;
      const pts = spec.pts.map(([x, y]) => [x + sx * (spec.swing || 1), y]);
      const dips = (spec.dips || pts.slice(1).map((p, i) => [(pts[i][0] + p[0]) / 2, Math.min(pts[i][1], p[1]) - (spec.depth || 3.2)]))
        .map(([x, y]) => [x + sx * 0.6, y]);
      const L0 = spec.start || [-11.4, -8.0], R0 = spec.end || [11.2, -8.4];
      const edgePath = (pth) => {
        if (spec.smooth) {                       // elegant: one smooth flowing edge through the given points (no points / dips)
          const q = [L0, ...spec.smooth.map(([x, y]) => [x + sx * 0.5, y]), R0];
          pth.moveTo(q[0][0], q[0][1]);
          for (let i = 1; i < q.length - 1; i++) {
            const mx = (q[i][0] + q[i + 1][0]) / 2, my = (q[i][1] + q[i + 1][1]) / 2;
            pth.quadraticCurveTo(q[i][0], q[i][1], i === q.length - 2 ? q[i + 1][0] : mx, i === q.length - 2 ? q[i + 1][1] : my);
          }
          return;
        }
        pth.moveTo(L0[0], L0[1]); pth.quadraticCurveTo(L0[0] + 0.2, (L0[1] + pts[0][1]) / 2 + 0.4, pts[0][0], pts[0][1]);
        for (let i = 0; i < pts.length - 1; i++) {
          const p0 = pts[i], d = dips[i], p1 = pts[i + 1];
          pth.quadraticCurveTo(p0[0] + 0.9, p0[1] - 1.6, d[0], d[1]);           // up from the point into a dip
          pth.quadraticCurveTo(p1[0] - 1.0, p1[1] - 2.2, p1[0], p1[1]);         // down into the next rounded point
        }
        const pl = pts[pts.length - 1];
        pth.quadraticCurveTo(R0[0] - 0.2, (R0[1] + pl[1]) / 2 + 0.6, R0[0], R0[1]);
      };
      const fr = new Path2D(); edgePath(fr);
      const ft = spec.ftop || (crown === 'messy' ? -16.5 : -11.0);             // the fringe starts lower when the crown has its own look
      fr.bezierCurveTo(8, ft, -8, ft, L0[0], L0[1]); fr.closePath();
      // the fringe's top melts into the crown (fades in over a few units): no seam where the two meet
      const ftY = ft * 0.75;
      const g = ctx.createLinearGradient(0, ftY, 0, 2.5);
      const hx = C.base.replace('#', ''), rgb = [0, 2, 4].map(i => parseInt(hx.length === 3 ? hx[i / 2] + hx[i / 2] : hx.slice(i, i + 2), 16)).join(', ');
      const fadeTo = crown === 'messy' ? 0 : Math.min(0.5, 4.5 / (2.5 - ftY));
      g.addColorStop(0, fadeTo ? `rgba(${rgb}, 0)` : C.base); g.addColorStop(fadeTo, C.base);
      g.addColorStop(0.7, C.base); g.addColorStop(1, C.light);
      ctx.fillStyle = g; ctx.fill(fr);
      // strand lines run unbroken from where the hair grows (part / whorl / crown) down to every fringe point:
      // clipped to the fringe extended up to the top of the head, so they cross the join
      const frUp = new Path2D(); edgePath(frUp); frUp.lineTo(R0[0] + 3, -24); frUp.lineTo(L0[0] - 3, -24); frUp.closePath();
      const org = crown === 'part' ? [spec.part || 0, -16.8] : crown === 'whorl' ? [-5.6, -14.2] : crown === 'volume' ? [2.2, -17.0]
        : crown === 'back' ? null : crown === 'choppy' ? null : null;
      ctx.save(); ctx.clip(crown === 'messy' ? fr : frUp); ctx.lineCap = 'round';
      const px = spec.part === undefined ? null : spec.part;
      pts.forEach(([x, y]) => {
        const ox = px === null ? x * 0.35 : px;                                    // strands start at the part, if any
        ctx.strokeStyle = C.deep; ctx.globalAlpha = 0.7; ctx.lineWidth = 0.56;
        const sx0 = org ? org[0] + (x - org[0]) * 0.12 : (crown === 'messy' ? ox : x * 0.4);
        const sy = org ? org[1] + 0.6 : (crown === 'messy' ? -15 : -16.6);
        ctx.beginPath(); ctx.moveTo(sx0, sy); ctx.quadraticCurveTo(x * 0.8 + 0.6, -7, x, y); ctx.stroke();
        ctx.strokeStyle = C.light; ctx.globalAlpha = 0.35; ctx.lineWidth = 0.3;
        ctx.beginPath(); ctx.moveTo(sx0 + 0.9, sy + 1); ctx.quadraticCurveTo(x * 0.8 + 1.4, -7, x + 0.7, y - 1.2); ctx.stroke();
      });
      if (!spec.smooth) dips.forEach(([x, y]) => {
        ctx.strokeStyle = C.deep; ctx.globalAlpha = 0.8; ctx.lineWidth = 0.63;
        ctx.beginPath(); ctx.moveTo(px === null ? x * 0.5 : (px + x) / 2, -9.5); ctx.quadraticCurveTo(x * 0.9, -6, x, y); ctx.stroke();
      });
      ctx.restore();
      const edge = new Path2D(); edgePath(edge);
      ctx.strokeStyle = line; ctx.lineWidth = 0.84; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.stroke(edge);
      (spec.sides || []).forEach(a => lock(a));
      if (spec.shaved) {                                                            // undercut / fade: buzzed texture above the ear
        ctx.strokeStyle = C.deep; ctx.globalAlpha = 0.5; ctx.lineWidth = 0.3;
        ctx.beginPath();
        for (let k = 0; k < 18; k++) { const x = -11.6 + (k % 6) * 0.55, y = -6.4 + Math.floor(k / 6) * 2.1 + (k % 2) * 0.5; ctx.moveTo(x, y); ctx.lineTo(x - 0.15, y + 1.0); }
        ctx.stroke(); ctx.globalAlpha = 1;
      }
      ctx.restore();
      ctx.strokeStyle = C.ink; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-11.8, 5.0);
      ctx.bezierCurveTo(-14.4, -4.2, -13.8, -17.8, -0.4, -17.5);
      ctx.bezierCurveTo(11.6, -17.2, 12.8, -9.2, 11.4, -3.8);
      _hv2FullInk = true; ctx.stroke(); _hv2FullInk = false;
      // tufts growing out of the crown (drawn over the contour so their roots blend into the hair)
      (spec.top || []).forEach(a => _hv2Taper(ctx, a[0], a[1], a[2] + s * 0.4, a[3], a[4] + s, a[5], a[6], blend, line, 0.77));
    }
    // per-style fronts: [rootX, rootY, ctrlX, ctrlY, tipX, tipY, width] for locks
    const HAIR_V2_FRONTS = {
      // 0 · Shaggy Wolf-Cut: long choppy fringe (many points, deep dips), shaggy locks over the ears to the jaw
      0: { pts: [[-10.2, -1.4], [-6.8, -0.2], [-3.4, -2.4], [0.2, -0.4], [3.6, -2.4], [6.8, -0.6], [9.8, -2.6]], depth: 3.0,
           top: [[-3.6, -14.8, -4.8, -19.4, -7.8, -21.0, 2.3], [2.4, -15.0, 4.4, -19.6, 7.8, -20.4, 2.1]],
           sides: [[-9.4, -9.8, -12.4, -1.0, -10.4, 7.6, 2.8], [-10.8, -7.0, -13.4, 2.0, -12.2, 9.2, 2.2], [9.6, -9.4, 12.0, -3.0, 10.8, 5.4, 2.3]] },
      // 1 · High Warrior Tail: fringe swept to one side (long at the back temple, short at the front), a long face-framing lock
      1: { pts: [[-9.6, -0.6], [-5.2, 1.0], [-1.0, -1.0], [3.2, -2.4], [7.4, -3.6]], depth: 2.6, swing: 0.6, crown: 'back',
           sides: [[-8.6, -8.4, -11.6, 0.0, -9.2, 9.8, 2.6], [10.0, -8.2, 11.4, -4.6, 10.8, -0.8, 1.8]] },
      // 2 · Wuxia Half-Up Crown: centre part, the fringe opening into two curtains, long locks to the chin on both sides
      // (elegant: a plain, smooth centre-parted curtain — no points)
      2: { pts: [[-10.0, -1.0], [-7.4, -3.6], [-4.0, -6.6], [3.6, -6.6], [7.2, -3.6], [10.2, -1.0]], part: -0.2, crown: 'part',
           smooth: [[-10.6, 1.2], [-9.4, -2.6], [-5.2, -6.6], [-0.2, -9.6], [5.0, -6.6], [9.6, -2.6], [10.8, 0.8]],
           sides: [[-9.2, -8.4, -12.0, 2.0, -9.8, 11.2, 2.6], [9.8, -8.4, 12.2, 1.0, 10.4, 10.4, 2.4]] },
      // 3 · Layered Curtain Fade: curtain bangs parted just off-centre, short faded sides
      3: { pts: [[-10.0, 0.4], [-6.4, 0.6], [-2.2, -2.4], [1.8, -3.0], [6.0, -0.2], [10.2, -0.8]], part: 1.4, crown: 'part', lean: -1.4,
           dips: [[-8.2, -2.8], [-4.2, -2.8], [-0.2, -6.4], [4.0, -3.4], [8.2, -3.6]], shaved: true,
           sides: [[-9.6, -8.6, -11.4, -3.6, -10.4, 1.6, 2.2], [9.8, -8.6, 11.6, -3.0, 10.6, 2.2, 2.0]] },
      // 4 · Long Sovereign Mane: off-centre part, long heavy locks on both sides falling past the jaw
      4: { pts: [[-9.8, 0.0], [-6.0, 1.6], [-2.2, -1.4], [2.8, 0.6], [7.0, -1.0], [10.2, 0.4]], part: -2.6, crown: 'whorl',
           top: [[-0.8, -15.6, -1.8, -21.6, 2.6, -24.0, 1.8]],
           sides: [[-9.4, -9.0, -12.6, 3.0, -10.8, 13.2, 2.9], [-10.8, -6.0, -13.8, 6.0, -12.8, 15.0, 2.2], [9.8, -9.0, 12.6, 2.0, 11.2, 12.4, 2.6]] },
      // 6 · Two-Block Undercut: a heavy fringe down to the brows on top, buzzed sides
      6: { pts: [[-9.4, -1.0], [-5.6, 0.8], [-1.8, -1.0], [2.8, -2.0], [6.8, 0.8], [9.8, -1.6]], part: 2.4, shaved: true, crown: 'volume',
           dips: [[-7.6, -3.6], [-3.8, -3.2], [0.4, -6.0], [4.8, -3.6], [8.4, -3.8]], sides: [] },
      // 7 · Tousled Street Flow
      7: { pts: [[-9.6, -0.4], [-4.6, 1.8], [0.4, -0.8], [4.2, 2.4], [9.6, -1.4]],
           dips: [[-7.0, -3.4], [-1.8, -2.6], [2.2, -2.8], [7.0, -3.6]],
           sides: [[-9.4, -9.8, -11.8, -3.0, -9.8, 5.2, 2.6], [9.6, -9.8, 11.4, -4.4, 10.0, 3.2, 2.2], [-10.8, -8.0, -12.8, -1.0, -11.6, 6.2, 2.2]] },
      // 9 · Modern Mullet Wolf-Fade: short choppy fringe, faded sides (the long back is the back layer)
      9: { pts: [[-9.6, -1.4], [-6.2, 0.6], [-2.6, -1.6], [1.2, 1.0], [4.8, -1.2], [8.4, 0.4], [10.6, -2.4]], depth: 2.8, shaved: true, crown: 'choppy',
           sides: [[-9.6, -9.2, -11.8, -3.0, -10.6, 3.4, 2.2]] }
    };
    function hairV2HasFront(hId) { return _hairV2On() && !!HAIR_V2_FRONTS[hId]; }
    function hairV2Tousled(ctx, sway, breeze, C) { hairV2Front(ctx, sway, breeze, C, HAIR_V2_FRONTS[7]); }

    // MALE 7 (HAIR V2): a low ponytail hanging from behind the ear down over the neck / shoulder.
    // Drawn by the rig in the head frame right before the face (so the head covers its root), with its own
    // spring physics (drawing-only state in a WeakMap: never touches the simulation, rollback or checksums).
    const _hv2TailState = new WeakMap();
    let _hv2FullInk = false;   // true while a hair style draws its intended outer contour (kept at full ink)
    function hairV2TailPhysics(f, headX, headY, tilt) {
      const t = f.animTime || 0;
      const sway = Math.max(0, Math.min(1.2, f.hairSway || 0));
      const vz = f.vz || 0;
      // rest: hanging down, slightly back; streams further back with speed, floats with vertical speed, idle breeze
      const target = 0.22 + sway * 0.85 + Math.min(0.7, Math.abs(vz) * 0.05) + Math.sin(t * 0.07) * 0.07;
      let st = _hv2TailState.get(f);
      if (!st) { st = { a1: target, w1: 0, a2: target + 0.1, w2: 0, t, hx: headX, hy: headY, tilt }; _hv2TailState.set(f, st); return st; }
      let n = t - st.t;
      if (n < 0 || n > 30) { Object.assign(st, { a1: target, w1: 0, a2: target + 0.1, w2: 0 }); n = 0; }
      if (n > 0) {
        // the head's own motion (lunges, hops, turns of the torso) kicks the tail the other way
        const dhx = (headX - st.hx) / n, dhy = (headY - st.hy) / n, dtl = (tilt - st.tilt) / n;
        for (let i = 0; i < Math.min(n, 6); i++) {
          st.w1 += (target - st.a1) * 0.07 + dhx * 0.035 - dhy * 0.01 + dtl * 0.5;
          st.w1 *= 0.86; st.a1 += st.w1;
          st.w2 += (st.a1 + 0.12 - st.a2) * 0.12; st.w2 *= 0.8; st.a2 += st.w2;
        }
        st.a1 = Math.max(-0.5, Math.min(1.5, st.a1)); st.a2 = Math.max(-0.6, Math.min(1.7, st.a2));
      }
      st.t = t; st.hx = headX; st.hy = headY; st.tilt = tilt;
      return st;
    }
    function hairV2Ponytail(ctx, f, cfg, headX, headY, tilt, ink) {
      const base = cfg.hairColor || '#181524';
      const C = { base, dark: shadeHexColor(base, -0.18), deep: shadeHexColor(base, -0.26), light: shadeHexColor(base, 0.28), ink };
      const st = hairV2TailPhysics(f, headX, headY, tilt);
      const line = 'rgba(27, 20, 36, 0.78)';
      const blend = Object.assign({}, C, { dark: C.base });
      // angle a: 0 = straight down, + = toward the back (-x); turned into the head frame (undo head/spine tilt)
      const dir = (a, L) => { const w = a + tilt; return [-Math.sin(w) * L, Math.cos(w) * L]; };
      const R = [-9.4, 3.0];
      const d1 = dir(st.a1, 8.5), d2 = dir(st.a2, 8.5);
      const P1 = [R[0] + d1[0], R[1] + d1[1]], P2 = [P1[0] + d2[0], P1[1] + d2[1]];
      const Q2 = [P1[0] + d2[0] * 0.75 + 0.8, P1[1] + d2[1] * 0.75];
      _hv2Taper(ctx, R[0], R[1], P1[0], P1[1], P2[0], P2[1], 2.4, C, line, 0.8);
      _hv2Taper(ctx, R[0] + 0.3, R[1] + 0.4, P1[0] + 0.6, P1[1], Q2[0], Q2[1], 1.2, blend, line, 0.6);
      // the tie
      ctx.save(); ctx.translate(R[0] + d1[0] * 0.08, R[1] + d1[1] * 0.08); ctx.rotate(-(st.a1 + tilt));
      ctx.fillStyle = cfg.trimColor || C.deep; ctx.beginPath(); ctx.ellipse(0, 0, 1.9, 0.95, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = line; ctx.lineWidth = 0.6; ctx.stroke();
      ctx.restore();
    }

    // ---------- MALE 8 · SLICKED PROTAGONIST FLOW (HAIR V2): a sleek cap that hugs the skull and sweeps straight back
    // (no volume domes): fine comb lines following the sweep, a glossy shine band, a slight lift at the hairline,
    // a tight fade at the temple; the two loose "hero" strands come from the extras list.
    function hairV2Slicked(ctx, sway, breeze, C) {
      const s = sway * 0.08 + breeze * 0.2;
      // the hairline: temple corner, widow's peak, temple corner (not one smooth arc, so it never reads as a cap)
      const hairline = (p, first) => {
        if (first) p.moveTo(-9.4, -1.2);
        p.bezierCurveTo(-9.8, -3.2, -7.4, -5.0, -3.6, -5.5);
        p.quadraticCurveTo(-1.0, -5.9, 0.9, -4.6);      // slight widow's peak
        p.quadraticCurveTo(2.8, -5.9, 5.2, -5.8);
        p.quadraticCurveTo(7.6, -5.6, 8.9, -4.0);
        p.quadraticCurveTo(10.0, -2.8, 10.9, -1.4);
      };
      const cap = new Path2D();
      hairline(cap, true);
      cap.bezierCurveTo(11.8, -11.6, 5.4, -17.2, -0.8, -17.4);    // a touch of lift at the front
      cap.bezierCurveTo(-7.8, -16.6, -12.8, -12.8, -12.9, -6.4);  // swept back over the head
      cap.quadraticCurveTo(-13.0, -1.4, -11.2, 2.2);              // tapered nape
      cap.closePath();
      // shaded front-to-back (lighter where it leaves the forehead, darker toward the back): no dark stripe at the hairline
      const g = ctx.createLinearGradient(9, -10, -12.5, -8);
      g.addColorStop(0, C.light); g.addColorStop(0.35, C.base); g.addColorStop(1, C.deep);
      ctx.fillStyle = g; ctx.fill(cap);
      ctx.save(); ctx.clip(cap); ctx.lineCap = 'round';
      for (let k = 0; k < 9; k++) { // comb lines sweeping back from the hairline (few, soft)
        const t = k / 8, j = _hv2j(k + 90) - 0.5;
        const x0 = 9.8 - t * 12.6, y0 = -3.8 - Math.sin(Math.min(1, t * 1.1) * Math.PI * 0.55) * 2.0;
        const tone = k % 3;
        ctx.strokeStyle = tone === 0 ? C.deep : tone === 1 ? C.dark : C.light;
        ctx.globalAlpha = tone === 2 ? 0.3 : 0.32; ctx.lineWidth = tone === 2 ? 0.3 : 0.35;
        ctx.beginPath(); ctx.moveTo(x0, y0);
        ctx.bezierCurveTo(x0 - 5, y0 - 4.2 + t * 1.4, -11.8 + j, y0 - 0.5 + t * 2, -12.6 + j * 0.6, y0 + 8.5 + t * 4.5);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.restore();
      // swept-back locks over the top: each one grows out of the hairline itself (root clipped exactly at it), no spikes
      const above = new Path2D(); hairline(above, true);
      above.lineTo(14, -1.4); above.lineTo(14, -30); above.lineTo(-30, -30); above.lineTo(-30, 12); above.lineTo(-9.4, 12); above.closePath();
      ctx.save(); ctx.clip(above);
      [[7.6, -4.2, -2, -18.4, -14.6 + s, -11.8, 2.0], [3.8, -4.6, -4.5, -17.4, -15.2 + s, -7.6, 2.1],
       [-0.2, -3.8, -7, -15.4, -14.8 + s, -3.6, 1.9], [-4.0, -4.6, -10, -11, -13.6 + s, 0.6, 1.6]]
        .forEach(a => _hv2Taper(ctx, a[0], a[1], a[2], a[3], a[4], a[5], a[6], C, 'rgba(27, 20, 36, 0.7)'));
      ctx.restore();
      // ink: the hairline (thin) + the outer contour
      ctx.strokeStyle = C.ink; ctx.lineCap = 'round'; ctx.globalAlpha = 0.35; ctx.lineWidth = 0.45;
      const hl = new Path2D(); hairline(hl, true); ctx.stroke(hl); ctx.globalAlpha = 1;
      ctx.lineWidth = 1.05;
      ctx.beginPath(); ctx.moveTo(10.9, -1.4); ctx.bezierCurveTo(11.8, -11.6, 5.4, -17.2, -0.8, -17.4); _hv2FullInk = true; ctx.stroke(); _hv2FullInk = false;

    }
