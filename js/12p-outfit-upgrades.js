    // ============================================================================
    // 12P. OUTFIT UPGRADES (existing outfits 0..7): extra layers drawn ON TOP of the original drawing,
    //   plus per-outfit sleeves, cuffs and footwear. Switch: ART_UPGRADE.outfitsV2 (js/12n).
    //   Entry hooks (all optional): torsoAfter, upper, fore, hand, thigh, calf, shoe.
    //   For female outfits, having an entry also removes the old shared round shoulder pad and white cuff.
    //   Faces are never touched. Brawler stays fully shirtless; the Monk keeps the bare chest.
    // ============================================================================

    // ---------- footwear ----------
    function _upFootPath(ctx) {
      ctx.beginPath();
      ctx.moveTo(-3.4, -1.6);
      ctx.bezierCurveTo(-4.0, 1.2, -4.1, 3.6, -3.2, 4.5);
      ctx.quadraticCurveTo(2.4, 5.1, 8.0, 4.4);
      ctx.bezierCurveTo(9.8, 4.1, 9.8, 2.2, 7.6, 1.2);
      ctx.bezierCurveTo(5.2, 0.1, 3.5, -0.8, 2.8, -1.6);
      ctx.quadraticCurveTo(0, -1.1, -3.4, -1.6);
      ctx.closePath();
    }
    function _upSneaker(ctx, cfg, ink, sh) {
      ctx.fillStyle = '#f4f2ee';
      ctx.beginPath();
      ctx.moveTo(-3.7, 2.4); ctx.quadraticCurveTo(2.4, 3.3, 8.8, 2.3);
      ctx.quadraticCurveTo(9.8, 4.6, 8.0, 5.5); ctx.quadraticCurveTo(2.2, 6.2, -3.6, 5.4);
      ctx.quadraticCurveTo(-4.3, 4.0, -3.7, 2.4);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = ink; ctx.lineWidth = 0.85; ctx.stroke();
      ctx.strokeStyle = 'rgba(80,80,100,0.45)'; ctx.lineWidth = 0.4;
      ctx.beginPath(); ctx.moveTo(-3.3, 4.4); ctx.quadraticCurveTo(2.4, 5.0, 8.4, 4.3); ctx.stroke();
      ctx.strokeStyle = shadeHexColor(cfg.glowColor, sh); ctx.lineWidth = 1.0;
      ctx.beginPath(); ctx.moveTo(-1.6, 1.4); ctx.quadraticCurveTo(2.0, 0.6, 5.6, 2.2); ctx.stroke();
      ctx.strokeStyle = '#f4f2ee'; ctx.lineWidth = 0.55;
      ctx.beginPath(); for (let k = 0; k < 3; k++) { ctx.moveTo(1.6 + k * 1.1, -0.9 + k * 0.6); ctx.lineTo(2.8 + k * 1.1, -0.2 + k * 0.6); } ctx.stroke();
    }
    function _upLoafer(ctx, cfg, ink) {
      ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(1.0, -0.8); ctx.quadraticCurveTo(3.2, 0.2, 4.8, 2.0); ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.beginPath(); ctx.ellipse(3.0, 0.6, 0.7, 0.35, 0.7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(6.2, 1.6, 1.4, 0.5, 0.3, 0, Math.PI * 2); ctx.fill();
    }
    function _upMaryJane(ctx, cfg, ink) {
      ctx.strokeStyle = shadeHexColor(cfg.footwearColor || '#181422', -0.3); ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(-0.6, -1.0); ctx.quadraticCurveTo(1.6, 0.4, 3.6, 0.6); ctx.stroke();
      ctx.fillStyle = cfg.trimColor; ctx.beginPath(); ctx.arc(3.6, 0.6, 0.55, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(6.4, 1.8, 1.3, 0.45, 0.3, 0, Math.PI * 2); ctx.fill();
    }
    function _upHeel(ctx, cfg, ink) {
      ctx.fillStyle = shadeHexColor(cfg.footwearColor || '#181422', -0.25);
      ctx.beginPath(); ctx.moveTo(-3.2, 4.3); ctx.lineTo(-1.3, 4.5); ctx.lineTo(-1.8, 7.0); ctx.lineTo(-2.7, 7.0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = ink; ctx.lineWidth = 0.6; ctx.stroke();
      ctx.strokeStyle = cfg.trimColor; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(-3.6, -1.0); ctx.quadraticCurveTo(-0.4, 0.2, 2.6, -1.0); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.beginPath(); ctx.ellipse(6.0, 1.8, 1.3, 0.45, 0.3, 0, Math.PI * 2); ctx.fill();
    }
    function _upTabiZori(ctx, cfg, ink, strap) {
      ctx.fillStyle = '#f7f5ef'; _upFootPath(ctx); ctx.fill();
      ctx.strokeStyle = ink; ctx.lineWidth = 1.0; ctx.stroke();
      ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(6.4, 1.0); ctx.quadraticCurveTo(7.0, 2.4, 6.8, 3.6); ctx.stroke();
      ctx.fillStyle = '#d9c08a';
      ctx.beginPath(); ctx.moveTo(-3.8, 4.3); ctx.quadraticCurveTo(2.4, 5.0, 9.0, 4.1); ctx.lineTo(8.8, 5.4); ctx.quadraticCurveTo(2.2, 6.2, -3.6, 5.5); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = ink; ctx.lineWidth = 0.7; ctx.stroke();
      ctx.strokeStyle = strap; ctx.lineWidth = 1.0;
      ctx.beginPath(); ctx.moveTo(6.6, 3.8); ctx.quadraticCurveTo(4.2, 0.6, 1.2, 1.2); ctx.moveTo(6.6, 3.8); ctx.quadraticCurveTo(5.0, 2.2, 2.6, 3.8); ctx.stroke();
    }
    function _upPlatform(ctx, cfg, ink) {
      ctx.fillStyle = '#0c0912';
      ctx.beginPath(); ctx.moveTo(-3.8, 3.4); ctx.quadraticCurveTo(2.4, 4.0, 8.8, 3.2); ctx.quadraticCurveTo(9.6, 5.4, 8.2, 6.4); ctx.quadraticCurveTo(2.2, 7.0, -3.6, 6.4); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = ink; ctx.lineWidth = 0.8; ctx.stroke();
      ctx.strokeStyle = cfg.trimColor; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(-0.4, -1.2); ctx.quadraticCurveTo(1.8, 0.2, 3.6, 1.4); ctx.stroke();
      ctx.fillStyle = cfg.trimColor; ctx.fillRect(1.4, -0.6, 1.2, 1.0);
    }
    function _upWaraji(ctx, cfg, ink) {
      ctx.fillStyle = '#c8a46a';
      ctx.beginPath(); ctx.moveTo(-3.8, 3.8); ctx.quadraticCurveTo(2.4, 4.6, 9.0, 3.7); ctx.lineTo(8.8, 5.2); ctx.quadraticCurveTo(2.2, 6.0, -3.6, 5.3); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#8a6c3e'; ctx.lineWidth = 0.45;
      ctx.beginPath(); for (let x = -3; x < 8.5; x += 1.4) { ctx.moveTo(x, 4.2); ctx.lineTo(x + 0.4, 5.4); } ctx.stroke();
      ctx.strokeStyle = '#a3824f'; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(-2.8, -0.6); ctx.lineTo(3.6, 2.8); ctx.moveTo(3.0, -0.8); ctx.lineTo(-1.6, 3.0); ctx.moveTo(-3.6, -1.0); ctx.quadraticCurveTo(0, 0.0, 3.0, -1.0); ctx.stroke();
    }

    // ---------- sleeves & cuffs ----------
    function _upSleeveSeam(ctx, col, ink) {
      ctx.strokeStyle = shadeHexColor(col, -0.3); ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(-3.6, 1.6); ctx.quadraticCurveTo(0, 3.8, 3.4, 1.6); ctx.stroke();
      ctx.strokeStyle = ink; ctx.globalAlpha = 0.3; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.moveTo(1.2, 5.0); ctx.quadraticCurveTo(1.8, 8.2, 0.8, 11.6); ctx.stroke(); ctx.globalAlpha = 1;
    }
    function _upCuff(ctx, col, ink, far, y0 = 10.8, y1 = 13.6, w0 = 3.1, w1 = 2.8) {
      const c = far ? shadeHexColor(col, -0.14) : col;
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(-w0, y0); ctx.quadraticCurveTo(0, y0 + 0.9, w0, y0);
      ctx.lineTo(w1, y1); ctx.quadraticCurveTo(0, y1 + 0.8, -w1, y1);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = ink; ctx.lineWidth = 0.85; ctx.stroke();
    }
    function _upRibs(ctx, col, y0, y1, w) {
      ctx.strokeStyle = shadeHexColor(col, -0.3); ctx.lineWidth = 0.4;
      ctx.beginPath(); for (let x = -w + 0.6; x < w; x += 0.9) { ctx.moveTo(x, y0 + 0.5); ctx.lineTo(x * 0.95, y1 - 0.3); } ctx.stroke();
    }
    // Wide sleeve that hangs toward screen-down whatever the arm pose (miko / ruqun style)
    function _upHangingSleeve(ctx, col, lining, trim, ink, far, len = 8.5) {
      const c = far ? shadeHexColor(col, -0.14) : col;
      const m = ctx.getTransform();
      const rot = Math.atan2(m.b, m.a) * (m.a * m.d - m.b * m.c < 0 ? -1 : 1);
      const dx = Math.sin(rot), dy = Math.cos(rot);
      const hang = (x, y, d) => [x + dx * d, y + dy * d];
      const top = [-4.6, 0.6], topR = [4.4, -0.2], wrist = [3.0, 13.6];
      const bag = hang(-0.4, 12.0, len), bagL = hang(-3.4, 9.0, len * 0.75);
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(topR[0], topR[1]);
      ctx.quadraticCurveTo(4.4, 7.0, wrist[0], wrist[1]);
      ctx.bezierCurveTo(wrist[0] + dx * 3.5, wrist[1] + dy * 3.5, bag[0] + 2.6, bag[1] + 0.6, bag[0], bag[1]);
      ctx.bezierCurveTo(bag[0] - 2.8, bag[1] - 0.6, bagL[0] + dx * 1.5, bagL[1] + dy * 1.5, bagL[0], bagL[1]);
      ctx.quadraticCurveTo(top[0] + dx * 2.5 - 0.6, top[1] + dy * 2.5 + 2.0, top[0], top[1]);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = ink; ctx.lineWidth = 1.0; ctx.stroke();
      ctx.strokeStyle = trim; ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(wrist[0] - 0.4, wrist[1] - 0.2);
      ctx.bezierCurveTo(wrist[0] + dx * 3.2, wrist[1] + dy * 3.2, bag[0] + 2.2, bag[1] - dy * 0.6, bag[0] - dx * 0.9, bag[1] - dy * 0.9);
      ctx.stroke();
      ctx.strokeStyle = ink; ctx.globalAlpha = 0.3; ctx.lineWidth = 0.7;
      ctx.beginPath();
      [[1.2, 4.0], [-0.6, 8.0]].forEach(([x, y]) => { const e = hang(x - 0.6, y + 2, len * 0.75); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + dx * 3, y + dy * 3, e[0], e[1]); });
      ctx.stroke(); ctx.globalAlpha = 1;
      ctx.fillStyle = far ? shadeHexColor(lining, -0.14) : lining;
      ctx.beginPath(); ctx.ellipse(wrist[0] - 1.6, wrist[1] + 0.2, 2.4, 0.8, 0.2, 0, Math.PI * 2); ctx.fill();
    }

    // ---------- small torso helpers ----------
    function _upSheen(ctx, x0, y0, x1, y1, alpha = 0.22) {
      ctx.strokeStyle = `rgba(255,255,255,${alpha})`; ctx.lineCap = 'round';
      ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2 + 1, (y0 + y1) / 2, x1, y1); ctx.stroke();
      ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(x0 + 1.4, y0 + 0.6); ctx.quadraticCurveTo((x0 + x1) / 2 + 2.4, (y0 + y1) / 2 + 0.6, x1 + 1.4, y1 + 0.6); ctx.stroke();
    }
    function _upStitch(ctx, col, pts) {
      ctx.save();
      ctx.strokeStyle = col; ctx.lineWidth = 0.4; ctx.setLineDash([0.7, 0.7]); ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) { const q = pts[i]; if (q.length === 4) ctx.quadraticCurveTo(q[0], q[1], q[2], q[3]); else ctx.lineTo(q[0], q[1]); }
      ctx.stroke(); ctx.restore();
    }
    function _upFlower(ctx, x, y, s, petal, center) {
      ctx.fillStyle = petal;
      ctx.beginPath();
      for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 - 0.3; ctx.moveTo(x, y); ctx.arc(x + Math.cos(a) * 0.95 * s, y + Math.sin(a) * 0.95 * s, 0.62 * s, 0, Math.PI * 2); }
      ctx.fill();
      ctx.fillStyle = center; ctx.beginPath(); ctx.arc(x, y, 0.4 * s, 0, Math.PI * 2); ctx.fill();
    }
    function _upScallops(ctx, col, ink, x0, y0, x1, y1, n, r) {
      ctx.fillStyle = col; ctx.strokeStyle = ink; ctx.lineWidth = 0.4;
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI); ctx.fill(); ctx.stroke();
      }
    }
    function _upCrest(ctx, x, y, s, trim, glow, ink) {
      ctx.fillStyle = trim;
      ctx.beginPath();
      ctx.moveTo(x - 1.5 * s, y - 1.6 * s); ctx.lineTo(x + 1.5 * s, y - 1.6 * s); ctx.lineTo(x + 1.5 * s, y + 0.2 * s);
      ctx.quadraticCurveTo(x + 1.3 * s, y + 1.4 * s, x, y + 2.0 * s); ctx.quadraticCurveTo(x - 1.3 * s, y + 1.4 * s, x - 1.5 * s, y + 0.2 * s);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = ink; ctx.lineWidth = 0.4; ctx.stroke();
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y - 0.2 * s, 0.7 * s, 0, Math.PI * 2); ctx.fill();
    }

    const OUTFIT_V2 = {
      // ==========================================================================
      // FEMALE 0: STREET CROP JACKET
      // ==========================================================================
      F0: {
        torsoAfter(ctx, cfg, r, skin, ink) {
          const C = _xoCols(cfg);
          // bolero: shading + zipper along its front edge + popped collar
          ctx.fillStyle = C.dark; ctx.globalAlpha = 0.35;
          ctx.beginPath(); ctx.moveTo(-7.8, -60.5); ctx.lineTo(-5.0, -60.8); ctx.bezierCurveTo(-5.2, -53, -5.8, -48, -6.2, -44.0); ctx.quadraticCurveTo(-7.4, -44.0, -8.5, -44.5); ctx.closePath(); ctx.fill();
          ctx.globalAlpha = 1;
          ctx.strokeStyle = '#d6d3d1'; ctx.lineWidth = 0.9; ctx.setLineDash([0.45, 0.45]);
          ctx.beginPath(); ctx.moveTo(-1.4, -59.8); ctx.bezierCurveTo(-1.6, -53.0, -2.0, -47.5, -2.4, -44.2); ctx.stroke(); ctx.setLineDash([]);
          ctx.fillStyle = '#d6d3d1'; ctx.beginPath(); ctx.roundRect(-2.9, -45.6, 1.2, 2.0, 0.3); ctx.fill();
          ctx.fillStyle = shadeHexColor(C.base, 0.12);
          ctx.beginPath(); ctx.moveTo(-7.6, -60.6); ctx.quadraticCurveTo(-5.0, -63.4, -1.6, -62.6); ctx.lineTo(-1.2, -60.4); ctx.quadraticCurveTo(-4.6, -61.0, -7.6, -60.6); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 0.75; ctx.stroke();
          _upSheen(ctx, -6.6, -58, -5.4, -47, 0.2);
          // bustier: seam stitching + sporty band
          _upStitch(ctx, C.trim, [[-0.6, -55.6], [4.2, -54.6, 9.2, -55.6]]);
          _upStitch(ctx, C.trim, [[-0.4, -46.2], [4.4, -45.0, 8.6, -46.0]]);
          ctx.strokeStyle = C.glow; ctx.lineWidth = 0.7;
          ctx.beginPath(); ctx.moveTo(3.4, -55.0); ctx.lineTo(3.6, -45.6); ctx.stroke();
          // shorts: pocket curve + stitched hem + grommets on the belt
          ctx.strokeStyle = shadeHexColor(C.sec, -0.35); ctx.lineWidth = 0.6;
          ctx.beginPath(); ctx.moveTo(4.6, -33.0); ctx.quadraticCurveTo(6.2, -30.6, 8.9, -30.4); ctx.stroke();
          _upStitch(ctx, C.trim, [[1.8, -26.4], [5.2, -25.0, 8.8, -25.6]]);
          _upStitch(ctx, C.trim, [[-8.2, -25.6], [-4.6, -25.0, -1.0, -26.4]]);
          ctx.fillStyle = '#d6d3d1';
          [-6.4, -3.8, 6.0].forEach(x => { ctx.beginPath(); ctx.arc(x, -35.0 + Math.abs(x) * 0.02, 0.45, 0, Math.PI * 2); ctx.fill(); });
        },
        upper(ctx, cfg, far, ink) {
          const C = _xoCols(cfg);
          _upSleeveSeam(ctx, C.base, ink);
          if (!far) { ctx.strokeStyle = C.glow; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(-3.0, 2.6); ctx.quadraticCurveTo(-3.3, 8, -2.6, 13); ctx.stroke(); }
        },
        fore(ctx, cfg, far, ink) {
          const C = _xoCols(cfg);
          _upCuff(ctx, C.under, ink, far, 10.4, 13.6);
          _upRibs(ctx, far ? shadeHexColor(C.under, -0.14) : C.under, 10.4, 13.6, 2.9);
          if (!far) { ctx.strokeStyle = C.glow; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(-3.0, 3); ctx.quadraticCurveTo(-3.2, 6.5, -2.8, 10.2); ctx.stroke(); }
        },
        shoe(ctx, cfg, ink, sh) { _upSneaker(ctx, cfg, ink, sh); }
      },

      // ==========================================================================
      // FEMALE 1: ACADEMY UNIFORM
      // ==========================================================================
      F1: {
        torsoAfter(ctx, cfg, r, skin, ink) {
          const C = _xoCols(cfg);
          // blazer: notched lapel edge, breast pocket with school crest, buttons, sheen
          ctx.strokeStyle = shadeHexColor(C.base, -0.45); ctx.lineWidth = 0.7;
          ctx.beginPath(); ctx.moveTo(-1.8, -59.6); ctx.lineTo(-3.4, -55.4); ctx.lineTo(-2.0, -54.6); ctx.bezierCurveTo(-1.2, -48, -0.4, -41, 0.4, -34.2); ctx.stroke();
          ctx.strokeStyle = C.trim; ctx.lineWidth = 0.45; ctx.globalAlpha = 0.8;
          ctx.beginPath(); ctx.moveTo(-2.4, -59.6); ctx.lineTo(-3.9, -55.6); ctx.stroke(); ctx.globalAlpha = 1;
          ctx.strokeStyle = shadeHexColor(C.base, -0.45); ctx.lineWidth = 0.55;
          ctx.beginPath(); ctx.moveTo(-7.4, -50.6); ctx.lineTo(-3.4, -50.4); ctx.stroke();
          _upCrest(ctx, -5.4, -52.4, 0.95, C.trim, C.glow, ink);
          [-41.6, -37.6].forEach(y => _xoButton(ctx, -1.1, y, 0.75, C.trim, ink));
          _upSheen(ctx, -6.8, -57, -6.0, -43, 0.16);
          // tie knot detail + a little flutter crease
          ctx.strokeStyle = shadeHexColor(C.glow, -0.35); ctx.lineWidth = 0.5;
          ctx.beginPath(); ctx.moveTo(4.4, -55.4); ctx.quadraticCurveTo(5.4, -52.0, 5.6, -49.0); ctx.stroke();
        },
        upper(ctx, cfg, far, ink) { _upSleeveSeam(ctx, _xoCols(cfg).base, ink); },
        fore(ctx, cfg, far, ink) {
          const C = _xoCols(cfg);
          _upCuff(ctx, '#f8fafc', ink, far, 12.4, 14.4, 2.9, 2.7);                 // white shirt cuff peeking out
          _upCuff(ctx, shadeHexColor(C.base, -0.2), ink, far, 9.6, 12.6, 3.2, 2.9);  // blazer cuff
          if (!far) { _xoButton(ctx, 1.6, 11.2, 0.5, C.trim, ink); _xoButton(ctx, 0.2, 11.4, 0.5, C.trim, ink); }
        },
        shoe(ctx, cfg, ink) { _upLoafer(ctx, cfg, ink); }
      },

      // ==========================================================================
      // FEMALE 2: MODERN CLUB QIPAO
      // ==========================================================================
      F2: {
        torsoAfter(ctx, cfg, r, skin, ink) {
          const C = _xoCols(cfg);
          // diagonal qipao opening with piping + frog buttons
          ctx.strokeStyle = C.trim; ctx.lineWidth = 0.9;
          ctx.beginPath(); ctx.moveTo(1.4, -58.8); ctx.quadraticCurveTo(5.6, -57.6, 9.2, -52.4); ctx.stroke();
          _xoFrog(ctx, 4.0, -58.0, C.trim, ink, 0.75, 0.4);
          _xoFrog(ctx, 7.4, -55.2, C.trim, ink, 0.75, 0.9);
          // silk sheen streaks
          _upSheen(ctx, 6.0, -50.2, 3.4, -38.0, 0.24);
          _upSheen(ctx, -5.6, -56.0, -6.2, -42.0, 0.12);
          // embroidered peony branch on the dress
          ctx.strokeStyle = shadeHexColor(C.trim, -0.2); ctx.lineWidth = 0.55;
          ctx.beginPath(); ctx.moveTo(-6.4, -36.5); ctx.quadraticCurveTo(-4.4, -40.6, -1.2, -43.0); ctx.moveTo(-4.4, -39.6); ctx.quadraticCurveTo(-2.6, -38.8, -1.4, -37.2); ctx.stroke();
          _upFlower(ctx, -1.0, -43.4, 1.2, C.glow, C.trim);
          _upFlower(ctx, -1.2, -36.8, 0.85, C.glow, C.trim);
          _upFlower(ctx, -5.6, -24.0, 1.1, C.glow, C.trim);
          _upFlower(ctx, -3.4, -19.6, 0.8, C.glow, C.trim);
        },
        fore(ctx, cfg, far, ink) {
          if (far) return;
          const C = _xoCols(cfg);
          ctx.strokeStyle = C.trim; ctx.lineWidth = 0.8;
          ctx.beginPath(); ctx.ellipse(0.1, 11.6, 3.0, 0.8, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = '#6ee7b7'; ctx.lineWidth = 1.0;
          ctx.beginPath(); ctx.ellipse(0.1, 12.8, 2.9, 0.8, 0, 0, Math.PI * 2); ctx.stroke();
        },
        shoe(ctx, cfg, ink) { _upHeel(ctx, cfg, ink); }
      },

      // ==========================================================================
      // FEMALE 3: ASTRAL VALKYRIE
      // ==========================================================================
      F3: {
        torsoAfter(ctx, cfg, r, skin, ink) {
          const C = _xoCols(cfg);
          const cuirass = () => {
            ctx.beginPath();
            ctx.moveTo(-6.5, -56); ctx.quadraticCurveTo(1.5, -54.2, 9.5, -56);
            ctx.bezierCurveTo(13.2, -51, 12.5, -46, 7.8, -44);
            ctx.quadraticCurveTo(5.2, -39, 2.5, -35); ctx.quadraticCurveTo(-2.0, -39, -5.8, -44);
            ctx.closePath();
          };
          // polished metal: specular band + engraved wing lines inside the cuirass
          ctx.save(); cuirass(); ctx.clip();
          const g = ctx.createLinearGradient(-6, -56, 12, -40);
          g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.45, 'rgba(255,255,255,0.35)'); g.addColorStop(0.55, 'rgba(255,255,255,0)');
          ctx.fillStyle = g; ctx.fillRect(-8, -58, 22, 24);
          ctx.strokeStyle = shadeHexColor(C.trim, -0.15); ctx.lineWidth = 0.55;
          ctx.beginPath();
          for (let k = 0; k < 3; k++) {
            ctx.moveTo(2.6, -50.4 + k * 0.6); ctx.quadraticCurveTo(-1.0, -50.8 + k * 1.8, -4.6, -48.6 + k * 2.4);
            ctx.moveTo(5.8, -50.4 + k * 0.6); ctx.quadraticCurveTo(9.2, -50.8 + k * 1.8, 11.6, -48.6 + k * 2.2);
          }
          ctx.stroke();
          ctx.restore();
          // faceted core gem
          ctx.fillStyle = 'rgba(255,255,255,0.55)';
          ctx.beginPath(); ctx.moveTo(4.2, -54.3); ctx.lineTo(5.6, -51.5); ctx.lineTo(4.2, -51.5); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = C.trim; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(4.2, -51.5, 3.2, 0, Math.PI * 2); ctx.stroke();
          // gorget
          ctx.fillStyle = _xoMetal(ctx, C.under, -5, 6);
          ctx.beginPath(); ctx.moveTo(-4.8, -61.8); ctx.quadraticCurveTo(0.6, -59.6, 5.8, -61.8); ctx.lineTo(6.0, -59.6); ctx.quadraticCurveTo(0.6, -57.2, -4.6, -59.6); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = C.trim; ctx.lineWidth = 0.7; ctx.stroke();
        },
        upper(ctx, cfg, far, ink) {
          const C = _xoCols(cfg);
          const metal = far ? shadeHexColor(C.under, -0.18) : C.under;
          // winged pauldron: plate + three feather blades sweeping back
          for (let k = 2; k >= 0; k--) {
            ctx.save(); ctx.rotate(0.15 + k * 0.28);
            ctx.fillStyle = _xoMetal(ctx, shadeHexColor(metal, -0.06 * k), -2, 2);
            ctx.beginPath(); ctx.moveTo(-0.6, -1.2); ctx.quadraticCurveTo(-4.6, 1.8, -2.2, 9.4 - k); ctx.quadraticCurveTo(0.6, 3.2, -0.6, -1.2); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = C.trim; ctx.lineWidth = 0.6; ctx.stroke();
            ctx.restore();
          }
          ctx.fillStyle = _xoMetal(ctx, metal, -5, 5);
          ctx.beginPath(); ctx.ellipse(0.2, 1.2, 4.6, 3.6, -0.1, Math.PI, Math.PI * 2.05); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 0.85; ctx.stroke();
          ctx.strokeStyle = C.trim; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.ellipse(0.2, 1.2, 4.2, 3.2, -0.1, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
          ctx.fillStyle = C.glow; ctx.beginPath(); ctx.arc(0.4, -0.6, 0.8, 0, Math.PI * 2); ctx.fill();
        },
        fore(ctx, cfg, far, ink) { const C = _xoCols(cfg); _xoBracer(ctx, C.under, C.trim, ink, far, 5.0, 13.6); },
        calf(ctx, cfg, ink, W, sh) { const C = _xoCols(cfg); _xoGreave(ctx, { base: C.under, trim: C.trim }, ink, W, sh, true); }
      },

      // ==========================================================================
      // FEMALE 4: KUNOICHI BATTLE SUIT
      // ==========================================================================
      F4: {
        torsoAfter(ctx, cfg, r, skin, ink) {
          const C = _xoCols(cfg);
          // fishnet mesh inside the chest window
          ctx.save();
          ctx.beginPath(); ctx.moveTo(1.5, -58.5); ctx.quadraticCurveTo(5.2, -56.0, 7.8, -53.0); ctx.quadraticCurveTo(6.2, -49.2, 4.0, -46.5); ctx.quadraticCurveTo(1.0, -49.2, -1.2, -53.0); ctx.closePath();
          ctx.clip();
          ctx.strokeStyle = 'rgba(20, 12, 30, 0.55)'; ctx.lineWidth = 0.35;
          ctx.beginPath(); for (let k = -14; k < 14; k += 1.3) { ctx.moveTo(k - 4, -60); ctx.lineTo(k + 10, -45); ctx.moveTo(k + 10, -60); ctx.lineTo(k - 4, -45); } ctx.stroke();
          ctx.restore();
          // leotard sheen + knotted sash tails on the belt + kunai on the hip
          _upSheen(ctx, -5.8, -56, -6.2, -41, 0.14);
          _xoSashKnot(ctx, -6.4, -37.0, C.trim, ink, 8, (r.coatFlare || 0) * 2.5);
          ctx.fillStyle = '#9ca3af';
          ctx.beginPath(); ctx.moveTo(6.8, -34.6); ctx.lineTo(7.8, -34.6); ctx.lineTo(7.4, -28.4); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 0.5; ctx.stroke();
          ctx.fillStyle = '#1b1824'; ctx.fillRect(6.7, -37.0, 1.2, 2.4);
          ctx.strokeStyle = C.trim; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.arc(7.3, -37.8, 0.8, 0, Math.PI * 2); ctx.stroke();
        },
        fore(ctx, cfg, far, ink) {
          const C = _xoCols(cfg);
          _xoWraps(ctx, '#1b1824', ink, far, 6.4, 13.6, 3.2, 2.8);
          if (!far) {
            ctx.fillStyle = '#2b2838';
            ctx.beginPath(); ctx.moveTo(-0.6, 7.6); ctx.lineTo(2.4, 8.0); ctx.lineTo(2.2, 13.0); ctx.lineTo(-0.8, 12.8); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = C.trim; ctx.lineWidth = 0.5; ctx.stroke();
          }
        },
        hand(ctx, cfg) {
          ctx.fillStyle = '#1b1824';
          ctx.beginPath(); ctx.moveTo(-2.5, -0.3); ctx.quadraticCurveTo(0, 0.4, 2.5, -0.3); ctx.quadraticCurveTo(2.8, 1.6, 2.2, 2.8); ctx.quadraticCurveTo(0, 3.4, -2.2, 2.8); ctx.closePath(); ctx.fill();
        },
        calf(ctx, cfg, ink, W, sh) {
          const C = _xoCols(cfg);
          ctx.fillStyle = _xoMetal(ctx, shadeHexColor('#6b6880', sh), -W[2], W[2]);
          ctx.beginPath(); ctx.moveTo(-W[2] + 0.2, 3.0); ctx.quadraticCurveTo(0, 4.0, W[2] - 0.2, 3.0); ctx.lineTo(W[3] - 0.1, 13.4); ctx.quadraticCurveTo(0, 14.3, -W[3] + 0.1, 13.4); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = C.trim; ctx.lineWidth = 0.55; ctx.stroke();
        },
        shoe(ctx, cfg, ink) { ctx.strokeStyle = ink; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(6.4, 1.0); ctx.quadraticCurveTo(7.0, 2.4, 6.8, 3.6); ctx.stroke(); }
      },

      // ==========================================================================
      // FEMALE 5: SHRINE MAIDEN HAORI
      // ==========================================================================
      F5: {
        torsoAfter(ctx, cfg, r, skin, ink) {
          const C = _xoCols(cfg);
          // layered collar: thin red under-collar line inside the white kosode collar
          ctx.strokeStyle = '#b91c1c'; ctx.lineWidth = 0.7;
          ctx.beginPath(); ctx.moveTo(-2.4, -60.4); ctx.quadraticCurveTo(1.9, -52.8, 5.2, -45.6); ctx.stroke();
          // haori panel shading + soft folds
          ctx.fillStyle = C.dark; ctx.globalAlpha = 0.3;
          ctx.beginPath(); ctx.moveTo(-7.8, -60.5); ctx.lineTo(-5.4, -60.5); ctx.bezierCurveTo(-5.8, -53, -6.0, -47, -6.4, -42.2); ctx.quadraticCurveTo(-7.6, -41.8, -8.5, -42.0); ctx.closePath(); ctx.fill();
          ctx.globalAlpha = 1;
          ctx.strokeStyle = ink; ctx.globalAlpha = 0.3; ctx.lineWidth = 0.6;
          ctx.beginPath(); ctx.moveTo(-4.6, -57); ctx.quadraticCurveTo(-5.4, -50, -4.8, -43); ctx.moveTo(3.0, -48); ctx.quadraticCurveTo(4.6, -43, 4.2, -38.6); ctx.stroke();
          ctx.globalAlpha = 1;
          // red hakama himo bow at the front of the waist
          ctx.fillStyle = '#b91c1c'; ctx.strokeStyle = ink; ctx.lineWidth = 0.6;
          ctx.beginPath(); ctx.ellipse(-0.6, -34.8, 2.0, 1.1, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.ellipse(3.0, -34.8, 2.0, 1.1, -0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(0.6, -34.2); ctx.lineTo(-0.4, -29.6); ctx.lineTo(0.6, -29.8); ctx.lineTo(1.3, -34.0); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(1.6, -34.0); ctx.lineTo(2.8, -30.2); ctx.lineTo(3.6, -30.6); ctx.lineTo(2.2, -34.2); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#991b1b'; ctx.beginPath(); ctx.arc(1.2, -34.8, 0.9, 0, Math.PI * 2); ctx.fill();
          // hakama pleat highlights
          ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 0.7;
          ctx.beginPath(); ctx.moveTo(-6.6, -29); ctx.lineTo(-7.8, -14); ctx.moveTo(7.0, -29); ctx.lineTo(8.6, -14); ctx.stroke();
        },
        upper(ctx, cfg, far, ink) {
          // red tie cord where the detached miko sleeve is laced to the shoulder
          ctx.strokeStyle = far ? '#7f1d1d' : '#b91c1c'; ctx.lineWidth = 0.9;
          ctx.beginPath(); ctx.moveTo(-3.4, 1.4); ctx.quadraticCurveTo(0, 2.8, 3.2, 1.2); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(-1.6, 2.0); ctx.lineTo(-2.2, 4.2); ctx.moveTo(-0.8, 2.2); ctx.lineTo(-0.4, 4.4); ctx.stroke();
        },
        fore(ctx, cfg, far, ink) {
          const C = _xoCols(cfg);
          _upHangingSleeve(ctx, C.base, '#f4efe4', '#b91c1c', ink, far, 8.0);
        },
        shoe(ctx, cfg, ink) { _upTabiZori(ctx, cfg, ink, '#b91c1c'); }
      },

      // ==========================================================================
      // FEMALE 6: CLASSIC MAID
      // ==========================================================================
      F6: {
        torsoAfter(ctx, cfg, r, skin, ink) {
          const C = _xoCols(cfg);
          // frills along the apron straps + bodice buttons + apron sheen
          _upScallops(ctx, C.under, ink, -3.6, -58.6, -4.8, -45.0, 6, 0.75);
          _upScallops(ctx, C.under, ink, 6.6, -58.4, 7.4, -46.0, 5, 0.7);
          [-50.6, -47.0, -43.4].forEach(y => _xoButton(ctx, 1.4, y, 0.55, '#f8fafc', ink));
          _upSheen(ctx, -2.0, -44.0, -2.4, -36.0, 0.18);
          // little lace headdress? (kept to the body) — lace edge at the bodice hem
          _upScallops(ctx, C.under, ink, -7.6, -35.0, 8.0, -35.4, 9, 0.55);
        },
        shoe(ctx, cfg, ink) { _upMaryJane(ctx, cfg, ink); }
      },

      // ==========================================================================
      // FEMALE 7: GOTHIC ROSE CORSET
      // ==========================================================================
      F7: {
        torsoAfter(ctx, cfg, r, skin, ink) {
          const C = _xoCols(cfg);
          // lace scallops along the sweetheart neckline
          ctx.fillStyle = C.under; ctx.strokeStyle = ink; ctx.lineWidth = 0.35;
          const pts = [[-6.4, -54.0], [-4.6, -55.6], [-2.6, -56.0], [-0.8, -55.0], [1.5, -53.8], [3.4, -55.4], [5.4, -56.2], [7.2, -55.4], [8.6, -54.0]];
          pts.forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 0.9, Math.PI, Math.PI * 2); ctx.fill(); ctx.stroke(); });
          // corset boning + satin sheen
          ctx.strokeStyle = shadeHexColor(C.base, -0.45); ctx.lineWidth = 0.5;
          ctx.beginPath(); ctx.moveTo(-5.0, -51.5); ctx.quadraticCurveTo(-5.6, -44, -4.8, -36.4); ctx.moveTo(8.0, -51.5); ctx.quadraticCurveTo(7.8, -44, 7.4, -36.6); ctx.stroke();
          _upSheen(ctx, 6.6, -51, 5.6, -39, 0.2);
          _upSheen(ctx, -3.6, -51, -3.2, -39, 0.12);
          // rose brooch at the choker
          ctx.fillStyle = C.glow;
          ctx.beginPath(); ctx.arc(1.0, -59.2, 1.3, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = shadeHexColor(C.glow, -0.45); ctx.lineWidth = 0.4;
          ctx.beginPath(); ctx.arc(1.0, -59.2, 0.8, 0.4, Math.PI * 1.8); ctx.arc(1.1, -59.1, 0.35, 0, Math.PI * 1.6); ctx.stroke();
          ctx.strokeStyle = C.trim; ctx.lineWidth = 0.4;
          ctx.beginPath(); ctx.moveTo(1.0, -57.9); ctx.lineTo(0.8, -56.6); ctx.stroke();
          ctx.fillStyle = C.trim; ctx.beginPath(); ctx.arc(0.8, -56.4, 0.4, 0, Math.PI * 2); ctx.fill();
        },
        fore(ctx, cfg, far, ink) {
          const C = _xoCols(cfg);
          // long satin glove ends in a lace frill near the elbow + rose at the wrist
          ctx.fillStyle = far ? shadeHexColor(C.under, -0.14) : C.under;
          for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.arc(k * 1.4, 1.6, 0.9, 0, Math.PI); ctx.fill(); }
          ctx.strokeStyle = ink; ctx.lineWidth = 0.35;
          for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.arc(k * 1.4, 1.6, 0.9, 0, Math.PI); ctx.stroke(); }
          _upSheen(ctx, 1.4, 4, 1.0, 12, 0.18);
          if (!far) { ctx.fillStyle = C.glow; ctx.beginPath(); ctx.arc(-1.4, 12.2, 1.0, 0, Math.PI * 2); ctx.fill(); }
        },
        calf(ctx, cfg, ink, W, sh) {
          const C = _xoCols(cfg);
          _xoTallBoot(ctx, C, ink, W, sh, 3.4);
          ctx.strokeStyle = C.under; ctx.lineWidth = 0.45;
          ctx.beginPath(); for (let y = 6.5; y < 16.5; y += 2.0) { ctx.moveTo(-1.4, y); ctx.lineTo(1.6, y + 1.2); ctx.moveTo(1.6, y); ctx.lineTo(-1.4, y + 1.2); } ctx.stroke();
        },
        shoe(ctx, cfg, ink) { _upPlatform(ctx, cfg, ink); }
      }
    };

    // ---------- male additions ----------
    function _upKamon(ctx, x, y, rad, col, ink) {
      // mitsu-tomoe family crest: ring + three comma swirls
      ctx.strokeStyle = col; ctx.lineWidth = 0.55;
      ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = col;
      for (let k = 0; k < 3; k++) {
        const a = k / 3 * Math.PI * 2 - Math.PI / 2;
        const cx = x + Math.cos(a) * rad * 0.42, cy = y + Math.sin(a) * rad * 0.42;
        ctx.beginPath(); ctx.arc(cx, cy, rad * 0.3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(a + 1.6) * rad * 0.3, cy + Math.sin(a + 1.6) * rad * 0.3);
        ctx.quadraticCurveTo(x + Math.cos(a + 1.3) * rad * 0.75, y + Math.sin(a + 1.3) * rad * 0.75, x + Math.cos(a + 2.1) * rad * 0.62, y + Math.sin(a + 2.1) * rad * 0.62);
        ctx.lineWidth = rad * 0.22; ctx.strokeStyle = col; ctx.stroke();
      }
    }
    function _upClipPath(ctx, pts) {
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) { const q = pts[i]; if (q.length === 6) ctx.bezierCurveTo(q[0], q[1], q[2], q[3], q[4], q[5]); else ctx.lineTo(q[0], q[1]); }
      ctx.closePath();
    }
    function _upOxford(ctx, cfg, ink) {
      ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.moveTo(4.4, 0.0); ctx.quadraticCurveTo(5.4, 1.8, 4.8, 3.6); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 0.5;
      ctx.beginPath(); for (let k = 0; k < 3; k++) { ctx.moveTo(0.8 + k * 0.9, -1.0 + k * 0.55); ctx.lineTo(1.9 + k * 0.9, -0.5 + k * 0.55); } ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.ellipse(6.6, 1.8, 1.5, 0.5, 0.3, 0, Math.PI * 2); ctx.fill();
    }

    Object.assign(OUTFIT_V2, {
      // MALE 0: URBAN TECHWEAR — quilted puffer channels, zipper teeth, nylon sheen
      M0: {
        torsoAfter(ctx, cfg, r, skin, ink) {
          ctx.save();
          _upClipPath(ctx, [[-11.4, -62], [-3.4, -62], [-3.0, -37], [-9.6, -36.6], [-12.6, -47, -12.6, -55, -11.4, -62]]);
          ctx.clip();
          ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 0.5;
          ctx.beginPath(); for (let y = -58; y < -37; y += 3.4) { ctx.moveTo(-13, y); ctx.quadraticCurveTo(-7.5, y + 1.2, -2.5, y); } ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 0.8;
          ctx.beginPath(); for (let y = -59.4; y < -37; y += 3.4) { ctx.moveTo(-11.6, y); ctx.quadraticCurveTo(-7.5, y + 1.0, -3.6, y); } ctx.stroke();
          ctx.restore();
          ctx.strokeStyle = '#d6d3d1'; ctx.lineWidth = 0.8; ctx.setLineDash([0.45, 0.45]);
          ctx.beginPath(); ctx.moveTo(-3.6, -60.6); ctx.lineTo(-3.2, -38.0); ctx.stroke(); ctx.setLineDash([]);
          ctx.fillStyle = '#d6d3d1'; ctx.beginPath(); ctx.roundRect(-4.0, -46.6, 1.2, 2.2, 0.3); ctx.fill();
          _upSheen(ctx, 9.6, -58, 8.8, -44, 0.16);
        }
      },
      // MALE 1: SHIRTLESS BRAWLER — whole torso stays bare: sweat sheen & rim light on the muscles,
      // a couple of old scars, flowing sash tails and wrapped ankles
      M1: {
        torsoAfter(ctx, cfg, r, skin, ink) {
          const C = _xoCols(cfg);
          ctx.fillStyle = 'rgba(255,255,255,0.28)';
          [[1.6, -55.4, 1.4, 0.5, -0.2], [8.6, -55.0, 1.0, 0.45, 0.2], [1.2, -44.4, 0.7, 0.3, 0], [5.6, -44.4, 0.6, 0.3, 0], [1.4, -40.2, 0.6, 0.3, 0], [5.4, -40.2, 0.55, 0.28, 0]]
            .forEach(([x, y, a, b, t]) => { ctx.beginPath(); ctx.ellipse(x, y, a, b, t, 0, Math.PI * 2); ctx.fill(); });
          ctx.strokeStyle = 'rgba(255, 240, 225, 0.35)'; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(10.4, -59.4); ctx.bezierCurveTo(11.6, -52, 10.4, -44, 8.8, -37.6); ctx.stroke();
          ctx.strokeStyle = shadeHexColor(skin.base, -0.3); ctx.lineWidth = 0.5;
          ctx.beginPath(); ctx.moveTo(-6.4, -47.6); ctx.lineTo(-3.8, -44.6); ctx.moveTo(-5.4, -48.0); ctx.lineTo(-5.9, -46.6); ctx.moveTo(-4.4, -46.8); ctx.lineTo(-4.9, -45.4); ctx.stroke();
          ctx.strokeStyle = shadeHexColor(skin.base, -0.22); ctx.lineWidth = 0.45;
          ctx.beginPath(); ctx.moveTo(7.4, -53.0); ctx.lineTo(9.8, -55.4); ctx.stroke();
          _xoSashKnot(ctx, 7.6, -34.6, C.sec, ink, 10, (r.coatFlare || 0) * 3);
        },
        calf(ctx, cfg, ink, W, sh) { _xoAnkleBand(ctx, cfg.legwearColor || '#f8fafc', ink, W, sh, 12.6); }
      },
      // MALE 2: ACADEMY UNBUTTONED — piped lapels, blazer sheen, loafers
      M2: {
        torsoAfter(ctx, cfg, r, skin, ink) {
          const C = _xoCols(cfg);
          ctx.strokeStyle = C.trim; ctx.lineWidth = 0.45; ctx.globalAlpha = 0.85;
          ctx.beginPath(); ctx.moveTo(-6.2, -61.4); ctx.lineTo(-4.4, -56.2); ctx.lineTo(-2.6, -50.0); ctx.stroke(); ctx.globalAlpha = 1;
          _upSheen(ctx, -9.8, -58, -9.0, -42, 0.16);
          _upSheen(ctx, 9.4, -58, 8.6, -44, 0.12);
          _upStitch(ctx, C.trim, [[-9.6, -37.2], [-6.4, -36.6, -3.4, -37.0]]);
        },
        shoe(ctx, cfg, ink) { _upLoafer(ctx, cfg, ink); }
      },
      // MALE 5: SOVEREIGN SILK HAORI — family crest and a faint woven pattern on the haori, tabi & zori
      M5: {
        torsoAfter(ctx, cfg, r, skin, ink) {
          const C = _xoCols(cfg);
          ctx.save();
          _upClipPath(ctx, [[-11.5, -62.0], [-3.8, -61.8], [-1.2, -53.0, 1.5, -45.0, 4.8, -36.5], [-9.2, -35.5], [-11.5, -44.5, -13.5, -53.5, -11.5, -62.0]]);
          ctx.clip();
          ctx.strokeStyle = shadeHexColor(C.base, 0.22); ctx.globalAlpha = 0.35; ctx.lineWidth = 0.4;
          ctx.beginPath();
          for (let y = -62; y < -35; y += 3.0) for (let x = -14 + ((y + 62) / 3 % 2) * 1.5; x < 6; x += 3.0) { ctx.moveTo(x, y); ctx.lineTo(x + 1.5, y + 1.5); ctx.lineTo(x + 3, y); ctx.moveTo(x + 1.5, y + 1.5); ctx.lineTo(x + 1.5, y + 3.0); }
          ctx.stroke(); ctx.globalAlpha = 1;
          ctx.restore();
          ctx.fillStyle = shadeHexColor(C.base, -0.25); ctx.beginPath(); ctx.arc(-8.0, -55.4, 2.3, 0, Math.PI * 2); ctx.fill();
          _upKamon(ctx, -8.0, -55.4, 1.9, C.trim, ink);
          _upSheen(ctx, -10.2, -58, -9.6, -42, 0.16);
        },
        shoe(ctx, cfg, ink) { _upTabiZori(ctx, cfg, ink, cfg.glowColor); }
      },
      // MALE 6: EXECUTIVE — belt sheen, crisp shirt highlights, polished oxfords
      M6: {
        torsoAfter(ctx, cfg, r, skin, ink) {
          _upSheen(ctx, 8.6, -58, 8.0, -40, 0.25);
          ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(-9.0, -37.3, 7.0, 0.6);
          ctx.strokeStyle = 'rgba(30,30,50,0.25)'; ctx.lineWidth = 0.5;
          ctx.beginPath(); ctx.moveTo(-0.2, -55); ctx.lineTo(-0.2, -38.4); ctx.stroke();
          [-52.6, -48.0, -43.4].forEach(y => { ctx.fillStyle = '#e2e8f0'; ctx.beginPath(); ctx.arc(0.6, y, 0.4, 0, Math.PI * 2); ctx.fill(); });
        },
        shoe(ctx, cfg, ink) { _upOxford(ctx, cfg, ink); }
      },
      // MALE 7: ASURA MONK GARB — chest stays bare; patchwork "rice-field" kasaya, glossy beads, straw sandals
      M7: {
        torsoAfter(ctx, cfg, r, skin, ink) {
          const C = _xoCols(cfg);
          ctx.save();
          _upClipPath(ctx, [[-11.5, -62.0], [-2.5, -62.0], [1.8, -53.5, 6.2, -44.5, 9.2, -35.5], [-9.2, -35.5], [-11.5, -44.5, -13.5, -53.5, -11.5, -62.0]]);
          ctx.clip();
          ctx.strokeStyle = shadeHexColor(C.base, -0.4); ctx.lineWidth = 0.6;
          ctx.beginPath();
          for (let x = -10; x < 9; x += 4.2) { ctx.moveTo(x, -63); ctx.lineTo(x + 1.2, -35); }
          for (let y = -56; y < -36; y += 5.6) { ctx.moveTo(-14, y); ctx.lineTo(10, y + 1.0); }
          ctx.stroke();
          ctx.strokeStyle = shadeHexColor(C.base, 0.25); ctx.globalAlpha = 0.5; ctx.lineWidth = 0.35;
          ctx.beginPath();
          for (let x = -9.6; x < 9; x += 4.2) { ctx.moveTo(x, -63); ctx.lineTo(x + 1.2, -35); }
          ctx.stroke(); ctx.globalAlpha = 1;
          ctx.restore();
          ctx.fillStyle = 'rgba(255,255,255,0.55)';
          [[-5.2, -60.2], [-2.2, -57.8], [1.2, -55.0], [4.6, -52.2], [7.5, -49.2], [9.2, -45.8]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x - 0.6, y - 0.6, 0.55, 0, Math.PI * 2); ctx.fill(); });
          ctx.strokeStyle = 'rgba(255, 240, 225, 0.3)'; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(10.4, -59); ctx.bezierCurveTo(11.4, -52, 10.2, -44, 9.4, -40); ctx.stroke();
        },
        shoe(ctx, cfg, ink) { _upWaraji(ctx, cfg, ink); }
      }
    });

    // ---------- visible-area additions for the male upgrades (sleeves, legs, right side of the chest) ----------
    function _upQuilt(ctx, y0, y1, w, step = 2.6) {
      ctx.strokeStyle = 'rgba(0,0,0,0.32)'; ctx.lineWidth = 0.45;
      ctx.beginPath(); for (let y = y0; y < y1; y += step) { ctx.moveTo(-w, y); ctx.quadraticCurveTo(0, y + 0.9, w, y); } ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 0.7;
      ctx.beginPath(); for (let y = y0 + 1.1; y < y1; y += step) { ctx.moveTo(-w + 0.6, y); ctx.quadraticCurveTo(0, y + 0.8, w - 0.6, y); } ctx.stroke();
    }
    Object.assign(OUTFIT_V2.M0, {
      upper(ctx, cfg, far, ink) { _upQuilt(ctx, 3.0, 13.6, 4.4); },
      fore(ctx, cfg, far, ink) { _upQuilt(ctx, 1.4, 10.0, 3.4, 2.4); },
      thigh(ctx, cfg, ink, W, tc, sh, back) {
        if (back) return;
        ctx.fillStyle = '#14121d';
        ctx.beginPath(); ctx.moveTo(-W[0] - 0.4, 9.2); ctx.quadraticCurveTo(0, 10.6, W[0] + 0.4, 9.0); ctx.lineTo(W[0] + 0.3, 10.8); ctx.quadraticCurveTo(0, 12.4, -W[0] - 0.3, 11.0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = shadeHexColor(cfg.secondaryColor || '#1e3a8a', -0.35);
        ctx.beginPath(); ctx.roundRect(-W[0] + 0.6, 10.4, 4.0, 4.4, 0.8); ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = 0.6; ctx.stroke();
        ctx.strokeStyle = cfg.glowColor; ctx.lineWidth = 0.6;
        ctx.beginPath(); ctx.moveTo(-W[0] + 0.9, 11.6); ctx.lineTo(-W[0] + 4.3, 11.6); ctx.stroke();
        ctx.fillStyle = '#9ca3af'; ctx.fillRect(1.2, 9.5, 1.6, 1.4);
      }
    });
    Object.assign(OUTFIT_V2.M1, {
      upper(ctx, cfg, far, ink) {
        if (far) return;
        const col = cfg.glowColor;
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.moveTo(-4.6, 4.6); ctx.quadraticCurveTo(0, 5.8, 4.5, 4.6); ctx.lineTo(4.4, 6.6); ctx.quadraticCurveTo(0, 7.8, -4.5, 6.6); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = 0.7; ctx.stroke();
        ctx.fillStyle = shadeHexColor(col, -0.2);
        ctx.beginPath(); ctx.moveTo(4.2, 5.4); ctx.quadraticCurveTo(6.4, 7.4, 6.0, 10.6); ctx.lineTo(5.0, 10.2); ctx.quadraticCurveTo(5.4, 7.6, 3.8, 6.4); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    });
    Object.assign(OUTFIT_V2.M2, {
      upper(ctx, cfg, far, ink) {
        if (far) return;
        _upCrest(ctx, -1.2, 5.6, 1.2, cfg.trimColor, cfg.glowColor, ink);
        _upStitch(ctx, cfg.trimColor, [[-3.6, 2.6], [0, 4.4, 3.6, 2.4]]);
      },
      thigh(ctx, cfg, ink, W, tc, sh, back) {
        if (back) return;
        ctx.strokeStyle = shadeHexColor(tc, -0.3); ctx.lineWidth = 0.55;
        ctx.beginPath(); ctx.moveTo(-W[0] + 1.2, 1.2); ctx.quadraticCurveTo(-1.0, 4.4, 1.6, 2.4); ctx.stroke();
      }
    });
    Object.assign(OUTFIT_V2.M5, {
      upper(ctx, cfg, far, ink) {
        const C = _xoCols(cfg);
        ctx.save();
        ctx.beginPath(); ctx.moveTo(-4.6, 0); ctx.lineTo(4.6, -1); ctx.lineTo(7.6, 14.2); ctx.lineTo(-3.8, 14.2); ctx.closePath(); ctx.clip();
        ctx.strokeStyle = shadeHexColor(C.base, 0.22); ctx.globalAlpha = 0.35; ctx.lineWidth = 0.4;
        ctx.beginPath();
        for (let y = 0; y < 15; y += 3.0) for (let x = -6 + ((y / 3) % 2) * 1.5; x < 9; x += 3.0) { ctx.moveTo(x, y); ctx.lineTo(x + 1.5, y + 1.5); ctx.lineTo(x + 3, y); ctx.moveTo(x + 1.5, y + 1.5); ctx.lineTo(x + 1.5, y + 3.0); }
        ctx.stroke(); ctx.globalAlpha = 1;
        ctx.restore();
        if (!far) {
          ctx.fillStyle = shadeHexColor(C.base, -0.25); ctx.beginPath(); ctx.arc(1.6, 6.0, 2.2, 0, Math.PI * 2); ctx.fill();
          _upKamon(ctx, 1.6, 6.0, 1.8, C.trim, ink);
        }
      }
    });
    Object.assign(OUTFIT_V2.M6, {
      torsoAfter(ctx, cfg, r, skin, ink) {
        _upSheen(ctx, 8.6, -58, 8.0, -40, 0.25);
        ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(-9.0, -37.3, 7.0, 0.6);
        [-52.6, -48.0, -43.4].forEach(y => { ctx.fillStyle = '#e2e8f0'; ctx.beginPath(); ctx.arc(0.6, y, 0.4, 0, Math.PI * 2); ctx.fill(); });
        // suspenders (braces) with gold clips onto the trousers
        const strap = shadeHexColor(cfg.secondaryColor || '#1e293b', -0.15);
        [[9.2, -61.4, 6.8, -50, 6.0, -37.6], [-8.6, -61.6, -6.4, -50, -5.8, -37.6]].forEach(([x0, y0, cx, cy, x1, y1]) => {
          ctx.strokeStyle = ink; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1); ctx.stroke();
          ctx.strokeStyle = strap; ctx.lineWidth = 1.5; ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 0.4; ctx.stroke();
          ctx.fillStyle = cfg.trimColor; ctx.fillRect(x1 - 0.9, y1 - 1.6, 1.8, 1.4);
          ctx.strokeStyle = ink; ctx.lineWidth = 0.4; ctx.strokeRect(x1 - 0.9, y1 - 1.6, 1.8, 1.4);
        });
      }
    });
    Object.assign(OUTFIT_V2.M7, {
      upper(ctx, cfg, far, ink) {
        if (far) return; // the kasaya drapes over the near shoulder: patchwork seams on it
        const C = _xoCols(cfg);
        ctx.strokeStyle = shadeHexColor(C.base, -0.4); ctx.lineWidth = 0.55;
        ctx.beginPath(); ctx.moveTo(-4.2, 4.6); ctx.quadraticCurveTo(0, 5.8, 4.2, 4.6); ctx.moveTo(-3.8, 9.4); ctx.quadraticCurveTo(0, 10.6, 3.8, 9.4); ctx.moveTo(-0.6, 0.4); ctx.lineTo(-0.2, 4.9); ctx.moveTo(1.2, 5.2); ctx.lineTo(1.4, 9.8); ctx.stroke();
        ctx.strokeStyle = C.trim; ctx.globalAlpha = 0.6; ctx.lineWidth = 0.35;
        ctx.beginPath(); ctx.moveTo(-4.0, 5.2); ctx.quadraticCurveTo(0, 6.4, 4.0, 5.2); ctx.stroke(); ctx.globalAlpha = 1;
      }
    });
