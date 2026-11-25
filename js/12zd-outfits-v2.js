    // ============================================================================
    // OUTFITS V2 (male, BODY V2 only): per-outfit detail pass layered on top of the existing outfit drawing.
    // Keeps every outfit's idea and colours, adds construction detail: seams & stitching, zips, ribbing, pockets,
    // hardware, fabric folds. Only drawn on the new body (_bv set) for male fighters; classic look unchanged.
    //   outfitV2Torso: torso frame, inside the torso clip (called after the outfit + outfit detail)
    //   outfitV2Limb : limb segment frame (segment along +y, 0..len, half-widths w0 -> w1), inside the limb clip;
    //                  _ov2Seg says which segment: 'upper' / 'fore' (arms), 'thigh' / 'calf' (legs)
    // ============================================================================
    let _ov2Seg = null, _ov2Cfg = null, _ov2Far = false;
    const _OV2_STITCH = 'rgba(20, 14, 30, 0.42)';

    // stitched / plain line along points ([x,y] = line to, [cx,cy,x,y] = curve to). Dashes are drawn as short marks
    // along the flattened curve in ONE stroke (setLineDash is slow on canvas)
    function _ov2Dash(ctx, col, lw, dash, pts, alpha = 1) {
      ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.globalAlpha = alpha; ctx.lineCap = 'round';
      ctx.beginPath();
      if (!dash || !dash.length) {
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) { const q = pts[i]; if (q.length === 4) ctx.quadraticCurveTo(q[0], q[1], q[2], q[3]); else ctx.lineTo(q[0], q[1]); }
      } else {
        const P = [[pts[0][0], pts[0][1]]];
        for (let i = 1; i < pts.length; i++) {
          const q = pts[i], [x0, y0] = P[P.length - 1];
          if (q.length === 4) for (let k = 1; k <= 8; k++) { const u = k / 8, v = 1 - u; P.push([v * v * x0 + 2 * v * u * q[0] + u * u * q[2], v * v * y0 + 2 * v * u * q[1] + u * u * q[3]]); }
          else P.push([q[0], q[1]]);
        }
        const on = dash[0], off = dash[1] === undefined ? dash[0] : dash[1];
        let drawing = true, left = on;
        for (let i = 1; i < P.length; i++) {
          let [ax, ay] = P[i - 1]; const [bx, by] = P[i];
          let seg = Math.hypot(bx - ax, by - ay); if (!seg) continue;
          const dx = (bx - ax) / seg, dy = (by - ay) / seg;
          while (seg > 0) {
            const step = Math.min(left, seg), nx = ax + dx * step, ny = ay + dy * step;
            if (drawing) { ctx.moveTo(ax, ay); ctx.lineTo(nx, ny); }
            ax = nx; ay = ny; seg -= step; left -= step;
            if (left <= 1e-6) { drawing = !drawing; left = drawing ? on : off; }
          }
        }
      }
      ctx.stroke(); ctx.restore();
    }
    function _ov2Ribs(ctx, x0, x1, y0, y1, col, step = 0.7) {   // ribbed knit band (cuffs, hems)
      ctx.save(); ctx.fillStyle = col; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)'; ctx.lineWidth = 0.28; ctx.beginPath();
      for (let x = x0 + step * 0.5; x < x1; x += step) { ctx.moveTo(x, y0 + 0.15); ctx.lineTo(x, y1 - 0.15); }
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)'; ctx.beginPath();
      for (let x = x0 + step; x < x1; x += step) { ctx.moveTo(x, y0 + 0.15); ctx.lineTo(x, y1 - 0.15); }
      ctx.stroke(); ctx.restore();
    }
    function _ov2Fold(ctx, col, pts, lw = 0.55, alpha = 0.5) { _ov2Dash(ctx, col, lw, [], pts, alpha); }

    const OUTFIT_V2_MALE = {
      // ---- 0 · URBAN TECHWEAR: cropped quilted bomber, funnel hood, harness, compression tee, cargo joggers ----
      0: {
        torso(ctx, cfg, ink) {
          const base = cfg.outfitColor, dark = shadeHexColor(base, -0.3), deep = shadeHexColor(base, -0.45), light = shadeHexColor(base, 0.2);
          const under = cfg.underShirtColor || '#12101b', sec = cfg.secondaryColor || shadeHexColor(base, -0.15);
          const metal = '#cbd5e1';
          // jacket panels (same outline as the outfit) — clip for quilting / folds
          const L = new Path2D(); L.moveTo(-11.4, -62.0); L.bezierCurveTo(-13.8, -54.0, -12.2, -46.5, -9.6, -40.5); L.quadraticCurveTo(-3.5, -39.2, 0.5, -40.8); L.lineTo(1.2, -59.5); L.closePath();
          const R = new Path2D(); R.moveTo(5.2, -59.5); R.lineTo(5.8, -40.8); R.quadraticCurveTo(8.5, -39.8, 10.2, -41.0); R.bezierCurveTo(12.2, -47.0, 13.4, -54.0, 11.2, -61.5); R.closePath();
          // compression tee between the panels: bonded panel seams + soft wrinkles
          _ov2Fold(ctx, shadeHexColor(under, -0.35), [[2.0, -57.5], [2.6, -50, 2.2, -42]], 0.4, 0.6);
          _ov2Fold(ctx, shadeHexColor(under, -0.3), [[1.4, -52.5], [3.2, -51.2, 5.0, -52.8]], 0.35, 0.5);
          for (const [P, side] of [[L, -1], [R, 1]]) {
            ctx.save(); ctx.clip(P);
            // quilted channels (diagonal stitching like a padded bomber)
            for (let k = 0; k < 6; k++) {
              const y = -58 + k * 3.4;
              _ov2Dash(ctx, deep, 0.35, [0.7, 0.55], [[side < 0 ? -13 : 1, y + (side < 0 ? 1.8 : 0)], [side < 0 ? 2 : 13, y + (side < 0 ? 0 : 1.8)]], 0.75);
              ctx.strokeStyle = light; ctx.globalAlpha = 0.18; ctx.lineWidth = 0.6;   // puff highlight between channels
              ctx.beginPath(); ctx.moveTo(side < 0 ? -12 : 2, y + 1.9 + (side < 0 ? 0.9 : 0)); ctx.lineTo(side < 0 ? 1 : 12, y + 1.9 + (side < 0 ? 0 : 0.9)); ctx.stroke();
              ctx.globalAlpha = 1;
            }
            // ribbed hem band
            _ov2Ribs(ctx, side < 0 ? -13 : 4, side < 0 ? 2 : 13, -42.6, -39.0, dark, 0.65);
            // folds from the armpit toward the waist
            _ov2Fold(ctx, deep, side < 0 ? [[-12.6, -51], [-10, -47.5, -7.2, -46.6]] : [[12.6, -51.5], [10.6, -47.5, 8.0, -46.4]], 0.6, 0.55);
            ctx.restore();
          }
          // raglan seams (collar -> under the arm), single-needle stitching
          _ov2Dash(ctx, _OV2_STITCH, 0.35, [0.6, 0.5], [[-8.6, -60.2], [-11.2, -57, -12.9, -52.5]]);
          _ov2Dash(ctx, _OV2_STITCH, 0.35, [0.6, 0.5], [[8.4, -60.0], [11.0, -57, 12.6, -52.5]]);
          // zips along both front edges: tape + teeth + a pull on the right
          for (const [x0, y0, x1, y1] of [[1.2, -59.3, 0.55, -41.2], [5.2, -59.3, 5.75, -41.2]]) {
            ctx.strokeStyle = '#1b1726'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
            ctx.strokeStyle = metal; ctx.globalAlpha = 0.55; ctx.lineWidth = 0.22; ctx.beginPath();
            for (let t = 0; t <= 1; t += 0.045) { const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; ctx.moveTo(x - 0.22, y); ctx.lineTo(x + 0.22, y); }
            ctx.stroke(); ctx.globalAlpha = 1;
          }
          ctx.fillStyle = metal; ctx.strokeStyle = ink; ctx.lineWidth = 0.4;
          ctx.beginPath(); ctx.roundRect(5.1, -47.4, 1.3, 2.4, 0.4); ctx.fill(); ctx.stroke();
          // left chest sleeve-pocket zip with a coloured pull tab
          ctx.strokeStyle = '#15121f'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(-10.4, -50.6); ctx.lineTo(-6.0, -53.4); ctx.stroke();
          ctx.strokeStyle = metal; ctx.lineWidth = 0.25; ctx.beginPath();
          for (let t = 0; t <= 1; t += 0.12) { const x = -10.4 + 4.4 * t, y = -50.6 - 2.8 * t; ctx.moveTo(x - 0.2, y - 0.3); ctx.lineTo(x + 0.2, y + 0.3); }
          ctx.stroke();
          ctx.fillStyle = cfg.glowColor; ctx.beginPath(); ctx.roundRect(-6.4, -53.4, 0.9, 2.0, 0.3); ctx.fill();
          // harness: webbing stitch + a cam buckle and a D-ring
          _ov2Dash(ctx, 'rgba(255, 255, 255, 0.22)', 0.3, [0.6, 0.5], [[-7.6, -59.2], [6.6, -43.6]]);
          _ov2Dash(ctx, 'rgba(255, 255, 255, 0.22)', 0.3, [0.6, 0.5], [[-5.6, -59.8], [8.4, -43.2]]);
          ctx.fillStyle = '#9ca3af'; ctx.strokeStyle = ink; ctx.lineWidth = 0.45;
          ctx.beginPath(); ctx.roundRect(-0.6, -53.6, 3.4, 2.4, 0.5); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#4b5563'; ctx.fillRect(0.1, -53.0, 2.0, 1.2);
          ctx.strokeStyle = metal; ctx.lineWidth = 0.55; ctx.beginPath(); ctx.arc(-7.0, -57.4, 1.0, Math.PI * 0.2, Math.PI * 1.6); ctx.stroke();
          // funnel hood: ribbed edge + drawcords with aglets
          ctx.strokeStyle = shadeHexColor(sec, 0.25); ctx.globalAlpha = 0.55; ctx.lineWidth = 0.3; ctx.beginPath();
          for (let k = 0; k < 9; k++) { const x = -6.4 + k * 1.5; ctx.moveTo(x, -64.6 + Math.abs(x) * 0.06); ctx.lineTo(x + 0.2, -62.4 + Math.abs(x) * 0.12); }
          ctx.stroke(); ctx.globalAlpha = 1;
          for (const [x0, x1] of [[-2.2, -2.9], [3.4, 3.0]]) {
            ctx.strokeStyle = '#e5e7eb'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(x0, -58.4); ctx.quadraticCurveTo(x0 - 0.6, -54.5, x1, -50.8); ctx.stroke();
            ctx.fillStyle = cfg.trimColor; ctx.strokeStyle = ink; ctx.lineWidth = 0.3;
            ctx.beginPath(); ctx.roundRect(x1 - 0.45, -51.2, 0.9, 1.7, 0.3); ctx.fill(); ctx.stroke();
          }
          // belt webbing texture
          _ov2Dash(ctx, 'rgba(255, 255, 255, 0.16)', 0.3, [0.5, 0.45], [[-9.0, -35.6], [0, -34.0, 9.0, -35.6]]);
          _ov2Dash(ctx, 'rgba(255, 255, 255, 0.16)', 0.3, [0.5, 0.45], [[-8.9, -33.4], [0, -31.8, 8.9, -33.4]]);
        },
        limb(ctx, seg, len, w0, w1, wm, fill, isSkin, ink) {
          if (isSkin) return;
          const dark = shadeHexColor(fill, -0.3), deep = shadeHexColor(fill, -0.45), light = shadeHexColor(fill, 0.22);
          if (seg === 'upper') {          // quilted sleeve + shoulder velcro patch
            for (let k = 0; k < 4; k++) _ov2Dash(ctx, deep, 0.32, [0.6, 0.5], [[-wm, 2.5 + k * 3.2], [0, 3.4 + k * 3.2, wm, 2.5 + k * 3.2]], 0.7);
            if (!_ov2Far) {
              ctx.fillStyle = shadeHexColor(fill, -0.38); ctx.strokeStyle = ink; ctx.lineWidth = 0.35;
              ctx.beginPath(); ctx.roundRect(w0 * 0.05, 2.2, w0 * 0.8, 3.6, 0.6); ctx.fill(); ctx.stroke();
              ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 0.25; ctx.beginPath();
              for (let y = 2.8; y < 5.6; y += 0.6) { ctx.moveTo(w0 * 0.15, y); ctx.lineTo(w0 * 0.75, y); }
              ctx.stroke();
            }
            _ov2Fold(ctx, deep, [[-wm * 0.6, len - 3.2], [0, len - 1.6, wm * 0.5, len - 2.8]], 0.55, 0.55);   // elbow folds
            _ov2Fold(ctx, deep, [[-wm * 0.4, len - 5.6], [wm * 0.1, len - 4.6, wm * 0.4, len - 5.4]], 0.45, 0.45);
          } else if (seg === 'fore') {     // ribbed cuff + folds bunching above it
            _ov2Ribs(ctx, -wm - 1, wm + 1, len - 3.0, len + 2, dark, 0.6);
            _ov2Fold(ctx, deep, [[-wm * 0.7, len - 5], [0, len - 3.6, wm * 0.6, len - 4.6]], 0.5, 0.55);
            _ov2Fold(ctx, deep, [[-wm * 0.5, 3.0], [0, 4.2, wm * 0.5, 2.8]], 0.45, 0.45);
          } else if (seg === 'thigh') {    // cargo joggers: side seam, bellows cargo pocket with flap + snap
            _ov2Dash(ctx, _OV2_STITCH, 0.32, [0.6, 0.5], [[w0 * 0.55, 1], [wm * 0.62, len * 0.5, w1 * 0.55, len]]);
            const px = w0 * 0.02, pw = wm * 0.82, py = len * 0.34, ph = len * 0.4;
            ctx.fillStyle = shadeHexColor(fill, -0.06); ctx.strokeStyle = 'rgba(10, 8, 18, 0.65)'; ctx.lineWidth = 0.4;
            ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 0.8); ctx.fill(); ctx.stroke();
            _ov2Dash(ctx, 'rgba(255,255,255,0.14)', 0.25, [0.5, 0.4], [[px + 0.5, py + ph - 0.6], [px + pw - 0.5, py + ph - 0.6]]);
            ctx.fillStyle = dark; ctx.beginPath(); ctx.moveTo(px - 0.3, py); ctx.lineTo(px + pw + 0.3, py); ctx.lineTo(px + pw + 0.1, py + 2.4); ctx.quadraticCurveTo(px + pw / 2, py + 3.1, px - 0.1, py + 2.4); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.fillStyle = cfg_glow(); ctx.beginPath(); ctx.arc(px + pw / 2, py + 1.9, 0.45, 0, Math.PI * 2); ctx.fill();
            _ov2Fold(ctx, deep, [[-wm * 0.6, len * 0.2], [-wm * 0.2, len * 0.3, -wm * 0.5, len * 0.45]], 0.5, 0.45);
          } else if (seg === 'calf') {     // articulated knee darts, ribbed ankle cuff, reflective tab
            _ov2Dash(ctx, _OV2_STITCH, 0.32, [0.6, 0.5], [[-wm * 0.7, 2.4], [0, 4.4, wm * 0.7, 2.4]]);
            _ov2Dash(ctx, _OV2_STITCH, 0.32, [0.6, 0.5], [[-wm * 0.6, 4.2], [0, 6.0, wm * 0.6, 4.2]]);
            _ov2Fold(ctx, deep, [[-wm * 0.5, len * 0.62], [0, len * 0.7, wm * 0.4, len * 0.6]], 0.5, 0.5);
            _ov2Fold(ctx, deep, [[-wm * 0.4, len * 0.74], [0, len * 0.8, wm * 0.5, len * 0.73]], 0.45, 0.45);
            _ov2Ribs(ctx, -wm - 1, wm + 1, len - 3.2, len + 2, dark, 0.6);
            if (!_ov2Far) { ctx.fillStyle = 'rgba(226, 232, 240, 0.75)'; ctx.fillRect(w1 * 0.1, len - 6.2, w1 * 0.7, 0.8); }
          }
          function cfg_glow() { return (_ov2Cfg && _ov2Cfg.glowColor) || '#f59e0b'; }
        }
      }
    };


    // ---------------------------------------------------------------------------------------------------------
    // SHARED FABRIC DETAIL for every cloth limb (all outfits): seams, stitching, folds at the joints, hems.
    // Styles: 'tailored' (pressed crease, few folds), 'baggy' (lots of soft folds), 'plain', 'armor' (none).
    const OUTFIT_V2_LIMB_STYLE = {
      1: { pants: 'plain', leg: 'wrapknee' }, 2: { sleeve: 'tailored', pants: 'tailored', leg: 'piping' }, 3: { sleeve: 'loose', pants: 'plain' },
      4: { sleeve: 'loose', pants: 'baggy', leg: 'ties' }, 5: { sleeve: 'loose', pants: 'baggy', leg: 'pleats' }, 6: { sleeve: 'shirt', pants: 'tailored', leg: 'pinstripe' },
      7: { sleeve: 'loose', pants: 'baggy', leg: 'pleats' }, 8: { sleeve: 'armor', pants: 'armor' }, 9: { sleeve: 'loose', pants: 'baggy', leg: 'patch' },
      10: { sleeve: 'tailored', pants: 'tailored', leg: 'stripe' }, 11: { sleeve: 'loose', pants: 'baggy', leg: 'ankle' }, 12: { pants: 'none' }, 13: { sleeve: 'armor', pants: 'plain' }
    };

    // per-outfit leg features so the trousers differ between outfits (all drawn inside the limb clip)
    function _ov2LegExtra(ctx, seg, len, w0, w1, wm, fill, kind) {
      if (!kind || (seg !== 'thigh' && seg !== 'calf')) return;
      const trim = (_ov2Cfg && _ov2Cfg.trimColor) || '#f59e0b', deep = shadeHexColor(fill, -0.45), lite = shadeHexColor(fill, 0.3);
      if (kind === 'stripe' || kind === 'piping') {          // officer / academy: a stripe down the outer seam
        const wd = kind === 'stripe' ? 1.1 : 0.45;
        ctx.save(); ctx.strokeStyle = trim; ctx.globalAlpha = 0.9; ctx.lineWidth = wd; ctx.beginPath();
        ctx.moveTo(w0 * 0.72, 0); ctx.quadraticCurveTo(wm * 0.78, len * 0.5, w1 * 0.74, len + 1); ctx.stroke();
        if (kind === 'stripe') { ctx.strokeStyle = shadeHexColor(trim, -0.35); ctx.lineWidth = 0.3; ctx.beginPath();
          ctx.moveTo(w0 * 0.72 - 0.75, 0); ctx.quadraticCurveTo(wm * 0.78 - 0.75, len * 0.5, w1 * 0.74 - 0.75, len + 1); ctx.stroke(); }
        ctx.restore();
      } else if (kind === 'pinstripe') {                     // suit trousers: fine pinstripes
        ctx.save(); ctx.strokeStyle = lite; ctx.globalAlpha = 0.28; ctx.lineWidth = 0.22; ctx.beginPath();
        for (let x = -wm; x <= wm; x += 1.25) { ctx.moveTo(x, -1); ctx.lineTo(x * (w1 / w0), len + 1); } ctx.stroke(); ctx.restore();
      } else if (kind === 'pleats' && seg === 'thigh') {     // hakama / monk trousers: deep box pleats from the waist
        for (const x of [-0.55, 0.1, 0.65]) {
          _ov2Fold(ctx, deep, [[wm * x, -1], [wm * x * 1.05, len * 0.6, wm * x * 1.1, len + 1]], 0.7, 0.55);
          _ov2Fold(ctx, lite, [[wm * x + 0.7, -1], [wm * x * 1.05 + 0.7, len * 0.6, wm * x * 1.1 + 0.7, len + 1]], 0.45, 0.25);
        }
      } else if (kind === 'pleats' && seg === 'calf') {
        for (const x of [-0.5, 0.15, 0.7]) _ov2Fold(ctx, deep, [[wm * x, -1], [wm * x * 1.1, len * 0.6, wm * x * 1.15, len + 1]], 0.65, 0.5);
      } else if (kind === 'patch' && seg === 'thigh') {      // wanderer: a stitched patch over the knee
        const y = len - 6.2, x = -wm * 0.55, w = wm * 0.95, h = 4.4;
        ctx.fillStyle = shadeHexColor(fill, 0.12); ctx.strokeStyle = 'rgba(15,10,22,0.6)'; ctx.lineWidth = 0.35;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y - 0.4); ctx.lineTo(x + w + 0.2, y + h); ctx.lineTo(x - 0.1, y + h + 0.3); ctx.closePath(); ctx.fill(); ctx.stroke();
        _ov2Dash(ctx, 'rgba(240,225,200,0.55)', 0.25, [0.5, 0.45], [[x + 0.5, y + 0.6], [x + w - 0.4, y + 0.2], [x + w - 0.3, y + h - 0.5], [x + 0.4, y + h - 0.2], [x + 0.5, y + 0.6]]);
      } else if (kind === 'ties' && seg === 'calf') {        // shinobi: cross-tied leggings under the shin wrap
        ctx.save(); ctx.strokeStyle = shadeHexColor(fill, -0.5); ctx.globalAlpha = 0.6; ctx.lineWidth = 0.5; ctx.beginPath();
        for (let k = 0; k < 3; k++) { const y = 2 + k * 2.4; ctx.moveTo(-wm, y); ctx.lineTo(wm, y + 1.8); ctx.moveTo(wm, y); ctx.lineTo(-wm, y + 1.8); } ctx.stroke(); ctx.restore();
      } else if (kind === 'ankle' && seg === 'calf') {       // kung-fu trousers gathered at the ankle with a band
        _ov2Fold(ctx, deep, [[-wm * 0.6, len - 6], [-wm * 0.2, len - 4, -wm * 0.4, len - 2]], 0.55, 0.5);
        _ov2Fold(ctx, deep, [[wm * 0.5, len - 6.5], [wm * 0.2, len - 4.2, wm * 0.45, len - 2]], 0.55, 0.5);
        ctx.fillStyle = shadeHexColor(trim, -0.15); ctx.fillRect(-wm - 1, len - 2.2, wm * 2 + 2, 1.5);
        ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(-wm - 1, len - 2.2, wm * 2 + 2, 0.4);
      } else if (kind === 'wrapknee' && seg === 'calf') {     // brawler: cloth wrap below the knee
        for (let k = 0; k < 3; k++) {
          const y = 2.2 + k * 1.6;
          ctx.fillStyle = k % 2 ? '#a8987f' : '#bcae95'; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.moveTo(-wm - 1, y); ctx.lineTo(wm + 1, y + 0.7); ctx.lineTo(wm + 1, y + 2.0); ctx.lineTo(-wm - 1, y + 1.3); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = 'rgba(110,90,70,0.5)'; ctx.lineWidth = 0.3; ctx.stroke();
        }
      }
    }

    function _ov2GenericLimb(ctx, seg, len, w0, w1, wm, fill, isSkin, st) {
      if (isSkin) return;
      const deep = shadeHexColor(fill, -0.42), lite = shadeHexColor(fill, 0.28);
      const fold = (pts, lw = 0.55, a = 0.5) => { _ov2Fold(ctx, deep, pts, lw, a); };
      const hi = (pts, lw = 0.5, a = 0.28) => { _ov2Fold(ctx, lite, pts, lw, a); };
      const style = (seg === 'upper' || seg === 'fore') ? (st.sleeve || 'plain') : (st.pants || 'plain');
      if (style === 'armor' || style === 'none') return;
      if (style === 'stocking') {   // sheer stockings: a soft sheen down the front and a fine back seam, no folds
        if (seg === 'thigh' || seg === 'calf') {
          _ov2Fold(ctx, lite, [[w0 * 0.25, 1], [wm * 0.3, len * 0.5, w1 * 0.25, len - 1]], 0.7, 0.22);
          _ov2Dash(ctx, deep, 0.25, [], [[-w0 * 0.75, 0], [-wm * 0.8, len * 0.5, -w1 * 0.75, len]], 0.35);
        }
        return;
      }
      _ov2LegExtra(ctx, seg, len, w0, w1, wm, fill, st.leg);
      const baggy = style === 'baggy' || style === 'loose', tailored = style === 'tailored' || style === 'shirt';
      if (seg === 'upper') {
        _ov2Dash(ctx, _OV2_STITCH, 0.3, [0.55, 0.45], [[-w0 * 0.9, 1.4], [0, 2.6, w0 * 0.9, 1.4]]);       // shoulder seam
        fold([[-wm * 0.7, len - 3.4], [-wm * 0.1, len - 1.8, wm * 0.55, len - 3.0]]);                       // elbow folds
        fold([[-wm * 0.5, len - 6.0], [0, len - 4.8, wm * 0.4, len - 5.6]], 0.45, 0.4);
        hi([[-wm * 0.4, len - 4.4], [0, len - 3.3, wm * 0.4, len - 4.1]]);
        if (baggy) fold([[-wm * 0.2, 4], [wm * 0.3, 7, -wm * 0.1, 10]], 0.5, 0.38);
      } else if (seg === 'fore') {
        fold([[-wm * 0.6, 2.6], [0, 4.0, wm * 0.5, 2.4]], 0.5, 0.45);                                    // inner elbow
        if (!tailored || style === 'shirt') fold([[-wm * 0.6, len - 4.6], [0, len - 3.4, wm * 0.6, len - 4.4]], 0.5, 0.45);
        _ov2Dash(ctx, _OV2_STITCH, 0.3, [0.5, 0.45], [[-wm, len - 1.6], [0, len - 0.6, wm, len - 1.6]]);  // cuff stitching
        if (baggy) fold([[-wm * 0.3, 6], [wm * 0.2, 8, -wm * 0.2, 10.5]], 0.45, 0.35);
      } else if (seg === 'thigh') {
        _ov2Dash(ctx, _OV2_STITCH, 0.3, [0.6, 0.5], [[w0 * 0.6, 1.5], [wm * 0.66, len * 0.5, w1 * 0.6, len]]); // outseam
        if (tailored) {
          hi([[-w0 * 0.05, 2], [-wm * 0.05, len * 0.5, -w1 * 0.05, len]], 0.55, 0.32);                     // pressed crease
          fold([[-wm * 0.5, len - 2.4], [0, len - 1.2, wm * 0.4, len - 2.2]], 0.45, 0.35);
        } else {
          fold([[-wm * 0.65, 3.0], [-wm * 0.1, 5.0, wm * 0.3, 3.4]], 0.5, 0.42);                         // hip folds
          fold([[-wm * 0.7, len - 3.6], [-wm * 0.1, len - 1.8, wm * 0.5, len - 3.2]]);                  // knee folds
          fold([[-wm * 0.5, len - 6.2], [0, len - 5.0, wm * 0.45, len - 6.0]], 0.45, 0.4);
          hi([[-wm * 0.4, len - 4.8], [0, len - 3.7, wm * 0.4, len - 4.6]]);
          if (baggy) { fold([[-wm * 0.3, 6], [-wm * 0.6, 9, -wm * 0.35, 12]], 0.5, 0.38); fold([[wm * 0.25, 5], [wm * 0.5, 8.5, wm * 0.3, 11.5]], 0.45, 0.32); }
        }
      } else if (seg === 'calf') {
        _ov2Dash(ctx, _OV2_STITCH, 0.3, [0.6, 0.5], [[w0 * 0.55, 1.5], [wm * 0.62, len * 0.5, w1 * 0.6, len]]);
        if (tailored) {
          hi([[-w0 * 0.05, 1.5], [-wm * 0.05, len * 0.5, -w1 * 0.05, len - 1]], 0.55, 0.3);
          fold([[-wm * 0.5, len - 2.4], [0, len - 1.4, wm * 0.5, len - 2.3]], 0.45, 0.38);            // break over the shoe
        } else {
          fold([[-wm * 0.6, 2.2], [0, 3.6, wm * 0.5, 2.0]], 0.5, 0.42);                                   // back of the knee
          fold([[-wm * 0.6, len - 3.0], [0, len - 1.8, wm * 0.6, len - 2.8]], 0.5, 0.45);                // ankle bunching
          fold([[-wm * 0.5, len - 5.0], [0, len - 4.0, wm * 0.5, len - 4.8]], 0.45, 0.38);
          if (baggy) fold([[-wm * 0.2, 6], [wm * 0.2, 9, -wm * 0.1, 12]], 0.45, 0.32);
        }
      }
    }

    // ---------------------------------------------------------------------------------------------------------
    // TORSO DETAIL per outfit (torso frame: neck ~(0.5,-66), shoulders x ±12 at y -61, waist ±9.5 at y -36)
    const _ov2Btn = (ctx, x, y, r, col, ink) => {
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = ink; ctx.lineWidth = 0.35; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.35, 0, Math.PI * 2); ctx.fill();
    };
    const _ov2Pattern = (ctx, x0, x1, y0, y1, step, fn) => { for (let y = y0; y <= y1; y += step) for (let x = x0 + ((y / step) % 2 ? step / 2 : 0); x <= x1; x += step) fn(x, y); };
    const OUTFIT_V2_TORSO = {
      // 1 · Shirtless Brawler: sash folds + knot, bead cord
      1(ctx, cfg, ink) {
        const t = cfg.trimColor, d = shadeHexColor(t, -0.4);
        _ov2Fold(ctx, d, [[-8.6, -36.0], [-2, -34.0, 4.0, -35.4]], 0.5, 0.55);
        _ov2Fold(ctx, d, [[-8.2, -33.6], [-1, -31.6, 6.0, -33.2]], 0.5, 0.5);
        _ov2Fold(ctx, shadeHexColor(t, 0.35), [[-7.6, -35.0], [0, -33.0, 7.0, -34.4]], 0.45, 0.4);
      },
      // 2 · Academy: lapel pick-stitching, blazer buttons, knit vest texture, tie stripes, breast pocket
      2(ctx, cfg, ink) {
        const b = cfg.outfitColor, t = cfg.trimColor;
        _ov2Dash(ctx, 'rgba(255,255,255,0.3)', 0.28, [0.45, 0.45], [[-5.4, -61.0], [-4.0, -55, -6.4, -48.0]]);
        _ov2Dash(ctx, 'rgba(255,255,255,0.25)', 0.28, [0.45, 0.45], [[7.4, -60.6], [6.8, -55, 7.6, -49.0]]);
        ctx.strokeStyle = shadeHexColor(b, -0.45); ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(-10.4, -50.8); ctx.lineTo(-6.8, -51.2); ctx.stroke(); // breast pocket welt
        ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.moveTo(-9.6, -51.0); ctx.lineTo(-8.8, -52.6); ctx.lineTo(-8.0, -51.2); ctx.lineTo(-7.3, -52.2); ctx.lineTo(-7.2, -51.1); ctx.closePath(); ctx.fill();
        _ov2Btn(ctx, -6.0, -44.0, 0.75, shadeHexColor(t, -0.1), ink); _ov2Btn(ctx, -6.2, -40.6, 0.75, shadeHexColor(t, -0.1), ink);
        ctx.save(); ctx.globalAlpha = 0.22; ctx.strokeStyle = shadeHexColor(b, -0.5); ctx.lineWidth = 0.3;     // vest knit (cable rows)
        ctx.beginPath(); for (let x = -4.6; x <= 6.6; x += 1.1) { for (let y = -53; y < -40; y += 1.4) { ctx.moveTo(x - 0.35, y); ctx.lineTo(x, y + 0.6); ctx.lineTo(x + 0.35, y); } } ctx.stroke(); ctx.restore();
        ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 0.4; ctx.beginPath();           // tie stripes
        for (let k = 0; k < 6; k++) { const y = -56.2 + k * 2.2; ctx.moveTo(1.8, y); ctx.lineTo(4.6, y - 1.0); } ctx.stroke(); ctx.restore();
      },
      // 3 · Hanfu: embroidered collar band (cloud scroll), brocade dots on the robe, drape folds
      3(ctx, cfg, ink) {
        const b = cfg.outfitColor, t = cfg.trimColor;
        ctx.save(); ctx.globalAlpha = 0.16; ctx.fillStyle = shadeHexColor(b, 0.45);
        _ov2Pattern(ctx, -12, 12, -58, -38, 3.2, (x, y) => { if (Math.abs(x - 1) > 3.2) { ctx.beginPath(); ctx.arc(x, y, 0.55, 0, Math.PI * 2); ctx.fill(); } });
        ctx.restore();
        _ov2Fold(ctx, shadeHexColor(b, -0.45), [[-11.6, -52], [-8.4, -47, -6.4, -40]], 0.6, 0.5);
        _ov2Fold(ctx, shadeHexColor(b, -0.45), [[11.8, -52], [9.4, -47, 8.6, -40]], 0.6, 0.5);
        _ov2Fold(ctx, shadeHexColor(b, 0.3), [[-10.6, -50], [-7.8, -46, -6.0, -41]], 0.45, 0.3);
        ctx.save(); ctx.strokeStyle = t; ctx.globalAlpha = 0.8; ctx.lineWidth = 0.35; ctx.beginPath();     // cloud scrolls along the collar band
        for (let k = 0; k < 6; k++) { const u = k / 5, x = -5.4 + u * 10.6, y = -61.4 + u * 15.6; ctx.moveTo(x + 0.7, y); ctx.arc(x, y, 0.7, 0, Math.PI * 1.5); }
        ctx.stroke(); ctx.restore();
      },
      // 4 · Shinobi: kusari (chain mail) rings in the V, wrap-jacket folds, obi stitching
      4(ctx, cfg, ink) {
        const b = cfg.outfitColor;
        ctx.save(); ctx.strokeStyle = '#94a3b8'; ctx.globalAlpha = 0.4; ctx.lineWidth = 0.22;
        _ov2Pattern(ctx, -1.5, 5.5, -58, -50, 0.9, (x, y) => { if (Math.abs(x - 2) < (-50 - y) * 0.5 + 0.6) { ctx.beginPath(); ctx.arc(x, y, 0.42, 0, Math.PI * 2); ctx.stroke(); } });
        ctx.restore();
        const dk = shadeHexColor(b, -0.45);
        _ov2Fold(ctx, dk, [[-11.2, -54], [-6, -50, -3.0, -44]], 0.6, 0.5); _ov2Fold(ctx, dk, [[-10.8, -48], [-7, -45, -5.0, -40]], 0.5, 0.45);
        _ov2Fold(ctx, dk, [[11.6, -53], [8.4, -49, 7.6, -43]], 0.55, 0.45);
        _ov2Dash(ctx, 'rgba(255,255,255,0.2)', 0.3, [0.5, 0.45], [[-9.4, -38.6], [0, -37.2, 9.4, -38.6]]);
      },
      // 5 · Haori: kikko brocade over the coat, collar stitching, inner kimono folds, haori-himo cord with tassels
      5(ctx, cfg, ink) {
        const b = cfg.outfitColor, t = cfg.trimColor;
        ctx.save(); ctx.globalAlpha = 0.14; ctx.strokeStyle = shadeHexColor(b, 0.5); ctx.lineWidth = 0.3;
        const hex = (x, y, r) => { ctx.beginPath(); for (let k = 0; k <= 6; k++) { const a = Math.PI / 3 * k; ctx[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.stroke(); };
        _ov2Pattern(ctx, -13, -5.5, -60, -38, 2.6, (x, y) => hex(x, y, 1.2)); _ov2Pattern(ctx, 8.5, 13, -60, -38, 2.6, (x, y) => hex(x, y, 1.2));
        ctx.restore();
        ctx.strokeStyle = t; ctx.lineWidth = 0.6;                                                            // himo cord + tassels
        ctx.beginPath(); ctx.moveTo(-4.6, -49.5); ctx.quadraticCurveTo(1.6, -47.4, 7.4, -49.8); ctx.stroke();
        _ov2Btn(ctx, 1.4, -48.0, 0.9, t, ink);
        for (const x of [0.6, 2.2]) { ctx.strokeStyle = shadeHexColor(t, -0.2); ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(x, -47.2); ctx.lineTo(x - 0.2, -44.2); ctx.stroke(); }
        _ov2Dash(ctx, 'rgba(255,255,255,0.3)', 0.28, [0.45, 0.45], [[-4.8, -61], [-5.4, -52, -4.6, -40]]);
        _ov2Dash(ctx, 'rgba(255,255,255,0.3)', 0.28, [0.45, 0.45], [[7.6, -61], [8.0, -52, 7.4, -40]]);
      },
      // 6 · Suit: shirt pinstripes, placket buttons, collar stitch, tie pattern, belt holes
      6(ctx, cfg, ink) {
        ctx.save(); ctx.globalAlpha = 0.18; ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 0.25; ctx.beginPath();
        for (let x = -11; x <= 12; x += 1.3) { ctx.moveTo(x, -60); ctx.lineTo(x * 0.92, -37); } ctx.stroke(); ctx.restore();
        for (let k = 0; k < 4; k++) _ov2Btn(ctx, 0.4 - k * 0.05, -53 + k * 4.2, 0.45, '#f1f5f9', 'rgba(30,25,40,0.6)');
        ctx.save(); ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 0.4; ctx.beginPath();
        for (let k = 0; k < 7; k++) { const y = -56 + k * 2.0; ctx.moveTo(1.8, y); ctx.lineTo(4.0, y - 1.2); } ctx.stroke(); ctx.restore();
        ctx.fillStyle = 'rgba(0,0,0,0.5)'; for (const x of [-7.0, -5.6, -4.2]) { ctx.beginPath(); ctx.arc(x, -35.4, 0.3, 0, Math.PI * 2); ctx.fill(); }
        _ov2Fold(ctx, '#94a3b8', [[-11, -46], [-6, -43, -2, -42.5]], 0.5, 0.45); _ov2Fold(ctx, '#94a3b8', [[11, -46], [8, -43.5, 5, -42.8]], 0.5, 0.45);
      },
      // 7 · Monk: kasaya patchwork seams (rice-field pattern) with stitching, drape folds
      7(ctx, cfg, ink) {
        const b = cfg.outfitColor, dk = shadeHexColor(b, -0.45);
        ctx.save(); ctx.beginPath(); ctx.moveTo(-14, -64); ctx.lineTo(-2, -64); ctx.lineTo(9, -40); ctx.lineTo(9, -34); ctx.lineTo(-14, -34); ctx.closePath(); ctx.clip();
        for (const y of [-56, -49, -42]) _ov2Dash(ctx, dk, 0.35, [0.6, 0.45], [[-13, y], [6, y + 2.4]], 0.7);
        for (const x of [-9, -4, 1]) _ov2Dash(ctx, dk, 0.35, [0.6, 0.45], [[x, -62], [x + 1.6, -36]], 0.7);
        _ov2Fold(ctx, dk, [[-11, -60], [-4, -52, 2, -44]], 0.6, 0.45); _ov2Fold(ctx, shadeHexColor(b, 0.3), [[-10, -58], [-3.5, -51, 2.6, -45]], 0.45, 0.3);
        ctx.restore();
      },
      // 8 · Lamellar: rivets on the plates, lacing crosses, engraved rings on the mirror plate
      8(ctx, cfg, ink) {
        const t = cfg.trimColor;
        ctx.save(); ctx.fillStyle = shadeHexColor(t, 0.2); ctx.globalAlpha = 0.75;
        _ov2Pattern(ctx, -11, 12, -56, -38, 2.6, (x, y) => { if (Math.hypot(x - 1, y - 50) > 4.2) { ctx.beginPath(); ctx.arc(x, y, 0.28, 0, Math.PI * 2); ctx.fill(); } });
        ctx.restore();
        ctx.strokeStyle = shadeHexColor(t, -0.3); ctx.lineWidth = 0.35;
        ctx.beginPath(); ctx.arc(1.0, -50.0, 2.6, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(1.0, -50.0, 3.4, 0, Math.PI * 2); ctx.stroke();
      },
      // 9 · Jianghu: quilted travel jacket seams, a stitched repair patch, scarf knit
      9(ctx, cfg, ink) {
        const b = cfg.outfitColor, dk = shadeHexColor(b, -0.42);
        for (const y of [-54, -48, -42]) { _ov2Dash(ctx, dk, 0.3, [0.6, 0.5], [[-12, y], [-4, y + 1.2]], 0.7); _ov2Dash(ctx, dk, 0.3, [0.6, 0.5], [[6.5, y + 1.2], [12.5, y]], 0.7); }
        ctx.fillStyle = shadeHexColor(b, -0.18); ctx.strokeStyle = 'rgba(20,14,30,0.6)'; ctx.lineWidth = 0.35;
        ctx.beginPath(); ctx.moveTo(-10.6, -47); ctx.lineTo(-7.0, -47.6); ctx.lineTo(-6.6, -44.0); ctx.lineTo(-10.2, -43.4); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,240,220,0.5)'; ctx.lineWidth = 0.25; ctx.beginPath();
        for (let k = 0; k < 6; k++) { const u = k / 5; ctx.moveTo(-10.4 + u * 3.4, -47.6 - u * 0.5); ctx.lineTo(-10.2 + u * 3.4, -46.6 - u * 0.5); } ctx.stroke();
        _ov2Fold(ctx, dk, [[-11.4, -52], [-8, -48, -6, -42]], 0.55, 0.45);
      },
      // 10 · Greatcoat: shiny buttons, piping along the front, flap pockets, aiguillette twist
      10(ctx, cfg, ink) {
        const b = cfg.outfitColor, t = cfg.trimColor;
        _ov2Dash(ctx, shadeHexColor(t, 0.1), 0.45, [], [[-2.2, -60], [-2.6, -48, -2.2, -36]], 0.7);
        for (const [x, y] of [[-10.6, -42.0], [6.6, -42.4]]) {
          ctx.fillStyle = shadeHexColor(b, -0.12); ctx.strokeStyle = 'rgba(20,14,30,0.65)'; ctx.lineWidth = 0.35;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 4.0, y - 0.2); ctx.lineTo(x + 3.8, y + 1.8); ctx.quadraticCurveTo(x + 2, y + 2.3, x + 0.2, y + 1.9); ctx.closePath(); ctx.fill(); ctx.stroke();
          _ov2Btn(ctx, x + 2.0, y + 1.3, 0.4, t, ink);
        }
        ctx.save(); ctx.strokeStyle = shadeHexColor(t, 0.25); ctx.lineWidth = 0.3; ctx.beginPath();          // aiguillette twist ticks
        for (let k = 0; k < 9; k++) { const u = k / 8, x = 9.6 - u * 8.0, y = -58.6 + u * 8.4; ctx.moveTo(x - 0.4, y - 0.3); ctx.lineTo(x + 0.4, y + 0.3); } ctx.stroke(); ctx.restore();
        _ov2Fold(ctx, shadeHexColor(b, -0.45), [[-11, -50], [-7, -46, -5, -38]], 0.55, 0.45);
      },
      // 11 · Tang vest: cloud-coin brocade, piping along the edges, sash folds
      11(ctx, cfg, ink) {
        const b = cfg.outfitColor, t = cfg.trimColor;
        ctx.save(); ctx.globalAlpha = 0.17; ctx.strokeStyle = shadeHexColor(b, 0.55); ctx.lineWidth = 0.3;
        _ov2Pattern(ctx, -11, 12, -58, -40, 3.4, (x, y) => { if (Math.abs(x - 1.2) > 2.4) { ctx.beginPath(); ctx.arc(x, y, 0.9, 0, Math.PI * 2); ctx.moveTo(x - 0.4, y); ctx.lineTo(x + 0.4, y); ctx.moveTo(x, y - 0.4); ctx.lineTo(x, y + 0.4); ctx.stroke(); } });
        ctx.restore();
        _ov2Fold(ctx, shadeHexColor(t, -0.4), [[-9, -36.2], [0, -34.6, 9, -36.0]], 0.5, 0.55);
        _ov2Fold(ctx, shadeHexColor(t, 0.35), [[-8.6, -35.2], [0, -33.6, 8.6, -35.0]], 0.4, 0.4);
      },
      // 12 · Storm Fist: bandage overlap shading + stitch, small frays
      12(ctx, cfg, ink) {
        for (const y of [-47.2, -44.4, -41.6, -38.8, -36.0]) _ov2Dash(ctx, 'rgba(120, 100, 80, 0.4)', 0.3, [0.4, 0.5], [[-6.5, y], [0.2, y + 0.9, 7, y - 0.2]]);
      }
    };


    // ---- FEMALE (BODY V2 female): fabric styles per outfit and light torso detail (narrower frame: shoulders ~-58,
    // waist ±8.6 at -36.5, bust around x 2..12, y -52..-44 — details stay clear of the bust curve)
    const OUTFIT_V2_LIMB_STYLE_F = {
      0: { sleeve: 'tailored', pants: 'stocking' }, 1: { sleeve: 'tailored', pants: 'stocking' }, 2: { pants: 'stocking' },
      3: { sleeve: 'armor', pants: 'armor' }, 4: { sleeve: 'plain', pants: 'stocking', leg: 'ties' }, 5: { sleeve: 'loose', pants: 'baggy', leg: 'pleats' },
      6: { sleeve: 'shirt', pants: 'stocking' }, 7: { sleeve: 'tailored', pants: 'stocking' }, 8: { sleeve: 'armor', pants: 'armor' },
      9: { sleeve: 'loose', pants: 'baggy' }, 10: { sleeve: 'tailored', pants: 'tailored', leg: 'stripe' }, 11: { sleeve: 'loose', pants: 'baggy', leg: 'ankle' },
      12: { sleeve: 'none', pants: 'none' }, 13: { sleeve: 'none', pants: 'none' }
    };
    const OUTFIT_V2_TORSO_F = {
      // 0 · Street Crop Jacket: jacket edge stitching, zip teeth, rib hem on the bustier
      0(ctx, cfg) {
        const b = cfg.outfitColor;
        _ov2Dash(ctx, 'rgba(255,255,255,0.28)', 0.28, [0.5, 0.45], [[-8.2, -58], [-9.4, -50, -8.0, -43]]);
        _ov2Fold(ctx, shadeHexColor(b, -0.45), [[-9.2, -52], [-7.4, -49, -6.6, -45]], 0.5, 0.5);
      },
      // 1 · Academy: blazer pick-stitching, two buttons, pleat lines at the waist
      1(ctx, cfg, ink) {
        const b = cfg.outfitColor, t = cfg.trimColor;
        _ov2Dash(ctx, 'rgba(255,255,255,0.28)', 0.28, [0.45, 0.45], [[-7.6, -58], [-8.4, -50, -7.4, -40]]);
        _ov2Btn(ctx, -2.6, -41.4, 0.6, shadeHexColor(t, -0.1), ink); _ov2Btn(ctx, -2.8, -38.6, 0.6, shadeHexColor(t, -0.1), ink);
        _ov2Fold(ctx, shadeHexColor(b, -0.45), [[-8.4, -46], [-6.4, -43, -5.6, -38]], 0.5, 0.5);
      },
      // 2 · Qipao: faint floral brocade dots, side frog-button stitches
      2(ctx, cfg) {
        const b = cfg.outfitColor;
        ctx.save(); ctx.globalAlpha = 0.16; ctx.fillStyle = shadeHexColor(b, 0.5);
        _ov2Pattern(ctx, -9, 0, -56, -38, 2.8, (x, y) => { ctx.beginPath(); ctx.arc(x, y, 0.45, 0, Math.PI * 2); ctx.fill(); });
        ctx.restore();
        _ov2Fold(ctx, shadeHexColor(b, -0.45), [[-8.6, -44], [-5, -41, -2, -40]], 0.5, 0.45);
      },
      // 4 · Kunoichi: wrap folds, sash stitching
      4(ctx, cfg) {
        const b = cfg.outfitColor;
        _ov2Fold(ctx, shadeHexColor(b, -0.45), [[-8.8, -50], [-6, -46, -3.6, -42]], 0.55, 0.5);
        _ov2Dash(ctx, 'rgba(255,255,255,0.2)', 0.28, [0.5, 0.45], [[-8.2, -38.6], [0, -37.4, 8.2, -38.6]]);
      },
      // 5 · Shrine maiden: kosode fold lines, collar stitching
      5(ctx, cfg) {
        _ov2Fold(ctx, '#94a3b8', [[-8.4, -50], [-6, -46, -4, -41]], 0.5, 0.45);
        _ov2Dash(ctx, 'rgba(30,25,40,0.3)', 0.28, [0.45, 0.45], [[-5.4, -58], [-2.6, -52, 1.8, -46]]);
      },
      // 6 · Maid: fine pintucks on the bib, waist seam
      6(ctx, cfg) {
        ctx.save(); ctx.strokeStyle = 'rgba(100,110,130,0.28)'; ctx.lineWidth = 0.25; ctx.beginPath();
        for (const x of [-1.6, -0.6, 0.4]) { ctx.moveTo(x, -54); ctx.lineTo(x - 0.3, -42); } ctx.stroke(); ctx.restore();
      },
      // 7 · Gothic corset: boning seams on the corset
      7(ctx, cfg) {
        const b = cfg.outfitColor;
        for (const x of [-7.2, -4.6]) _ov2Dash(ctx, shadeHexColor(b, -0.5), 0.3, [0.5, 0.4], [[x, -48], [x - 0.6, -37]], 0.7);
      },
      // 9 · Ruqun: sleeve-side drape folds, faint cloud dots
      9(ctx, cfg) {
        const b = cfg.outfitColor;
        _ov2Fold(ctx, shadeHexColor(b, -0.45), [[-9, -52], [-6.6, -46, -5.2, -40]], 0.55, 0.45);
        _ov2Fold(ctx, shadeHexColor(b, 0.3), [[-8.4, -51], [-6.2, -46, -4.8, -41]], 0.4, 0.3);
      },
      // 10 · Officer greatcoat: front piping + flap pocket
      10(ctx, cfg, ink) {
        const b = cfg.outfitColor, t = cfg.trimColor;
        ctx.fillStyle = shadeHexColor(b, -0.12); ctx.strokeStyle = 'rgba(20,14,30,0.6)'; ctx.lineWidth = 0.3;
        ctx.beginPath(); ctx.moveTo(-8.6, -40); ctx.lineTo(-5.4, -40.2); ctx.lineTo(-5.5, -38.6); ctx.quadraticCurveTo(-7, -38.2, -8.4, -38.6); ctx.closePath(); ctx.fill(); ctx.stroke();
        _ov2Btn(ctx, -7.0, -39.0, 0.35, t, ink);
        _ov2Fold(ctx, shadeHexColor(b, -0.45), [[-9, -50], [-7, -46, -6, -42]], 0.5, 0.45);
      },
      // 11 · Tang top: coin brocade (faint), sash folds
      11(ctx, cfg) {
        const b = cfg.outfitColor, t = cfg.trimColor;
        ctx.save(); ctx.globalAlpha = 0.15; ctx.strokeStyle = shadeHexColor(b, 0.55); ctx.lineWidth = 0.28;
        _ov2Pattern(ctx, -9, -1, -56, -42, 3.2, (x, y) => { ctx.beginPath(); ctx.arc(x, y, 0.8, 0, Math.PI * 2); ctx.stroke(); });
        ctx.restore();
        _ov2Fold(ctx, shadeHexColor(t, -0.4), [[-8, -37], [0, -35.8, 8, -37]], 0.45, 0.5);
      }
    };

    function outfitV2Torso(ctx, cfg, isFemale, ink) {
      if (!_bv || (isFemale ? !_artFemaleDraw : !_artMaleDraw) || !_gfxFine()) return;
      const o = isFemale ? null : OUTFIT_V2_MALE[cfg.outfitId], tf = (isFemale ? OUTFIT_V2_TORSO_F : OUTFIT_V2_TORSO)[cfg.outfitId];
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (o && o.torso) o.torso(ctx, cfg, ink); else if (tf) tf(ctx, cfg, ink);
      ctx.restore();
    }
    function outfitV2Limb(ctx, len, w0, w1, wm, fill, isSkin) {
      if (!_bv || !(_artMaleDraw || _artFemaleDraw) || !_ov2Cfg || !_ov2Seg || !_gfxFine()) return;
      const fem = _ov2Cfg.gender === 'FEMALE', id = _ov2Cfg.outfitId, o = fem ? null : OUTFIT_V2_MALE[id];
      ctx.save(); ctx.lineCap = 'round';
      if (o && o.limb) o.limb(ctx, _ov2Seg, len, w0, w1, wm, fill, isSkin, '#1b1424');
      else _ov2GenericLimb(ctx, _ov2Seg, len, w0, w1, wm, fill, isSkin, (fem ? OUTFIT_V2_LIMB_STYLE_F : OUTFIT_V2_LIMB_STYLE)[id] || {});
      ctx.restore();
    }
