    // ============================================================================
    // 12O. EXTRA OUTFITS (male & female ids 8..11)
    //   Each outfit = torso (+ skirt / coat / tassets), sleeves & forearms, legs & boots, all in the same
    //   puppet coordinates as js/12b..12d. Hooks in those files call extraOutfit(cfg, isFemale).
    //   MALE   8 Lamellar War General · 9 Jianghu Wanderer · 10 Imperial Officer Greatcoat · 11 Kung-Fu Tang Vest
    //   FEMALE 8 Phoenix Battle Armor · 9 Celestial Ruqun · 10 Officer Greatcoat · 11 Kung-Fu Tang Top
    // ============================================================================
    function extraOutfit(cfg, isFemale) {
      const id = cfg.outfitId || 0;
      const key = (isFemale ? 'F' : 'M') + id;
      if (id < 8) return (ART_UPGRADE.outfitsV2 && typeof OUTFIT_V2 !== 'undefined') ? (OUTFIT_V2[key] || null) : null; // upgrade layers (js/12p)
      return EXTRA_OUTFITS[key] || null;
    }

    function _xoCols(cfg) {
      const base = cfg.outfitColor || '#1e1b2e';
      return {
        base,
        under: cfg.underShirtColor || '#12101b',
        sec: cfg.secondaryColor || shadeHexColor(base, -0.15),
        dark: shadeHexColor(base, -0.25),
        light: shadeHexColor(base, 0.16),
        trim: cfg.trimColor || '#f5c542',
        glow: cfg.glowColor || '#38bdf8',
        leg: cfg.legwearColor || '#2a2438',
        foot: cfg.footwearColor || '#181422'
      };
    }

    // ---------- shared shapes ----------
    function _xoMaleBody(ctx, bottomY = -35.5) {
      ctx.beginPath();
      ctx.moveTo(-11.2, -62.0);
      ctx.bezierCurveTo(-13.2, -54.0, -11.0, -45.0, -8.8, bottomY);
      ctx.lineTo(9.0, bottomY);
      ctx.bezierCurveTo(11.0, -45.0, 12.8, -54.0, 11.0, -61.5);
      ctx.closePath();
    }
    function _xoMaleShadow(ctx, bottomY = -35.5) {
      ctx.beginPath();
      ctx.moveTo(-11.2, -62.0);
      ctx.bezierCurveTo(-13.2, -54.0, -11.0, -45.0, -8.8, bottomY);
      ctx.lineTo(-3.0, bottomY);
      ctx.bezierCurveTo(-4.2, -45.0, -4.8, -54.0, -3.6, -62.4);
      ctx.closePath();
    }
    function _xoFemTop(ctx) {
      ctx.beginPath();
      ctx.moveTo(-7.5, -60);
      ctx.bezierCurveTo(-10.2, -53, -8.5, -45, -6.8, -39);
      ctx.quadraticCurveTo(-7.4, -36.5, -7.8, -34.5);
      ctx.quadraticCurveTo(0.5, -32.4, 8.2, -35.0);
      ctx.bezierCurveTo(7.4, -40, 7.6, -44, 8.4, -46.5);
      ctx.bezierCurveTo(13.4, -47.5, 14.0, -53.8, 9.2, -57.5);
      ctx.quadraticCurveTo(7.5, -59.5, 5.5, -60.5);
      ctx.closePath();
    }
    function _xoFemShadow(ctx) {
      ctx.beginPath();
      ctx.moveTo(-7.5, -60);
      ctx.bezierCurveTo(-10.2, -53, -8.5, -45, -6.8, -39);
      ctx.quadraticCurveTo(-7.4, -36.5, -7.8, -34.5);
      ctx.lineTo(-2.6, -33.6);
      ctx.bezierCurveTo(-3.4, -42, -3.8, -52, -2.6, -60.6);
      ctx.closePath();
    }
    function _xoBust(ctx, col) {
      ctx.fillStyle = shadeHexColor(col, -0.22);
      ctx.beginPath();
      ctx.moveTo(0.5, -47.5);
      ctx.quadraticCurveTo(5.8, -44.8, 9.2, -47.2);
      ctx.quadraticCurveTo(5.8, -43.2, 0.5, -47.5);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.26)';
      ctx.beginPath();
      ctx.ellipse(6.2, -52.2, 2.8, 1.7, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    function _xoFemTopOutline(ctx, ink) {
      ctx.strokeStyle = ink; ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-7.5, -60);
      ctx.bezierCurveTo(-10.2, -53, -8.5, -45, -6.8, -39);
      ctx.quadraticCurveTo(-7.4, -36.5, -7.8, -34.5);
      ctx.moveTo(8.2, -35.0);
      ctx.bezierCurveTo(7.4, -40, 7.6, -44, 8.4, -46.5);
      ctx.bezierCurveTo(13.4, -47.5, 14.0, -53.8, 9.2, -57.5);
      ctx.quadraticCurveTo(7.5, -59.5, 5.5, -60.5);
      ctx.stroke();
    }
    // metallic left-to-right gradient
    function _xoMetal(ctx, col, x0 = -12, x1 = 12) {
      const g = ctx.createLinearGradient(x0, 0, x1, 0);
      g.addColorStop(0, shadeHexColor(col, -0.3));
      g.addColorStop(0.45, col);
      g.addColorStop(0.7, shadeHexColor(col, 0.28));
      g.addColorStop(1, shadeHexColor(col, 0.05));
      return g;
    }
    // A skirt / coat / tasset panel that swings with its leg (pivot at the hip)
    function _xoPanel(ctx, pivX, ang, draw) {
      ctx.save();
      ctx.translate(pivX, -35); ctx.rotate(ang); ctx.translate(-pivX, 35);
      draw();
      ctx.restore();
    }
    function _xoPanelPath(ctx, topY, outerX, dOut, innerTop, innerHem, hemY, hemBulge = 1.2) {
      ctx.beginPath();
      ctx.moveTo(outerX, topY);
      ctx.bezierCurveTo(outerX + dOut * 0.35, topY + (hemY - topY) * 0.3, outerX + dOut * 0.75, topY + (hemY - topY) * 0.65, outerX + dOut, hemY);
      ctx.quadraticCurveTo((outerX + dOut + innerHem) * 0.5, hemY + hemBulge, innerHem, hemY + 0.3);
      ctx.lineTo(innerTop, topY);
      ctx.closePath();
    }
    function _xoHemLine(ctx, outerX, dOut, innerHem, hemY, off, col, w) {
      ctx.strokeStyle = col; ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(outerX + dOut * 0.98, hemY - off);
      ctx.quadraticCurveTo((outerX + dOut + innerHem) * 0.5, hemY + 1.2 - off, innerHem, hemY + 0.3 - off);
      ctx.stroke();
    }
    function _xoButton(ctx, x, y, rad, col, ink) {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = ink; ctx.lineWidth = 0.5; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.beginPath(); ctx.arc(x - rad * 0.3, y - rad * 0.3, rad * 0.32, 0, Math.PI * 2); ctx.fill();
    }
    // Chinese knotted "frog" button (pankou)
    function _xoFrog(ctx, x, y, col, ink, s = 1, ang = 0) {
      ctx.save();
      ctx.translate(x, y); ctx.rotate(ang);
      ctx.strokeStyle = col; ctx.lineWidth = 0.75 * s;
      ctx.beginPath(); ctx.ellipse(-1.55 * s, 0, 1.35 * s, 0.75 * s, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(1.55 * s, 0, 1.35 * s, 0.75 * s, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(0, 0, 0.75 * s, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = ink; ctx.lineWidth = 0.35; ctx.stroke();
      ctx.restore();
    }
    // Lamellar rows (horizontal lames with staggered laces) inside the current clip
    function _xoLames(ctx, x0, x1, y0, y1, h, w, col) {
      ctx.save();
      ctx.strokeStyle = col; ctx.lineWidth = 0.5; ctx.globalAlpha = 0.6;
      ctx.beginPath();
      let row = 0;
      for (let y = y0; y < y1; y += h, row++) {
        ctx.moveTo(x0, y); ctx.quadraticCurveTo((x0 + x1) / 2, y + 0.9, x1, y);
        for (let x = x0 + (row % 2) * w * 0.5; x < x1; x += w) { ctx.moveTo(x, y + 0.4); ctx.lineTo(x, y + h - 0.2); }
      }
      ctx.stroke();
      ctx.globalAlpha = 0.18; ctx.strokeStyle = '#ffffff';
      ctx.beginPath();
      for (let y = y0 + 0.7; y < y1; y += h) { ctx.moveTo(x0, y); ctx.quadraticCurveTo((x0 + x1) / 2, y + 0.9, x1, y); }
      ctx.stroke();
      ctx.restore();
    }
    // Fish-scale mail pattern inside the current clip
    function _xoScales(ctx, x0, x1, y0, y1, w, h, col) {
      ctx.save();
      ctx.strokeStyle = col; ctx.lineWidth = 0.45; ctx.globalAlpha = 0.55;
      ctx.beginPath();
      let row = 0;
      for (let y = y0; y < y1; y += h, row++) {
        for (let x = x0 + (row % 2) * w * 0.5; x < x1; x += w) { ctx.moveTo(x + w / 2, y); ctx.arc(x, y, w / 2, 0, Math.PI); }
      }
      ctx.stroke();
      ctx.restore();
    }
    // sash knot + two hanging tails
    function _xoSashKnot(ctx, x, y, col, ink, len, sway) {
      const dark = shadeHexColor(col, -0.22);
      ctx.fillStyle = dark;
      ctx.strokeStyle = ink; ctx.lineWidth = 0.8;
      [[-0.6, len], [1.4, len * 0.82]].forEach(([dx, L], i) => {
        ctx.beginPath();
        ctx.moveTo(x - 1.0 + dx, y);
        ctx.quadraticCurveTo(x - 1.6 + dx - sway * 0.5, y + L * 0.5, x - 1.2 + dx - sway, y + L);
        ctx.lineTo(x + 1.2 + dx - sway, y + L - 0.6);
        ctx.quadraticCurveTo(x + 0.8 + dx - sway * 0.5, y + L * 0.5, x + 1.0 + dx, y);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      });
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.ellipse(x, y, 2.2, 1.6, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    // ---------- shared limb pieces ----------
    function _xoBracer(ctx, col, trim, ink, far, y0 = 4.6, y1 = 13.4) {
      const c = far ? shadeHexColor(col, -0.14) : col;
      ctx.fillStyle = _xoMetal(ctx, c, -3.8, 3.8);
      ctx.beginPath();
      ctx.moveTo(-3.8, y0); ctx.quadraticCurveTo(0, y0 + 1.0, 3.8, y0);
      ctx.lineTo(3.3, y1); ctx.quadraticCurveTo(0, y1 + 0.9, -3.3, y1);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = ink; ctx.lineWidth = 0.95; ctx.stroke();
      ctx.strokeStyle = trim; ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(-3.6, y0 + 1.1); ctx.quadraticCurveTo(0, y0 + 2.1, 3.6, y0 + 1.1);
      ctx.moveTo(-3.3, y1 - 1.0); ctx.quadraticCurveTo(0, y1 - 0.1, 3.3, y1 - 1.0);
      ctx.stroke();
      if (!far) {
        ctx.fillStyle = trim;
        ctx.beginPath(); ctx.arc(1.4, (y0 + y1) / 2 - 1.5, 0.45, 0, 6.283); ctx.arc(1.3, (y0 + y1) / 2 + 1.5, 0.45, 0, 6.283); ctx.fill();
      }
    }
    function _xoWraps(ctx, col, ink, far, y0, y1, w0 = 3.5, w1 = 3.0) {
      const c = far ? shadeHexColor(col, -0.14) : col;
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(-w0, y0); ctx.quadraticCurveTo(0, y0 + 1.0, w0, y0);
      ctx.lineTo(w1, y1); ctx.quadraticCurveTo(0, y1 + 0.8, -w1, y1);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = shadeHexColor(c, c.toLowerCase() === '#ffffff' ? -0.3 : 0.3); ctx.lineWidth = 0.55;
      ctx.beginPath();
      for (let y = y0 + 1.4; y < y1 - 0.4; y += 1.8) { ctx.moveTo(-w0 + 0.2, y); ctx.lineTo(w1 - 0.2, y + 1.2); }
      ctx.stroke();
      ctx.strokeStyle = ink; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(-w0, y0); ctx.quadraticCurveTo(0, y0 + 1.0, w0, y0); ctx.stroke();
    }
    function _xoEpaulette(ctx, cols, ink, far, s = 1) {
      const c = far ? shadeHexColor(cols.base, -0.14) : cols.base;
      ctx.strokeStyle = far ? shadeHexColor(cols.trim, -0.2) : cols.trim; ctx.lineWidth = 0.7;
      ctx.beginPath();
      for (let k = -4; k <= 4; k++) { const x = k * 1.1 * s; ctx.moveTo(x, 1.4 * s); ctx.lineTo(x * 1.08, (4.6 - Math.abs(k) * 0.25) * s); }
      ctx.stroke();
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.ellipse(0, -0.2, 5.6 * s, 2.5 * s, -0.08, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = cols.trim; ctx.lineWidth = 1.0; ctx.stroke();
      ctx.strokeStyle = ink; ctx.lineWidth = 0.6; ctx.stroke();
      ctx.fillStyle = cols.glow;
      ctx.beginPath(); ctx.arc(1.6 * s, -0.4, 0.8 * s, 0, Math.PI * 2); ctx.fill();
    }
    function _xoGlove(ctx, ink) {
      ctx.fillStyle = '#f4f2ee';
      ctx.beginPath();
      ctx.moveTo(-2.6, -0.8);
      ctx.bezierCurveTo(-3.6, 1.2, -3.5, 3.9, -2.0, 5.3);
      ctx.quadraticCurveTo(0.4, 6.1, 2.5, 4.9);
      ctx.bezierCurveTo(3.9, 3.6, 4.1, 1.2, 2.7, -0.8);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(80, 80, 110, 0.18)';
      ctx.beginPath(); ctx.ellipse(-0.9, 2.8, 1.4, 2.3, 0.1, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(60,60,80,0.5)'; ctx.lineWidth = 0.5;
      ctx.beginPath(); ctx.moveTo(-1.6, 0.2); ctx.lineTo(-1.4, 2.0); ctx.moveTo(0.2, 0.3); ctx.lineTo(0.3, 2.1); ctx.moveTo(1.8, 0.2); ctx.lineTo(1.9, 1.9); ctx.stroke();
    }
    function _xoGreave(ctx, cols, ink, W, sh, kneeCop) {
      const c = shadeHexColor(cols.base, sh);
      if (kneeCop) {
        ctx.fillStyle = _xoMetal(ctx, c, -4, 4);
        ctx.beginPath(); ctx.ellipse(0.6, -0.4, W[1] * 0.75, W[1] * 0.62, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.stroke();
        ctx.strokeStyle = cols.trim; ctx.lineWidth = 0.55;
        ctx.beginPath(); ctx.ellipse(0.6, -0.4, W[1] * 0.5, W[1] * 0.38, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = _xoMetal(ctx, c, -W[2], W[2]);
      ctx.beginPath();
      ctx.moveTo(-W[2] - 0.5, 2.8); ctx.quadraticCurveTo(0, 4.0, W[2] + 0.5, 2.8);
      ctx.bezierCurveTo(W[2] + 0.3, 8.5, W[3] + 0.8, 12.5, W[3] + 0.5, 15.6);
      ctx.quadraticCurveTo(0, 16.8, -W[3] - 0.5, 15.6);
      ctx.bezierCurveTo(-W[3] - 0.8, 12.5, -W[2] - 0.3, 8.5, -W[2] - 0.5, 2.8);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = ink; ctx.lineWidth = 0.95; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(0.9, 4.2); ctx.quadraticCurveTo(1.3, 9.5, 0.8, 14.8); ctx.stroke();
      ctx.strokeStyle = cols.trim; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(-W[2] - 0.3, 4.2); ctx.quadraticCurveTo(0, 5.3, W[2] + 0.3, 4.2); ctx.stroke();
    }
    function _xoTallBoot(ctx, cols, ink, W, sh, top = 0.6) {
      const b = shadeHexColor(cols.foot, sh);
      const g = ctx.createLinearGradient(-W[2] - 1, 0, W[2] + 1, 0);
      g.addColorStop(0, shadeHexColor(b, -0.2)); g.addColorStop(0.55, b); g.addColorStop(0.75, shadeHexColor(b, 0.35)); g.addColorStop(1, b);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-W[1] - 0.9, top); ctx.quadraticCurveTo(0, top + 1.6, W[1] + 0.9, top - 0.6);
      ctx.bezierCurveTo(W[2] + 0.8, 7.5, W[3] + 0.9, 12.5, W[3] + 0.6, 17.8);
      ctx.quadraticCurveTo(0, 18.8, -W[3] - 0.6, 17.8);
      ctx.bezierCurveTo(-W[3] - 0.9, 12.5, -W[2] - 0.8, 7.5, -W[1] - 0.9, top);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = ink; ctx.lineWidth = 1.0; ctx.stroke();
      ctx.fillStyle = shadeHexColor(b, -0.25);
      ctx.beginPath();
      ctx.moveTo(-W[1] - 0.9, top); ctx.quadraticCurveTo(0, top + 1.6, W[1] + 0.9, top - 0.6);
      ctx.lineTo(W[1] + 0.8, top + 1.6); ctx.quadraticCurveTo(0, top + 3.6, -W[1] - 0.8, top + 2.0);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(1.6, top + 4); ctx.quadraticCurveTo(2.0, 10, 1.4, 16); ctx.stroke();
    }
    function _xoAnkleBand(ctx, col, ink, W, sh, y0 = 12.6) {
      const c = shadeHexColor(col, sh);
      ctx.strokeStyle = ink; ctx.globalAlpha = 0.35; ctx.lineWidth = 0.6;
      ctx.beginPath();
      for (let k = -1; k <= 1; k++) { ctx.moveTo(k * 1.6, y0 - 4.5); ctx.quadraticCurveTo(k * 1.4 + 0.4, y0 - 2, k * 1.0, y0); }
      ctx.stroke(); ctx.globalAlpha = 1;
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(-W[3] - 0.9, y0); ctx.quadraticCurveTo(0, y0 + 1.0, W[3] + 0.9, y0);
      ctx.lineTo(W[3] + 0.4, 17.2); ctx.quadraticCurveTo(0, 18.0, -W[3] - 0.4, 17.2);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = ink; ctx.lineWidth = 0.95; ctx.stroke();
      ctx.strokeStyle = shadeHexColor(c, c.toLowerCase() === '#ffffff' ? -0.25 : 0.3); ctx.lineWidth = 0.5;
      ctx.beginPath(); ctx.moveTo(-W[3], y0 + 1.6); ctx.lineTo(W[3], y0 + 3.0); ctx.moveTo(-W[3], y0 + 3.2); ctx.lineTo(W[3], y0 + 4.4); ctx.stroke();
    }
    function _xoWhiteSole(ctx, ink) {
      ctx.fillStyle = '#f1efe9';
      ctx.beginPath();
      ctx.moveTo(-3.4, 3.3); ctx.quadraticCurveTo(2.4, 3.8, 8.3, 3.2);
      ctx.quadraticCurveTo(8.6, 4.6, 7.7, 4.8);
      ctx.quadraticCurveTo(2.2, 5.2, -3.3, 4.7);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = ink; ctx.lineWidth = 0.8; ctx.stroke();
    }
    function _xoThighFolds(ctx, ink, n = 2) {
      ctx.strokeStyle = ink; ctx.globalAlpha = 0.35; ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(-1.8, 2.0); ctx.quadraticCurveTo(-2.6, 9.0, -1.6, 16.0);
      if (n > 1) { ctx.moveTo(2.6, 3.5); ctx.quadraticCurveTo(3.3, 10.0, 2.4, 16.4); }
      ctx.stroke(); ctx.globalAlpha = 1;
    }

    // ============================================================================
    const EXTRA_OUTFITS = {
      // ==========================================================================
      // MALE 8: LAMELLAR WAR GENERAL
      // ==========================================================================
      M8: {
        torso(ctx, cfg, r, skin, ink) {
          const C = _xoCols(cfg);
          // Under-robe skirt + armoured tassets, swinging with each leg
          const side = (pivX, ang, outerX, dOut, innerTop, innerHem, back) => _xoPanel(ctx, pivX, ang, () => {
            ctx.fillStyle = back ? shadeHexColor(C.sec, -0.2) : C.sec;
            _xoPanelPath(ctx, -37.5, outerX, dOut, innerTop, innerHem, -14.6);
            ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 1.05; ctx.stroke();
            _xoHemLine(ctx, outerX, dOut, innerHem, -14.6, 1.0, C.trim, 0.6);
            ctx.fillStyle = _xoMetal(ctx, back ? C.dark : C.base, outerX, innerTop);
            _xoPanelPath(ctx, -37.5, outerX, dOut * 0.8, innerTop, innerHem, -20.5, 1.6);
            ctx.fill();
            ctx.save(); ctx.clip();
            _xoLames(ctx, Math.min(outerX, innerTop) - 6, Math.max(outerX, innerTop) + 6, -36, -20, 3.1, 2.8, '#0a0614');
            ctx.restore();
            _xoPanelPath(ctx, -37.5, outerX, dOut * 0.8, innerTop, innerHem, -20.5, 1.6); // outline the tasset (not the lame lines)
            ctx.strokeStyle = ink; ctx.lineWidth = 1.05; ctx.stroke();
            _xoHemLine(ctx, outerX, dOut * 0.8, innerHem, -20.5, 0.6, C.trim, 0.9);
          });
          side(-4.2, (r.legL_hip || 0) * 0.5, -9.6, -3.2, 2.6, 2.8, true);
          side(5, (r.legR_hip || 0) * 0.5, 9.8, 3.2, -1.6, -1.2, false);

          // Armoured torso: metal lamellar with 2-tone shading
          ctx.fillStyle = _xoMetal(ctx, C.base);
          _xoMaleBody(ctx); ctx.fill();
          ctx.save(); _xoMaleBody(ctx); ctx.clip();
          _xoLames(ctx, -14, 14, -59, -36, 3.2, 3.2, '#0a0614');
          ctx.restore();
          ctx.fillStyle = C.dark; ctx.globalAlpha = 0.35; _xoMaleShadow(ctx); ctx.fill(); ctx.globalAlpha = 1;

          // Under-robe collar showing at the neck + metal gorget
          ctx.fillStyle = C.sec;
          ctx.beginPath(); ctx.moveTo(-3.4, -62.4); ctx.lineTo(5.0, -62.2); ctx.lineTo(1.2, -56.6); ctx.closePath(); ctx.fill();
          ctx.fillStyle = _xoMetal(ctx, C.light, -7, 7);
          ctx.beginPath();
          ctx.moveTo(-7.0, -63.2); ctx.quadraticCurveTo(0.6, -60.0, 7.4, -63.0);
          ctx.lineTo(7.8, -60.4); ctx.quadraticCurveTo(0.6, -57.2, -7.2, -60.6);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 0.95; ctx.stroke();
          ctx.strokeStyle = C.trim; ctx.lineWidth = 0.6;
          ctx.beginPath(); ctx.moveTo(-6.8, -61.3); ctx.quadraticCurveTo(0.6, -58.2, 7.5, -61.1); ctx.stroke();

          // Leather cross-straps holding the heart-protecting mirror (hu xin jing)
          ctx.strokeStyle = '#2b1d17'; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(-9.8, -59.6); ctx.lineTo(2.8, -50.6); ctx.moveTo(10.4, -59.4); ctx.lineTo(2.8, -50.6); ctx.stroke();
          const mg = ctx.createRadialGradient(1.6, -51.8, 0.4, 2.8, -50.6, 4.4);
          mg.addColorStop(0, '#ffffff'); mg.addColorStop(0.35, C.trim); mg.addColorStop(1, shadeHexColor(C.trim, -0.4));
          ctx.fillStyle = mg;
          ctx.beginPath(); ctx.arc(2.8, -50.6, 4.3, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.0; ctx.stroke();
          ctx.strokeStyle = shadeHexColor(C.trim, -0.45); ctx.lineWidth = 0.6;
          ctx.beginPath(); ctx.arc(2.8, -50.6, 3.0, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = C.glow;
          ctx.beginPath(); ctx.arc(2.8, -50.6, 1.3, 0, Math.PI * 2); ctx.fill();

          // Wide war belt with a gold lion-head buckle
          ctx.fillStyle = '#2b1d17';
          ctx.beginPath();
          ctx.moveTo(-9.6, -38.6); ctx.quadraticCurveTo(0.4, -37.0, 9.8, -38.6);
          ctx.lineTo(9.6, -34.2); ctx.quadraticCurveTo(0.4, -32.6, -9.4, -34.2);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.1; ctx.stroke();
          ctx.strokeStyle = C.trim; ctx.lineWidth = 0.5; ctx.setLineDash([0.9, 1.1]);
          ctx.beginPath(); ctx.moveTo(-9.3, -37.4); ctx.quadraticCurveTo(0.4, -35.8, 9.5, -37.4); ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = C.trim;
          ctx.beginPath(); ctx.arc(0.8, -36.2, 3.1, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.stroke();
          ctx.strokeStyle = shadeHexColor(C.trim, -0.5); ctx.lineWidth = 0.55;
          ctx.beginPath();
          for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; ctx.moveTo(0.8 + Math.cos(a) * 2.2, -36.2 + Math.sin(a) * 2.2); ctx.lineTo(0.8 + Math.cos(a) * 3.0, -36.2 + Math.sin(a) * 3.0); }
          ctx.moveTo(-0.3, -36.8); ctx.lineTo(0.2, -36.6); ctx.moveTo(1.4, -36.6); ctx.lineTo(1.9, -36.8);
          ctx.moveTo(-0.2, -35.2); ctx.quadraticCurveTo(0.8, -34.4, 1.8, -35.2);
          ctx.stroke();

          // Sash knotted at the hip
          _xoSashKnot(ctx, -6.2, -35.6, C.glow, ink, 9.5, (r.coatFlare || 0) * 2.5);
        },
        detail: [],
        arm: { bareU: false, bareF: false, bell: false, uc: c => c.sec, fc: c => c.sec },
        upper(ctx, cfg, far, ink) {
          const C = _xoCols(cfg);
          for (let k = 2; k >= 0; k--) {
            const y0 = -1.6 + k * 2.5, w = 6.0 - k * 0.35;
            const col = shadeHexColor(far ? C.dark : C.base, -0.06 * k);
            ctx.fillStyle = _xoMetal(ctx, col, -w, w);
            ctx.beginPath();
            ctx.moveTo(-w, y0); ctx.quadraticCurveTo(0, y0 + 1.8, w, y0 - 0.2);
            ctx.lineTo(w - 0.3, y0 + 2.9); ctx.quadraticCurveTo(0, y0 + 4.8, -w + 0.3, y0 + 3.0);
            ctx.closePath(); ctx.fill();
            ctx.strokeStyle = ink; ctx.lineWidth = 0.85; ctx.stroke();
            if (k === 2) {
              ctx.strokeStyle = C.trim; ctx.lineWidth = 0.7;
              ctx.beginPath(); ctx.moveTo(-w + 0.4, y0 + 2.3); ctx.quadraticCurveTo(0, y0 + 4.0, w - 0.4, y0 + 2.2); ctx.stroke();
            }
          }
        },
        fore(ctx, cfg, far, ink) { const C = _xoCols(cfg); _xoBracer(ctx, C.base, C.trim, ink, far); },
        hand(ctx, cfg) {
          ctx.fillStyle = '#2b1d17';
          ctx.beginPath(); ctx.moveTo(-2.5, -0.3); ctx.quadraticCurveTo(0, 0.4, 2.5, -0.3); ctx.quadraticCurveTo(2.8, 1.6, 2.2, 2.8); ctx.quadraticCurveTo(0, 3.4, -2.2, 2.8); ctx.closePath(); ctx.fill();
        },
        legs: { W: [7.0, 6.0, 5.3, 3.6], cloth: c => c.sec, hip: c => c.sec },
        thigh(ctx, cfg, ink) { _xoThighFolds(ctx, ink, 1); },
        calf(ctx, cfg, ink, W, sh) { _xoGreave(ctx, _xoCols(cfg), ink, W, sh, true); }
      },

      // ==========================================================================
      // MALE 9: JIANGHU WANDERER
      // ==========================================================================
      M9: {
        torso(ctx, cfg, r, skin, ink) {
          const C = _xoCols(cfg);
          const sway = (r.coatFlare || 0) * 3;
          // Loose trousers gathered at the waist
          ctx.fillStyle = C.sec;
          ctx.beginPath();
          ctx.moveTo(-9.6, -35.5); ctx.lineTo(9.8, -35.5);
          ctx.quadraticCurveTo(10.8, -30, 10.4, -25.5); ctx.quadraticCurveTo(0.4, -23.8, -10.2, -25.5);
          ctx.quadraticCurveTo(-10.6, -30, -9.6, -35.5);
          ctx.closePath(); ctx.fill();
          // Short travelling jacket that flares over the hips
          const jg = ctx.createLinearGradient(-12, 0, 12, 0);
          jg.addColorStop(0, C.dark); jg.addColorStop(0.45, C.base); jg.addColorStop(1, C.light);
          ctx.fillStyle = jg;
          ctx.beginPath();
          ctx.moveTo(-11.2, -62.0);
          ctx.bezierCurveTo(-13.2, -54.0, -11.2, -45.0, -9.4, -36.0);
          ctx.quadraticCurveTo(-10.6, -32.5, -11.2, -29.0);
          ctx.quadraticCurveTo(0, -27.2, 11.2, -29.0);
          ctx.quadraticCurveTo(10.6, -32.5, 9.6, -36.0);
          ctx.bezierCurveTo(11.0, -45.0, 12.8, -54.0, 11.0, -61.5);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.moveTo(-11.2, -29.0); ctx.quadraticCurveTo(0, -27.2, 11.2, -29.0); ctx.stroke();
          ctx.fillStyle = C.dark; ctx.globalAlpha = 0.4; _xoMaleShadow(ctx, -36); ctx.fill(); ctx.globalAlpha = 1;
          // Cross-collar: inner robe V + wide collar band running to the right hip
          ctx.fillStyle = C.under;
          ctx.beginPath(); ctx.moveTo(-3.6, -62.3); ctx.lineTo(6.0, -61.9); ctx.lineTo(3.4, -53.8); ctx.closePath(); ctx.fill();
          const band = shadeHexColor(C.base, -0.38);
          ctx.fillStyle = band;
          ctx.beginPath();
          ctx.moveTo(-4.6, -62.4); ctx.quadraticCurveTo(1.6, -52.0, 9.4, -29.6);
          ctx.lineTo(6.8, -29.2); ctx.quadraticCurveTo(-0.4, -50.6, -6.8, -61.6);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.stroke();
          ctx.strokeStyle = C.trim; ctx.lineWidth = 0.5; ctx.globalAlpha = 0.8;
          ctx.beginPath(); ctx.moveTo(-5.2, -61.6); ctx.quadraticCurveTo(0.6, -51.2, 8.0, -29.6); ctx.stroke(); ctx.globalAlpha = 1;
          // jacket fold lines
          ctx.strokeStyle = ink; ctx.globalAlpha = 0.3; ctx.lineWidth = 0.75;
          ctx.beginPath(); ctx.moveTo(-6.5, -50); ctx.quadraticCurveTo(-5.5, -44, -6.8, -38); ctx.moveTo(-3.6, -33.8); ctx.quadraticCurveTo(-3.0, -31.5, -3.8, -28.6); ctx.stroke();
          ctx.globalAlpha = 1;
          // Twisted rope belt, knot and frayed cords
          ctx.strokeStyle = '#a3824f'; ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.moveTo(-10, -37.4); ctx.quadraticCurveTo(0.2, -35.4, 10.2, -37.4); ctx.stroke();
          ctx.strokeStyle = '#6b5330'; ctx.setLineDash([1.1, 1.3]); ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.moveTo(-10, -37.4); ctx.quadraticCurveTo(0.2, -35.4, 10.2, -37.4); ctx.stroke();
          ctx.setLineDash([]);
          ctx.strokeStyle = ink; ctx.lineWidth = 0.5; ctx.globalAlpha = 0.6;
          ctx.beginPath(); ctx.moveTo(-10, -38.7); ctx.quadraticCurveTo(0.2, -36.7, 10.2, -38.7); ctx.moveTo(-10, -36.1); ctx.quadraticCurveTo(0.2, -34.1, 10.2, -36.1); ctx.stroke();
          ctx.globalAlpha = 1;
          ctx.fillStyle = '#a3824f';
          ctx.beginPath(); ctx.arc(-3.4, -36.2, 1.6, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 0.7; ctx.stroke();
          ctx.strokeStyle = '#8a6c3e'; ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.moveTo(-3.8, -35); ctx.quadraticCurveTo(-4.6 - sway * 0.3, -31.5, -5.0 - sway * 0.6, -28.4); ctx.moveTo(-2.8, -35); ctx.quadraticCurveTo(-2.4 - sway * 0.3, -31.8, -2.6 - sway * 0.5, -29.2); ctx.stroke();
          // Wine gourd hanging from the belt
          ctx.strokeStyle = C.glow; ctx.lineWidth = 0.8;
          ctx.beginPath(); ctx.moveTo(6.6, -36.0); ctx.lineTo(7.2, -33.6); ctx.stroke();
          const gg = ctx.createRadialGradient(6.8, -31.0, 0.4, 7.4, -30, 3.6);
          gg.addColorStop(0, '#f2c97a'); gg.addColorStop(1, '#a8702c');
          ctx.fillStyle = gg;
          ctx.beginPath(); ctx.arc(7.3, -32.0, 1.7, 0, Math.PI * 2); ctx.arc(7.6, -28.8, 2.5, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 0.8;
          ctx.beginPath(); ctx.arc(7.3, -32.0, 1.7, Math.PI * 1.15, Math.PI * 1.85 + Math.PI); ctx.stroke();
          ctx.beginPath(); ctx.arc(7.6, -28.8, 2.5, -Math.PI * 0.35, Math.PI * 1.35); ctx.stroke();
          ctx.strokeStyle = C.glow; ctx.lineWidth = 0.9;
          ctx.beginPath(); ctx.moveTo(5.9, -30.8); ctx.lineTo(8.9, -30.9); ctx.stroke();
          // Long scarf: wrapped around the neck, one tail falling over the shoulder
          const scarf = shadeHexColor(C.glow, -0.18);
          ctx.fillStyle = shadeHexColor(scarf, -0.15);
          ctx.beginPath();
          ctx.moveTo(-6.6, -61.0);
          ctx.bezierCurveTo(-9.0, -55.0, -9.8 - sway * 0.4, -49.0, -10.4 - sway, -42.4);
          ctx.lineTo(-7.4 - sway, -41.6);
          ctx.bezierCurveTo(-6.8, -48.0, -5.6, -54.0, -3.2, -59.6);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.stroke();
          ctx.strokeStyle = scarf; ctx.lineWidth = 0.7;
          ctx.beginPath();
          for (let k = 0; k < 4; k++) { const x = -10.0 - sway + k * 0.8; ctx.moveTo(x, -42.2 + k * 0.2); ctx.lineTo(x - 0.3, -40.0 + k * 0.2); }
          ctx.stroke();
          ctx.strokeStyle = ink; ctx.globalAlpha = 0.35; ctx.lineWidth = 0.6;
          ctx.beginPath(); ctx.moveTo(-6.0, -57); ctx.quadraticCurveTo(-7.6, -51, -8.6 - sway * 0.7, -44); ctx.stroke(); ctx.globalAlpha = 1;
          ctx.fillStyle = scarf;
          ctx.beginPath();
          ctx.moveTo(-7.6, -64.0); ctx.quadraticCurveTo(0.6, -60.8, 8.0, -63.6);
          ctx.lineTo(7.6, -59.6); ctx.quadraticCurveTo(0.4, -56.6, -7.2, -59.8);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 0.95; ctx.stroke();
          ctx.strokeStyle = shadeHexColor(scarf, -0.3); ctx.lineWidth = 0.55;
          ctx.beginPath(); ctx.moveTo(-6.0, -61.6); ctx.quadraticCurveTo(0.5, -58.6, 6.8, -61.4); ctx.stroke();
        },
        detail: [],
        arm: { bareU: false, bareF: true, bell: false, uc: c => c.base },
        upper(ctx, cfg, far, ink) {
          const C = _xoCols(cfg);
          const c = shadeHexColor(far ? C.dark : C.base, -0.08);
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.moveTo(-4.5, 10.4); ctx.quadraticCurveTo(0, 11.6, 4.4, 10.4);
          ctx.quadraticCurveTo(4.8, 12.5, 4.3, 14.6); ctx.quadraticCurveTo(0, 15.8, -4.2, 14.6);
          ctx.quadraticCurveTo(-4.7, 12.5, -4.5, 10.4);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 0.95; ctx.stroke();
          ctx.globalAlpha = 0.4; ctx.lineWidth = 0.6;
          ctx.beginPath(); ctx.moveTo(-3.6, 12.6); ctx.quadraticCurveTo(0, 13.6, 3.6, 12.6); ctx.moveTo(-0.8, 2.5); ctx.quadraticCurveTo(-2.0, 6.5, -1.4, 9.8); ctx.stroke();
          ctx.globalAlpha = 1;
        },
        fore(ctx, cfg, far, ink) { _xoWraps(ctx, _xoCols(cfg).leg, ink, far, 5.8, 13.8); },
        legs: { W: [7.3, 6.4, 4.9, 3.4], cloth: c => c.sec, hip: c => c.sec },
        thigh(ctx, cfg, ink) { _xoThighFolds(ctx, ink, 2); },
        calf(ctx, cfg, ink, W, sh) {
          const C = _xoCols(cfg);
          _xoWraps(ctx, shadeHexColor(C.leg, sh), ink, false, 3.0, 17.2, W[2] + 0.4, W[3] + 0.3);
          ctx.strokeStyle = '#8a6c3e'; ctx.lineWidth = 0.9;
          ctx.beginPath(); ctx.moveTo(-W[3] - 0.3, 14.6); ctx.lineTo(W[3] + 0.3, 16.4); ctx.moveTo(W[3] + 0.3, 14.6); ctx.lineTo(-W[3] - 0.3, 16.4); ctx.stroke();
        },
        shoe(ctx, cfg, ink) {
          ctx.strokeStyle = '#8a6c3e'; ctx.lineWidth = 0.9;
          ctx.beginPath(); ctx.moveTo(-1.0, -0.8); ctx.quadraticCurveTo(2.6, 0.4, 5.0, 2.6); ctx.stroke();
        }
      },

      // ==========================================================================
      // MALE 10: IMPERIAL OFFICER GREATCOAT
      // ==========================================================================
      M10: {
        torso(ctx, cfg, r, skin, ink) {
          const C = _xoCols(cfg);
          // Knee-length coat skirts (split at the back vent), swinging with the legs
          const side = (pivX, ang, outerX, dOut, innerTop, innerHem, back) => _xoPanel(ctx, pivX, ang, () => {
            ctx.fillStyle = back ? C.dark : C.base;
            _xoPanelPath(ctx, -37.5, outerX, dOut, innerTop, innerHem, -11.5);
            ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 1.1; ctx.stroke();
            _xoHemLine(ctx, outerX, dOut, innerHem, -11.5, 1.3, C.trim, 0.7);
            ctx.strokeStyle = ink; ctx.globalAlpha = 0.3; ctx.lineWidth = 0.7;
            const mid = (outerX + innerTop) / 2;
            ctx.beginPath(); ctx.moveTo(mid, -33); ctx.quadraticCurveTo(mid + dOut * 0.3, -24, mid + dOut * 0.6, -13.5); ctx.stroke();
            ctx.globalAlpha = 1;
          });
          side(-4.2, (r.legL_hip || 0) * 0.45, -9.6, -3.6, 2.6, 3.0, true);
          side(5, (r.legR_hip || 0) * 0.45, 9.8, 3.8, -1.4, -1.0, false);
          // Coat body
          const cg = ctx.createLinearGradient(-12, 0, 12, 0);
          cg.addColorStop(0, C.dark); cg.addColorStop(0.5, C.base); cg.addColorStop(1, C.light);
          ctx.fillStyle = cg;
          _xoMaleBody(ctx); ctx.fill();
          ctx.fillStyle = C.dark; ctx.globalAlpha = 0.35; _xoMaleShadow(ctx); ctx.fill(); ctx.globalAlpha = 1;
          // Double-breasted front edge + two rows of gold buttons
          ctx.strokeStyle = ink; ctx.lineWidth = 0.9;
          ctx.beginPath(); ctx.moveTo(5.6, -60.5); ctx.quadraticCurveTo(6.6, -50, 6.2, -36); ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 0.8;
          ctx.beginPath(); ctx.moveTo(6.3, -60); ctx.quadraticCurveTo(7.3, -50, 6.9, -36.4); ctx.stroke();
          [-57.2, -52.4, -47.6, -42.8].forEach(y => { _xoButton(ctx, -0.6, y, 1.05, C.trim, ink); _xoButton(ctx, 4.2, y + 0.2, 1.05, C.trim, ink); });
          // Ribbon bar + medal on the left chest
          [[C.glow, 0], [C.trim, 1.5], ['#e2e8f0', 3.0]].forEach(([col, dx]) => { ctx.fillStyle = col; ctx.fillRect(-8.6 + dx, -56.0, 1.5, 1.7); });
          ctx.strokeStyle = ink; ctx.lineWidth = 0.45; ctx.strokeRect(-8.6, -56.0, 4.5, 1.7);
          ctx.strokeStyle = C.glow; ctx.lineWidth = 0.8;
          ctx.beginPath(); ctx.moveTo(-6.4, -54.3); ctx.lineTo(-6.4, -52.6); ctx.stroke();
          _xoButton(ctx, -6.4, -51.6, 1.2, C.trim, ink);
          // Sam Browne cross strap + waist belt
          ctx.strokeStyle = '#1b1410'; ctx.lineWidth = 2.1;
          ctx.beginPath(); ctx.moveTo(10.0, -60.6); ctx.quadraticCurveTo(2, -49, -8.2, -37.4); ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 0.5;
          ctx.beginPath(); ctx.moveTo(10.2, -60.0); ctx.quadraticCurveTo(2.4, -48.6, -7.8, -37.0); ctx.stroke();
          ctx.fillStyle = '#1b1410';
          ctx.beginPath();
          ctx.moveTo(-9.6, -38.6); ctx.quadraticCurveTo(0.4, -37.2, 9.8, -38.6);
          ctx.lineTo(9.6, -34.8); ctx.quadraticCurveTo(0.4, -33.4, -9.4, -34.8);
          ctx.closePath(); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 1.0; ctx.stroke();
          ctx.fillStyle = C.trim;
          ctx.beginPath(); ctx.roundRect(-1.2, -38.4, 3.4, 3.6, 0.6); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 0.7; ctx.stroke();
          ctx.fillStyle = '#1b1410'; ctx.fillRect(-0.2, -37.4, 1.4, 1.6);
          // Gold aiguillette cords from the left shoulder to the top button
          ctx.lineWidth = 1.15;
          [['-9.0,-50.5', 0], ['-7.4,-47.6', 1]].forEach(([c, k]) => {
            const [cx, cy] = c.split(',').map(Number);
            ctx.strokeStyle = C.trim; ctx.setLineDash([]);
            ctx.beginPath(); ctx.moveTo(-10.8, -60.4); ctx.quadraticCurveTo(cx, cy, -0.8, -57.6 + k * 0.4); ctx.stroke();
            ctx.strokeStyle = shadeHexColor(C.trim, -0.4); ctx.setLineDash([0.7, 0.9]); ctx.lineWidth = 1.15;
            ctx.beginPath(); ctx.moveTo(-10.8, -60.4); ctx.quadraticCurveTo(cx, cy, -0.8, -57.6 + k * 0.4); ctx.stroke();
          });
          ctx.setLineDash([]);
          // High stand collar with insignia
          ctx.fillStyle = C.sec;
          ctx.beginPath();
          ctx.moveTo(-5.8, -65.2); ctx.lineTo(5.8, -65.0); ctx.lineTo(6.8, -61.2);
          ctx.quadraticCurveTo(0.4, -59.4, -6.6, -61.4);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 0.95; ctx.stroke();
          ctx.strokeStyle = C.trim; ctx.lineWidth = 0.7;
          ctx.beginPath(); ctx.moveTo(-5.8, -64.6); ctx.lineTo(5.8, -64.4); ctx.stroke();
          ctx.fillStyle = C.glow;
          ctx.beginPath(); ctx.moveTo(4.4, -63.8); ctx.lineTo(5.3, -62.8); ctx.lineTo(4.4, -61.8); ctx.lineTo(3.5, -62.8); ctx.closePath(); ctx.fill();
        },
        detail: [],
        arm: { bareU: false, bareF: false, bell: false, uc: c => c.base, fc: c => c.base },
        upper(ctx, cfg, far, ink) { _xoEpaulette(ctx, _xoCols(cfg), ink, far); },
        fore(ctx, cfg, far, ink) {
          const C = _xoCols(cfg);
          ctx.fillStyle = far ? shadeHexColor(C.sec, -0.14) : C.sec;
          ctx.beginPath(); ctx.moveTo(-3.3, 9.2); ctx.quadraticCurveTo(0, 10.2, 3.3, 9.2); ctx.lineTo(3.0, 13.8); ctx.quadraticCurveTo(0, 14.7, -3.0, 13.8); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.stroke();
          ctx.strokeStyle = C.trim; ctx.lineWidth = 0.6;
          ctx.beginPath(); ctx.moveTo(-3.2, 10.4); ctx.quadraticCurveTo(0, 11.4, 3.2, 10.4); ctx.stroke();
          if (!far) { _xoButton(ctx, 1.6, 12.0, 0.6, C.trim, ink); _xoButton(ctx, -0.2, 12.4, 0.6, C.trim, ink); }
        },
        hand(ctx, cfg, ink) { _xoGlove(ctx, ink); },
        legs: { W: [6.7, 5.5, 5.3, 3.7], cloth: c => c.sec, hip: c => c.sec },
        thigh(ctx, cfg, ink, W) {
          ctx.strokeStyle = _xoCols(cfg).trim; ctx.lineWidth = 0.9;
          ctx.beginPath(); ctx.moveTo(-W[0] + 1.3, 1.0); ctx.quadraticCurveTo(-W[0] + 1.0, 9, -W[1] + 1.0, 17.0); ctx.stroke();
        },
        calf(ctx, cfg, ink, W, sh) { _xoTallBoot(ctx, _xoCols(cfg), ink, W, sh, 0.8); }
      },

      // ==========================================================================
      // MALE 11: KUNG-FU TANG VEST
      // ==========================================================================
      M11: {
        torso(ctx, cfg, r, skin, ink) {
          const C = _xoCols(cfg);
          const sway = (r.coatFlare || 0) * 3;
          // Wide kung-fu trousers at the waist
          ctx.fillStyle = C.sec;
          ctx.beginPath();
          ctx.moveTo(-9.8, -36); ctx.lineTo(10.0, -36);
          ctx.quadraticCurveTo(11.4, -30, 11.0, -24.6); ctx.quadraticCurveTo(0.4, -22.6, -10.8, -24.6);
          ctx.quadraticCurveTo(-11.2, -30, -9.8, -36);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = ink; ctx.globalAlpha = 0.35; ctx.lineWidth = 0.75;
          ctx.beginPath(); ctx.moveTo(-5, -33); ctx.quadraticCurveTo(-5.8, -29, -6.4, -24.4); ctx.moveTo(4.4, -33); ctx.quadraticCurveTo(5.2, -29, 5.8, -24.2); ctx.stroke();
          ctx.globalAlpha = 1;
          // Bare shoulders show at the armholes
          ctx.fillStyle = skin.base; _xoMaleBody(ctx); ctx.fill();
          // Sleeveless vest body
          const vg = ctx.createLinearGradient(-12, 0, 12, 0);
          vg.addColorStop(0, C.dark); vg.addColorStop(0.5, C.base); vg.addColorStop(1, C.light);
          ctx.fillStyle = vg;
          const vest = () => {
            ctx.beginPath();
            ctx.moveTo(-8.6, -62.6);
            ctx.quadraticCurveTo(-11.8, -58.5, -11.8, -53.0);
            ctx.bezierCurveTo(-11.6, -47.0, -10.6, -41.0, -9.2, -35.5);
            ctx.lineTo(9.2, -35.5);
            ctx.bezierCurveTo(10.6, -41.0, 11.8, -47.0, 12.0, -53.0);
            ctx.quadraticCurveTo(11.8, -58.5, 8.8, -62.2);
            ctx.closePath();
          };
          vest(); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.0;
          ctx.beginPath(); ctx.moveTo(-8.6, -62.6); ctx.quadraticCurveTo(-11.8, -58.5, -11.8, -53.0); ctx.moveTo(8.8, -62.2); ctx.quadraticCurveTo(11.8, -58.5, 12.0, -53.0); ctx.stroke();
          ctx.save(); vest(); ctx.clip();
          ctx.fillStyle = C.dark; ctx.globalAlpha = 0.4; _xoMaleShadow(ctx); ctx.fill(); ctx.globalAlpha = 1;
          // Armhole piping
          ctx.strokeStyle = C.trim; ctx.lineWidth = 0.7;
          ctx.beginPath(); ctx.moveTo(-8.2, -62.2); ctx.quadraticCurveTo(-11.2, -58.4, -11.2, -53.2); ctx.moveTo(8.4, -61.8); ctx.quadraticCurveTo(11.2, -58.4, 11.4, -53.2); ctx.stroke();
          // Embroidered auspicious clouds
          ctx.strokeStyle = C.glow; ctx.lineWidth = 0.75; ctx.globalAlpha = 0.85;
          ctx.beginPath();
          ctx.arc(-6.4, -50.6, 1.5, Math.PI * 0.2, Math.PI * 1.9);
          ctx.moveTo(-4.9, -50.2); ctx.arc(-3.6, -50.4, 1.2, Math.PI, Math.PI * 2.6);
          ctx.moveTo(-8.6, -49.4); ctx.quadraticCurveTo(-6, -48.2, -2.4, -49.2);
          ctx.arc(-6.9, -44.6, 1.2, Math.PI * 0.2, Math.PI * 1.9);
          ctx.moveTo(-8.4, -43.8); ctx.quadraticCurveTo(-6.6, -43.0, -4.6, -43.8);
          ctx.stroke(); ctx.globalAlpha = 1;
          ctx.restore();
          // Centre opening + frog buttons
          ctx.strokeStyle = ink; ctx.lineWidth = 0.9;
          ctx.beginPath(); ctx.moveTo(0.4, -60.2); ctx.quadraticCurveTo(0.9, -48, 0.9, -36); ctx.stroke();
          [-57.6, -53.2, -48.8, -44.4, -40.0].forEach(y => _xoFrog(ctx, 0.6 + (y + 60) * 0.02, y, C.trim, ink, 0.95));
          // Mandarin collar
          ctx.fillStyle = shadeHexColor(C.base, -0.1);
          ctx.beginPath();
          ctx.moveTo(-5.4, -64.8); ctx.lineTo(5.6, -64.6); ctx.lineTo(6.4, -61.4);
          ctx.quadraticCurveTo(0.4, -59.6, -6.2, -61.6);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 0.95; ctx.stroke();
          ctx.strokeStyle = C.trim; ctx.lineWidth = 0.6;
          ctx.beginPath(); ctx.moveTo(-5.4, -64.2); ctx.lineTo(5.6, -64.0); ctx.moveTo(0.3, -64.6); ctx.lineTo(0.4, -60.2); ctx.stroke();
          _xoFrog(ctx, 0.4, -62.4, C.trim, ink, 0.8);
          // Wide silk sash with hanging tails
          ctx.fillStyle = C.glow;
          ctx.beginPath();
          ctx.moveTo(-9.8, -39.0); ctx.quadraticCurveTo(0.4, -37.2, 10.0, -39.0);
          ctx.lineTo(9.8, -33.4); ctx.quadraticCurveTo(0.4, -31.8, -9.6, -33.4);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.05; ctx.stroke();
          ctx.strokeStyle = shadeHexColor(C.glow, -0.3); ctx.lineWidth = 0.55;
          ctx.beginPath(); ctx.moveTo(-8, -37.4); ctx.quadraticCurveTo(-2, -35.4, 3, -36.6); ctx.moveTo(-6, -35.2); ctx.quadraticCurveTo(0, -33.8, 6, -35); ctx.stroke();
          _xoSashKnot(ctx, 6.4, -36.0, C.glow, ink, 11, sway);
        },
        detail: [],
        arm: { bareU: true, bareF: true, bell: false },
        upper(ctx, cfg, far, ink) {
          if (far) return;
          ctx.strokeStyle = ink; ctx.lineWidth = 1.0;
          ctx.beginPath(); ctx.moveTo(-2.8, 2.5); ctx.quadraticCurveTo(0.8, 4.4, 3.0, 2.2); ctx.stroke();
        },
        fore(ctx, cfg, far, ink) {
          const C = _xoCols(cfg);
          const col = far ? '#2a1e18' : '#3a2a22';
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.moveTo(-3.4, 7.6); ctx.quadraticCurveTo(0, 8.6, 3.4, 7.6); ctx.lineTo(3.0, 13.6); ctx.quadraticCurveTo(0, 14.5, -3.0, 13.6); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 0.95; ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 0.5;
          ctx.beginPath(); ctx.moveTo(-3.2, 8.8); ctx.quadraticCurveTo(0, 9.8, 3.2, 8.8); ctx.moveTo(-3.0, 12.4); ctx.quadraticCurveTo(0, 13.3, 3.0, 12.4); ctx.stroke();
          if (!far) { [-1.6, 0, 1.6].forEach(dx => _xoButton(ctx, dx, 10.6, 0.55, C.trim, ink)); }
        },
        hand(ctx, cfg) {
          ctx.fillStyle = '#e9e4d8';
          ctx.beginPath(); ctx.moveTo(-2.5, -0.3); ctx.quadraticCurveTo(0, 0.4, 2.5, -0.3); ctx.quadraticCurveTo(2.8, 1.6, 2.2, 2.8); ctx.quadraticCurveTo(0, 3.4, -2.2, 2.8); ctx.closePath(); ctx.fill();
        },
        legs: { W: [8.2, 7.6, 6.4, 3.5], cloth: c => c.sec, hip: c => c.sec },
        thigh(ctx, cfg, ink) { _xoThighFolds(ctx, ink, 2); },
        calf(ctx, cfg, ink, W, sh) { _xoAnkleBand(ctx, _xoCols(cfg).leg, ink, W, sh); },
        shoe(ctx, cfg, ink) { _xoWhiteSole(ctx, ink); }
      },

      // ==========================================================================
      // FEMALE 8: PHOENIX BATTLE ARMOR
      // ==========================================================================
      F8: {
        torso(ctx, cfg, r, skin, ink) {
          const C = _xoCols(cfg);
          const sway = (r.coatFlare || 0) * 2;
          // Long embroidered tabard between the tassets
          ctx.fillStyle = C.glow;
          ctx.beginPath();
          ctx.moveTo(-2.6, -36); ctx.lineTo(4.6, -36);
          ctx.lineTo(5.4 - sway, -9.6); ctx.quadraticCurveTo(1.4 - sway, -8.0, -2.6 - sway, -9.6);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.0; ctx.stroke();
          ctx.strokeStyle = C.trim; ctx.lineWidth = 0.7;
          ctx.beginPath(); ctx.moveTo(-2.0 - sway * 0.8, -11.0); ctx.quadraticCurveTo(1.4 - sway, -9.6, 4.8 - sway * 0.8, -11.0); ctx.stroke();
          ctx.lineWidth = 0.65;
          ctx.beginPath();  // stylised phoenix: tail sweep + wings
          ctx.moveTo(1.0, -29.5); ctx.bezierCurveTo(3.4, -26, -1.2, -21, 1.6 - sway * 0.6, -14.5);
          ctx.moveTo(1.0, -29.5); ctx.quadraticCurveTo(-1.6, -30.5, -1.8, -27.6);
          ctx.moveTo(1.0, -29.5); ctx.quadraticCurveTo(3.8, -30.6, 3.9, -27.4);
          ctx.moveTo(1.2, -24.5); ctx.quadraticCurveTo(-0.6, -21.5, -0.4, -17.5);
          ctx.stroke();
          ctx.fillStyle = C.trim; ctx.beginPath(); ctx.arc(1.0, -30.2, 0.9, 0, Math.PI * 2); ctx.fill();
          // Feather-tipped plate tassets on each hip
          const tasset = (pivX, ang, outerX, dOut, innerTop, innerHem, back) => _xoPanel(ctx, pivX, ang, () => {
            ctx.fillStyle = _xoMetal(ctx, back ? C.dark : C.base, outerX, innerTop);
            _xoPanelPath(ctx, -37, outerX, dOut, innerTop, innerHem, -19.5, 1.8);
            ctx.fill();
            ctx.save(); ctx.clip();
            _xoScales(ctx, Math.min(outerX, innerTop) - 6, Math.max(outerX, innerTop) + 6, -36, -18, 2.4, 1.9, '#0a0614');
            ctx.restore();
            _xoPanelPath(ctx, -37, outerX, dOut, innerTop, innerHem, -19.5, 1.8);
            ctx.strokeStyle = ink; ctx.lineWidth = 1.05; ctx.stroke();
            // feather-tip scallops along the hem
            ctx.fillStyle = back ? C.dark : C.base;
            const x0 = outerX + dOut, x1 = innerHem;
            for (let k = 0; k < 4; k++) {
              const x = x0 + (x1 - x0) * (k + 0.5) / 4;
              ctx.beginPath(); ctx.ellipse(x, -19.0, Math.abs(x1 - x0) / 9, 1.8, 0, 0, Math.PI); ctx.fill();
              ctx.strokeStyle = C.trim; ctx.lineWidth = 0.6; ctx.stroke();
            }
          });
          tasset(-4.0, (r.legL_hip || 0) * 0.5, -8.4, -3.6, -1.4, -1.8, true);
          tasset(4.4, (r.legR_hip || 0) * 0.5, 9.0, 3.8, 4.4, 5.0, false);
          // Scale-mail bodice
          ctx.fillStyle = _xoMetal(ctx, C.base, -10, 13);
          _xoFemTop(ctx); ctx.fill();
          ctx.save(); _xoFemTop(ctx); ctx.clip();
          _xoScales(ctx, -12, 15, -58, -34, 2.4, 1.9, '#0a0614');
          ctx.fillStyle = C.dark; ctx.globalAlpha = 0.35; _xoFemShadow(ctx); ctx.fill(); ctx.globalAlpha = 1;
          ctx.restore();
          _xoBust(ctx, C.base);
          // Gold phoenix crest across the chest
          ctx.fillStyle = C.trim;
          ctx.beginPath();
          ctx.moveTo(2.0, -53.6);
          ctx.quadraticCurveTo(-2.6, -55.6, -5.4, -52.4); ctx.quadraticCurveTo(-2.6, -53.0, -0.6, -51.4);
          ctx.quadraticCurveTo(-3.4, -51.0, -4.6, -49.0); ctx.quadraticCurveTo(-1.6, -49.8, 0.6, -49.4);
          ctx.lineTo(2.0, -46.2); ctx.lineTo(3.4, -49.4);
          ctx.quadraticCurveTo(5.8, -49.8, 8.6, -48.6); ctx.quadraticCurveTo(7.6, -50.8, 4.6, -51.4);
          ctx.quadraticCurveTo(6.8, -53.0, 9.6, -52.6); ctx.quadraticCurveTo(6.6, -55.6, 2.0, -53.6);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 0.7; ctx.stroke();
          ctx.fillStyle = C.glow;
          ctx.beginPath(); ctx.arc(2.0, -51.4, 1.15, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 0.5; ctx.stroke();
          // Gorget collar
          ctx.fillStyle = _xoMetal(ctx, C.light, -6, 7);
          ctx.beginPath();
          ctx.moveTo(-5.8, -62.6); ctx.quadraticCurveTo(0.6, -59.6, 6.8, -62.6);
          ctx.lineTo(7.0, -59.8); ctx.quadraticCurveTo(0.6, -56.8, -5.6, -59.8);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.stroke();
          ctx.strokeStyle = C.trim; ctx.lineWidth = 0.6;
          ctx.beginPath(); ctx.moveTo(-5.6, -60.8); ctx.quadraticCurveTo(0.6, -57.8, 6.9, -60.8); ctx.stroke();
          // Belt with a gold disc
          ctx.fillStyle = '#2b1d17';
          ctx.beginPath();
          ctx.moveTo(-7.9, -37.4); ctx.quadraticCurveTo(0.4, -36.0, 8.6, -37.4);
          ctx.lineTo(8.4, -34.0); ctx.quadraticCurveTo(0.4, -32.6, -7.8, -34.0);
          ctx.closePath(); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 1.0; ctx.stroke();
          ctx.fillStyle = C.trim; ctx.beginPath(); ctx.arc(1.0, -35.6, 2.0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = C.glow; ctx.beginPath(); ctx.arc(1.0, -35.6, 0.8, 0, Math.PI * 2); ctx.fill();
          _xoFemTopOutline(ctx, ink);
        },
        detail: [],
        arm: { bareU: false, bareF: false, bell: false, uc: c => c.sec, fc: c => c.sec },
        upper(ctx, cfg, far, ink) {
          const C = _xoCols(cfg);
          for (let k = 2; k >= 0; k--) {
            ctx.save();
            ctx.rotate(-0.35 + k * 0.32);
            const col = shadeHexColor(far ? C.dark : C.base, -0.05 * k);
            ctx.fillStyle = _xoMetal(ctx, col, -3, 3);
            ctx.beginPath();
            ctx.moveTo(0, -1.6); ctx.quadraticCurveTo(4.2, 2.0, 0.6, 8.6 - k * 0.8); ctx.quadraticCurveTo(-3.2, 2.6, 0, -1.6);
            ctx.closePath(); ctx.fill();
            ctx.strokeStyle = C.trim; ctx.lineWidth = 0.75; ctx.stroke();
            ctx.strokeStyle = ink; ctx.lineWidth = 0.45;
            ctx.beginPath(); ctx.moveTo(0.1, -0.6); ctx.quadraticCurveTo(0.8, 3.6, 0.6, 7.6 - k * 0.8); ctx.stroke();
            ctx.restore();
          }
        },
        fore(ctx, cfg, far, ink) { const C = _xoCols(cfg); _xoBracer(ctx, C.base, C.trim, ink, far, 4.4, 13.4); },
        legs: { W: [5.8, 4.7, 4.6, 2.75], cloth: c => c.leg, hip: c => c.leg, thighBare: false, calfBare: false },
        calf(ctx, cfg, ink, W, sh) { _xoGreave(ctx, _xoCols(cfg), ink, W, sh, true); }
      },

      // ==========================================================================
      // FEMALE 9: CELESTIAL RUQUN (xianxia fairy dress)
      // ==========================================================================
      F9: {
        torso(ctx, cfg, r, skin, ink) {
          const C = _xoCols(cfg);
          const sway = (r.coatFlare || 0) * 3;
          // High-waisted long skirt (two panels following the legs) + sheer overlay
          const skirt = (pivX, ang, outerX, dOut, innerTop, innerHem, back) => _xoPanel(ctx, pivX, ang, () => {
            ctx.fillStyle = back ? shadeHexColor(C.sec, -0.2) : C.sec;
            _xoPanelPath(ctx, -42, outerX, dOut, innerTop, innerHem, 3.4, 1.6);
            ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 1.05; ctx.stroke();
            ctx.strokeStyle = ink; ctx.globalAlpha = 0.28; ctx.lineWidth = 0.7;
            ctx.beginPath();
            for (let k = 1; k <= 3; k++) {
              const t = k / 4, x = outerX + (innerTop - outerX) * t;
              ctx.moveTo(x, -38); ctx.quadraticCurveTo(x + dOut * (1 - t) * 0.5, -18, x + dOut * (1 - t) + (innerHem - innerTop) * t, 2.6);
            }
            ctx.stroke(); ctx.globalAlpha = 1;
            _xoHemLine(ctx, outerX, dOut, innerHem, 3.4, 1.4, C.trim, 0.8);
            // sheer layer with a wavy hem
            ctx.fillStyle = C.under; ctx.globalAlpha = 0.32;
            _xoPanelPath(ctx, -42, outerX, dOut * 0.9, innerTop, innerHem, -2.0, 2.6);
            ctx.fill(); ctx.globalAlpha = 0.6; ctx.strokeStyle = C.under; ctx.lineWidth = 0.6; ctx.stroke();
            ctx.globalAlpha = 1;
          });
          skirt(-3.8, (r.legL_hip || 0) * 0.55, -8.2, -5.6, 3.2, 3.8, true);
          skirt(4.2, (r.legR_hip || 0) * 0.55, 9.0, 6.0, -2.0, -2.6, false);
          // Short cross-collar top (ru)
          const tg = ctx.createLinearGradient(-9, -58, 12, -38);
          tg.addColorStop(0, C.dark); tg.addColorStop(0.5, C.base); tg.addColorStop(1, C.light);
          ctx.fillStyle = tg;
          _xoFemTop(ctx); ctx.fill();
          ctx.fillStyle = C.dark; ctx.globalAlpha = 0.3; _xoFemShadow(ctx); ctx.fill(); ctx.globalAlpha = 1;
          _xoBust(ctx, C.base);
          ctx.fillStyle = C.under;
          ctx.beginPath(); ctx.moveTo(-3.0, -60.6); ctx.lineTo(5.4, -60.6); ctx.lineTo(2.6, -54.6); ctx.closePath(); ctx.fill();
          const band = shadeHexColor(C.base, -0.34);
          ctx.fillStyle = band;
          ctx.beginPath();
          ctx.moveTo(-4.4, -60.8); ctx.quadraticCurveTo(2.0, -53.2, 9.0, -47.0);
          ctx.lineTo(8.6, -44.8); ctx.quadraticCurveTo(1.0, -51.2, -6.6, -59.8);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 0.85; ctx.stroke();
          ctx.strokeStyle = C.trim; ctx.lineWidth = 0.5;
          ctx.beginPath(); ctx.moveTo(-5.2, -60.2); ctx.quadraticCurveTo(1.4, -52.6, 8.8, -46.0); ctx.stroke();
          // High sash band with a bow and long ribbons
          ctx.fillStyle = C.glow;
          ctx.beginPath();
          ctx.moveTo(-8.2, -45.0); ctx.quadraticCurveTo(0.4, -43.6, 8.6, -45.0);
          ctx.lineTo(8.4, -40.6); ctx.quadraticCurveTo(0.4, -39.2, -7.6, -40.6);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 0.95; ctx.stroke();
          ctx.strokeStyle = C.trim; ctx.lineWidth = 0.55;
          ctx.beginPath(); ctx.moveTo(-8.0, -44.0); ctx.quadraticCurveTo(0.4, -42.6, 8.5, -44.0); ctx.moveTo(-7.7, -41.6); ctx.quadraticCurveTo(0.4, -40.2, 8.4, -41.6); ctx.stroke();
          const rib = shadeHexColor(C.glow, -0.15);
          [[0.2, -14.0, 1.6], [2.6, -16.5, -1.0]].forEach(([dx, endY, curl]) => {
            ctx.strokeStyle = ink; ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.moveTo(1.4, -41.6); ctx.bezierCurveTo(dx + curl, -32, dx - curl - sway * 0.5, -24, dx - sway, endY); ctx.stroke();
            ctx.strokeStyle = rib; ctx.lineWidth = 1.5; ctx.stroke();
          });
          ctx.fillStyle = C.glow; ctx.strokeStyle = ink; ctx.lineWidth = 0.7;
          ctx.beginPath(); ctx.ellipse(-0.6, -42.8, 2.2, 1.3, 0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.ellipse(3.4, -42.8, 2.2, 1.3, -0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.arc(1.4, -42.6, 1.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          // Jade pendant with tassel
          ctx.strokeStyle = C.trim; ctx.lineWidth = 0.6;
          ctx.beginPath(); ctx.moveTo(6.0, -40.6); ctx.lineTo(6.4, -34.6); ctx.stroke();
          const jade = ctx.createRadialGradient(6.0, -33.6, 0.3, 6.4, -33.2, 2.0);
          jade.addColorStop(0, '#d1fae5'); jade.addColorStop(1, '#10b981');
          ctx.fillStyle = jade;
          ctx.beginPath(); ctx.arc(6.4, -33.2, 1.8, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 0.6; ctx.stroke();
          ctx.fillStyle = '#065f46'; ctx.beginPath(); ctx.arc(6.4, -33.2, 0.55, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = C.trim; ctx.lineWidth = 0.5;
          ctx.beginPath(); for (let k = -1; k <= 1; k++) { ctx.moveTo(6.4 + k * 0.5, -31.4); ctx.lineTo(6.4 + k * 0.8 - sway * 0.4, -26.4); } ctx.stroke();
          _xoFemTopOutline(ctx, ink);
        },
        detail: [],
        arm: { bareU: false, bareF: false, bell: true, uc: c => c.base, fc: c => c.base },
        upper(ctx, cfg, far, ink) {
          ctx.strokeStyle = ink; ctx.globalAlpha = 0.35; ctx.lineWidth = 0.7;
          ctx.beginPath(); ctx.moveTo(-0.8, 2.0); ctx.quadraticCurveTo(-2.2, 7.5, -4.0, 12.4); ctx.stroke();
          ctx.globalAlpha = 1;
        },
        fore(ctx, cfg, far, ink) {
          // Wide sleeve that HANGS: find which way is "down" on screen in this rotated forearm frame
          const C = _xoCols(cfg);
          const col = far ? shadeHexColor(C.base, -0.14) : C.base;
          const m = ctx.getTransform();
          const rot = Math.atan2(m.b, m.a) * (m.a * m.d - m.b * m.c < 0 ? -1 : 1);
          const dx = Math.sin(rot), dy = Math.cos(rot);           // screen-down expressed in local coords
          const hang = (x, y, d) => [x + dx * d, y + dy * d];
          const top = [-4.6, 0.6], topR = [4.4, -0.2], wrist = [3.0, 13.6], wristL = [-2.6, 13.8];
          const bag = hang(-0.4, 12.0, 8.5), bagMid = hang(-1.6, 6.5, 6.0);
          const bagL = hang(-3.4, 9.0, 6.4); // back edge of the hanging bag
          const path = () => { // soft rounded sleeve bag: wrist opening -> round bottom -> back up to the elbow
            ctx.beginPath();
            ctx.moveTo(topR[0], topR[1]);
            ctx.quadraticCurveTo(4.4, 7.0, wrist[0], wrist[1]);
            ctx.bezierCurveTo(wrist[0] + dx * 3.5, wrist[1] + dy * 3.5, bag[0] + 2.6, bag[1] + 0.6, bag[0], bag[1]);
            ctx.bezierCurveTo(bag[0] - 2.8, bag[1] - 0.6, bagL[0] + dx * 1.5, bagL[1] + dy * 1.5, bagL[0], bagL[1]);
            ctx.quadraticCurveTo(top[0] + dx * 2.5 - 0.6, top[1] + dy * 2.5 + 2.0, top[0], top[1]);
            ctx.closePath();
          };
          // sheer under-layer, slightly longer
          ctx.fillStyle = C.under; ctx.globalAlpha = 0.35;
          ctx.beginPath();
          ctx.moveTo(topR[0], topR[1]);
          ctx.quadraticCurveTo(4.6, 7.0, wrist[0] + 0.4, wrist[1] + 0.6);
          const bag2 = hang(-0.6, 12.6, 11.0);
          ctx.quadraticCurveTo(wrist[0] + dx * 8, wrist[1] + dy * 8, bag2[0], bag2[1]);
          ctx.quadraticCurveTo(bagMid[0] - 3.2, bagMid[1] + 2.0, top[0], top[1]);
          ctx.closePath(); ctx.fill();
          ctx.globalAlpha = 1;
          ctx.fillStyle = col; path(); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.0; ctx.stroke();
          // trim band along the hanging hem + soft folds toward the hem
          ctx.strokeStyle = C.trim; ctx.lineWidth = 0.75;
          ctx.beginPath();
          const h0 = [wrist[0] - dx * 0.8 + dy * -0.6, wrist[1] - dy * 0.8];
          ctx.moveTo(h0[0], h0[1]); ctx.quadraticCurveTo(wrist[0] + dx * 5.2, wrist[1] + dy * 5.2, bag[0] - dx * 1.0, bag[1] - dy * 1.0);
          ctx.stroke();
          ctx.strokeStyle = ink; ctx.globalAlpha = 0.32; ctx.lineWidth = 0.7;
          ctx.beginPath();
          [[1.2, 4.0], [-0.6, 8.0]].forEach(([x, y]) => { const e = hang(x - 0.6, y + 2, 6.5); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + dx * 3, y + dy * 3, e[0], e[1]); });
          ctx.stroke(); ctx.globalAlpha = 1;
          // pale inner lining peeking out at the wrist opening
          ctx.fillStyle = far ? '#d6d0c4' : '#f4efe4';
          ctx.beginPath(); ctx.ellipse(wrist[0] - 1.6, wrist[1] + 0.2, 2.4, 0.8, 0.2, 0, Math.PI * 2); ctx.fill();
        },
        legs: { W: [5.8, 4.7, 4.6, 2.75], cloth: c => c.sec, hip: c => c.sec, thighBare: false, calfBare: false },
        shoe(ctx, cfg, ink) {
          const C = _xoCols(cfg);
          ctx.fillStyle = C.glow;
          ctx.beginPath(); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; ctx.moveTo(5.4, 1.8); ctx.arc(5.4 + Math.cos(a) * 0.9, 1.8 + Math.sin(a) * 0.9, 0.6, 0, Math.PI * 2); } ctx.fill();
          ctx.fillStyle = C.trim; ctx.beginPath(); ctx.arc(5.4, 1.8, 0.5, 0, Math.PI * 2); ctx.fill();
        }
      },

      // ==========================================================================
      // FEMALE 10: OFFICER GREATCOAT
      // ==========================================================================
      F10: {
        torso(ctx, cfg, r, skin, ink) {
          const C = _xoCols(cfg);
          const side = (pivX, ang, outerX, dOut, innerTop, innerHem, back) => _xoPanel(ctx, pivX, ang, () => {
            ctx.fillStyle = back ? C.dark : C.base;
            _xoPanelPath(ctx, -37, outerX, dOut, innerTop, innerHem, -13.5, 1.6);
            ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 1.05; ctx.stroke();
            _xoHemLine(ctx, outerX, dOut, innerHem, -13.5, 1.3, C.trim, 0.7);
            ctx.strokeStyle = ink; ctx.globalAlpha = 0.3; ctx.lineWidth = 0.7;
            const mid = (outerX + innerTop) / 2;
            ctx.beginPath(); ctx.moveTo(mid, -33); ctx.quadraticCurveTo(mid + dOut * 0.4, -24, mid + dOut * 0.7, -15); ctx.stroke();
            ctx.globalAlpha = 1;
          });
          side(-3.8, (r.legL_hip || 0) * 0.5, -7.8, -4.6, 0.6, 0.2, true);
          side(4.4, (r.legR_hip || 0) * 0.5, 8.6, 4.8, 2.6, 3.4, false);
          const cg = ctx.createLinearGradient(-9, -58, 12, -38);
          cg.addColorStop(0, C.dark); cg.addColorStop(0.5, C.base); cg.addColorStop(1, C.light);
          ctx.fillStyle = cg;
          _xoFemTop(ctx); ctx.fill();
          ctx.fillStyle = C.dark; ctx.globalAlpha = 0.3; _xoFemShadow(ctx); ctx.fill(); ctx.globalAlpha = 1;
          _xoBust(ctx, C.base);
          // Double-breasted front and buttons
          ctx.strokeStyle = ink; ctx.lineWidth = 0.85;
          ctx.beginPath(); ctx.moveTo(4.6, -59.6); ctx.quadraticCurveTo(5.4, -47, 4.6, -35.2); ctx.stroke();
          [[-55.4, 0], [-50.8, 0.4], [-45.6, 0.2], [-40.8, 0]].forEach(([y, d]) => { _xoButton(ctx, -0.8 + d, y, 0.95, C.trim, ink); _xoButton(ctx, 3.0 + d, y + 0.2, 0.95, C.trim, ink); });
          // Aiguillette
          [['-7.6,-50.2', 0], ['-6.2,-47.6', 1]].forEach(([c, k]) => {
            const [cx, cy] = c.split(',').map(Number);
            ctx.strokeStyle = C.trim; ctx.lineWidth = 1.0; ctx.setLineDash([]);
            ctx.beginPath(); ctx.moveTo(-7.6, -59.4); ctx.quadraticCurveTo(cx, cy, -1.0, -55.6 + k * 0.4); ctx.stroke();
            ctx.strokeStyle = shadeHexColor(C.trim, -0.4); ctx.setLineDash([0.7, 0.9]);
            ctx.beginPath(); ctx.moveTo(-7.6, -59.4); ctx.quadraticCurveTo(cx, cy, -1.0, -55.6 + k * 0.4); ctx.stroke();
          });
          ctx.setLineDash([]);
          // Cinched belt
          ctx.fillStyle = '#1b1410';
          ctx.beginPath();
          ctx.moveTo(-7.9, -37.6); ctx.quadraticCurveTo(0.4, -36.2, 8.6, -37.6);
          ctx.lineTo(8.4, -34.2); ctx.quadraticCurveTo(0.4, -32.8, -7.8, -34.2);
          ctx.closePath(); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 0.95; ctx.stroke();
          ctx.fillStyle = C.trim;
          ctx.beginPath(); ctx.roundRect(-0.8, -37.4, 3.0, 3.2, 0.5); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 0.6; ctx.stroke();
          ctx.fillStyle = '#1b1410'; ctx.fillRect(0.1, -36.4, 1.2, 1.3);
          // Stand collar
          ctx.fillStyle = C.sec;
          ctx.beginPath();
          ctx.moveTo(-4.8, -63.4); ctx.lineTo(5.2, -63.2); ctx.lineTo(6.0, -59.8);
          ctx.quadraticCurveTo(0.4, -58.4, -5.6, -60.0);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.stroke();
          ctx.strokeStyle = C.trim; ctx.lineWidth = 0.6;
          ctx.beginPath(); ctx.moveTo(-4.8, -62.8); ctx.lineTo(5.2, -62.6); ctx.stroke();
          ctx.fillStyle = C.glow;
          ctx.beginPath(); ctx.moveTo(4.0, -62.2); ctx.lineTo(4.8, -61.3); ctx.lineTo(4.0, -60.4); ctx.lineTo(3.2, -61.3); ctx.closePath(); ctx.fill();
          _xoFemTopOutline(ctx, ink);
        },
        detail: [],
        arm: { bareU: false, bareF: false, bell: false, uc: c => c.base, fc: c => c.base },
        upper(ctx, cfg, far, ink) { _xoEpaulette(ctx, _xoCols(cfg), ink, far, 0.82); },
        fore(ctx, cfg, far, ink) {
          const C = _xoCols(cfg);
          ctx.fillStyle = far ? shadeHexColor(C.sec, -0.14) : C.sec;
          ctx.beginPath(); ctx.moveTo(-3.1, 9.6); ctx.quadraticCurveTo(0, 10.5, 3.1, 9.6); ctx.lineTo(2.8, 13.6); ctx.quadraticCurveTo(0, 14.4, -2.8, 13.6); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 0.85; ctx.stroke();
          ctx.strokeStyle = C.trim; ctx.lineWidth = 0.55;
          ctx.beginPath(); ctx.moveTo(-3.0, 10.7); ctx.quadraticCurveTo(0, 11.6, 3.0, 10.7); ctx.stroke();
          if (!far) _xoButton(ctx, 1.2, 12.3, 0.55, C.trim, ink);
        },
        hand(ctx, cfg, ink) { _xoGlove(ctx, ink); },
        legs: { W: [5.8, 4.7, 4.6, 2.75], cloth: c => c.leg, hip: c => c.leg, thighBare: false, calfBare: false },
        calf(ctx, cfg, ink, W, sh) { _xoTallBoot(ctx, _xoCols(cfg), ink, W, sh, -0.6); }
      },

      // ==========================================================================
      // FEMALE 11: KUNG-FU TANG TOP
      // ==========================================================================
      F11: {
        torso(ctx, cfg, r, skin, ink) {
          const C = _xoCols(cfg);
          const sway = (r.coatFlare || 0) * 3;
          // Loose pants at the waist
          ctx.fillStyle = C.sec;
          ctx.beginPath();
          ctx.moveTo(-8.0, -36); ctx.lineTo(8.8, -36);
          ctx.quadraticCurveTo(10.2, -31, 9.8, -26); ctx.quadraticCurveTo(0.6, -24.4, -9.0, -26);
          ctx.quadraticCurveTo(-9.4, -31, -8.0, -36);
          ctx.closePath(); ctx.fill();
          // Tunic hem below the waist with a side slit
          const tg = ctx.createLinearGradient(-9, -58, 12, -38);
          tg.addColorStop(0, C.dark); tg.addColorStop(0.5, C.base); tg.addColorStop(1, C.light);
          ctx.fillStyle = tg;
          ctx.beginPath();
          ctx.moveTo(-7.8, -36.5); ctx.lineTo(8.4, -36.5);
          ctx.quadraticCurveTo(9.4, -32, 9.6, -28.2); ctx.lineTo(6.6, -28.6); ctx.lineTo(6.0, -32.4);
          ctx.lineTo(5.4, -28.4); ctx.quadraticCurveTo(-1.8, -27.4, -8.8, -28.2);
          ctx.quadraticCurveTo(-8.6, -32, -7.8, -36.5);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.0; ctx.stroke();
          ctx.strokeStyle = C.trim; ctx.lineWidth = 0.55;
          ctx.beginPath(); ctx.moveTo(-8.6, -29.2); ctx.quadraticCurveTo(-1.8, -28.4, 5.3, -29.4); ctx.moveTo(6.6, -29.6); ctx.lineTo(9.4, -29.2); ctx.stroke();
          // Sleeveless fitted top (the arms are bare)
          ctx.fillStyle = tg;
          _xoFemTop(ctx); ctx.fill();
          ctx.fillStyle = C.dark; ctx.globalAlpha = 0.3; _xoFemShadow(ctx); ctx.fill(); ctx.globalAlpha = 1;
          _xoBust(ctx, C.base);
          // Diagonal (pipa) opening with piping and frog buttons
          ctx.strokeStyle = C.trim; ctx.lineWidth = 0.8;
          ctx.beginPath(); ctx.moveTo(0.6, -60.4); ctx.quadraticCurveTo(5.2, -58.6, 8.8, -53.2); ctx.lineTo(8.6, -37); ctx.stroke();
          ctx.strokeStyle = ink; ctx.lineWidth = 0.6;
          ctx.beginPath(); ctx.moveTo(0.6, -59.8); ctx.quadraticCurveTo(5.0, -58.0, 8.4, -52.8); ctx.stroke();
          _xoFrog(ctx, 3.4, -58.4, C.trim, ink, 0.8, 0.5);
          _xoFrog(ctx, 6.6, -55.6, C.trim, ink, 0.8, 0.9);
          _xoFrog(ctx, 8.2, -49.0, C.trim, ink, 0.8, 1.5);
          _xoFrog(ctx, 8.2, -43.6, C.trim, ink, 0.8, 1.5);
          // Plum-blossom embroidery
          [[-4.2, -44.6, 1], [-2.4, -41.6, 0.75]].forEach(([x, y, s]) => {
            ctx.fillStyle = C.glow;
            ctx.beginPath(); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 - 0.3; ctx.moveTo(x, y); ctx.arc(x + Math.cos(a) * 0.95 * s, y + Math.sin(a) * 0.95 * s, 0.62 * s, 0, Math.PI * 2); } ctx.fill();
            ctx.fillStyle = C.trim; ctx.beginPath(); ctx.arc(x, y, 0.42 * s, 0, Math.PI * 2); ctx.fill();
          });
          ctx.strokeStyle = shadeHexColor(C.base, -0.4); ctx.lineWidth = 0.5;
          ctx.beginPath(); ctx.moveTo(-6.4, -47.4); ctx.quadraticCurveTo(-4.8, -45.6, -4.2, -44.6); ctx.moveTo(-4.2, -44.6); ctx.quadraticCurveTo(-3, -43.2, -2.4, -41.6); ctx.stroke();
          // High mandarin collar
          ctx.fillStyle = shadeHexColor(C.base, -0.1);
          ctx.beginPath();
          ctx.moveTo(-4.4, -63.6); ctx.lineTo(5.0, -63.4); ctx.lineTo(5.8, -60.2);
          ctx.quadraticCurveTo(0.6, -58.8, -5.2, -60.4);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.stroke();
          ctx.strokeStyle = C.trim; ctx.lineWidth = 0.55;
          ctx.beginPath(); ctx.moveTo(-4.4, -63.0); ctx.lineTo(5.0, -62.8); ctx.stroke();
          _xoFrog(ctx, 0.6, -61.6, C.trim, ink, 0.7);
          // Sash with tails
          ctx.fillStyle = C.glow;
          ctx.beginPath();
          ctx.moveTo(-8.0, -38.4); ctx.quadraticCurveTo(0.4, -37.0, 8.6, -38.4);
          ctx.lineTo(8.4, -34.6); ctx.quadraticCurveTo(0.4, -33.2, -7.9, -34.6);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 0.95; ctx.stroke();
          _xoSashKnot(ctx, -5.6, -36.4, C.glow, ink, 9, sway);
          _xoFemTopOutline(ctx, ink);
        },
        detail: [],
        arm: { bareU: true, bareF: true, bell: false },
        fore(ctx, cfg, far, ink) { _xoWraps(ctx, _xoCols(cfg).leg, ink, far, 7.4, 13.6, 3.0, 2.6); },
        legs: { W: [6.6, 5.8, 5.3, 2.9], cloth: c => c.sec, hip: c => c.sec, thighBare: false, calfBare: false },
        thigh(ctx, cfg, ink) { _xoThighFolds(ctx, ink, 2); },
        calf(ctx, cfg, ink, W, sh) { _xoAnkleBand(ctx, _xoCols(cfg).leg, ink, W, sh, 12.2); },
        shoe(ctx, cfg, ink) { _xoWhiteSole(ctx, ink); }
      }
    };
