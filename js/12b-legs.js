    // ============================================================================
    // 12B. MODULAR 2D ANIME PUPPET LEGS (THIGH, CALF & SHOE SEGMENTS + OUTFIT HOOKS)
    // ============================================================================
    function drawArticulatedLegs(ctx, cfg, isFemale, r, skin, ink) {
      const id = cfg.outfitId || 0;
      const sec = cfg.secondaryColor || cfg.outfitColor;
      const legCol = cfg.legwearColor || (isFemale && (id === 5 || id === 6) ? '#ffffff' : sec);
      let cloth, thighBare = false, calfBare = false, hi = false, W;
      if (isFemale) {
        const tights = id === 1 || id === 3 || id === 6;
        hi = id === 0 || id === 4 || id === 5 || id === 7;
        cloth = legCol; thighBare = !tights; calfBare = !(tights || hi); W = [5.8, 4.7, 4.6, 2.75];
      } else {
        cloth = id === 1 ? (cfg.secondaryColor || '#121217') : sec;
        W = id === 5
          ? [8.4, 9.0, 8.8, 5.8]
          : (id === 7
            ? [6.1, 5.1, 4.7, 3.3] // Asura Monk: slimmer trousers & shin-wraps (was baggy 7.4/6.6/6.2/3.8)
            : (id < 2
            ? [7.4, 6.6, 6.2, 3.8]
            : (id === 2
              ? [6.0, 4.7, 4.7, 3.3]
              : (id === 3 ? [7.4, 6.4, 5.4, 3.7]   // Hanfu: loose trousers into tall boots
              : (id === 4 ? [7.3, 6.1, 4.4, 3.2]   // Shinobi: baggy tattsuke-bakama thighs, wrapped narrow shins
              : (id === 6 ? [6.9, 5.2, 5.0, 3.5] : [6.8, 5.6, 5.1, 3.5]))))));
      }
      const XO = extraOutfit(cfg, isFemale); // outfits 8..11 (js/12o-extra-outfits.js)
      if (XO && XO.legs) {
        const XC = _xoCols(cfg);
        W = XO.legs.W.slice();
        if (XO.legs.cloth) cloth = XO.legs.cloth(XC);
        thighBare = !!XO.legs.thighBare; calfBare = !!XO.legs.calfBare; hi = false;
      }
      const shoe = cfg.footwearColor || (isFemale
        ? (id === 1 ? '#3b231e' : (id === 5 ? '#b91c1c' : '#181422'))
        : (id === 1 ? '#0c0c12' : (id === 5 ? '#ffffff' : (id === 2 ? '#291a16' : '#181422'))));

      // Seamless pelvic/hip under-bridge so legs never show a gap at the groin/hip socket
      const hipBridgeCol = (XO && XO.legs) ? XO.legs.hip(_xoCols(cfg)) : isFemale
        ? ((id === 1 || id === 3 || id === 0 || id === 5 || id === 6 || id === 7) ? sec : cfg.outfitColor)
        : (id === 1 ? (cfg.secondaryColor || '#121217') : sec);
      ctx.save();
      ctx.fillStyle = shadeHexColor(hipBridgeCol, -0.12);
      ctx.beginPath();
      ctx.ellipse(0.4, -27.5, isFemale ? 7.8 : 8.8, 4.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // BODY V2: the back leg sits a bit further forward so its (longer-legged) foot hides behind the front shoe
      // instead of its heel poking out behind it
      [{ hx: _bv ? 7.5 : 5, hy: -28, h: r.legR_hip, k: r.legR_knee, a: r.legR_ankle, b: 1 },
       { hx: -4.2, hy: -27, h: r.legL_hip, k: r.legL_knee, a: r.legL_ankle, b: 0 }].forEach(L => {
        _artFarLimb = !!L.b; // back leg stays in shadow (art-upgrade rim light skipped)
        const sh = L.b ? -0.15 : 0;
        const tc = shadeHexColor(thighBare ? skin.base : cloth, sh);
        const cc = shadeHexColor(calfBare ? skin.base : cloth, sh);
        ctx.save();
        ctx.translate(L.hx, L.hy);
        ctx.rotate(L.h);
        const bvL = _bv ? _bv.L : 1;
        if (_bv) { ctx.save(); ctx.scale(_bv.Wl, bvL); } // BODY V2: longer, slimmer thigh

        // Hip joint weld circle (unstroked) to blend thigh into pelvis
        ctx.fillStyle = tc;
        ctx.beginPath();
        ctx.arc(0, 0, W[0] * 0.96, 0, Math.PI * 2);
        ctx.fill();
        // outer hip edge inked (front leg: +x side, back leg: -x side), closing the gap between the waist
        // outline and the thigh outline; the top of the arc is hidden under the torso drawn later
        ctx.strokeStyle = ink; ctx.lineWidth = 1.45; ctx.lineCap = 'round';
        ctx.beginPath();
        if (L.hx > 0) ctx.arc(0, 0, W[0], -Math.PI * 0.5, 0); else ctx.arc(0, 0, W[0], Math.PI, Math.PI * 1.5);
        ctx.stroke();

        // 1. THIGH SEGMENT (Open-cap seamless stroke)
        _ov2Seg = 'thigh'; _ov2Far = !!L.b;
        _limb(ctx, 17.5, W[0], W[1], 1.45, tc, ink, thighBare, true);
        _ov2Seg = null;

        if (isFemale) {
          // Female thigh-high stocking lower-thigh fill & curved garter cuff band (Zettai Ryouiki on outfits 0, 4, 5, 7)
          if (hi) {
            const cuffY = (id === 4 || id === 7) ? 7.8 : 10.2;
            const stCol = shadeHexColor(cloth, -0.06 + sh);
            ctx.fillStyle = stCol;
            ctx.beginPath();
            ctx.moveTo(-W[1] - 0.55, cuffY);
            ctx.quadraticCurveTo(0, cuffY + 1.2, W[1] + 0.55, cuffY);
            ctx.bezierCurveTo(W[1] + 0.3, 13.5, W[1] + 0.1, 16.0, W[1], 17.6);
            ctx.quadraticCurveTo(0, 19.0, -W[1], 17.6);
            ctx.bezierCurveTo(-W[1] - 0.1, 16.0, -W[1] - 0.3, 13.5, -W[1] - 0.55, cuffY);
            ctx.closePath();
            ctx.fill();

            // Curved stocking top trim band (no boxy rect)
            ctx.fillStyle = (id === 5 || id === 7) ? cfg.glowColor : cfg.trimColor;
            ctx.beginPath();
            ctx.moveTo(-W[1] - 0.65, cuffY - 0.5);
            ctx.quadraticCurveTo(0, cuffY + 0.8, W[1] + 0.65, cuffY - 0.5);
            ctx.lineTo(W[1] + 0.55, cuffY + 1.3);
            ctx.quadraticCurveTo(0, cuffY + 2.5, -W[1] - 0.55, cuffY + 1.3);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = ink;
            ctx.lineWidth = 1.0;
            ctx.stroke();

            // Outfit 7 (Gothic Rose Corset): Criss-cross garter straps & rose bow on front thigh
            if (id === 7 && !L.b) {
              ctx.strokeStyle = cfg.trimColor;
              ctx.lineWidth = 0.95;
              ctx.beginPath();
              ctx.moveTo(-2.5, 1.5); ctx.lineTo(1.8, cuffY - 0.4);
              ctx.moveTo(2.5, 1.5); ctx.lineTo(-1.8, cuffY - 0.4);
              ctx.stroke();
              ctx.fillStyle = cfg.glowColor;
              ctx.beginPath();
              ctx.arc(0.4, cuffY + 0.3, 1.5, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          // Soft tapered specular highlight on front thigh
          if (!L.b) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
            ctx.beginPath();
            ctx.ellipse(1.6, 7.8, 0.85, 4.4, 0.04, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          // Male per-outfit thigh details
          if (id === 0) {
            // Urban Techwear: Curved side cargo pocket + neon piping curve
            ctx.fillStyle = shadeHexColor(tc, -0.18);
            ctx.beginPath();
            ctx.moveTo(-4.6, 4.2);
            ctx.quadraticCurveTo(2.2, 3.8, 4.6, 5.2);
            ctx.quadraticCurveTo(5.0, 10.8, 3.8, 13.5);
            ctx.quadraticCurveTo(-1.2, 14.0, -4.3, 12.6);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = ink;
            ctx.lineWidth = 1.0;
            ctx.stroke();

            ctx.strokeStyle = cfg.glowColor;
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo(-3.5, 6.2);
            ctx.quadraticCurveTo(0, 6.7, 3.4, 6.8);
            ctx.stroke();
          } else if (id === 2) {
            // Academy Slacks: Soft tailored trouser crease curve
            ctx.strokeStyle = shadeHexColor(tc, 0.16);
            ctx.lineWidth = 0.85;
            ctx.beginPath();
            ctx.moveTo(1.4, 0.5);
            ctx.quadraticCurveTo(1.2, 8.5, 0.9, 16.5);
            ctx.stroke();
          } else if (id === 3 || id === 4) {
            // Hanfu trousers / Shinobi bakama: soft vertical folds of loose cloth
            ctx.strokeStyle = ink; ctx.globalAlpha = 0.38; ctx.lineWidth = 0.75;
            ctx.beginPath();
            ctx.moveTo(-1.6, 2.0); ctx.quadraticCurveTo(-2.4, 9.0, -1.4, 16.0);
            if (id === 4) { ctx.moveTo(2.8, 4.0); ctx.quadraticCurveTo(3.4, 10.0, 2.6, 16.4); }
            ctx.stroke();
            ctx.globalAlpha = 1;
          } else if (id === 5) {
            // Sovereign Silk Haori: Flowing Hakama pleats
            ctx.strokeStyle = ink;
            ctx.lineWidth = 0.95;
            ctx.beginPath();
            ctx.moveTo(-2.4, 0.5); ctx.quadraticCurveTo(-3.0, 9.0, -3.5, 16.8);
            ctx.moveTo(1.8, 0.5); ctx.quadraticCurveTo(2.2, 9.0, 2.6, 16.8);
            ctx.stroke();
          } else if (id === 6) {
            // Executive Tailored Suit: Pressed formal dress-slacks center crease & watch-pocket welt
            ctx.strokeStyle = shadeHexColor(tc, 0.18);
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(1.2, 0.2);
            ctx.quadraticCurveTo(1.1, 8.5, 0.8, 16.8);
            ctx.stroke();
            ctx.strokeStyle = ink;
            ctx.lineWidth = 0.85;
            ctx.beginPath();
            ctx.moveTo(-2.8, 2.2);
            ctx.lineTo(1.4, 3.0);
            ctx.stroke();
          } else if (id === 7) {
            // Asura Monk Garb: Gathered baggy monk trousers with sacred cord wrap
            ctx.strokeStyle = ink;
            ctx.lineWidth = 0.95;
            ctx.beginPath();
            ctx.moveTo(-2.6, 2.0); ctx.quadraticCurveTo(-1.2, 9.5, -2.2, 16.2);
            ctx.moveTo(2.2, 2.0); ctx.quadraticCurveTo(3.0, 9.5, 1.6, 16.2);
            ctx.stroke();
          }
        }

        if (XO && XO.thigh) XO.thigh(ctx, cfg, ink, W, tc, sh, L.b);

        // 2. LOWER LEG / CALF SEGMENT (Welded knee joint + anatomical gastrocnemius S-curve)
        if (_bv) ctx.restore();
        ctx.translate(0, 16.5 * bvL);
        ctx.rotate(L.k);
        if (_bv) { ctx.save(); ctx.scale(_bv.Wl, bvL); } // BODY V2: longer, slimmer calf
        // Seamless knee bridge fill + subtle patella contour tick
        ctx.fillStyle = cc;
        ctx.beginPath();
        ctx.ellipse(0, 0.2, W[1] * 0.96, W[1] * 0.85, 0, 0, Math.PI * 2);
        ctx.fill();

        _ov2Seg = 'calf';
        _limb(ctx, 17.5, W[1] * 0.96, W[3], isFemale ? 1.55 : 1.2, cc, ink, calfBare, false);
        _ov2Seg = null;

        // Delicate hand-drawn anime knee dimple line instead of a closed circle (classic body only)
        if (!_bv) {
        ctx.strokeStyle = ink;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.arc(0.8, 0.6, 1.8, -0.6, 1.1);
        ctx.stroke();
        }

        if (isFemale) {
          if (!L.b) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.44)';
            ctx.beginPath();
            ctx.ellipse(1.0, 7.2, 0.7, 3.8, 0.03, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          // Male per-outfit calf details (Curved ankle cuffs & greaves)
          if (id === 0 || id === 1) {
            ctx.fillStyle = id === 1 ? shadeHexColor(cloth, -0.25) : (cfg.legwearColor || '#14121f');
            ctx.beginPath();
            ctx.moveTo(-W[3] - 0.6, 12.4);
            ctx.quadraticCurveTo(0, 13.5, W[3] + 0.6, 12.4);
            ctx.bezierCurveTo(W[3] + 0.4, 14.8, W[3] + 0.2, 16.2, W[3], 17.2);
            ctx.quadraticCurveTo(0, 18.2, -W[3], 17.2);
            ctx.bezierCurveTo(-W[3] - 0.2, 16.2, -W[3] - 0.4, 14.8, -W[3] - 0.6, 12.4);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = ink;
            ctx.lineWidth = 1.05;
            ctx.stroke();
          } else if (id === 3) {
            // Immortal Hanfu Robe: tall cloth boot shaft (xue) with a trim band at the top
            const boot = shadeHexColor(cfg.footwearColor || '#181422', sh);
            ctx.fillStyle = boot;
            ctx.beginPath();
            ctx.moveTo(-W[3] - 1.3, 6.0);
            ctx.quadraticCurveTo(0, 7.2, W[3] + 1.3, 6.0);
            ctx.bezierCurveTo(W[3] + 0.9, 10.5, W[3] + 0.5, 14.5, W[3] + 0.3, 17.6);
            ctx.quadraticCurveTo(0, 18.6, -W[3] - 0.3, 17.6);
            ctx.bezierCurveTo(-W[3] - 0.5, 14.5, -W[3] - 0.9, 10.5, -W[3] - 1.3, 6.0);
            ctx.closePath(); ctx.fill();
            ctx.strokeStyle = ink; ctx.lineWidth = 1.05; ctx.stroke();
            ctx.strokeStyle = cfg.trimColor; ctx.lineWidth = 0.9;
            ctx.beginPath(); ctx.moveTo(-W[3] - 1.1, 7.4); ctx.quadraticCurveTo(0, 8.6, W[3] + 1.1, 7.4); ctx.stroke();
          } else if (id === 4) {
            // Shinobi Shozoku: kyahan shin wraps with diagonal binding and tie cords below the knee
            const wrap = shadeHexColor(cfg.legwearColor || '#2a2438', sh);
            ctx.fillStyle = wrap;
            ctx.beginPath();
            ctx.moveTo(-W[2] - 0.5, 2.6);
            ctx.quadraticCurveTo(0, 3.6, W[2] + 0.5, 2.6);
            ctx.bezierCurveTo(W[2] + 0.2, 8.5, W[3] + 0.5, 13.5, W[3] + 0.3, 17.2);
            ctx.quadraticCurveTo(0, 18.0, -W[3] - 0.3, 17.2);
            ctx.bezierCurveTo(-W[3] - 0.5, 13.5, -W[2] - 0.2, 8.5, -W[2] - 0.5, 2.6);
            ctx.closePath(); ctx.fill();
            ctx.strokeStyle = shadeHexColor(wrap, (cfg.legwearColor || '').toLowerCase() === '#ffffff' ? -0.3 : 0.28); ctx.lineWidth = 0.6;
            ctx.beginPath();
            for (let y = 4.6; y < 16.5; y += 2.0) { ctx.moveTo(-W[2], y); ctx.lineTo(W[2] - 0.4, y + 1.4); }
            ctx.stroke();
            ctx.strokeStyle = ink; ctx.lineWidth = 1.0;
            ctx.beginPath(); ctx.moveTo(-W[2] - 0.5, 2.6); ctx.quadraticCurveTo(0, 3.6, W[2] + 0.5, 2.6); ctx.stroke();
            ctx.strokeStyle = cfg.trimColor; ctx.lineWidth = 0.7;
            ctx.beginPath();
            ctx.moveTo(-W[2] - 0.3, 4.2); ctx.quadraticCurveTo(0, 5.2, W[2] + 0.3, 4.2);
            ctx.moveTo(W[2] + 0.2, 4.3); ctx.lineTo(W[2] + 1.6, 6.6);
            ctx.stroke();
          } else if (id === 5) {
            // Sovereign Haori: Hakama calf pleats + curved Tabi ankle sock
            ctx.strokeStyle = ink;
            ctx.lineWidth = 0.95;
            ctx.beginPath();
            ctx.moveTo(-2.2, 1.0); ctx.lineTo(-2.6, 13.5);
            ctx.moveTo(1.6, 1.0); ctx.lineTo(2.0, 13.5);
            ctx.stroke();
            ctx.fillStyle = cfg.legwearColor || '#ffffff';
            ctx.beginPath();
            ctx.moveTo(-W[3] + 0.6, 13.6);
            ctx.quadraticCurveTo(0, 14.4, W[3] - 0.6, 13.6);
            ctx.lineTo(W[3] - 0.8, 17.5);
            ctx.quadraticCurveTo(0, 18.2, -W[3] + 0.8, 17.5);
            ctx.closePath();
            ctx.fill();
          } else if (id === 6) {
            // Executive Tailored Suit: Tapered dress trouser lower leg, pressed crease & cuffed hem
            ctx.strokeStyle = shadeHexColor(cc, 0.18);
            ctx.lineWidth = 0.85;
            ctx.beginPath();
            ctx.moveTo(0.8, 0.5);
            ctx.lineTo(0.6, 14.5);
            ctx.stroke();
            // Tailored trouser turn-up cuff at ankle
            ctx.fillStyle = shadeHexColor(cc, -0.14);
            ctx.beginPath();
            ctx.moveTo(-W[3] - 0.3, 14.2);
            ctx.quadraticCurveTo(0, 15.0, W[3] + 0.3, 14.2);
            ctx.lineTo(W[3] + 0.2, 16.8);
            ctx.quadraticCurveTo(0, 17.6, -W[3] - 0.2, 16.8);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = ink;
            ctx.lineWidth = 1.0;
            ctx.stroke();
          } else if (id === 7) {
            // Asura Monk Garb: Criss-crossed Kyahan cloth shin-wraps & crimson/glow ankle cord
            ctx.fillStyle = cfg.legwearColor || '#f8fafc';
            ctx.beginPath();
            ctx.moveTo(-W[1] + 0.3, 3.8);
            ctx.quadraticCurveTo(0, 5.0, W[1] - 0.3, 3.8);
            ctx.lineTo(W[3] + 0.2, 16.8);
            ctx.quadraticCurveTo(0, 17.8, -W[3] - 0.2, 16.8);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = ink;
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(-3.4, 6.2); ctx.lineTo(3.4, 9.5);
            ctx.moveTo(3.4, 6.5); ctx.lineTo(-3.4, 10.0);
            ctx.moveTo(-3.1, 10.8); ctx.lineTo(3.1, 14.0);
            ctx.moveTo(3.1, 11.0); ctx.lineTo(-3.1, 14.4);
            ctx.stroke();
            ctx.strokeStyle = cfg.glowColor;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(-W[3] - 0.3, 5.0);
            ctx.quadraticCurveTo(0, 6.0, W[3] + 0.3, 5.0);
            ctx.stroke();
          }
        }

        if (XO && XO.calf) XO.calf(ctx, cfg, ink, W, sh, L.b);

        // 3. ANKLE & CURVED FOOTWEAR SEGMENT (No rectangular sole blocks)
        if (_bv) ctx.restore();
        ctx.translate(0, 17 * bvL);
        ctx.rotate(L.a);
        const upToe = (!isFemale && id === 3) ? -1.3 : 0;
        const shoeBase = shadeHexColor(shoe, sh);
        const shoeGrad = ctx.createLinearGradient(-3.6, -2, 8.5, 4.6);
        shoeGrad.addColorStop(0, shadeHexColor(shoeBase, 0.14));
        shoeGrad.addColorStop(0.6, shoeBase);
        shoeGrad.addColorStop(1, shadeHexColor(shoeBase, -0.25));

        ctx.fillStyle = shoeGrad;
        ctx.beginPath();
        ctx.moveTo(-3.4, -1.6);
        ctx.bezierCurveTo(-4.0, 1.2, -4.1, 3.6, -3.2, 4.5);
        ctx.quadraticCurveTo(2.4, 5.1, 8.0, 4.4);
        ctx.bezierCurveTo(9.8, 4.1, 9.8, 2.2 + upToe, 7.6, 1.2 + upToe);
        ctx.bezierCurveTo(5.2, 0.1, 3.5, -0.8, 2.8, -1.6);
        ctx.quadraticCurveTo(0, -1.1, -3.4, -1.6);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.28;
        ctx.stroke();

        // Curved Sole Contour & Footwear Accents
        if (!isFemale && (id === 0 || id === 1)) {
          ctx.fillStyle = id === 1 ? '#1a1a24' : cfg.glowColor;
          ctx.beginPath();
          ctx.moveTo(-1.2, 0.6); ctx.quadraticCurveTo(2.6, 0.3, 5.2, 2.2); ctx.lineTo(1.2, 2.5);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = id === 1 ? '#07070b' : '#f8fafc';
          ctx.beginPath();
          ctx.moveTo(-3.5, 3.3);
          ctx.quadraticCurveTo(2.4, 3.8, 8.5, 3.2);
          ctx.quadraticCurveTo(8.8, 4.5, 7.8, 4.7);
          ctx.quadraticCurveTo(2.2, 5.1, -3.3, 4.6);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = ink;
          ctx.lineWidth = 0.95;
          ctx.stroke();
        } else if (!isFemale && id === 5) {
          ctx.strokeStyle = cfg.glowColor;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(0.2, -0.4); ctx.quadraticCurveTo(3.4, 0.8, 5.6, 3.3);
          ctx.stroke();
          ctx.fillStyle = '#1c1412';
          ctx.beginPath();
          ctx.moveTo(-3.5, 3.4);
          ctx.quadraticCurveTo(2.4, 3.9, 8.2, 3.4);
          ctx.quadraticCurveTo(8.0, 4.7, -3.3, 4.7);
          ctx.closePath();
          ctx.fill();
        } else {
          if (!isFemale && id === 4) {
            // Jika-tabi split toe
            ctx.strokeStyle = ink; ctx.lineWidth = 0.9;
            ctx.beginPath(); ctx.moveTo(6.4, 1.0); ctx.quadraticCurveTo(7.0, 2.4, 6.8, 3.6); ctx.stroke();
          }
          ctx.fillStyle = (!isFemale && id === 3) ? '#ece6d6' : '#0c0912';
          ctx.beginPath();
          ctx.moveTo(-3.4, 3.4);
          ctx.quadraticCurveTo(2.4, 3.9, 8.2, 3.3);
          ctx.quadraticCurveTo(8.4, 4.5, 7.6, 4.6);
          ctx.quadraticCurveTo(2.2, 5.0, -3.2, 4.5);
          ctx.closePath();
          ctx.fill();
        }
        if (_bv && !isFemale && typeof bodyV2Foot === 'function') bodyV2Foot(ctx, shoeBase, ink, upToe); // BODY V2 (12zb)
        if (XO && XO.shoe) XO.shoe(ctx, cfg, ink, sh);
        ctx.restore();
      });
    }
