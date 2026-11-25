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

    function _ov2Dash(ctx, col, lw, dash, pts, alpha = 1) {
      ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.globalAlpha = alpha; ctx.setLineDash(dash); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) { const q = pts[i]; if (q.length === 4) ctx.quadraticCurveTo(q[0], q[1], q[2], q[3]); else ctx.lineTo(q[0], q[1]); }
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

    function outfitV2Torso(ctx, cfg, isFemale, ink) {
      if (!_bv || isFemale || !_artMaleDraw) return;
      const o = OUTFIT_V2_MALE[cfg.outfitId];
      if (o && o.torso) { ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; o.torso(ctx, cfg, ink); ctx.restore(); }
    }
    function outfitV2Limb(ctx, len, w0, w1, wm, fill, isSkin) {
      if (!_bv || !_artMaleDraw || !_ov2Cfg || !_ov2Seg) return;
      const o = OUTFIT_V2_MALE[_ov2Cfg.outfitId];
      if (o && o.limb) { ctx.save(); ctx.lineCap = 'round'; o.limb(ctx, _ov2Seg, len, w0, w1, wm, fill, isSkin, '#1b1424'); ctx.restore(); }
    }
