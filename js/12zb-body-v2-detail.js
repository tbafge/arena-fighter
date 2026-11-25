    // ============================================================================
    // 12ZB. BODY V2 DETAIL (male, behind ART_UPGRADE.bodyV2Male): a much more detailed bare body.
    //   - Torso: same outer silhouette as the classic body (so every outfit still lines up), painted in layers:
    //     3-tone cel shading with soft gradients, pectorals as volumes (lit top, cast shadow under), sternum groove,
    //     6 ab blocks each with its own light / shadow, serratus fingers + obliques on the lit side, navel, Adonis
    //     V, clavicles + trapezius, skin sheen, rim light, waist occlusion. Inner anatomy lines are thin warm-brown
    //     strokes of varied weight (not black ink), so the body reads as sculpted rather than outlined.
    //   - Bare arms (via _limb): muscle belly volume, a separation line between the two heads, joint crease,
    //     stronger rim light, a faint vein on forearms.
    //   - Neck: sternocleidomastoid cords, Adam's apple, under-jaw shadow.
    //   Torso coordinates: shoulders y -62, waist -35; near (lit) side is +x, far side -x, sternum at x 3.8.
    // ============================================================================
    const _BV_LINE = 'rgba(92, 44, 32, 0.55)';      // warm anatomy line
    const _BV_LINE_SOFT = 'rgba(92, 44, 32, 0.32)';
    function _bvSkinTones(skin) {
      return { base: skin.base, mid: shadeHexColor(skin.base, -0.08), shadow: skin.shadow, deep: shadeHexColor(skin.base, -0.3),
        light: shadeHexColor(skin.base, 0.1), hi: 'rgba(255, 250, 244, 0.55)' };
    }
    function _bvTorsoPath(ctx) { // the classic male torso outline (outfits are drawn to fit it)
      ctx.beginPath();
      ctx.moveTo(-11.2, -62.0);
      ctx.bezierCurveTo(-13.4, -55.0, -11.4, -46.0, -8.8, -35.0);
      ctx.quadraticCurveTo(0.5, -33.2, 9.0, -35.0);
      ctx.bezierCurveTo(10.6, -44.0, 13.0, -53.0, 11.0, -61.5);
      ctx.quadraticCurveTo(0, -63.2, -11.2, -62.0);
      ctx.closePath();
    }
    // a soft blob: radial gradient ellipse
    function _bvBlob(ctx, x, y, rx, ry, rot, col, a) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(rx, ry);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, col.replace('A', a)); g.addColorStop(1, col.replace('A', 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }

    function bodyV2Chest(ctx, fullBare, skin, inkLine) {
      const S = _bvSkinTones(skin);
      ctx.save();
      // 1. base fill: soft left-to-right form gradient (far side darker)
      const fg = ctx.createLinearGradient(-12, 0, 12, 0);
      fg.addColorStop(0, S.shadow); fg.addColorStop(0.3, S.mid); fg.addColorStop(0.62, S.base); fg.addColorStop(1, S.light);
      ctx.fillStyle = fg; _bvTorsoPath(ctx); ctx.fill();
      _bvTorsoPath(ctx); ctx.clip();

      // 2. far-side lat / ribcage core shadow (cel band with a soft inner edge)
      ctx.fillStyle = S.shadow;
      ctx.beginPath();
      ctx.moveTo(-12, -62); ctx.bezierCurveTo(-13.6, -55, -11.6, -46, -9, -34);
      ctx.lineTo(-3.4, -34); ctx.bezierCurveTo(-4.6, -42, -5.8, -50, -4.2, -62.5); ctx.closePath(); ctx.fill();
      const sg = ctx.createLinearGradient(-5.4, 0, -1.4, 0);
      sg.addColorStop(0, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
      _bvBlob(ctx, -8.6, -47, 3.2, 12, 0.05, 'rgba(70, 30, 25, A)', 0.28); // deep core along the side

      // 3. trapezius slopes + clavicles (bone highlight with a shadow pocket below)
      _bvBlob(ctx, -6.5, -61.5, 4.4, 1.6, 0.08, 'rgba(70, 30, 25, A)', 0.25);
      _bvBlob(ctx, 8.4, -61.4, 3.6, 1.4, -0.1, 'rgba(70, 30, 25, A)', 0.18);
      ctx.strokeStyle = 'rgba(255, 248, 240, 0.55)'; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(-5.8, -59.6); ctx.quadraticCurveTo(-1.6, -58.6, 1.4, -59.2); ctx.moveTo(3.2, -59.2); ctx.quadraticCurveTo(6.8, -58.6, 9.6, -59.8); ctx.stroke();
      ctx.strokeStyle = _BV_LINE; ctx.lineWidth = 0.75;
      ctx.beginPath(); ctx.moveTo(-6.2, -59.0); ctx.quadraticCurveTo(-1.6, -57.9, 1.2, -58.5); ctx.moveTo(3.4, -58.5); ctx.quadraticCurveTo(6.9, -57.9, 9.8, -59.2); ctx.stroke();
      // sternal notch
      ctx.fillStyle = 'rgba(70, 30, 25, 0.35)'; ctx.beginPath(); ctx.ellipse(2.3, -58.6, 1.1, 0.7, 0, 0, Math.PI * 2); ctx.fill();

      // 4. pectorals: two volumes, lit from the top-right, with cast shadows under them
      const pec = (cx, w, x0, x1, far) => {
        const g = ctx.createRadialGradient(cx + w * 0.25, -55.5, 0.5, cx, -53.6, w * 1.05);
        g.addColorStop(0, far ? S.mid : S.light); g.addColorStop(0.65, far ? S.shadow : S.base); g.addColorStop(1, far ? S.deep : S.mid);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(x0, -58.2); ctx.quadraticCurveTo((x0 + x1) / 2, -58.8, x1, -58.0);
        ctx.bezierCurveTo(x1 + (far ? 0.4 : 1.6), -55.0, x1 + (far ? -0.2 : 0.6), -51.6, x1 - 1.0, -50.6);
        ctx.quadraticCurveTo((x0 + x1) / 2, -48.4, x0, -51.0);
        ctx.quadraticCurveTo(x0 - 0.3, -55, x0, -58.2); ctx.closePath(); ctx.fill();
      };
      pec(-1.0, 6.2, -5.6, 3.5, true);
      pec(7.4, 5.0, 4.1, 11.2, false);
      // cast shadow crescents under the pecs
      ctx.fillStyle = S.deep; ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.moveTo(-5.8, -51.2); ctx.quadraticCurveTo(-0.6, -48.6, 3.6, -50.9); ctx.quadraticCurveTo(-0.6, -46.6, -5.8, -51.2);
      ctx.moveTo(4.2, -50.9); ctx.quadraticCurveTo(8.0, -48.8, 11.4, -51.0); ctx.quadraticCurveTo(8.0, -47.2, 4.2, -50.9);
      ctx.fill(); ctx.globalAlpha = 1;
      // specular sheen on the upper pecs
      _bvBlob(ctx, 0.6, -55.4, 3.0, 1.5, -0.12, 'rgba(255, 252, 246, A)', 0.55);
      _bvBlob(ctx, 8.2, -55.2, 2.4, 1.3, 0.12, 'rgba(255, 252, 246, A)', 0.7);
      // nipples (small, soft)
      ctx.fillStyle = 'rgba(150, 70, 60, 0.4)';
      ctx.beginPath(); ctx.ellipse(-0.6, -52.6, 0.55, 0.4, 0, 0, Math.PI * 2); ctx.ellipse(8.4, -52.6, 0.5, 0.38, 0, 0, Math.PI * 2); ctx.fill();
      // pec contour lines (thin, warm)
      ctx.strokeStyle = _BV_LINE; ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(-5.4, -51.3); ctx.quadraticCurveTo(-0.4, -49.0, 3.6, -51.1);
      ctx.moveTo(4.1, -51.1); ctx.quadraticCurveTo(8.0, -49.1, 11.1, -51.3);
      ctx.stroke();
      // sternum groove (soft shadow + fine line)
      _bvBlob(ctx, 3.8, -54.5, 0.9, 4.6, 0, 'rgba(70, 30, 25, A)', 0.3);
      ctx.strokeStyle = _BV_LINE_SOFT; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.moveTo(3.8, -57.4); ctx.lineTo(3.8, -51.6); ctx.stroke();

      if (fullBare) {
        // 5. abdominals: 3 rows x 2 blocks, each lit on top, shaded at the bottom; linea alba down the middle
        const rows = [[-49.4, -45.8], [-45.4, -41.8], [-41.4, -37.6]];
        rows.forEach(([y0, y1], i) => {
          [[-0.9, 3.4, true], [4.2, 8.3, false]].forEach(([x0, x1, far]) => {
            const g = ctx.createLinearGradient(0, y0, 0, y1);
            g.addColorStop(0, far ? S.mid : S.light); g.addColorStop(0.55, far ? S.shadow : S.base); g.addColorStop(1, far ? S.deep : S.shadow);
            ctx.fillStyle = g;
            const inset = i * 0.25;
            ctx.beginPath();
            ctx.moveTo(x0 + inset, y0 + 0.3); ctx.quadraticCurveTo((x0 + x1) / 2, y0 - 0.4, x1 - inset * 0.4, y0 + 0.3);
            ctx.quadraticCurveTo(x1 + 0.2, (y0 + y1) / 2, x1 - inset * 0.5, y1 - 0.2);
            ctx.quadraticCurveTo((x0 + x1) / 2, y1 + 0.5, x0 + inset, y1 - 0.2);
            ctx.quadraticCurveTo(x0 - 0.3, (y0 + y1) / 2, x0 + inset, y0 + 0.3); ctx.closePath(); ctx.fill();
            if (!far) _bvBlob(ctx, (x0 + x1) / 2 + 0.4, y0 + 1.1, 1.4, 0.7, 0, 'rgba(255, 252, 246, A)', 0.45);
          });
        });
        ctx.strokeStyle = _BV_LINE; ctx.lineWidth = 0.7;
        ctx.beginPath();
        rows.forEach(([y0, y1]) => { ctx.moveTo(-0.6, y1); ctx.quadraticCurveTo(1.5, y1 + 0.7, 3.4, y1); ctx.moveTo(4.2, y1); ctx.quadraticCurveTo(6.2, y1 + 0.7, 8.0, y1); });
        ctx.moveTo(3.8, -50.2); ctx.lineTo(3.8, -36.4);                                        // linea alba
        ctx.moveTo(-1.5, -49.0); ctx.bezierCurveTo(-2.3, -44.0, -1.7, -39.6, -0.8, -36.0);      // rectus outer edges
        ctx.moveTo(8.7, -49.0); ctx.bezierCurveTo(9.1, -44.0, 8.5, -39.6, 7.6, -36.0);
        ctx.stroke();
        // serratus anterior fingers + oblique on the lit side
        ctx.fillStyle = S.shadow; ctx.globalAlpha = 0.6;
        for (let k = 0; k < 3; k++) {
          const y = -50.6 + k * 2.6;
          ctx.beginPath(); ctx.moveTo(11.6 - k * 0.3, y); ctx.quadraticCurveTo(10.0, y + 0.6, 9.4, y + 1.6); ctx.quadraticCurveTo(10.6, y + 1.3, 11.8 - k * 0.3, y + 1.8); ctx.closePath(); ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.strokeStyle = _BV_LINE_SOFT; ctx.lineWidth = 0.6;
        ctx.beginPath(); ctx.moveTo(10.4, -43.4); ctx.bezierCurveTo(9.8, -40.6, 9.6, -38.4, 8.6, -35.6); ctx.stroke();
        // navel
        ctx.fillStyle = 'rgba(70, 30, 25, 0.55)'; ctx.beginPath(); ctx.ellipse(3.7, -36.6, 0.5, 0.75, 0, 0, Math.PI * 2); ctx.fill();
        // Adonis V (iliac furrows) into the waistband
        ctx.strokeStyle = _BV_LINE; ctx.lineWidth = 0.75;
        ctx.beginPath(); ctx.moveTo(-1.6, -38.6); ctx.quadraticCurveTo(0.2, -36.6, 1.6, -34.4); ctx.moveTo(8.8, -38.8); ctx.quadraticCurveTo(7.2, -36.6, 6.0, -34.4); ctx.stroke();
      }

      // 6. waist occlusion + rim light along the lit edge
      const wg = ctx.createLinearGradient(0, -40, 0, -34); wg.addColorStop(0, 'rgba(40, 18, 30, 0)'); wg.addColorStop(1, 'rgba(40, 18, 30, 0.22)');
      ctx.fillStyle = wg; ctx.fillRect(-14, -40, 28, 7);
      ctx.strokeStyle = 'rgba(255, 244, 232, 0.6)'; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(10.2, -59.6); ctx.bezierCurveTo(12.0, -53.0, 10.3, -44.0, 9.1, -36.2); ctx.stroke();
      ctx.restore();
    }

    // Bare arm segment detail (called from drawMaleLimbDetail inside the limb clip)
    function bodyV2LimbDetail(ctx, len, w0, w1, wm, fill) {
      const S = { shadow: shadeHexColor(fill, -0.16), deep: shadeHexColor(fill, -0.3), light: shadeHexColor(fill, 0.12) };
      const upper = w0 >= 4.2; // upper arm (deltoid / biceps) vs forearm
      // muscle belly: lit volume on the front, soft core shadow behind it
      _bvBlob(ctx, wm * 0.22, len * (upper ? 0.42 : 0.3), wm * 0.55, len * 0.3, 0, 'rgba(255, 250, 244, A)', 0.32);
      _bvBlob(ctx, -wm * 0.45, len * 0.5, wm * 0.4, len * 0.42, 0, 'rgba(70, 30, 25, A)', 0.26);
      ctx.strokeStyle = _BV_LINE; ctx.lineCap = 'round';
      if (upper) {
        ctx.lineWidth = 0.75; // deltoid cap + biceps / triceps separation
        ctx.beginPath(); ctx.moveTo(-w0 * 0.8, len * 0.2); ctx.quadraticCurveTo(0, len * 0.3, w0 * 0.75, len * 0.16); ctx.stroke();
        ctx.lineWidth = 0.6; ctx.strokeStyle = _BV_LINE_SOFT;
        ctx.beginPath(); ctx.moveTo(-w0 * 0.15, len * 0.36); ctx.bezierCurveTo(-wm * 0.3, len * 0.55, -w1 * 0.2, len * 0.75, -w1 * 0.05, len * 0.9); ctx.stroke();
      } else {
        ctx.lineWidth = 0.65; // brachioradialis + a faint vein toward the wrist
        ctx.beginPath(); ctx.moveTo(w0 * 0.5, len * 0.12); ctx.bezierCurveTo(wm * 0.35, len * 0.35, w1 * 0.1, len * 0.6, -w1 * 0.2, len * 0.82); ctx.stroke();
        ctx.strokeStyle = 'rgba(110, 120, 170, 0.22)'; ctx.lineWidth = 0.5;
        ctx.beginPath(); ctx.moveTo(w0 * 0.1, len * 0.45); ctx.quadraticCurveTo(w1 * 0.4, len * 0.7, w1 * 0.15, len * 0.95); ctx.stroke();
      }
      // joint crease at the bottom (elbow / wrist)
      ctx.strokeStyle = _BV_LINE_SOFT; ctx.lineWidth = 0.55;
      ctx.beginPath(); ctx.moveTo(-w1 * 0.6, len * 0.93); ctx.quadraticCurveTo(0, len * 0.97, w1 * 0.4, len * 0.92); ctx.stroke();
    }

    // Neck detail, drawn right after the classic neck (same coordinates)
    function bodyV2Neck(ctx, headX, headY, skin) {
      ctx.save();
      ctx.strokeStyle = _BV_LINE_SOFT; ctx.lineWidth = 0.6; ctx.lineCap = 'round';
      ctx.beginPath(); // sternocleidomastoid cords converging on the sternal notch
      ctx.moveTo(headX - 2.6, headY + 10.4); ctx.quadraticCurveTo(-0.6, -61.4, 1.6, -58.6);
      ctx.moveTo(headX + 2.0, headY + 10.6); ctx.quadraticCurveTo(2.6, -61.2, 2.8, -58.6);
      ctx.stroke();
      _bvBlob(ctx, headX + 0.4, headY + 12.6, 1.0, 0.9, 0, 'rgba(255, 250, 244, A)', 0.4);  // Adam's apple light
      _bvBlob(ctx, headX - 0.4, headY + 13.6, 1.2, 0.6, 0, 'rgba(70, 30, 25, A)', 0.28);     // and its shadow
      ctx.restore();
    }

    // ---------- hooks ----------
    (function () {
      const limb = drawMaleLimbDetail;
      drawMaleLimbDetail = function (ctx, len, w0, w1, wm, fill, isSkin) {
        const r = limb.apply(this, arguments);
        if (_bv && isSkin && _artMaleDraw) bodyV2LimbDetail(ctx, len, w0, w1, wm, fill);
        return r;
      };
      const neck = drawNeckSegment;
      drawNeckSegment = function (ctx, headX, headY, skin, inkLine) {
        const r = neck.apply(this, arguments);
        if (_bv && _artMaleDraw) bodyV2Neck(ctx, headX, headY, skin);
        return r;
      };
    })();

    // ---------- HANDS (BODY V2, male): wrist at (0,0), hand down to y ~6; 3/4 view of the back of the hand ----------
    // Grip: 4 curled fingers stacked around the handle (each with a knuckle bump and a shaded underside), the thumb
    // wrapped over the top with a nail, tendons on the back of the hand. Open hand (Onmyo casting): palm + 4 splayed
    // fingers with joints and nails + thumb. `gloved`: the back of the hand is covered (tape / glove plate).
    function bodyV2Hand(ctx, open, far, skin, ink, gloved) {
      const S = { base: skin.base, shadow: skin.shadow, deep: shadeHexColor(skin.base, -0.3), light: shadeHexColor(skin.base, 0.1) };
      const nail = 'rgba(255, 225, 220, 0.9)';
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (open) {
        const fingers = [[-2.0, 5.4, 0.35, 3.4], [-0.6, 6.0, 0.12, 4.0], [0.9, 6.0, -0.08, 3.8], [2.3, 5.4, -0.3, 3.2]];
        fingers.forEach(([x, y, ang, L], i) => {
          ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
          const w = 0.72 - i * 0.03;
          const g = ctx.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, S.shadow); g.addColorStop(1, S.light);
          ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-w, -0.6); ctx.lineTo(-w * 0.85, L - w); ctx.quadraticCurveTo(0, L + w * 0.6, w * 0.85, L - w); ctx.lineTo(w, -0.6); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 0.55; ctx.stroke();
          ctx.strokeStyle = _BV_LINE_SOFT; ctx.lineWidth = 0.3;
          ctx.beginPath(); ctx.moveTo(-w * 0.7, L * 0.38); ctx.lineTo(w * 0.6, L * 0.36); ctx.moveTo(-w * 0.6, L * 0.68); ctx.lineTo(w * 0.5, L * 0.66); ctx.stroke(); // joints
          ctx.fillStyle = nail; ctx.beginPath(); ctx.ellipse(w * 0.1, L - w * 0.55, w * 0.42, w * 0.55, 0, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        });
        // palm on top of the finger roots, with shading and palm lines
        ctx.fillStyle = S.base;
        ctx.beginPath(); ctx.moveTo(-2.4, -0.6); ctx.bezierCurveTo(-3.6, 1.4, -3.5, 4.2, -1.8, 6.2); ctx.quadraticCurveTo(0.4, 7.0, 2.2, 6.0); ctx.bezierCurveTo(4.2, 4.2, 4.6, 1.6, 3.4, 0.2); ctx.quadraticCurveTo(2.2, -0.8, -2.4, -0.6); ctx.closePath(); ctx.fill();
        _bvBlob(ctx, -1.2, 3.2, 1.6, 2.4, 0.1, 'rgba(110, 50, 40, A)', 0.28);
        _bvBlob(ctx, 1.4, 2.0, 1.2, 1.4, 0, 'rgba(255, 250, 244, A)', 0.35);
        ctx.strokeStyle = _BV_LINE_SOFT; ctx.lineWidth = 0.35;
        ctx.beginPath(); ctx.moveTo(-2.0, 2.2); ctx.quadraticCurveTo(0, 3.4, 2.6, 2.6); ctx.moveTo(-1.6, 4.0); ctx.quadraticCurveTo(0.4, 4.6, 2.2, 4.2); ctx.stroke();
        // thumb out to the side
        ctx.save(); ctx.translate(3.1, 1.3); ctx.rotate(-0.95);
        const tg = ctx.createLinearGradient(-0.9, 0, 0.9, 0); tg.addColorStop(0, S.shadow); tg.addColorStop(1, S.light);
        ctx.fillStyle = tg; ctx.beginPath(); ctx.moveTo(-0.85, -0.2); ctx.quadraticCurveTo(-1.05, 1.5, -0.55, 2.55); ctx.quadraticCurveTo(0.05, 3.35, 0.6, 2.5);
        ctx.quadraticCurveTo(0.95, 1.3, 0.85, -0.2); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(-0.85, -0.2); ctx.quadraticCurveTo(-1.05, 1.5, -0.55, 2.55); ctx.quadraticCurveTo(0.05, 3.35, 0.6, 2.5); ctx.quadraticCurveTo(0.95, 1.3, 0.85, -0.2); ctx.stroke();
        ctx.strokeStyle = _BV_LINE_SOFT; ctx.lineWidth = 0.3; ctx.beginPath(); ctx.moveTo(-0.7, 1.3); ctx.lineTo(0.6, 1.2); ctx.stroke(); // knuckle crease
        ctx.fillStyle = nail; ctx.beginPath(); ctx.ellipse(0.05, 2.55, 0.36, 0.44, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        ctx.strokeStyle = ink; ctx.lineWidth = 1.0;
        ctx.beginPath(); ctx.moveTo(-2.4, 0.0); ctx.bezierCurveTo(-3.5, 1.5, -3.4, 4.0, -1.8, 6.0); ctx.stroke();
      } else {
        // grip fist
        const g = ctx.createLinearGradient(-3.4, 0, 3.6, 0); g.addColorStop(0, S.shadow); g.addColorStop(0.55, S.base); g.addColorStop(1, S.light);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(-2.5, -0.6); ctx.bezierCurveTo(-3.5, 1.2, -3.4, 3.8, -2.0, 5.2); ctx.quadraticCurveTo(0.4, 6.0, 2.4, 4.8); ctx.bezierCurveTo(3.8, 3.6, 4.0, 1.2, 2.6, -0.6); ctx.closePath();
        ctx.fill();
        ctx.save(); ctx.clip();
        if (!gloved) { // tendons on the back of the hand
          ctx.strokeStyle = 'rgba(255, 250, 244, 0.35)'; ctx.lineWidth = 0.3;
          ctx.beginPath(); for (const x of [-1.4, -0.3, 0.8]) { ctx.moveTo(x - 0.3, 0.1); ctx.lineTo(x, 1.9); } ctx.stroke();
        }
        // 4 curled fingers wrapped round the handle
        const y0 = gloved ? 2.85 : 1.9, step = (5.5 - y0) / 4;
        for (let k = 0; k < 4; k++) {
          const ya = y0 + k * step, yb = ya + step;
          const fg2 = ctx.createLinearGradient(0, ya, 0, yb); fg2.addColorStop(0, S.light); fg2.addColorStop(0.6, S.base); fg2.addColorStop(1, S.deep);
          ctx.fillStyle = fg2; ctx.beginPath(); ctx.moveTo(-3.6, ya); ctx.quadraticCurveTo(0, ya + 0.35, 4, ya - 0.1); ctx.lineTo(4, yb); ctx.quadraticCurveTo(0, yb + 0.4, -3.6, yb); ctx.closePath(); ctx.fill();
          _bvBlob(ctx, -2.3, ya + step * 0.4, 0.75, step * 0.38, 0, 'rgba(255, 250, 244, A)', 0.5); // knuckle bump light
          if (k < 3) { // soft, short gaps between the fingers (not hard lines across the whole fist)
            ctx.strokeStyle = _BV_LINE_SOFT; ctx.lineWidth = 0.3;
            ctx.beginPath(); ctx.moveTo(0.6, yb + 0.25); ctx.quadraticCurveTo(1.9, yb + 0.3, 3.1, yb - 0.05); ctx.stroke();
          }
          ctx.fillStyle = nail; ctx.globalAlpha = 0.75; // fingertip nails peeking at the far edge
          ctx.beginPath(); ctx.ellipse(2.9 - k * 0.15, ya + step * 0.55, 0.36, step * 0.3, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
        }
        ctx.restore();
        // thumb wrapped over the top of the grip
        if (!far) {
          ctx.fillStyle = S.base;
          ctx.beginPath(); ctx.moveTo(-2.9, 0.6); ctx.bezierCurveTo(-1.8, -0.2, 0.6, 0.4, 2.2, 1.4); ctx.quadraticCurveTo(2.7, 2.1, 2.0, 2.4); ctx.bezierCurveTo(0.8, 1.9, -1.4, 1.6, -2.8, 2.0); ctx.closePath(); ctx.fill();
          _bvBlob(ctx, 0.2, 0.9, 1.5, 0.45, 0.2, 'rgba(255, 250, 244, A)', 0.45);
          // thumb edge: a soft shading line, not an ink stroke (it read as a stray line crossing the fist)
          ctx.strokeStyle = _BV_LINE_SOFT; ctx.lineWidth = 0.32;
          ctx.beginPath(); ctx.moveTo(-1.2, 1.85); ctx.bezierCurveTo(-0.2, 1.75, 1.0, 2.0, 2.0, 2.35); ctx.stroke();
          ctx.fillStyle = nail; ctx.beginPath(); ctx.ellipse(1.75, 1.75, 0.42, 0.32, 0.5, 0, Math.PI * 2); ctx.fill();
        }
        // outer contour, brush weight
        ctx.strokeStyle = ink; ctx.lineWidth = 1.05;
        // (no line up the wrist side: the hand flows out of the wrist; only the knuckles and the far edge are inked)
        ctx.beginPath(); ctx.moveTo(-2.9, 4.0); ctx.quadraticCurveTo(-2.6, 4.8, -1.9, 5.2); ctx.quadraticCurveTo(0.4, 6.0, 2.4, 4.8); ctx.stroke();
        ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(2.4, 4.8); ctx.bezierCurveTo(3.7, 3.6, 3.9, 1.4, 2.5, 0.0); ctx.stroke();
      }
      ctx.restore();
    }

    // ---------- SHOES / FEET (BODY V2, male): drawn over any shoe, clipped to the shoe shape ----------
    // Toe-box shine, instep shadow, stitched vamp seam, lace / strap ticks, heel counter, flex creases, collar edge.
    function bodyV2Foot(ctx, shoeBase, ink, upToe) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-3.4, -1.6); ctx.bezierCurveTo(-4.0, 1.2, -4.1, 3.6, -3.2, 4.5); ctx.quadraticCurveTo(2.4, 5.1, 8.0, 4.4);
      ctx.bezierCurveTo(9.8, 4.1, 9.8, 2.2 + upToe, 7.6, 1.2 + upToe); ctx.bezierCurveTo(5.2, 0.1, 3.5, -0.8, 2.8, -1.6); ctx.quadraticCurveTo(0, -1.1, -3.4, -1.6); ctx.closePath();
      ctx.clip();
      _bvBlob(ctx, 6.8, 1.9 + upToe * 0.5, 1.9, 0.9, 0.25, 'rgba(255, 255, 255, A)', 0.32);           // toe-box shine
      _bvBlob(ctx, 1.8, 0.2, 2.2, 1.2, 0, 'rgba(0, 0, 0, A)', 0.22);                                    // instep shadow
      ctx.strokeStyle = shadeHexColor(shoeBase, 0.35); ctx.lineWidth = 0.28; ctx.setLineDash([0.6, 0.5]);
      ctx.beginPath(); ctx.moveTo(-2.6, 2.6); ctx.quadraticCurveTo(2.4, 3.1, 7.8, 2.7); ctx.stroke();    // welt stitching
      ctx.beginPath(); ctx.moveTo(3.4, -1.0); ctx.quadraticCurveTo(5.2, 0.2, 6.6, 2.4); ctx.stroke();     // vamp seam
      ctx.setLineDash([]);
      ctx.strokeStyle = shadeHexColor(shoeBase, -0.45); ctx.lineWidth = 0.45;
      ctx.beginPath();
      for (let k = 0; k < 3; k++) { const x = 0.4 + k * 1.1, y = -1.1 + k * 0.45; ctx.moveTo(x - 0.5, y); ctx.lineTo(x + 0.5, y + 0.55); ctx.moveTo(x + 0.5, y); ctx.lineTo(x - 0.5, y + 0.55); } // laces
      ctx.moveTo(-2.2, -1.2); ctx.quadraticCurveTo(-1.6, 1.0, -2.4, 3.0);                                  // heel counter
      ctx.moveTo(4.6, 1.0); ctx.quadraticCurveTo(4.9, 1.8, 4.7, 2.6); ctx.moveTo(5.3, 1.3); ctx.quadraticCurveTo(5.5, 1.9, 5.4, 2.5); // flex creases
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)'; ctx.lineWidth = 0.5;
      ctx.beginPath(); ctx.moveTo(-3.1, -1.3); ctx.quadraticCurveTo(0, -0.8, 2.6, -1.3); ctx.stroke();      // collar edge light
      ctx.restore();
    }
