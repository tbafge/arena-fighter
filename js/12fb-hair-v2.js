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
      // shine band: short jagged streaks along the strand direction, ~30% down the lock
      ctx.globalAlpha = 1;
      for (let k = 1; k < 8; k++) {
        const s = k / 8, j = _hv2j(k + 20) - 0.5;
        const rx = ax + (bx - ax) * s, ry = ay + (by - ay) * s;
        const ex = tx + (bx - ax) * (s - 0.5) * 0.3, ey = ty + (by - ay) * (s - 0.5) * 0.3;
        const f0 = 0.24 + j * 0.08, f1 = f0 + 0.1 + (k % 3) * 0.035;
        ctx.strokeStyle = k % 3 ? C.light : 'rgba(255, 255, 255, 0.55)';
        ctx.globalAlpha = k % 3 ? 0.65 : 0.5;
        ctx.lineWidth = 0.55 - (k % 2) * 0.15;
        ctx.beginPath(); ctx.moveTo(rx + (ex - rx) * f0, ry + (ey - ry) * f0); ctx.lineTo(rx + (ex - rx) * f1, ry + (ey - ry) * f1); ctx.stroke();
      }
      ctx.restore();
      // flyaway hairs escaping at the tip (outside the clip, thin ink)
      const dx = tx - mx, dy = ty - my, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
      if (L > 8) {
        ctx.save(); ctx.strokeStyle = C.ink; ctx.lineCap = 'round'; ctx.lineWidth = 0.3; ctx.globalAlpha = 0.7;
        ctx.beginPath();
        const sx = tx - ux * 3.2 - uy * 0.9, sy = ty - uy * 3.2 + ux * 0.9;
        ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx + ux * 2.2 - uy * 1.4, sy + uy * 2.2 + ux * 1.4, sx + ux * 3.6 - uy * 2.4, sy + uy * 3.6 + ux * 2.0);
        if (L > 16) { const qx = tx - ux * 5.5 + uy * 1.1, qy = ty - uy * 5.5 - ux * 1.1; ctx.moveTo(qx, qy); ctx.quadraticCurveTo(qx + ux * 2 + uy * 1.2, qy + uy * 2 - ux * 1.2, qx + ux * 3.2 + uy * 2.0, qy + uy * 3.2 - ux * 1.6); }
        ctx.stroke(); ctx.restore();
      }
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
      // crown shine: short arcs following the curve of the head, ~1/3 down
      ctx.strokeStyle = light; ctx.globalAlpha = 0.55; ctx.lineWidth = 0.55;
      for (let k = 0; k < 7; k++) {
        const a = Math.PI * (0.62 + k * 0.07) + (_hv2j(k + 70) - 0.5) * 0.04, r = 9.5 + (k % 2) * 0.8;
        ctx.beginPath(); ctx.arc(-1, -4, r, a + 1.6, a + 1.75); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // ---------- PER-STYLE EXTRA LOCKS (male, FRONT layer, head frame) ----------
    // A tapered lock along a curved centre line (root -> control -> tip): gradient fill (darker root, lighter tip),
    // 2-3 inner strands, inked sides (never across the root), a shine streak.
    function _hv2Taper(ctx, x0, y0, cx, cy, x1, y1, w, C, ink) {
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
      ctx.strokeStyle = ink; ctx.lineWidth = 0.6; ctx.lineJoin = 'round';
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
    function hairV2Tousled(ctx, sway, breeze, C) {
      const s = sway * 0.1 + breeze * 0.3;
      const dark = Object.assign({}, C, { base: C.dark, light: C.base });
      const lock = (a, col) => _hv2Taper(ctx, a[0], a[1], a[2] + s * 0.3, a[3], a[4] + s * 0.8, a[5], a[6], col || C, C.ink);
      // full messy crown: overlapping locks that start high and fall DOWN over the head (no upward spikes)
      [[-9, -14.5, -13.5, -11, -13.6, -2.5, 2.8], [-5, -16.5, -11, -14.5, -12.4, -7, 2.6], [3, -16.5, 9.5, -15, 11.6, -7.5, 2.6],
       [7, -14, 11.6, -10.5, 11.8, -2.5, 2.4]].forEach(a => lock(a, dark));
      [[-1.5, -17, -7.5, -16.5, -9.8, -10.5, 2.6], [1.5, -17.2, 6.5, -16.8, 8.6, -10.8, 2.6], [-0.2, -17, -0.8, -16.4, -3.2, -13, 2.0]].forEach(a => lock(a));
      // two small flicks at the top (the only bits that lift)
      lock([-1.2, -16.6, -2.4, -19, -5.2, -19.4, 1.1]); lock([1.6, -16.8, 3.6, -19.2, 6.4, -18.6, 1.0]);
      // bangs: wide-rooted pointed locks that curve as they fall (outer ones outward), overlapping in two layers
      [[-7, -14, -10.6, -9, -9.6, -1.2, 2.2], [-3.6, -14.6, -7.6, -9, -6.8, 1.2, 2.2], [3.6, -14.6, 7.4, -9.4, 7.6, 0.4, 2.1], [6.8, -13.6, 10.6, -8.4, 10.4, -1.4, 2.0]]
        .forEach(a => lock(a, dark));
      [[-5.2, -14.4, -4.0, -8.6, -6.6, -0.8, 2.0], [-1.6, -15, 0.6, -8.4, -1.4, 2.2, 2.1], [1.4, -15, -0.6, -8.6, 2.2, 3.6, 1.8],
       [4.4, -14.6, 6.6, -8.4, 4.8, 1.2, 1.9], [0.2, -14.8, 2.6, -10, 3.6, -3.6, 1.2]].forEach(a => lock(a));
      // a second, shorter layer stacked on the bangs (reads as real layering)
      [[-6.4, -14.6, -6.0, -11, -7.4, -5.6, 1.5], [-2.8, -15.2, -1.8, -11.2, -3.4, -5.0, 1.5], [2.6, -15.2, 4.0, -11.2, 3.6, -5.4, 1.5], [5.8, -14.6, 7.6, -10.8, 7.8, -5.8, 1.4]]
        .forEach(a => lock(a));
      // thin wisps escaping at the bang tips
      ctx.save(); ctx.strokeStyle = C.ink; ctx.lineCap = 'round'; ctx.lineWidth = 0.3; ctx.globalAlpha = 0.75;
      ctx.beginPath();
      [[-8.6, -2.6, -1], [-5.8, -0.4, -1], [-1.0, 1.0, 1], [2.6, 2.4, 1], [6.0, -0.2, 1], [9.4, -2.4, 1]].forEach(([x, y, d]) => {
        ctx.moveTo(x, y - 1.8); ctx.quadraticCurveTo(x + d * 0.8, y - 0.4, x + d * 1.4 + s * 0.3, y + 0.8);
      });
      ctx.stroke(); ctx.restore();
      // sides: over the ears down to the jaw (curving in toward the face), and the nape
      [[-9.4, -9.4, -12.4, -3, -10.2, 5.4, 2.2], [-8.4, -7.6, -10.6, -1.4, -8.0, 3.8, 1.6], [9.8, -9.4, 12.2, -4, 10.4, 3.4, 1.9], [-11, -7.6, -14, -1, -12.0, 6.6, 2.0]]
        .forEach(a => lock(a));
      // jagged shine band across the crown (on top of the locks)
      ctx.save(); ctx.lineCap = 'round';
      for (let k = 0; k < 11; k++) {
        const t = k / 10, x = -8.6 + t * 17, y = -13.6 + Math.pow(t - 0.45, 2) * 6 + (k % 2) * 0.5;
        ctx.strokeStyle = k % 3 === 1 ? 'rgba(255, 255, 255, 0.4)' : C.light; ctx.globalAlpha = 0.5; ctx.lineWidth = 0.45 - (k % 2) * 0.12;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (t - 0.5) * 0.5, y + 0.7 + (k % 3) * 0.2); ctx.stroke();
      }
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
      for (let k = 0; k < 15; k++) { // comb lines sweeping back from the hairline
        const t = k / 14, j = _hv2j(k + 90) - 0.5;
        const x0 = 9.8 - t * 12.6, y0 = -3.8 - Math.sin(Math.min(1, t * 1.1) * Math.PI * 0.55) * 2.0;
        const tone = k % 3;
        ctx.strokeStyle = tone === 0 ? C.deep : tone === 1 ? C.dark : C.light;
        ctx.globalAlpha = tone === 2 ? 0.45 : 0.55; ctx.lineWidth = tone === 2 ? 0.32 : 0.42;
        ctx.beginPath(); ctx.moveTo(x0, y0);
        ctx.bezierCurveTo(x0 - 5, y0 - 4.2 + t * 1.4, -11.8 + j, y0 - 0.5 + t * 2, -12.6 + j * 0.6, y0 + 8.5 + t * 4.5);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      for (let k = 0; k < 9; k++) { // glossy shine band
        const t = k / 8, x = 5 - t * 13, y = -12.6 + t * 3.2 - Math.sin(t * Math.PI) * 0.8;
        ctx.strokeStyle = k % 3 === 1 ? 'rgba(255, 255, 255, 0.6)' : C.light; ctx.globalAlpha = 0.7; ctx.lineWidth = 0.6 - (k % 2) * 0.15;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 1.7, y + 0.35 + (k % 2) * 0.3); ctx.stroke();
      }
      ctx.restore();
      // swept-back locks over the top, ending in pointed tips past the back of the head
      [[7.4, -7.0, -2, -18.4, -14.6 + s, -11.8, 2.0], [3.6, -6.6, -4.5, -17.4, -15.2 + s, -7.6, 2.1],
       [-0.4, -6.2, -7, -15.4, -14.8 + s, -3.6, 1.9], [-4, -5.8, -10, -11, -13.6 + s, 0.6, 1.6]]
        .forEach(a => _hv2Taper(ctx, a[0], a[1], a[2], a[3], a[4], a[5], a[6], C, C.ink));
      // ink: the hairline (thin, with tiny lifted strands) + the outer contour
      // front edge blended into the hair: a row of small swept-back strand tips along the hairline (no hard line)
      const tipC = Object.assign({}, C, { base: C.light, dark: C.base });
      [[-7.6, -3.2], [-5.6, -4.8], [-3.4, -5.3], [-1.2, -5.5], [1.0, -4.6], [3.0, -5.6], [5.2, -5.6], [7.4, -5.2], [9.4, -3.4]].forEach(([x, y], k) => {
        _hv2Taper(ctx, x - 2.6, y - 2.6 - (k % 2) * 0.4, x - 1.0, y - 1.0, x + 0.4, y + 0.35, 0.95, tipC, 'rgba(27, 20, 36, 0.45)');
      });
      ctx.strokeStyle = C.ink; ctx.lineCap = 'round'; ctx.globalAlpha = 0.35; ctx.lineWidth = 0.45;
      const hl = new Path2D(); hairline(hl, true); ctx.stroke(hl); ctx.globalAlpha = 1;
      ctx.lineWidth = 1.05;
      ctx.beginPath(); ctx.moveTo(10.9, -1.4); ctx.bezierCurveTo(11.8, -11.6, 5.4, -17.2, -0.8, -17.4); ctx.stroke();

    }
