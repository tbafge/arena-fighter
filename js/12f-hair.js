    // ============================================================================
    // 12F. 8 MALE & 8 FEMALE DISTINCT CEL-SHADED ANIME HAIRSTYLES
    // ============================================================================
    function drawMultiLayerHair(ctx, cfg, hairSway, animTime, layer, inkLine) {
      ctx.save();
      const hId = cfg.hairId || 0;
      const isFemale = cfg.gender === 'FEMALE';
      const sway = Math.max(-14, Math.min(22, hairSway * 14));
      const breeze = Math.sin(animTime * 0.07) * 1.4;

      const baseCol = cfg.hairColor;
      const darkCol = shadeHexColor(baseCol, -0.18);
      const deepCol = shadeHexColor(baseCol, -0.26);
      const lightCol = shadeHexColor(baseCol, 0.28);

      function drawCelLock(pts, fillCol = baseCol, width = 1.3, innerStrand = true) {
        // Build smooth closed path for gradient fill, but stroke ONLY the flowing sides (never the root line on the scalp!)
        const fillPath = new Path2D();
        const strokePath = new Path2D();
        let prevX = pts[0][0], prevY = pts[0][1];
        let minY = prevY, maxY = prevY;
        fillPath.moveTo(prevX, prevY);
        strokePath.moveTo(prevX, prevY);
        for (let i = 1; i < pts.length; i++) {
          const p = pts[i];
          if (p.length === 4) {
            fillPath.quadraticCurveTo(p[0], p[1], p[2], p[3]);
            strokePath.quadraticCurveTo(p[0], p[1], p[2], p[3]);
            prevX = p[2]; prevY = p[3];
          } else if (p.length === 6) {
            fillPath.bezierCurveTo(p[0], p[1], p[2], p[3], p[4], p[5]);
            strokePath.bezierCurveTo(p[0], p[1], p[2], p[3], p[4], p[5]);
            prevX = p[4]; prevY = p[5];
          } else {
            // Convert 2-point segments into smooth S-curved hair locks
            const mx = (prevX + p[0]) * 0.5 + (p[1] - prevY) * 0.11;
            const my = (prevY + p[1]) * 0.5 - (p[0] - prevX) * 0.07;
            fillPath.quadraticCurveTo(mx, my, p[0], p[1]);
            strokePath.quadraticCurveTo(mx, my, p[0], p[1]);
            prevX = p[0]; prevY = p[1];
          }
          if (prevY < minY) minY = prevY;
          if (prevY > maxY) maxY = prevY;
        }
        fillPath.closePath();

        // True top-to-tip hair sheen gradient (never inverted at the root!)
        const hGrad = ctx.createLinearGradient(0, minY, 0, Math.max(minY + 8, maxY));
        if (_hairV2On() && minY < -9 && minY > -17 && fillCol[0] === '#') {
          // HAIR V2: locks rooted on the scalp fade in at the root, so they melt into the crown (no seam line)
          const h = fillCol.replace('#', ''), rgb = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)).join(', ');
          const f = Math.min(0.4, 3.0 / Math.max(1, Math.max(minY + 8, maxY) - minY));
          hGrad.addColorStop(0, `rgba(${rgb}, 0)`); hGrad.addColorStop(f, fillCol);
        } else hGrad.addColorStop(0, fillCol);
        hGrad.addColorStop(0.65, fillCol);
        hGrad.addColorStop(1, lightCol);
        ctx.fillStyle = hGrad;
        ctx.fill(fillPath);

        if (innerStrand && pts.length >= 3 && _hairV2On()) {
          const A = pts[0], P1 = pts[1], L = pts[pts.length - 1];
          const bx = L.length >= 4 ? L[L.length - 2] : L[0], by = L.length >= 4 ? L[L.length - 1] : L[1];
          const tx = P1.length >= 4 ? P1[P1.length - 2] : P1[0], ty = P1.length >= 4 ? P1[P1.length - 1] : P1[1];
          _hairV2Lock(ctx, fillPath, A[0], A[1], bx, by, tx, ty, { base: fillCol, dark: darkCol, deep: deepCol, light: lightCol, ink: inkLine });
        } else if (innerStrand && pts.length >= 3) {
          const A = pts[0], P1 = pts[1], L = pts[pts.length - 1];
          const bx = L.length >= 4 ? L[L.length - 2] : L[0], by = L.length >= 4 ? L[L.length - 1] : L[1];
          const tx = P1.length >= 4 ? P1[P1.length - 2] : P1[0], ty = P1.length >= 4 ? P1[P1.length - 1] : P1[1];
          ctx.save();
          ctx.clip(fillPath);
          ctx.lineCap = 'round';
          for (let k = 1; k <= 5; k++) {
            const s = k / 6;
            const rx = A[0] + (bx - A[0]) * s, ry = A[1] + (by - A[1]) * s;
            const ex = tx + (bx - A[0]) * (s - 0.5) * 0.4, ey = ty + (by - A[1]) * (s - 0.5) * 0.4;
            ctx.strokeStyle = k % 2 ? deepCol : darkCol;
            ctx.globalAlpha = 0.45; ctx.lineWidth = 0.55;
            ctx.beginPath(); ctx.moveTo(rx, ry);
            ctx.quadraticCurveTo((rx + ex) / 2 + (k % 2 ? 1.6 : -1.6), (ry + ey) / 2, ex, ey);
            ctx.stroke();
          }
          const hx = A[0] + (bx - A[0]) * 0.3, hy = A[1] + (by - A[1]) * 0.3;
          ctx.globalAlpha = 0.55; ctx.strokeStyle = lightCol; ctx.lineWidth = 1.15;
          ctx.beginPath(); ctx.moveTo(hx, hy);
          ctx.quadraticCurveTo((hx + tx) / 2 - 1.5, (hy + ty) / 2, tx * 0.9 + hx * 0.1, ty * 0.9 + hy * 0.1);
          ctx.stroke();
          ctx.restore();
        }

        // Stroke only the open flowing lock edges so the root welds seamlessly into the scalp/crown
        ctx.strokeStyle = inkLine;
        ctx.lineWidth = width;
        ctx.stroke(strokePath);
      }

      // Soft fringe: ONE connected hair mass from the hairline down to rounded clump tips (no forehead gaps, no
      // needle points). tips = [[x, y], ...] left->right; sweep pushes the tips sideways (side-swept / wind).
      // Only the bottom edge is inked; fine strand lines run from the roots into each clump.
      function drawSoftFringe(x0, x1, tips, sweep = 0, top = -12.8, col = baseCol, pointed = false) {
        const n = tips.length;
        const depth = pointed ? 3.4 : 2.4;   // male clumps: deeper splits = chunkier, more separate locks
        const notchY = (a, b) => Math.min(a[1], b[1]) - depth;
        const notches = [[x0, tips[0][1] - (pointed ? 3.2 : 2.0)]];
        for (let i = 0; i < n - 1; i++) notches.push([(tips[i][0] + tips[i + 1][0]) / 2 + sweep * 0.25, notchY(tips[i], tips[i + 1])]);
        notches.push([x1, tips[n - 1][1] - (pointed ? 3.2 : 2.0)]);
        const edge = new Path2D();
        edge.moveTo(notches[0][0], notches[0][1]);
        for (let i = 0; i < n; i++) {
          const a = notches[i], b = notches[i + 1], t = tips[i];
          const tx = t[0] + sweep * 0.6, ty = t[1];
          const w = (b[0] - a[0]);
          // down into the clump, round blunt tip, back up to the next notch
          if (pointed) {
            // male clumps: wide body tapering to a point that hooks in the sweep direction; the gaps between
            // clumps are rounded (U-shaped), not V-cuts, so the edge never reads as a zig-zag
            const fx = tx + sweep * 0.45, last = i === n - 1;
            const ex = last ? b[0] : b[0] - 0.7, ey = last ? b[1] : b[1] + 1.1;
            edge.bezierCurveTo(a[0] + w * 0.3 + sweep * 0.3, a[1] + 3.0, tx - w * 0.22 + sweep * 0.2, ty - 1.4, fx, ty);
            edge.bezierCurveTo(tx + w * 0.1, ty - 1.8, ex + 0.3 + sweep * 0.15, ey + 2.4, ex, ey);
            if (!last) edge.quadraticCurveTo(b[0], b[1] - 0.6, b[0] + 0.7, b[1] + 1.1);
          } else {
            edge.bezierCurveTo(a[0] + w * 0.12 + sweep * 0.2, a[1] + 1.6, tx - w * 0.32, ty - 0.4, tx - w * 0.12, ty + 0.05);
            edge.quadraticCurveTo(tx + w * 0.02, ty + 0.55, tx + w * 0.14, ty - 0.1);
            edge.bezierCurveTo(tx + w * 0.3, ty - 0.9, b[0] - w * 0.1 + sweep * 0.2, b[1] + 1.2, b[0], b[1]);
          }
        }
        const fill = new Path2D();
        fill.moveTo(x0, top);
        fill.lineTo(notches[0][0], notches[0][1]);
        fill.addPath(edge);
        fill.lineTo(x1, top);
        fill.quadraticCurveTo((x0 + x1) / 2, top - 4.5, x0, top);
        fill.closePath();
        const g = ctx.createLinearGradient(0, top, 0, Math.max(...tips.map(t => t[1])) + 0.5);
        g.addColorStop(0, col); g.addColorStop(0.7, col); g.addColorStop(1, lightCol);
        ctx.fillStyle = g;
        ctx.fill(fill);
        // strand lines from the roots into each clump, plus a short crease above each notch
        ctx.save();
        ctx.clip(fill);
        ctx.lineCap = 'round';
        ctx.strokeStyle = deepCol; ctx.globalAlpha = 0.4; ctx.lineWidth = 0.5;
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          const t = tips[i], tx = t[0] + sweep * 0.6;
          for (const off of [-0.9, 0.7]) {
            ctx.moveTo(tx + off - sweep * 0.8 - (tx - (x0 + x1) / 2) * 0.25, top + 2.0);
            ctx.quadraticCurveTo(tx + off - sweep * 0.2, (top + t[1]) / 2, tx + off * 0.5 + sweep * 0.1, t[1] - 0.9);
          }
        }
        for (let i = 1; i < notches.length - 1; i++) {
          ctx.moveTo(notches[i][0], notches[i][1]);
          ctx.quadraticCurveTo(notches[i][0] - sweep * 0.3, notches[i][1] - 2.0, notches[i][0] - sweep * 0.5 - 0.3, notches[i][1] - 4.2);
        }
        ctx.stroke();
        if (_hairV2On()) _hairV2Fringe(ctx, tips, notches, sweep, top, x0, x1, { base: col, dark: darkCol, deep: deepCol, light: lightCol, ink: inkLine });
        ctx.restore();
        ctx.strokeStyle = inkLine;
        ctx.lineWidth = 1.05;
        ctx.stroke(edge);
        // side edges (temples) lightly inked
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(x0, top + 3); ctx.quadraticCurveTo(x0 - 0.3, (top + notches[0][1]) / 2 + 1.5, notches[0][0], notches[0][1]);
        ctx.moveTo(x1, top + 3); ctx.quadraticCurveTo(x1 + 0.3, (top + notches[n][1]) / 2 + 1.5, notches[n][0], notches[n][1]);
        ctx.stroke();
      }

      // ========================================================================
      // BACK HAIR LAYER (8 Unique Female & 8 Unique Male Back Silhouettes)
      // ========================================================================
      if (layer === 'BACK') {
        if (isFemale) {
          if (hId === 0) {
            // FEMALE 0: LAYERED HIME CUT — Multi-tiered straight royal silk cascade with stepped feathered tips
            drawCelLock([
              [-10.5, -5],
              [-19 - sway * 0.45, 16, -24 - sway * 0.95, 50],
              [-18 - sway * 0.85, 48],
              [-15 - sway * 0.8, 54],
              [-8 - sway * 0.65, 52],
              [-3 - sway * 0.3, 22, -1, -4]
            ], darkCol, 1.35);
            drawCelLock([
              [-9.0, -4],
              [-15 - sway * 0.35, 15, -19 - sway * 0.8, 44],
              [-13 - sway * 0.7, 42],
              [-10 - sway * 0.6, 47],
              [-5 - sway * 0.5, 43],
              [-2 - sway * 0.2, 18, -1, -3]
            ], baseCol, 1.3);
          } else if (hId === 1) {
            // FEMALE 1: HIGH RIBBON PONYTAIL — Butterfly ribbon bow + bouncy 3-lock S-wave ponytail
            // Fluttering ribbon tails behind knot
            drawCelLock([
              [-10, -14],
              [-20 - sway * 0.4, -20, -26 - sway * 0.6, -9],
              [-18 - sway * 0.4, -7, -10, -11]
            ], cfg.glowColor, 1.15, false);
            // Under-layer tail lock
            drawCelLock([
              [-11, -12],
              [-25 - sway * 0.5, -2, -32 - sway * 1.1, 28, -26 - sway * 1.2, 50],
              [-17 - sway * 0.9, 42, -12 - sway * 0.5, 15, -7, -8]
            ], darkCol, 1.35);
            // Main S-wave tail plume
            drawCelLock([
              [-10, -13],
              [-22 - sway * 0.4, -6, -28 - sway * 0.9, 20, -21 - sway * 1.0, 44],
              [-15 - sway * 0.8, 36, -18 - sway * 0.9, 48, -12 - sway * 0.7, 40],
              [-8 - sway * 0.4, 16, -6, -8]
            ], baseCol, 1.35);
            // Gold & crimson butterfly bow knot
            ctx.fillStyle = cfg.trimColor;
            ctx.beginPath();
            ctx.ellipse(-10.5, -12.5, 3.8, 2.4, -0.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = inkLine;
            ctx.lineWidth = 1.15;
            ctx.stroke();
          } else if (hId === 2) {
            // FEMALE 2: CURLED DRILL TWIN-TAILS — Dual high side tails with spiral drill ringlets
            // Far twin-tail (peeking behind right side)
            drawCelLock([
              [5, -9],
              [14 - sway * 0.3, 6, 17 - sway * 0.7, 28, 12 - sway * 0.9, 44],
              [7 - sway * 0.7, 40, 8 - sway * 0.4, 16, 3, -5]
            ], darkCol, 1.25);
            // Near twin-tail with reference spiral curled tip
            ctx.fillStyle = baseCol;
            ctx.beginPath();
            ctx.moveTo(-9, -8);
            ctx.bezierCurveTo(-22 - sway * 0.4, 10, -28 - sway * 0.9, 38, -31 - sway * 1.2, 58);
            ctx.bezierCurveTo(-34 - sway * 1.3, 68, -21 - sway * 1.1, 74, -14 - sway * 1.0, 64);
            ctx.bezierCurveTo(-11 - sway * 0.9, 58, -18 - sway * 1.0, 54, -20 - sway * 1.0, 59);
            ctx.bezierCurveTo(-11 - sway * 0.6, 44, -6 - sway * 0.3, 16, -2, -4);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = inkLine;
            ctx.lineWidth = 1.4;
            ctx.stroke();
            // Inner spiral shadow & drill crease lines
            ctx.fillStyle = darkCol;
            ctx.beginPath();
            ctx.moveTo(-7, -4);
            ctx.bezierCurveTo(-16 - sway * 0.4, 16, -20 - sway * 0.8, 40, -22 - sway * 1.0, 58);
            ctx.lineTo(-15 - sway * 0.8, 55);
            ctx.bezierCurveTo(-12 - sway * 0.5, 36, -8 - sway * 0.3, 14, -3, -2);
            ctx.closePath();
            ctx.fill();
          } else if (hId === 3) {
            // FEMALE 3: SLEEK BOB & SIDE-CLIP — Feathered inward-curling layered short bob
            drawCelLock([
              [-11.2, -3],
              [-16.5 - sway * 0.2, 4, -14.5 - sway * 0.25, 13.5],
              [-8.5 - sway * 0.2, 15.5],
              [-3.0, 12.0, -2.0, 2.0]
            ], darkCol, 1.3);
            drawCelLock([
              [-10.2, -2],
              [-14.2 - sway * 0.15, 4, -12.0 - sway * 0.2, 12.2],
              [-6.5 - sway * 0.15, 13.2],
              [-3.5, 8.0, -2.5, 1.0]
            ], baseCol, 1.25);
          } else if (hId === 4) {
            // FEMALE 4: EMPRESS WAIST-SILK — Ornate gold hairpin + ankle-skimming multi-ribbon hair
            // Gold Phoenix Hairpin sticking out from upper chignon
            ctx.strokeStyle = cfg.trimColor;
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(-18, -16);
            ctx.lineTo(-4, -9);
            ctx.stroke();
            ctx.fillStyle = cfg.glowColor;
            ctx.beginPath();
            ctx.arc(-18.5, -16.2, 2.2, 0, Math.PI * 2);
            ctx.fill();
            // Deep back silk cascade
            drawCelLock([
              [-10, -7],
              [-20 - sway * 0.4, 18, -28 - sway * 1.0, 45, -25 - sway * 1.3, 68],
              [-17 - sway * 1.1, 64],
              [-13 - sway * 1.0, 70],
              [-6 - sway * 0.8, 63],
              [-3 - sway * 0.3, 25, -1, -4]
            ], darkCol, 1.35);
            drawCelLock([
              [-8.5, -5],
              [-16 - sway * 0.35, 16, -21 - sway * 0.85, 42, -18 - sway * 1.1, 60],
              [-11 - sway * 0.9, 57],
              [-5 - sway * 0.4, 24, -2, -3]
            ], baseCol, 1.3);
          } else if (hId === 5) {
            // FEMALE 5: DOUBLE ODANGO BUNS — Twin sculpted buns with gold rings + long thin twin tails
            // Long thin twin tails streaming from beneath the buns
            drawCelLock([
              [-11, -10],
              [-19 - sway * 0.5, 12, -23 - sway * 1.0, 36, -18 - sway * 1.2, 54],
              [-13 - sway * 0.9, 48, -13 - sway * 0.4, 16, -8, -8]
            ], baseCol, 1.25);
            // Far Odango Bun
            ctx.fillStyle = darkCol;
            ctx.beginPath();
            ctx.arc(5.2, -14.8, 5.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = inkLine;
            ctx.lineWidth = 1.3;
            ctx.stroke();
            // Near Odango Bun with braided texture & gold cuff
            ctx.fillStyle = baseCol;
            ctx.beginPath();
            ctx.arc(-10.8, -13.5, 6.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.strokeStyle = cfg.trimColor;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(-9.5, -12.2, 5.8, -0.7, 2.1);
            ctx.stroke();
            // Dangling tassel ribbon
            ctx.strokeStyle = cfg.glowColor;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(-12, -7.5);
            ctx.quadraticCurveTo(-15 - sway * 0.3, 2, -13 - sway * 0.5, 10);
            ctx.stroke();
          } else if (hId === 6) {
            // FEMALE 6: BRAIDED SIDE-TAIL — Detailed interlocking heart-shaped plait segments + tied flared tip
            for (let seg = 0; seg < 6; seg++) {
              const bx = -9.5 - seg * 2.2 - sway * (seg * 0.16);
              const by = 0 + seg * 6.8;
              const rW = 5.4 - seg * 0.35;
              // Left & right interlocking braid lobes
              ctx.fillStyle = seg % 2 === 0 ? baseCol : darkCol;
              ctx.beginPath();
              ctx.ellipse(bx - 1.2, by, rW, 4.4, 0.35, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = inkLine;
              ctx.lineWidth = 1.25;
              ctx.stroke();

              ctx.fillStyle = seg % 2 === 0 ? darkCol : baseCol;
              ctx.beginPath();
              ctx.ellipse(bx + 1.4, by + 1.8, rW * 0.9, 4.2, -0.35, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            }
            // Ribbon tie & flared paintbrush tail tip
            const endX = -22.5 - sway * 0.95;
            const endY = 39;
            ctx.fillStyle = cfg.trimColor;
            ctx.fillRect(endX - 3, endY - 1.5, 6, 3);
            drawCelLock([
              [endX - 2.5, endY + 1],
              [endX - 6 - sway * 0.2, endY + 8, endX - 2 - sway * 0.3, endY + 15],
              [endX + 4 - sway * 0.2, endY + 9, endX + 2.5, endY + 1]
            ], baseCol, 1.25);
          } else if (hId === 7) {
            // FEMALE 7: WINDSWEPT GODDESS CURLS — Multi-plume billowing S-curls floating in the wind
            for (let c = 0; c < 4; c++) {
              const yStart = -6 + c * 4;
              const xSpread = -20 - c * 4.5 - sway * (0.6 + c * 0.2);
              const yEnd = 34 + c * 8;
              drawCelLock([
                [-9, yStart],
                [-18 - sway * 0.4, yStart + 12, xSpread - 6, yEnd - 10, xSpread, yEnd],
                [xSpread + 7, yEnd + 4, -8 - sway * 0.4, yStart + 20, -2, yStart + 4]
              ], c % 2 === 0 ? baseCol : darkCol, 1.3);
            }
          } else if (hId === 8) {
            // FEMALE 8: CELESTIAL FAIRY LOOPS — Twin Xianxia Feitian silk-looped chignons, lotus pins & long twin ribbons
            // Flowing waist-length twin silk ribbons & hair streams
            drawCelLock([
              [-10, -8],
              [-22 - sway * 0.5, 14, -29 - sway * 1.1, 44, -24 - sway * 1.3, 64],
              [-16 - sway * 1.0, 58, -12 - sway * 0.5, 22, -4, -4]
            ], darkCol, 1.32);
            drawCelLock([
              [-8, -6],
              [-16 - sway * 0.4, 16, -21 - sway * 0.9, 42, -17 - sway * 1.1, 56],
              [-10 - sway * 0.8, 50, -6 - sway * 0.3, 18, -2, -3]
            ], baseCol, 1.28);

            // Fluttering glowing silk hair-ribbons behind the fairy loops
            drawCelLock([
              [-11, -13],
              [-24 - sway * 0.7, -6, -32 - sway * 1.2, 18, -28 - sway * 1.4, 38],
              [-22 - sway * 1.1, 34, -18 - sway * 0.6, 8, -9, -11]
            ], cfg.glowColor, 1.15, false);

            // Twin Looped Celestial Fairy Chignons (Near & Far)
            ctx.strokeStyle = baseCol;
            ctx.lineWidth = 4.2;
            ctx.beginPath();
            ctx.ellipse(-11.5, -15.5, 6.8, 4.2, -0.45, 0, Math.PI * 2);
            ctx.ellipse(5.5, -16.2, 5.2, 3.4, 0.45, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = inkLine;
            ctx.lineWidth = 1.3;
            ctx.stroke();

            // Golden Lotus Hair-Crowns at the base of the loops
            ctx.fillStyle = cfg.trimColor;
            ctx.beginPath();
            ctx.arc(-8.5, -13.2, 2.8, 0, Math.PI * 2);
            ctx.arc(3.8, -14.2, 2.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          } else {
            // FEMALE 9: ASYMMETRIC CYBER-PIXIE — Tapered feathered undercut nape + long braided cyber-lock on one side
            // Short feathered pixie nape spikes
            drawCelLock([
              [-10.5, -4.5],
              [-16.5 - sway * 0.2, -1.0, -15.2 - sway * 0.25, 5.5],
              [-9.5, 4.5, -6.5, -1.5]
            ], darkCol, 1.25);
            drawCelLock([
              [-9.8, -1.0],
              [-14.5 - sway * 0.2, 3.5, -12.5 - sway * 0.25, 9.5],
              [-7.5, 7.5, -4.8, 1.5]
            ], baseCol, 1.22);
            // Single long asymmetric cyber-braid tail streaming down from behind the ear
            drawCelLock([
              [-8.5, 2.0],
              [-15 - sway * 0.45, 16, -20 - sway * 0.95, 36, -16 - sway * 1.1, 52],
              [-11 - sway * 0.85, 48, -10 - sway * 0.4, 20, -5.5, 3.0]
            ], baseCol, 1.28);
            ctx.fillStyle = cfg.glowColor;
            ctx.fillRect(-15.5 - sway * 0.65, 26, 4.2, 2.0);
            ctx.fillStyle = cfg.trimColor;
            ctx.fillRect(-16.5 - sway * 0.95, 42, 4.2, 2.2);
          }
        } else {
          // ====================================================================
          // MALE BACK HAIR LAYER — 10 Distinct Masculine Anime Silhouettes
          // ====================================================================
          if (hId === 0) {
            // MALE 0: SHAGGY WOLF-CUT — Feathered multi-tier neck mullet with 5 sharp outward-flicking spikes
            const wolfSpikes = [
              [-9, -6, -19, -2, -11, 2],
              [-9.5, -2, -21, 5, -12, 7],
              [-9.5, 2, -22, 12, -11, 12],
              [-8.5, 6, -19, 18, -9, 16],
              [-7.0, 9, -15, 22, -6, 18]
            ];
            wolfSpikes.forEach((sp, idx) => {
              const sOff = sway * (0.25 + idx * 0.08);
              drawCelLock([
                [sp[0], sp[1]],
                [sp[2] * 0.7 - sOff * 0.5, sp[3] - 2, sp[2] - sOff, sp[3]],
                [sp[4] - sOff * 0.5, sp[5] + 1, sp[4] + 4, sp[5] - 2]
              ], idx % 2 === 0 ? baseCol : darkCol, 1.28);
            });
          } else if (hId === 1) {
            // MALE 1: HIGH WARRIOR TAIL — High martial ponytail with gold wrap & 3 sharp bladed plumes
            ctx.fillStyle = cfg.trimColor;
            ctx.beginPath();
            ctx.moveTo(-12.5, -14.5);
            ctx.lineTo(-7.5, -16.5);
            ctx.lineTo(-6.5, -10.5);
            ctx.lineTo(-11.5, -9.0);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = inkLine;
            ctx.lineWidth = 1.2;
            ctx.stroke();

            drawCelLock([
              [-11, -14],
              [-24 - sway * 0.5, -18, -34 - sway * 0.9, -6],
              [-22 - sway * 0.6, -5, -10, -10]
            ], darkCol, 1.3);
            drawCelLock([
              [-11, -12],
              [-25 - sway * 0.6, -4, -36 - sway * 1.1, 16, -32 - sway * 1.2, 34],
              [-23 - sway * 0.9, 25, -19 - sway * 0.8, 32, -15 - sway * 0.6, 22],
              [-11 - sway * 0.3, 8, -8, -8]
            ], baseCol, 1.38);
          } else if (hId === 2) {
            // MALE 2: WUXIA HALF-UP CROWN — Ornate gold Guan hair-crown + transverse jade hairpin + flowing silk back
            drawCelLock([
              [-9.5, -4],
              [-18 - sway * 0.45, 16, -27 - sway * 1.0, 48],
              [-20 - sway * 0.9, 44],
              [-17 - sway * 0.85, 53],
              [-11 - sway * 0.7, 46],
              [-5 - sway * 0.35, 22, -2, -2]
            ], darkCol, 1.35);
            drawCelLock([
              [-8.0, -3],
              [-14 - sway * 0.35, 15, -21 - sway * 0.85, 42],
              [-14 - sway * 0.75, 40],
              [-5 - sway * 0.3, 18, -2, -2]
            ], baseCol, 1.3);

            // Top Half-Up Bun & Ornate Gold Guan Crown
            drawCelLock([
              [-6.5, -16],
              [-8.5, -25, -0.5, -25],
              [1.5, -16]
            ], baseCol, 1.25, false);
            ctx.fillStyle = cfg.trimColor;
            ctx.beginPath();
            ctx.moveTo(-6.8, -16.2);
            ctx.lineTo(-7.6, -21.8);
            ctx.lineTo(-3.5, -20.2);
            ctx.lineTo(-1.0, -22.5);
            ctx.lineTo(1.5, -16.2);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = inkLine;
            ctx.lineWidth = 1.2;
            ctx.stroke();
            // Horizontal Wuxia Hairpin (Zan) piercing the crown
            ctx.strokeStyle = cfg.glowColor;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(-13.5, -19.5);
            ctx.lineTo(5.5, -18.5);
            ctx.stroke();
          } else if (hId === 3) {
            // MALE 3: LAYERED CURTAIN FADE — Clean low-taper nape fade + smooth feathered back crown layers
            ctx.fillStyle = darkCol;
            ctx.beginPath();
            ctx.moveTo(-10.2, -2.5);
            ctx.bezierCurveTo(-11.6, 0.5, -10.8, 3.8, -8.8, 5.0);
            ctx.lineTo(-5.2, 4.2);
            ctx.lineTo(-4.8, -2.5);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = inkLine;
            ctx.lineWidth = 1.15;
            ctx.stroke();

            // Soft rounded contemporary back-of-head locks (no spikes)
            drawCelLock([
              [-10.2, -8.5],
              [-14.5 - sway * 0.18, -3.5, -13.2 - sway * 0.22, 3.2],
              [-8.5, 2.5, -6.5, -4.0]
            ], baseCol, 1.25);
          } else if (hId === 4) {
            // MALE 4: LONG SOVEREIGN MANE — Untamed multi-layered wild lion-mane cascading past waist
            // Wild upper back flare spikes
            drawCelLock([
              [-10, -10],
              [-22 - sway * 0.4, -12, -26 - sway * 0.6, -2],
              [-16 - sway * 0.4, 2, -8, -4]
            ], darkCol, 1.3);
            // Deep layered mane body
            drawCelLock([
              [-10, -6],
              [-22 - sway * 0.5, 14, -32 - sway * 1.15, 54],
              [-24 - sway * 1.0, 46],
              [-21 - sway * 1.05, 58],
              [-14 - sway * 0.85, 48],
              [-11 - sway * 0.8, 55],
              [-5 - sway * 0.4, 24, -2, -2]
            ], darkCol, 1.4);
            drawCelLock([
              [-8.5, -4],
              [-17 - sway * 0.4, 14, -24 - sway * 0.9, 44],
              [-17 - sway * 0.8, 38],
              [-14 - sway * 0.75, 47],
              [-6 - sway * 0.35, 20, -2, -2]
            ], baseCol, 1.3);
          } else if (hId === 5) {
            // MALE 5: SAMURAI TOPKNOT BUN — Ronin chonmage top-bun with white cord binding & flared brush tail
            // Crisscross cord binding at base of topknot
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(-11.5, -16.5, 4.5, 5.2);
            ctx.strokeStyle = inkLine;
            ctx.lineWidth = 1.15;
            ctx.strokeRect(-11.5, -16.5, 4.5, 5.2);
            // Forward-folded Samurai Topknot Brush
            drawCelLock([
              [-11, -16],
              [-20 - sway * 0.25, -24, -12 - sway * 0.2, -26],
              [-3 - sway * 0.15, -26, -2, -21],
              [-7, -18, -9, -12]
            ], baseCol, 1.35);
            // Loose wild ronin nape strands below the bun
            drawCelLock([
              [-9.5, -1],
              [-16 - sway * 0.3, 4, -15 - sway * 0.4, 11],
              [-8 - sway * 0.2, 8, -4, 3]
            ], darkCol, 1.2);
          } else if (hId === 6) {
            // MALE 6: TWO-BLOCK UNDERCUT — Clean undercut nape + rounded upper crown cap
            ctx.fillStyle = darkCol;
            ctx.beginPath();
            ctx.moveTo(-10.0, -2.5);
            ctx.lineTo(-10.6, 3.8);
            ctx.lineTo(-5.8, 4.4);
            ctx.lineTo(-4.8, -2.5);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = inkLine;
            ctx.lineWidth = 1.15;
            ctx.stroke();
          } else if (hId === 7 && _hairV2On()) {
            // HAIR V2: the low ponytail is drawn by the rig over the neck (hairV2Ponytail, 12fb)
          } else if (hId === 7) {
            // MALE 7: TOUSLED STREET FLOW — Contemporary wavy mid-length back flow with low street bun/tie
            drawCelLock([
              [-10.5, -7.5],
              [-17.5 - sway * 0.28, -4.0, -18.5 - sway * 0.35, 3.5],
              [-12.5 - sway * 0.2, 5.5, -7.5, -1.5]
            ], darkCol, 1.28);
            drawCelLock([
              [-9.8, -4.5],
              [-16.2 - sway * 0.25, 0.5, -15.5 - sway * 0.35, 8.8],
              [-9.5 - sway * 0.2, 8.5, -5.8, 1.5]
            ], baseCol, 1.28);
          } else if (hId === 8) {
            // MALE 8: SLICKED PROTAGONIST FLOW — Clean tapered nape undercut with swept-back textured crown layers
            ctx.fillStyle = darkCol;
            ctx.beginPath();
            ctx.moveTo(-10.2, -3.5);
            ctx.bezierCurveTo(-11.8, 0.2, -10.8, 4.2, -8.5, 5.5);
            ctx.lineTo(-5.0, 4.2);
            ctx.lineTo(-4.8, -3.5);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = inkLine;
            ctx.lineWidth = 1.15;
            ctx.stroke();

            // Feathered, swept-back upper crown locks
            drawCelLock([
              [-10.5, -11.5],
              [-16.8 - sway * 0.22, -9.5, -17.5 - sway * 0.26, -3.2],
              [-11.5 - sway * 0.15, -2.2, -7.2, -7.5]
            ], darkCol, 1.26);
            drawCelLock([
              [-10.2, -7.8],
              [-15.8 - sway * 0.2, -4.2, -15.2 - sway * 0.24, 1.8],
              [-9.8 - sway * 0.14, 1.5, -6.2, -3.5]
            ], baseCol, 1.26);
          } else {
            // MALE 9: MODERN MULLET WOLF-FADE — Trendy flared street-protagonist neck mullet with textured feathering
            drawCelLock([
              [-10.2, -7.5],
              [-16.5 - sway * 0.25, -4.0, -16.8 - sway * 0.32, 2.5],
              [-10.5, 2.0, -7.0, -3.5]
            ], darkCol, 1.25);
            drawCelLock([
              [-9.6, -2.5],
              [-16.2 - sway * 0.32, 3.5, -18.2 - sway * 0.48, 12.2],
              [-12.2 - sway * 0.35, 10.5, -6.5, 2.5]
            ], baseCol, 1.28);
            drawCelLock([
              [-8.2, 2.2],
              [-13.8 - sway * 0.38, 8.5, -15.2 - sway * 0.55, 16.5],
              [-9.5 - sway * 0.4, 14.5, -5.2, 5.5]
            ], darkCol, 1.24);
          }
        }
        ctx.restore();
        return;
      }

      // ========================================================================
      // FRONT HAIR LAYER (10 Unique Female & 10 Unique Male Forehead/Temple Styles)
      // ========================================================================
      // 1. Sculpted Upper Cranium Dome with Natural Parting Line
      // (HAIR V2 Slicked Protagonist draws its own skull-hugging cap with a real hairline instead: 12fb)
      const _skipDome = !isFemale && hId === 8 && _hairV2On();
      if (!_skipDome) {
      ctx.fillStyle = baseCol;
      ctx.beginPath();
      ctx.moveTo(-11.8, 5.0);
      ctx.bezierCurveTo(-14.4, -4.2, -13.8, -17.8, -0.4, -17.5);
      ctx.bezierCurveTo(11.6, -17.2, 12.8, -9.2, 11.4, -3.8);
      ctx.quadraticCurveTo(2.5, -8.5, -8.5, -4.0);
      ctx.quadraticCurveTo(-10.5, 0.5, -11.8, 5.0);
      ctx.closePath();
      ctx.fill();

      // Crown top cel-shadow along hairline (HAIR V2: none, it made a hard band behind the fringe)
      ctx.fillStyle = _hairV2On() ? baseCol : darkCol;
      ctx.beginPath();
      ctx.moveTo(-11.2, -6.5);
      ctx.bezierCurveTo(-9.5, -15.5, 2.5, -16.8, 10.2, -9.5);
      ctx.quadraticCurveTo(1.5, -12.5, -11.2, -6.5);
      ctx.closePath();
      ctx.fill();

      if (!(!isFemale && typeof hairV2HasFront === 'function' && hairV2HasFront(hId))) { // HAIR V2 Tousled: its locks blend into the dome, no hard top line
      ctx.strokeStyle = inkLine;
      ctx.lineWidth = 1.38;
      ctx.beginPath();
      ctx.moveTo(-11.8, 5.0);
      ctx.bezierCurveTo(-14.4, -4.2, -13.8, -17.8, -0.4, -17.5);
      ctx.bezierCurveTo(11.6, -17.2, 12.8, -9.2, 11.4, -3.8);
      if (typeof _hv2FullInk !== 'undefined') _hv2FullInk = true;
      ctx.stroke();
      if (typeof _hv2FullInk !== 'undefined') _hv2FullInk = false;
      }
      }

      if (isFemale) {
        // ======================================================================
        // FEMALE FRONT & SIDE LOCKS — Distinct per hairstyle (0..9)
        // ======================================================================
        if (hId === 0) {
          // FEMALE 0: LAYERED HIME CUT — Straight blunt brow fringe + razor-cut cheek side-locks with gold clips
          // (fringe raised so the brows show just under it)
          drawCelLock([
            [-8.2, -11.5],
            [-8.4, -7.0, -7.8, -4.7],
            [-3.2, -4.7],
            [-2.4, -6.9],
            [-1.8, -4.6],
            [4.2, -4.7],
            [4.8, -6.8],
            [5.4, -4.8],
            [9.4, -4.5],
            [9.2, -7.2, 8.2, -11.2]
          ], baseCol, 1.28, false);
          // Far cheek Hime lock
          drawCelLock([
            [8.4, -6.5],
            [11.2, 1.0, 10.6 - sway * 0.12, 12.0],
            [7.8 - sway * 0.12, 11.8],
            [8.2, 1.5, 7.2, -5.5]
          ], darkCol, 1.2);
          // Near cheek blunt Hime side-lock + dual gold bar clips
          drawCelLock([
            [-10.2, -5.8],
            [-11.8, 3.5, -10.8 - sway * 0.15, 15.2],
            [-6.2 - sway * 0.15, 15.0],
            [-6.8, 3.5, -6.6, -5.0]
          ], baseCol, 1.3);
          ctx.fillStyle = cfg.trimColor;
          ctx.fillRect(-10.6, -2.5, 4.0, 1.2);
          ctx.fillRect(-10.4, -0.6, 4.0, 1.2);

        } else if (hId === 1) {
          // FEMALE 1: HIGH RIBBON PONYTAIL — Swept diagonal bangs + sporty arched ahoge + long temple lock
          // Bouncy Ahoge cowlick at crown
          drawCelLock([
            [-1.5, -16.8],
            [-4.5, -24.5, 3.5 - sway * 0.2, -23.5],
            [0.5, -19.5, 0.8, -16.8]
          ], baseCol, 1.15, false);
          // Soft side-swept bangs (one connected mass, rounded clump tips)
          drawSoftFringe(-9.2, 9.8, [[-6.6, -3.6], [-2.4, -3.1], [2.0, -3.3], [6.4, -4.1]], 1.3);
          // Long tapering temple sword-lock framing jaw
          drawCelLock([
            [-9.8, -5.5],
            [-12.2, 3.5, -10.5 - sway * 0.2, 18.5],
            [-7.2 - sway * 0.15, 9.0, -6.8, -4.8]
          ], baseCol, 1.25);

        } else if (hId === 2) {
          // FEMALE 2: CURLED DRILL TWIN-TAILS — Reference M-parted bangs, side clasp loop & outward cheek curls
          const curlSway = sway * 0.2;
          // Far outward cheek curl (+X side, matching reference image!)
          ctx.fillStyle = baseCol;
          ctx.beginPath();
          ctx.moveTo(9.8, -7.2);
          ctx.bezierCurveTo(12.6, -1.5, 11.8, 5.0, 14.8 + curlSway, 6.6);
          ctx.bezierCurveTo(18.2 + curlSway, 7.6, 19.2 + curlSway, 2.2, 15.8 + curlSway, 2.5);
          ctx.bezierCurveTo(14.2 + curlSway, 2.8, 15.0 + curlSway, 4.8, 13.4 + curlSway, 4.2);
          ctx.bezierCurveTo(11.0, 2.2, 11.2, -3.0, 8.6, -6.2);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = inkLine;
          ctx.lineWidth = 1.25;
          ctx.stroke();

          // Full rounded princess fringe (soft clumps, slightly longer in the middle)
          drawSoftFringe(-9.4, 9.9, [[-6.4, -3.9], [-2.2, -3.2], [2.0, -3.2], [6.2, -3.9]], -sway * 0.1);

          // Upper side-clasp hair loop + curled near cheek lock
          ctx.fillStyle = baseCol;
          ctx.beginPath();
          ctx.ellipse(-10.8, -8.2, 3.5, 4.8, -0.25, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = inkLine;
          ctx.lineWidth = 1.3;
          ctx.stroke();

          ctx.fillStyle = baseCol;
          ctx.beginPath();
          ctx.moveTo(-9.6, -5.2);
          ctx.bezierCurveTo(-12.4, 2.0, -12.8, 10.0, -10.5 - sway * 0.18, 13.8);
          ctx.bezierCurveTo(-8.0 - sway * 0.18, 15.6, -5.8 - sway * 0.18, 11.4, -8.2 - sway * 0.18, 10.2);
          ctx.bezierCurveTo(-9.8 - sway * 0.18, 10.8, -8.8 - sway * 0.18, 1.8, -6.8, -4.8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

        } else if (hId === 3) {
          // FEMALE 3: SLEEK BOB & SIDE-CLIP — Deep side-swept fringe covering one brow + X-shaped hairpin
          // Deep asymmetric sweeping bang from left temple across forehead
          // soft side-swept fringe, deepest over the far brow
          drawSoftFringe(-9.3, 10.0, [[-6.0, -4.8], [-1.6, -4.0], [3.0, -2.8], [7.4, -1.4]], 2.0);
          // Chin-hugging inward-curved bob side-lock
          drawCelLock([
            [-10.2, -5.8],
            [-12.5, 2.0, -9.5, 10.5, -4.8, 11.8],
            [-6.2, 5.0, -6.8, -5.0]
          ], baseCol, 1.3);
          // Crisp X-shaped metallic hairpin on side lock
          ctx.strokeStyle = cfg.trimColor;
          ctx.lineWidth = 1.65;
          ctx.beginPath();
          ctx.moveTo(-10.5, -2.8); ctx.lineTo(-6.8, 0.2);
          ctx.moveTo(-6.8, -2.8); ctx.lineTo(-10.5, 0.2);
          ctx.stroke();

        } else if (hId === 4) {
          // FEMALE 4: EMPRESS WAIST-SILK — Center-parted curtain bangs + forehead Huadian gem + braided temple loops
          // Center-parted curtain bangs exposing upper forehead
          drawCelLock([
            [-9.0, -11.5],
            [-9.5, -4.5, -6.2, 0.5],
            [-2.5, -5.5, 0.8, -11.5]
          ], baseCol, 1.25);
          drawCelLock([
            [1.2, -11.5],
            [4.5, -5.5, 8.8, 0.2],
            [10.2, -4.5, 8.5, -11.2]
          ], baseCol, 1.25);
          // Glowing crimson/trim Huadian forehead petal mark between brows
          ctx.fillStyle = cfg.glowColor;
          ctx.beginPath();
          ctx.moveTo(2.4, -5.2);
          ctx.lineTo(3.4, -3.2);
          ctx.lineTo(2.4, -1.4);
          ctx.lineTo(1.4, -3.2);
          ctx.closePath();
          ctx.fill();
          // Long aristocratic shoulder-draping side lock with gold hair-bead cuff
          drawCelLock([
            [-9.8, -5.2],
            [-11.8, 5.0, -11.2 - sway * 0.2, 22.0],
            [-7.6 - sway * 0.2, 21.5],
            [-7.2, 5.0, -6.8, -4.8]
          ], baseCol, 1.28);
          ctx.fillStyle = cfg.trimColor;
          ctx.fillRect(-10.6 - sway * 0.12, 11.5, 3.6, 2.2);

        } else if (hId === 5) {
          // FEMALE 5: DOUBLE ODANGO BUNS — Arched center-split bangs + wavy cheek tendrils
          // Center-parted curtain bangs: two soft masses sweeping outward
          drawSoftFringe(-9.3, 0.4, [[-6.4, -3.0], [-2.6, -4.6]], -1.0);
          drawSoftFringe(1.4, 9.9, [[4.4, -4.6], [7.8, -3.1]], 1.0);
          // Wavy S-curved cheek tendril
          drawCelLock([
            [-9.8, -5.2],
            [-12.8, 0.5, -7.5, 6.5, -11.2 - sway * 0.2, 13.5],
            [-7.8 - sway * 0.15, 8.0, -6.8, -4.5]
          ], baseCol, 1.22);

        } else if (hId === 6) {
          // FEMALE 6: BRAIDED SIDE-TAIL — Crown braid headband across top + soft wispy bangs
          // 4 miniature crown-braid puffs arching across the hairline
          for (let k = 0; k < 4; k++) {
            ctx.fillStyle = k % 2 === 0 ? lightCol : baseCol;
            ctx.beginPath();
            ctx.ellipse(-6.5 + k * 4.2, -11.8 - Math.sin((k / 3) * Math.PI) * 1.5, 2.6, 1.7, -0.15, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = inkLine;
            ctx.lineWidth = 1.1;
            ctx.stroke();
          }
          // Wispy soft bangs below the crown braid
          drawSoftFringe(-9.0, 9.6, [[-5.4, -3.6], [-1.2, -3.0], [3.0, -3.3], [6.9, -4.2]], 0.4, -10.4);
          // Soft curved cheek lock
          drawCelLock([
            [-9.6, -5.0],
            [-11.8, 3.0, -9.2 - sway * 0.15, 13.0],
            [-6.5, 4.0, -6.8, -4.8]
          ], baseCol, 1.22);

        } else if (hId === 7) {
          // FEMALE 7: WINDSWEPT GODDESS CURLS — Floating heart-ahoge + airy layered bangs + spiral side ringlets
          // Floating Goddess Ahoge curl at top of head
          drawCelLock([
            [-2.0, -17.0],
            [-6.5, -24.5, 4.5, -25.5, 2.5 - breeze, -19.5],
            [0.5, -18.0, 0.2, -17.0]
          ], baseCol, 1.2, false);
          // Airy windswept bangs (soft clumps lifted by the breeze)
          drawSoftFringe(-9.3, 9.9, [[-6.0, -3.4], [-1.8, -2.9], [2.6, -3.3], [6.8, -4.3]], 1.5 - breeze * 0.4);
          // Voluminous S-wave side lock
          drawCelLock([
            [-10.0, -5.5],
            [-13.8, 1.5, -7.8, 9.5, -12.2 - sway * 0.22, 16.8],
            [-7.5 - sway * 0.18, 15.2, -6.8, 4.0, -6.8, -4.8]
          ], baseCol, 1.28);

        } else if (hId === 8) {
          // FEMALE 8: CELESTIAL FAIRY LOOPS — Cloud-swept parted bangs, pearl forehead drop & long fairy temple tendrils
          // Cloud-swept curtain bangs (center part)
          drawSoftFringe(-9.3, 1.0, [[-6.6, -2.0], [-2.8, -3.6]], -1.1);   // a little longer
          drawSoftFringe(2.0, 9.9, [[5.0, -3.6], [8.4, -2.0]], 1.1);
          // (forehead pearl drop removed at the user's request)
          // Long graceful S-curved fairy temple tendril with pearl beads
          drawCelLock([
            [-9.8, -5.5],
            [-13.2, 2.5, -8.5, 11.0, -12.4 - sway * 0.24, 21.5],
            [-8.6 - sway * 0.2, 19.5, -6.8, 5.5, -6.8, -4.8]
          ], baseCol, 1.28);
          ctx.fillStyle = cfg.trimColor;
          ctx.beginPath();
          ctx.arc(-10.2 - sway * 0.08, 4.5, 1.2, 0, Math.PI * 2);
          ctx.arc(-9.8 - sway * 0.14, 10.5, 1.2, 0, Math.PI * 2);
          ctx.fill();

        } else {
          // FEMALE 9: ASYMMETRIC CYBER-PIXIE — Dramatic diagonal slash-bangs, shaved side-bar & long neon-clipped temple lock
          // Sweeping diagonal cyber-fringe across the brow
          // steep diagonal fringe (still edgy, but soft clumps instead of blades)
          drawSoftFringe(-9.3, 10.2, [[-6.2, -5.6], [-2.0, -4.4], [2.6, -2.6], [7.2, -0.6]], 2.4);
          // Long asymmetric near cheek sword-lock with glowing neon hair-barrettes
          drawCelLock([
            [-10.0, -5.8],
            [-12.6, 3.5, -11.5 - sway * 0.2, 17.5],
            [-7.8 - sway * 0.16, 15.5],
            [-6.8, 4.0, -6.6, -5.0]
          ], baseCol, 1.28);
          ctx.fillStyle = cfg.glowColor;
          ctx.fillRect(-10.8, -2.2, 4.0, 1.3);
          ctx.fillStyle = cfg.trimColor;
          ctx.fillRect(-10.6, -0.2, 3.8, 1.3);
        }

      } else {
        // ======================================================================
        // MALE FRONT & SIDE LOCKS — 10 Unique Hand-Drawn Anime Styles (0..9)
        // ======================================================================
        if (hairV2HasFront(hId)) {
          hairV2Front(ctx, sway, breeze, { base: baseCol, dark: darkCol, deep: deepCol, light: lightCol, ink: inkLine }, HAIR_V2_FRONTS[hId]); // HAIR V2 seamless front (12fb)
        } else if (hId === 0) {
          // MALE 0: SHAGGY WOLF-CUT — Messy overlapping eye-skimming fringe + flared wolf sideburns + crown spikes
          drawCelLock([[-6.5, -16.2], [-11.5, -22.5, -3.5, -21.0], [-1.5, -16.5]], baseCol, 1.2, false);
          drawCelLock([[0.5, -16.5], [4.5, -22.0, 9.5, -19.0], [5.5, -15.5]], darkCol, 1.2, false);
          // messy layered wolf fringe: uneven chunky clumps, one dipping between the eyes
          drawSoftFringe(-9.4, 10.0, [[-6.4, -2.4], [-1.8, -0.4], [2.8, -2.8], [7.2, -1.6]], 0.9 - sway * 0.1, -12.8, baseCol, true);
          drawCelLock([
            [-9.8, -5.8],
            [-12.8, 1.5, -11.5 - sway * 0.15, 9.8],
            [-8.2, 6.5, -9.2 - sway * 0.15, 12.2],
            [-6.4, 3.5, -6.4, -5.0]
          ], baseCol, 1.25);

        } else if (hId === 1) {
          // MALE 1: HIGH WARRIOR TAIL — Swept-back exposed forehead hairline + twin long samurai face-locks
          ctx.strokeStyle = darkCol;
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(2.5, -7.5); ctx.lineTo(-4.5, -12.5);
          ctx.moveTo(6.5, -7.2); ctx.lineTo(-1.5, -12.8);
          ctx.stroke();
          drawCelLock([
            [1.0, -10.5],
            [2.2, -4.5, 3.2 - sway * 0.15, 1.8],
            [4.5, -4.5, 3.6, -10.2]
          ], baseCol, 1.2);
          drawCelLock([
            [-9.5, -6.0],
            [-11.8, 3.0, -9.8 - sway * 0.2, 16.2],
            [-6.8 - sway * 0.1, 6.0, -6.4, -5.0]
          ], baseCol, 1.28);
          drawCelLock([
            [8.8, -6.5],
            [11.2, 1.5, 10.2 - sway * 0.15, 11.5],
            [8.0, 3.0, 7.6, -5.8]
          ], darkCol, 1.18);

        } else if (hId === 2) {
          // MALE 2: WUXIA HALF-UP CROWN — Sleek parted hairline + long flowing "Dragon-Whisker" (Longxu) locks
          // sleek center part: two swept masses tapering outward
          drawSoftFringe(-9.3, 0.9, [[-6.4, -2.6], [-2.6, -4.4]], -1.3, -12.8, baseCol, true);
          drawSoftFringe(2.1, 9.9, [[5.0, -4.4], [8.2, -2.4]], 1.3, -12.8, baseCol, true);
          // Iconic Long Wuxia Temple Locks cascading down past the collarbone
          drawCelLock([
            [-9.4, -5.8],
            [-11.6, 5.5, -11.0 - sway * 0.25, 22.5],
            [-8.0 - sway * 0.2, 20.0],
            [-7.0, 5.0, -6.5, -5.0]
          ], baseCol, 1.28);
          drawCelLock([
            [8.8, -6.0],
            [11.4, 4.0, 11.2 - sway * 0.2, 17.5],
            [8.8 - sway * 0.15, 15.5],
            [8.2, 3.5, 7.5, -5.5]
          ], darkCol, 1.2);

        } else if (hId === 3) {
          // MALE 3: LAYERED CURTAIN FADE — Contemporary 60/40 parted flowy curtain bangs & temple taper
          // 60/40 curtain: longer side sweeps past the near temple, shorter side frames the far brow
          drawSoftFringe(-9.4, -0.1, [[-7.4, 1.4], [-3.6, -2.0]], -1.6 - sway * 0.1, -12.8, baseCol, true);
          drawSoftFringe(0.9, 10.0, [[4.4, -3.0], [8.4, 0.2]], 1.4 - sway * 0.1, -12.8, baseCol, true);
          // Clean contemporary tapered sideburn
          drawCelLock([
            [-9.2, -5.0],
            [-9.8, -1.0, -8.6, 3.2],
            [-6.8, 0.2, -6.5, -4.8]
          ], baseCol, 1.15, false);

        } else if (hId === 4) {
          // MALE 4: LONG SOVEREIGN MANE — Dramatic wild swept bangs + tall sovereign ahoge + chest-length locks
          // Tall dramatic Sovereign Ahoge crest
          drawCelLock([
            [-2.5, -16.5],
            [-8.5, -25.0, 2.5 - sway * 0.25, -26.5],
            [0.8, -20.0, 1.2, -16.2]
          ], baseCol, 1.25);
          // Wild overlapping bangs framing the eyes
          // wild swept mane fringe: one long lock falls between the eyes
          drawSoftFringe(-9.4, 10.1, [[-5.6, -1.6], [-0.6, 0.8], [5.2, -1.2]], 1.2 - sway * 0.12, -12.8, baseCol, true);
          // Heavy multi-pointed chest-length front mane lock
          drawCelLock([
            [-9.8, -5.8],
            [-13.2, 4.5, -12.8 - sway * 0.22, 19.5],
            [-9.5 - sway * 0.18, 15.5],
            [-8.5 - sway * 0.2, 20.5],
            [-6.4, 5.5, -6.4, -5.0]
          ], baseCol, 1.3);

        } else if (hId === 5) {
          // MALE 5: SAMURAI TOPKNOT BUN — Taut pulled-back forehead + stray Ronin battle locks
          // Pulled-back hairline creases
          ctx.strokeStyle = darkCol;
          ctx.lineWidth = 0.95;
          ctx.beginPath();
          ctx.moveTo(-2.5, -8.0); ctx.lineTo(-7.5, -13.0);
          ctx.moveTo(2.0, -7.8); ctx.lineTo(-4.0, -13.5);
          ctx.moveTo(6.2, -7.5); ctx.lineTo(0.5, -13.2);
          ctx.stroke();
          // Two crossed stray Miyamoto Musashi ronin strands falling over forehead & temple
          drawCelLock([
            [-7.8, -10.2],
            [-9.5, -2.5, -7.8 - sway * 0.15, 6.8],
            [-5.5, -1.5, -5.2, -9.8]
          ], baseCol, 1.22);
          drawCelLock([
            [5.2, -10.0],
            [7.5, -3.5, 6.2 - sway * 0.12, 2.5],
            [8.5, -3.0, 7.8, -9.8]
          ], darkCol, 1.18);
          // Sharp sideburn
          drawCelLock([
            [-9.2, -5.5],
            [-10.4, 0.5, -8.5, 6.2],
            [-6.5, 1.0, -6.4, -5.0]
          ], baseCol, 1.2);

        } else if (hId === 6) {
          // MALE 6: TWO-BLOCK UNDERCUT — Voluminous S-curved "Comma Hair" curtain bangs + clean side taper
          // "comma" curtain bangs: tips hook inward toward the center
          drawSoftFringe(-9.4, 0.7, [[-6.2, -2.4], [-2.2, -0.8]], 1.5, -12.8, baseCol, true);
          drawSoftFringe(1.3, 10.0, [[5.0, -1.0], [8.6, -2.6]], -1.3, -12.8, baseCol, true);
          // Clean cropped two-block sideburn tab
          drawCelLock([
            [-9.2, -5.5],
            [-9.8, -1.5, -8.5, 2.2],
            [-6.6, -0.5, -6.5, -5.2]
          ], baseCol, 1.18, false);

        } else if (hId === 8 && _hairV2On()) {
          hairV2Slicked(ctx, sway, breeze, { base: baseCol, dark: darkCol, deep: deepCol, light: lightCol, ink: inkLine }); // HAIR V2 (12fb)
        } else if (hId === 7) {
          // MALE 7: TOUSLED STREET FLOW — Swept-back contemporary wavy quiff + loose face-framing strands
          // loose strands as one small pointed fringe tucked under the quiff (drawn first so the quiff overlaps it)
          drawSoftFringe(-4.4, 7.6, [[-1.4, -0.8], [3.4, -2.8]], 0.8 - sway * 0.12, -10.6, baseCol, true);
          drawCelLock([
            [-8.8, -11.5],
            [-11.5, -18.5, -1.5, -20.8, 5.8 - sway * 0.15, -15.2],
            [2.5, -12.2, -3.5, -10.8, -8.8, -11.5]
          ], baseCol, 1.28);
          drawCelLock([
            [-3.5, -12.5],
            [1.5, -18.5, 9.2, -17.2, 10.5 - sway * 0.15, -10.2],
            [6.5, -9.5, 1.2, -10.5, -3.5, -12.5]
          ], darkCol, 1.24);
          drawCelLock([
            [-9.4, -5.5],
            [-10.4, -0.5, -8.8, 4.5],
            [-6.6, 0.5, -6.5, -5.0]
          ], baseCol, 1.2, false);

        } else if (hId === 8) {
          // MALE 8: SLICKED PROTAGONIST FLOW — High-volume swept-back quiff exposing the brow + 2 sharp hanging protagonist strands
          // the signature strands between the eyes: one small pointed fringe under the quiff (drawn first)
          drawSoftFringe(-2.8, 6.8, [[-0.2, -0.2], [3.8, -2.2]], 0.6 - sway * 0.12, -10.6, baseCol, true);
          // Swept-back high crown volume (Sung Jin-Woo / Donghua Sovereign style)
          drawCelLock([
            [-9.2, -11.5],
            [-12.5, -19.5, -2.5, -22.2, 4.8 - sway * 0.16, -17.5],
            [1.5, -12.5, -4.2, -10.8, -9.2, -11.5]
          ], baseCol, 1.3);
          drawCelLock([
            [-2.5, -13.0],
            [2.5, -20.2, 10.2, -18.8, 11.4 - sway * 0.16, -11.2],
            [7.2, -9.8, 1.8, -10.8, -2.5, -13.0]
          ], darkCol, 1.26);
          // Sharp, clean temple sideburn taper
          drawCelLock([
            [-9.4, -5.8],
            [-10.4, -0.8, -8.6, 4.2],
            [-6.6, 0.2, -6.5, -5.0]
          ], baseCol, 1.2, false);

        } else {
          // MALE 9: MODERN MULLET WOLF-FADE — Airy textured center-parted curtain fringe + sleek temple ear-cuff
          // Left textured curtain bang sweeping outward & grazing the cheekbone
          drawCelLock([
            [-1.2, -12.4],
            [-7.5, -9.5, -11.6, -2.5, -9.8 - sway * 0.16, 6.2],
            [-6.4 - sway * 0.12, 2.2, -4.2, -5.0, 0.6, -12.0]
          ], baseCol, 1.28);
          // Inner feathery eye-skimming strand
          drawCelLock([
            [-0.4, -11.8],
            [-3.8, -5.8, -3.5 - sway * 0.12, 1.8],
            [-1.2, -3.8, 1.0, -11.5]
          ], darkCol, 1.2);
          // Right swept curtain lock framing the 3/4 brow
          drawCelLock([
            [1.0, -12.2],
            [6.2, -8.8, 10.6, -2.5, 9.8 - sway * 0.15, 4.5],
            [11.6, -0.8, 11.4, -7.5, 8.0, -11.5]
          ], baseCol, 1.28);
          // Tapered wolf side-lock with a modern metallic clip/ear-cuff accent
          drawCelLock([
            [-9.6, -5.5],
            [-11.4, 0.8, -9.8 - sway * 0.14, 7.8],
            [-6.8, 2.5, -6.5, -4.8]
          ], darkCol, 1.22);
          ctx.fillStyle = cfg.trimColor;
          ctx.fillRect(-10.2, -1.2, 3.2, 1.2);
        }
      }

      // 5. Crisp Zig-Zag Anime "Angel-Ring" Specular Highlight Band across the Crown
      ctx.fillStyle = lightCol;
      // 5. Smooth Curved Anime "Angel-Ring" Specular Halo across the Crown (No sharp zig-zag polygon)
      if (!_hairV2On()) { // HAIR V2: no angel-ring band
      ctx.save();
      ctx.globalAlpha = 0.58;
      ctx.fillStyle = lightCol;
      ctx.beginPath();
      ctx.moveTo(-6.6, -10.0);
      ctx.quadraticCurveTo(-3.4, -12.2, -1.6, -9.9);
      ctx.quadraticCurveTo(1.2, -12.4, 3.0, -9.8);
      ctx.quadraticCurveTo(5.6, -11.8, 7.4, -9.5);
      ctx.quadraticCurveTo(5.2, -8.0, 2.6, -9.6);
      ctx.quadraticCurveTo(0.2, -7.8, -2.4, -9.6);
      ctx.quadraticCurveTo(-4.8, -8.2, -6.6, -10.0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      }

      // HAIR V2 (12fb): extra locks / bangs per hairstyle on top of the front hair
      if (layer === 'FRONT' && !isFemale && typeof hairV2StyleExtras === 'function' && _hairV2On()) {
        hairV2StyleExtras(ctx, hId, sway, breeze, { base: baseCol, dark: darkCol, deep: deepCol, light: lightCol, ink: inkLine });
      }

      ctx.restore();
    }
