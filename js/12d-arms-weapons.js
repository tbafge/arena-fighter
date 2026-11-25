    // ============================================================================
    // 12D. MODULAR ANIME ARMS (SHOULDER PAULDRON/EPAULETTE, FOREARM CUFF & HANDS)
    // ============================================================================
    // Smooth tapered organic limb: seamless cylindrical gradient + open joint caps so limbs flow without dark dividing seams
    let _limbFadeTop = 0;
    // idle pose "whip draped over the shoulder": the lash is drawn after the arm (on top of the shoulder), in the hand frame
    let _whipShoulderM = null, _whipDrapeLater = null;
    function _limb(ctx, len, w0, w1, bul, fill, ink, isSkin = false, openBottom = false) {
      const wm = Math.max(w0, w1) + bul;
      const p = new Path2D();
      p.moveTo(-w0, 0);
      p.bezierCurveTo(-wm, len * .32, -w1 - bul * .48, len * .72, -w1, len);
      p.quadraticCurveTo(0, len + w1 * .52, w1, len);
      p.bezierCurveTo(w1 + bul * .48, len * .72, wm, len * .32, w0, 0);
      p.quadraticCurveTo(0, -w0 * .34, -w0, 0);
      p.closePath();

      // Cylindrical 3D anime form gradient across limb width
      const cg = ctx.createLinearGradient(-wm, 0, wm, 0);
      cg.addColorStop(0, shadeHexColor(fill, isSkin ? -.20 : -.28));
      cg.addColorStop(0.36, shadeHexColor(fill, isSkin ? -.06 : -.10));
      cg.addColorStop(0.72, fill);
      cg.addColorStop(1, shadeHexColor(fill, isSkin ? .08 : .12));
      ctx.fillStyle = cg;
      ctx.fill(p);

      ctx.save();
      ctx.clip(p);
      // Soft cel-shadow band on the back edge
      ctx.fillStyle = shadeHexColor(fill, isSkin ? -.15 : -.24);
      ctx.fillRect(-wm - 1, -3, wm * .78, len + 6);
      // Smooth specular highlight ribbon along the front muscle curve
      ctx.strokeStyle = isSkin ? 'rgba(255,255,255,.36)' : 'rgba(255,255,255,.24)';
      ctx.lineWidth = isSkin ? 1.35 : 1.05;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(w0 * .42, 1.5);
      ctx.quadraticCurveTo(wm * .52, len * .42, w1 * .38, len - 2);
      ctx.stroke();
      drawMaleLimbDetail(ctx, len, w0, w1, wm, fill, isSkin);
      if (typeof outfitV2Limb === 'function') outfitV2Limb(ctx, len, w0, w1, wm, fill, isSkin); // OUTFITS V2 (12zd)
      ctx.restore();

      // Stroke ONLY the left and right outer contours (never stroke across the top/bottom joint sockets!)
      // _limbFadeTop: the contour fades in over the first few units (a bent elbow then shows no line across the upper arm)
      if (_limbFadeTop) {
        const fg = ctx.createLinearGradient(0, 0, 0, _limbFadeTop);
        fg.addColorStop(0, 'rgba(27, 20, 36, 0)'); fg.addColorStop(1, ink);
        ctx.strokeStyle = fg;
      } else ctx.strokeStyle = ink;
      ctx.lineWidth = 1.28;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-w0, 0.4);
      ctx.bezierCurveTo(-wm, len * .32, -w1 - bul * .48, len * .72, -w1, openBottom ? len - 0.5 : len);
      ctx.moveTo(w0, 0.4);
      ctx.bezierCurveTo(wm, len * .32, w1 + bul * .48, len * .72, w1, openBottom ? len - 0.5 : len);
      ctx.stroke();
    }

    function _arm(ctx, cfg, isFemale, r, skin, ink, far, classId, animT, slash) {
      _artFarLimb = !!far;
      const id = cfg.outfitId || 0, m = !isFemale;
      let bareU = isFemale ? (id === 2 || id === 4 || id === 6 || id === 7) : (id === 1 || (id === 7 && far));
      let bareF = isFemale ? (id === 2 || id === 4 || id === 6) : (id === 1 || id === 2 || id === 5 || id === 6 || id === 7); // male 6: sleeves rolled -> bare forearm
      const sec = cfg.secondaryColor || '#1e1b2e';
      let uc = bareU ? skin.base : ((m && id === 6) ? (cfg.underShirtColor || '#f8fafc') : cfg.outfitColor); // male 6: dress-shirt sleeve
      let fc = bareF ? skin.base : ((isFemale && (id === 4 || id === 7)) ? sec : cfg.outfitColor);
      if (far) { uc = shadeHexColor(uc, -.14); fc = shadeHexColor(fc, -.14); }
      let bell = (m && (id === 5 || id === 3));
      const XO = extraOutfit(cfg, isFemale); // outfits 8..11 (js/12o-extra-outfits.js)
      if (XO && XO.arm) {
        const XC = _xoCols(cfg), XA = XO.arm;
        bareU = !!XA.bareU; bareF = !!XA.bareF; bell = !!XA.bell;
        uc = bareU ? skin.base : (XA.uc ? XA.uc(XC) : cfg.outfitColor);
        fc = bareF ? skin.base : (XA.fc ? XA.fc(XC) : cfg.outfitColor);
        if (far) { uc = shadeHexColor(uc, -.14); fc = shadeHexColor(fc, -.14); }
      }
      // WEAPON LAYER: drawn FIRST (in front of torso/legs/etc. already on canvas, but BEHIND the upper arm,
      // forearm and hand drawn below). We replay the same shoulder -> elbow -> wrist transform chain to place it.
      if (!far) {
        ctx.save();
        ctx.translate(m ? -9.5 : -6.8, m ? -58.8 : -57.0);
        ctx.rotate(r.armFront_shoulder);
        ctx.translate(0, 13.5);
        ctx.rotate(r.armFront_elbow);
        ctx.translate(0, 14.2);
        ctx.rotate(r.wristAngle);
        _weaponSkin = cfg.weaponSkin || 0;
        drawClassWeapon(ctx, classId, cfg.trimColor, cfg.glowColor, animT, ink, slash);
        _weaponSkin = 0;
        ctx.restore();
      }

      ctx.save();
      ctx.translate(far ? (m ? 9.2 : 7.2) : (m ? -9.5 : -6.8), m ? -58.8 : -57.0);
      ctx.rotate(far ? r.armBack_shoulder : r.armFront_shoulder);

      // Shoulder socket weld circle so arm blends seamlessly into torso deltoid without hunching up
      ctx.fillStyle = uc;
      ctx.beginPath();
      ctx.arc(0, 1.0, (m ? 4.2 : 3.2) * ((XO && XO.arm && XO.arm.bulk) || 1), 0, Math.PI * 2);
      ctx.fill();

      // 1. UPPER ARM SEGMENT + PER-OUTFIT HOOKS
      const bulk = (XO && XO.arm && XO.arm.bulk) || 1; // extra-muscular outfits (js/12x)
      _ov2Seg = 'upper'; _ov2Far = !!far;
      if (!far) _whipShoulderM = ctx.getTransform();
      _limb(ctx, 14.2, (m ? 4.6 : 3.6) * bulk, bell ? 7.6 : (m ? 3.8 : 3.1) * bulk, (m ? 1.4 : .8) * bulk, uc, ink, bareU, true);
      _ov2Seg = null;

      if (m) {
        if (id === 0 && !far) {
          // Urban Techwear: Curved neon armband wrapping around upper arm
          ctx.fillStyle = cfg.glowColor;
          ctx.beginPath();
          ctx.moveTo(-4.8, 3.8);
          ctx.quadraticCurveTo(0, 4.8, 4.8, 3.8);
          ctx.lineTo(4.6, 5.7);
          ctx.quadraticCurveTo(0, 6.7, -4.6, 5.7);
          ctx.closePath();
          ctx.fill();
        } else if (id === 1 && !far) {
          // Shirtless Brawler: Natural deltoid muscle contour curve
          ctx.strokeStyle = ink; ctx.lineWidth = 1.0;
          ctx.beginPath(); ctx.moveTo(-2.8, 2.5); ctx.quadraticCurveTo(0.8, 4.4, 3.0, 2.2); ctx.stroke();
        } else if (id === 2) {
          // Academy Unbuttoned: Curved rolled-up white dress-shirt cuff at elbow
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.moveTo(-4.3, 11.2);
          ctx.quadraticCurveTo(0, 12.3, 4.3, 11.2);
          ctx.quadraticCurveTo(4.5, 13.0, 4.1, 14.6);
          ctx.quadraticCurveTo(0, 15.6, -4.1, 14.6);
          ctx.quadraticCurveTo(-4.5, 13.0, -4.3, 11.2);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.05; ctx.stroke();
        } else if (id === 3) {
          // Immortal Hanfu Robe: soft drape fold down the loose upper sleeve
          ctx.strokeStyle = ink; ctx.globalAlpha = 0.4; ctx.lineWidth = 0.8;
          ctx.beginPath(); ctx.moveTo(-1.0, 2.0); ctx.quadraticCurveTo(-2.6, 7.5, -4.6, 12.6); ctx.stroke();
          ctx.globalAlpha = 1;
        } else if (id === 4) {
          // Shinobi Shozoku: cord tying the sleeve snug above the elbow
          ctx.strokeStyle = sec; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(-3.9, 10.2); ctx.quadraticCurveTo(0, 11.3, 3.9, 10.2); ctx.stroke();
          ctx.strokeStyle = ink; ctx.globalAlpha = 0.4; ctx.lineWidth = 0.7;
          ctx.beginPath(); ctx.moveTo(-1.5, 2.5); ctx.quadraticCurveTo(-2.4, 6, -2.0, 9.4); ctx.stroke();
          ctx.globalAlpha = 1;
        } else if (id === 5) {
          // Sovereign Haori: Gold trim along the wide bell-sleeve edge
          ctx.strokeStyle = cfg.trimColor; ctx.lineWidth = 1.65;
          ctx.beginPath(); ctx.moveTo(4.0, -1.5); ctx.bezierCurveTo(5.2, 3.5, 6.4, 9.2, 6.8, 14.0); ctx.stroke();
        } else if (id === 6) {
          // Executive Dress Shirt: armhole seam + soft fabric fold (the sleeve is rolled up at the elbow below)
          ctx.strokeStyle = shadeHexColor(uc, -0.24);
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(-4.3, 1.8); ctx.quadraticCurveTo(0, 4.6, 4.1, 1.8);
          ctx.stroke();
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(1.5, 5.8); ctx.quadraticCurveTo(2.3, 8.8, 1.3, 11.8);
          ctx.stroke();
        } else if (id === 7 && !far) {
          // Asura Monk Garb: Draped Kasaya shoulder fold & gold hem on near arm
          ctx.strokeStyle = cfg.trimColor; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(-4.4, 11.5); ctx.quadraticCurveTo(0, 12.8, 4.4, 11.5); ctx.stroke();
        }
      } else if (!bareU && !XO) {
        // Female rounded shoulder pauldron/epaulette with white wing trim & gold accent
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.ellipse(0, 3.2, 5.2, 2.8, -.15, 0, 6.283); ctx.fill();
        ctx.fillStyle = cfg.glowColor;
        ctx.beginPath(); ctx.ellipse(0, 0.9, 5.0, 4.2, -.1, 0, 6.283); ctx.fill();
        ctx.strokeStyle = cfg.trimColor; ctx.lineWidth = 1.3; ctx.stroke();
        ctx.strokeStyle = ink; ctx.lineWidth = 1.05; ctx.stroke();
      } else if (!m && id === 6) {
        // Classic Maid: puffy short black sleeve with a white frilled opening
        ctx.fillStyle = far ? shadeHexColor(cfg.outfitColor, -.14) : cfg.outfitColor;
        ctx.beginPath(); ctx.ellipse(0, 3.4, 5.6, 4.4, -0.1, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = 1.1; ctx.stroke();
        ctx.fillStyle = far ? shadeHexColor(cfg.underShirtColor || '#ffffff', -.14) : (cfg.underShirtColor || '#ffffff');
        ctx.beginPath(); ctx.ellipse(0, 6.9, 5.0, 1.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.lineWidth = 0.9; ctx.stroke();
      } else if (!m && id === 7) {
        // Female Outfit 7 (Gothic Rose Corset): Off-shoulder ruffled lace puff band
        ctx.fillStyle = cfg.underShirtColor || '#ffffff';
        ctx.beginPath();
        ctx.ellipse(0, 3.5, 4.5, 2.0, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = 1.0; ctx.stroke();
      }

      if (XO && XO.upper) XO.upper(ctx, cfg, far, ink);

      // 2. FOREARM SEGMENT + SEAMLESS ELBOW WELD
      ctx.translate(0, 13.5);
      ctx.rotate(far ? r.armBack_elbow : r.armFront_elbow);
      ctx.fillStyle = uc; // elbow weld takes the UPPER-arm color so the joint flows out of the sleeve/skin instead of showing a separate 'ball'
      ctx.beginPath();
      ctx.arc(0, 0.2, (m ? 3.5 : 3.0) * ((XO && XO.arm && XO.arm.bulk) || 1), 0, Math.PI * 2);
      ctx.fill();

      const fbulk = (XO && XO.arm && XO.arm.bulk) || 1;
      if (XO && XO.arm && XO.arm.smoothElbow) _limbFadeTop = 6;
      _ov2Seg = 'fore'; _ov2Far = !!far;
      _limb(ctx, 14, (bell ? 4 : 3.6) * fbulk, (m ? 2.9 : 2.5) * fbulk, (m ? 1.2 : .65) * fbulk, fc, ink, bareF, false);
      _ov2Seg = null;
      _limbFadeTop = 0;

      if (XO && XO.arm && XO.arm.smoothElbow) {
        // seamless elbow: no crease tick; a soft skin blend hides the shading step between upper arm and forearm
        const rr = 4.6 * fbulk;
        const bg = ctx.createRadialGradient(0, 1.0, 0, 0, 1.0, rr);
        bg.addColorStop(0, fc); bg.addColorStop(0.55, fc); bg.addColorStop(1, fc + '00');
        ctx.fillStyle = bg;
        ctx.beginPath(); ctx.ellipse(0, 1.0, rr * 0.8, rr, 0, 0, Math.PI * 2); ctx.fill();
      } else {
        // Subtle elbow crease tick
        ctx.strokeStyle = ink;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(0.6, 0.4, 1.5, -0.5, 1.0);
        ctx.stroke();
      }

      if (m) {
        if (id === 0) {
          // Urban Techwear: Curved ribbed bomber wrist cuff
          ctx.fillStyle = cfg.underShirtColor || '#14121f';
          ctx.beginPath();
          ctx.moveTo(-3.2, 10.4);
          ctx.quadraticCurveTo(0, 11.3, 3.2, 10.4);
          ctx.lineTo(3.0, 13.6);
          ctx.quadraticCurveTo(0, 14.4, -3.0, 13.6);
          ctx.closePath();
          ctx.fill();
        } else if (id === 1) {
          // Shirtless Brawler: Curved Muay-Thai cloth fighter wraps
          ctx.fillStyle = cfg.legwearColor || '#f8fafc';
          ctx.beginPath();
          ctx.moveTo(-3.4, 5.4);
          ctx.quadraticCurveTo(0, 6.4, 3.4, 5.4);
          ctx.bezierCurveTo(3.3, 8.8, 3.1, 11.6, 2.9, 13.8);
          ctx.quadraticCurveTo(0, 14.6, -2.9, 13.8);
          ctx.bezierCurveTo(-3.1, 11.6, -3.3, 8.8, -3.4, 5.4);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = shadeHexColor(cfg.legwearColor || '#f8fafc', -0.25); ctx.lineWidth = 0.85;
          ctx.beginPath();
          ctx.moveTo(-3.1, 7.2); ctx.quadraticCurveTo(0, 8.6, 3.1, 9.4);
          ctx.moveTo(3.1, 7.4); ctx.quadraticCurveTo(0, 9.0, -3.1, 10.2);
          ctx.moveTo(-2.9, 10.6); ctx.quadraticCurveTo(0, 12.0, 2.9, 12.8);
          ctx.stroke();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.05;
          ctx.beginPath();
          ctx.moveTo(-3.4, 5.4); ctx.quadraticCurveTo(0, 6.4, 3.4, 5.4);
          ctx.stroke();
        } else if (id === 2 && !far) {
          // Academy Unbuttoned: Curved wristwatch band & gold bezel
          ctx.fillStyle = '#14121f';
          ctx.beginPath();
          ctx.moveTo(-3.1, 10.2);
          ctx.quadraticCurveTo(0, 11.0, 3.1, 10.2);
          ctx.lineTo(3.0, 12.4);
          ctx.quadraticCurveTo(0, 13.2, -3.0, 12.4);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = cfg.trimColor; ctx.beginPath(); ctx.arc(0.3, 11.3, 1.45, 0, 6.283); ctx.fill();
        } else if (id === 3) {
          // Immortal Hanfu Robe: wide hanging sleeve (paoxiu) with contrasting cuff band and pale inner lining
          const band = far ? shadeHexColor(sec, -.14) : sec;
          ctx.fillStyle = fc;
          ctx.beginPath();
          ctx.moveTo(-5.6, -0.8);
          ctx.bezierCurveTo(-7.0, 4.5, -9.6, 9.5, -10.2, 14.4);
          ctx.quadraticCurveTo(-10.0, 18.0, -6.0, 17.6);
          ctx.quadraticCurveTo(-0.8, 16.8, 3.8, 14.2);
          ctx.bezierCurveTo(4.4, 9.0, 5.0, 4.0, 5.2, -0.8);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.1; ctx.stroke();
          ctx.fillStyle = far ? '#c9c2b2' : '#ece6d6';
          ctx.beginPath(); ctx.ellipse(-0.6, 15.4, 3.6, 1.0, -0.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = band;
          ctx.beginPath();
          ctx.moveTo(-9.8, 15.4); ctx.quadraticCurveTo(-3.0, 15.0, 3.9, 12.2);
          ctx.lineTo(3.8, 14.2); ctx.quadraticCurveTo(-0.8, 16.8, -6.0, 17.6);
          ctx.quadraticCurveTo(-10.0, 18.0, -9.8, 15.4);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = cfg.trimColor; ctx.lineWidth = 0.6;
          ctx.beginPath(); ctx.moveTo(-9.6, 15.9); ctx.quadraticCurveTo(-3.0, 15.6, 3.8, 12.9); ctx.stroke();
          ctx.strokeStyle = ink; ctx.lineWidth = 0.9;
          ctx.beginPath(); ctx.moveTo(-9.8, 15.4); ctx.quadraticCurveTo(-3.0, 15.0, 3.9, 12.2); ctx.stroke();
          ctx.globalAlpha = 0.4; ctx.lineWidth = 0.75;
          ctx.beginPath();
          ctx.moveTo(-1.6, 1.5); ctx.quadraticCurveTo(-3.6, 7.5, -6.8, 14.2);
          ctx.moveTo(1.8, 3.0); ctx.quadraticCurveTo(1.0, 8.0, -0.6, 13.6);
          ctx.stroke(); ctx.globalAlpha = 1;
        } else if (id === 4) {
          // Shinobi Shozoku: tekko forearm guard over cloth wraps
          const wrap = cfg.legwearColor || '#2a2438';
          ctx.fillStyle = far ? shadeHexColor(wrap, -.14) : wrap;
          ctx.beginPath();
          ctx.moveTo(-3.5, 5.0); ctx.quadraticCurveTo(0, 6.0, 3.5, 5.0);
          ctx.bezierCurveTo(3.4, 8.6, 3.2, 11.6, 3.0, 14.0);
          ctx.quadraticCurveTo(0, 14.8, -3.0, 14.0);
          ctx.bezierCurveTo(-3.2, 11.6, -3.4, 8.6, -3.5, 5.0);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = shadeHexColor(wrap, wrap === '#ffffff' ? -0.3 : 0.3); ctx.lineWidth = 0.6;
          ctx.beginPath();
          for (let y = 6.4; y < 13.5; y += 1.8) { ctx.moveTo(-3.3, y); ctx.lineTo(3.2, y + 1.2); }
          ctx.stroke();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.0;
          ctx.beginPath(); ctx.moveTo(-3.5, 5.0); ctx.quadraticCurveTo(0, 6.0, 3.5, 5.0); ctx.stroke();
          if (!far) {
            // dark metal tekko plate on the outer forearm with rivets
            ctx.fillStyle = '#1b1824';
            ctx.beginPath();
            ctx.moveTo(-0.6, 7.0); ctx.lineTo(2.6, 7.4); ctx.lineTo(2.4, 13.4); ctx.lineTo(-0.8, 13.2); ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = cfg.trimColor; ctx.lineWidth = 0.55; ctx.stroke();
            ctx.fillStyle = cfg.trimColor;
            ctx.beginPath(); ctx.arc(0.9, 8.6, 0.45, 0, 6.283); ctx.arc(1.0, 12.0, 0.45, 0, 6.283); ctx.fill();
          }
        } else if (id === 5 && !far) {
          // Sovereign Haori: Beaded martial wrist bracelet
          for (let b = -2; b <= 2; b++) {
            ctx.fillStyle = b === 0 ? cfg.glowColor : cfg.trimColor;
            ctx.beginPath(); ctx.arc(b * 1.25, 11.8, 1.1, 0, 6.283); ctx.fill();
          }
        } else if (id === 6) {
          // Executive Dress Shirt: sleeve folded back into two stacked rolls just below the elbow
          ctx.lineJoin = 'round';
          ctx.fillStyle = shadeHexColor(uc, -0.10);
          ctx.beginPath();
          ctx.moveTo(-5.2, -1.8);
          ctx.quadraticCurveTo(0, -0.2, 5.2, -1.8);
          ctx.lineTo(4.8, 2.5);
          ctx.quadraticCurveTo(0, 4.0, -4.8, 2.5);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 0.95; ctx.stroke();
          ctx.fillStyle = uc;
          ctx.beginPath();
          ctx.moveTo(-4.9, 2.1);
          ctx.quadraticCurveTo(0, 3.7, 4.5, 2.1);
          ctx.lineTo(4.1, 5.6);
          ctx.quadraticCurveTo(0, 7.2, -4.2, 5.6);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Wristwatch on the near (weapon) arm: leather strap, metal case, white dial with hands
          if (!far) {
            ctx.fillStyle = '#3a2a22';
            ctx.beginPath();
            ctx.moveTo(-3.0, 9.0);
            ctx.quadraticCurveTo(0, 10.0, 3.0, 9.0);
            ctx.lineTo(2.8, 12.4);
            ctx.quadraticCurveTo(0, 13.4, -2.8, 12.4);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = ink; ctx.lineWidth = 0.8; ctx.stroke();
            ctx.fillStyle = cfg.trimColor;
            ctx.beginPath(); ctx.ellipse(0.2, 10.8, 2.6, 2.4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#f8fafc';
            ctx.beginPath(); ctx.ellipse(0.2, 10.8, 1.65, 1.5, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = ink; ctx.lineWidth = 0.5;
            ctx.beginPath(); ctx.moveTo(0.2, 10.8); ctx.lineTo(0.2, 9.9); ctx.moveTo(0.2, 10.8); ctx.lineTo(1.0, 11.2); ctx.stroke();
          }
        } else if (id === 7) {
          // Asura Monk Garb: Prayer-bead forearm rosary & cloth martial binding
          ctx.fillStyle = cfg.legwearColor || '#f8fafc';
          ctx.beginPath();
          ctx.moveTo(-3.3, 7.2);
          ctx.quadraticCurveTo(0, 8.2, 3.3, 7.2);
          ctx.lineTo(2.9, 13.6);
          ctx.quadraticCurveTo(0, 14.4, -2.9, 13.6);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.0; ctx.stroke();
          for (let b = -2; b <= 2; b++) {
            ctx.fillStyle = b === 0 ? cfg.glowColor : cfg.trimColor;
            ctx.beginPath(); ctx.arc(b * 1.25, 7.4, 1.15, 0, 6.283); ctx.fill();
          }
        }
      } else if (id === 6) {
        // Classic Maid: detached white frilled wrist cuff
        ctx.fillStyle = far ? shadeHexColor(cfg.underShirtColor || '#ffffff', -.14) : (cfg.underShirtColor || '#ffffff');
        ctx.beginPath();
        ctx.moveTo(-3.3, 9.6); ctx.quadraticCurveTo(0, 10.6, 3.3, 9.6);
        ctx.lineTo(3.0, 13.6); ctx.quadraticCurveTo(0, 14.6, -3.0, 13.6);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.stroke();
        ctx.beginPath(); ctx.ellipse(0, 9.8, 3.9, 0.95, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      } else if (!XO && (!bareF || id === 4)) {
        // Female curved sleeve cuff & 3 gold cuff buttons (or Hanfu/Gothic lace cuffs on 6 & 7)
        ctx.fillStyle = (id === 4 || id === 6) ? cfg.trimColor : (id === 7 ? cfg.glowColor : '#ffffff');
        ctx.beginPath();
        ctx.moveTo(-3.0, 11.2);
        ctx.quadraticCurveTo(0, 12.1, 3.0, 11.2);
        ctx.lineTo(2.8, 13.5);
        ctx.quadraticCurveTo(0, 14.3, -2.8, 13.5);
        ctx.closePath();
        ctx.fill();
        if (!far && id !== 4 && id !== 6) {
          ctx.fillStyle = cfg.trimColor;
          for (let b = 0; b < 3; b++) {
            ctx.beginPath(); ctx.arc(-1.4, 7.6 + b * 1.5, 0.7, 0, 6.283); ctx.fill();
          }
        }
      }

      if (XO && XO.fore) XO.fore(ctx, cfg, far, ink);

      // 3. WRIST, CLASS WEAPON & SCULPTED ANIME HAND (Shifted translation down slightly to bridge any wrist gap)
      ctx.translate(0, 14.2);
      if (!far) {
        ctx.rotate(r.wristAngle); // weapon is already drawn behind the arm (see WEAPON LAYER above)
      }

      ctx.fillStyle = skin.base;
      ctx.beginPath();
      if (classId === 'ONMYO' && !far) {
        // Open spell-channeling hand with splayed fingers & thumb
        ctx.moveTo(-2.4, -0.6);
        ctx.bezierCurveTo(-3.6, 1.4, -3.5, 4.2, -1.8, 6.2);
        ctx.quadraticCurveTo(0.4, 7.4, 2.2, 6.0);
        ctx.bezierCurveTo(4.2, 4.2, 4.6, 1.6, 3.4, 0.2);
        ctx.quadraticCurveTo(2.2, -0.8, -2.4, -0.6);
      } else {
        // Sculpted weapon-grip hand with distinct thumb bump & knuckle curve
        ctx.moveTo(-2.5, -0.6);
        ctx.bezierCurveTo(-3.5, 1.2, -3.4, 3.8, -2.0, 5.2);
        ctx.quadraticCurveTo(0.4, 6.0, 2.4, 4.8);
        ctx.bezierCurveTo(3.8, 3.6, 4.0, 1.2, 2.6, -0.6);
      }
      ctx.closePath();
      ctx.fill();

      // Soft palm/knuckle shadow
      ctx.fillStyle = skin.shadow;
      ctx.beginPath();
      ctx.ellipse(-0.9, 2.8, 1.4, 2.3, 0.1, 0, Math.PI * 2);
      ctx.fill();

      // Back-of-hand curved glove/tape plate for Male Techwear (0), Brawler (1), Shinobi (4)
      if (m && (id === 0 || id === 1 || id === 4)) {
        ctx.fillStyle = id === 1 ? (cfg.legwearColor || '#f8fafc') : '#14121f';
        ctx.beginPath();
        ctx.moveTo(-2.5, -0.3);
        ctx.quadraticCurveTo(0, 0.4, 2.5, -0.3);
        ctx.quadraticCurveTo(2.8, 1.6, 2.2, 2.8);
        ctx.quadraticCurveTo(0, 3.4, -2.2, 2.8);
        ctx.closePath();
        ctx.fill();
      }

      if (XO && XO.hand) XO.hand(ctx, cfg, ink);
      if (_bv && m && typeof bodyV2Hand === 'function') { // BODY V2: detailed hand (12zb)
        bodyV2Hand(ctx, classId === 'ONMYO' && !far, far, skin, ink, id === 0 || id === 1 || id === 4 || !!(XO && XO.hand));
        ctx.restore();
        return;
      }

      // Hand contour & delicate finger crease lines
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(-2.4, 0.0);
      ctx.bezierCurveTo(-3.4, 1.5, -3.3, 3.8, -1.9, 5.2);
      ctx.quadraticCurveTo(0.4, 6.0, 2.4, 4.8);
      ctx.bezierCurveTo(3.7, 3.6, 3.9, 1.4, 2.5, 0.0);
      ctx.stroke();

      ctx.lineWidth = 0.75;
      ctx.beginPath();
      if (classId === 'ONMYO' && !far) {
        ctx.moveTo(-0.8, 3.8); ctx.quadraticCurveTo(-1.2, 5.4, -1.4, 6.5);
        ctx.moveTo(0.9, 3.8); ctx.quadraticCurveTo(1.2, 5.4, 1.4, 6.6);
      } else {
        ctx.moveTo(-1.4, 2.8); ctx.quadraticCurveTo(0.4, 3.3, 2.0, 2.7);
        ctx.moveTo(-1.2, 4.2); ctx.quadraticCurveTo(0.4, 4.7, 1.8, 4.1);
      }
      ctx.stroke();
      ctx.restore();
    }
    function drawFarOffhandArm(ctx, cfg, isFemale, r, skin, inkLine) { _arm(ctx, cfg, isFemale, r, skin, inkLine, true, '', 0, null); }
    function drawWeaponAndFrontArm(ctx, cfg, classId, isFemale, r, animTime, skin, inkLine, activeSlash) { _arm(ctx, cfg, isFemale, r, skin, inkLine, false, classId, animTime, activeSlash); }

    function drawClassWeapon(ctx, classId, trimColor, glowColor, animTime, inkLine, activeSlash) {
      ctx.save();
      if (_weaponSkin && typeof WEAPON_SKINS !== 'undefined' && WEAPON_SKINS[classId] && WEAPON_SKINS[classId][_weaponSkin - 1]) {
        WEAPON_SKINS[classId][_weaponSkin - 1](ctx, trimColor, glowColor, animTime, inkLine, activeSlash);
        ctx.restore();
        return;
      }
      if (classId === 'FAN' && typeof drawHeldFan === 'function') { // Tessen Dancer default war fan (08f)
        drawHeldFan(ctx, trimColor, glowColor, animTime, inkLine, activeSlash, 0);
        ctx.restore();
        return;
      }
      if (classId === 'REAPER' && typeof drawScythe === 'function') { // Soul Reaper default scythe (12q)
        drawScythe(ctx, trimColor, glowColor, animTime, inkLine, activeSlash, 0);
        ctx.restore();
        return;
      }
      if (classId === 'KENSEI' && ART_UPGRADE.katana) {
        drawKatanaV2(ctx, trimColor, glowColor, animTime, inkLine, activeSlash);
      } else if (classId === 'KENSEI') {
        // Katana Blade: Adjusted translation offset to +7
        ctx.save();
        ctx.translate(7, 0);

        // Katana Blade & Grip
        ctx.fillStyle = '#181326';
        ctx.beginPath();
        ctx.roundRect(-10, -2.3, 17, 4.6, 1.2);
        ctx.fill();
        ctx.strokeStyle = inkLine;
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Diamond Tsuka-ito cord wrap & Kashira pommel cap
        ctx.fillStyle = trimColor;
        ctx.fillRect(-10.5, -2.5, 2.5, 5.0);
        for (let w = -7; w <= -1; w += 3.0) {
          ctx.beginPath();
          ctx.moveTo(w, -1.8); ctx.lineTo(w + 1.4, 0); ctx.lineTo(w, 1.8); ctx.lineTo(w - 1.4, 0);
          ctx.closePath();
          ctx.fill();
        }

        // Ornate Gold Tsuba Guard & Habaki Blade Collar
        ctx.fillStyle = trimColor;
        ctx.beginPath();
        ctx.roundRect(4.8, -6.8, 3.2, 13.6, 1.2);
        ctx.fill();
        ctx.strokeRect(4.8, -6.8, 3.2, 13.6);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(6.8, -2.0, 3.4, 4.0);

        // Curved Steel Blade with Hamon temper line
        const bladeGrad = ctx.createLinearGradient(10, -3, 83, 3);
        bladeGrad.addColorStop(0, '#ffffff');
        bladeGrad.addColorStop(0.55, '#e2e8f0');
        bladeGrad.addColorStop(1, glowColor);

        ctx.fillStyle = bladeGrad;
        ctx.beginPath();
        ctx.moveTo(10.2, -2.4);
        ctx.quadraticCurveTo(46, -4.4, 83, -0.6);
        ctx.quadraticCurveTo(80, 1.6, 76, 2.5);
        ctx.quadraticCurveTo(44, 0.6, 10.2, 2.1);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = inkLine;
        ctx.lineWidth = 1.25;
        ctx.stroke();

        // Glowing Hamon edge wave & Bo-Hi fuller groove
        ctx.strokeStyle = glowColor;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(14, -1.2);
        ctx.quadraticCurveTo(44, -2.6, 74, -0.5);
        ctx.stroke();
        ctx.restore();

      } else if (classId === 'TITAN' && ART_UPGRADE.w_zanbato) {
        drawZanbatoV2(ctx, trimColor, glowColor, animTime, inkLine, activeSlash);
      } else if (classId === 'TITAN') {
        // Colossal Zanbato Greatsword: Adjusted translation offset to +7
        ctx.save();
        ctx.translate(7, 0);

        ctx.fillStyle = '#1e1b2e';
        ctx.beginPath();
        ctx.roundRect(-23, -2.9, 23, 5.8, 1.5);
        ctx.fill();
        ctx.strokeStyle = inkLine;
        ctx.lineWidth = 1.25;
        ctx.stroke();

        // Pommel ring & crossguard
        ctx.strokeStyle = trimColor;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(-24.5, 0, 2.6, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = trimColor;
        ctx.beginPath();
        ctx.moveTo(-0.5, -10.5);
        ctx.lineTo(6.2, -5.2);
        ctx.lineTo(6.2, 5.2);
        ctx.lineTo(-0.5, 10.5);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = inkLine;
        ctx.lineWidth = 1.3;
        ctx.stroke();

        // Heavy Cleaver Blade with Metallic Gradient
        const zGrad = ctx.createLinearGradient(5, -8, 88, 6);
        zGrad.addColorStop(0, '#475569');
        zGrad.addColorStop(0.5, '#1e293b');
        zGrad.addColorStop(1, '#64748b');
        ctx.fillStyle = zGrad;
        ctx.beginPath();
        ctx.moveTo(5, -6.8);
        ctx.lineTo(80, -8.8);
        ctx.lineTo(89, 0);
        ctx.lineTo(78, 6.8);
        ctx.lineTo(5, 5.2);
        ctx.closePath();
        ctx.fill();

        // Glowing Bevel Edge & Engraved Energy Fuller
        ctx.fillStyle = glowColor;
        ctx.beginPath();
        ctx.moveTo(6, 2.2);
        ctx.lineTo(78, 3.6);
        ctx.lineTo(89, 0);
        ctx.lineTo(78, 6.8);
        ctx.lineTo(5, 5.2);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = trimColor;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(12, -2.5);
        ctx.lineTo(72, -3.5);
        ctx.stroke();

        ctx.strokeStyle = inkLine;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(5, -6.8);
        ctx.lineTo(80, -8.8);
        ctx.lineTo(89, 0);
        ctx.lineTo(78, 6.8);
        ctx.lineTo(5, 5.2);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();

      } else if (classId === 'ONMYO' && ART_UPGRADE.w_orb) {
        drawSpiritOrbV2(ctx, trimColor, glowColor, animTime, inkLine, activeSlash);
      } else if (classId === 'ONMYO') {
        // Floating Astral Spirit Orb with dual counter-rotating gyro-rings & inner sacred talisman
        const hoverX = 14 + Math.cos(animTime * 0.12) * 2.5;
        const hoverY = 2 + Math.sin(animTime * 0.15) * 3.0;
        const orbScale = activeSlash ? 0.55 : 1.0;

        ctx.save();
        ctx.translate(hoverX, hoverY);
        ctx.scale(orbScale, orbScale);

        // Dual Counter-Rotating Celestial Gyro-Rings
        ctx.save();
        ctx.rotate(animTime * 0.08);
        ctx.strokeStyle = trimColor;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.ellipse(0, 0, 12.8, 5.2, 0.35, 0, Math.PI * 2);
        ctx.stroke();
        ctx.rotate(-animTime * 0.16);
        ctx.strokeStyle = glowColor;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, 11.2, 4.4, -0.45, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Outer Spirit Aura Halo
        const auraGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, 13.5);
        auraGrad.addColorStop(0, '#ffffff');
        auraGrad.addColorStop(0.45, glowColor);
        auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = auraGrad;
        ctx.beginPath();
        ctx.arc(0, 0, 13.5, 0, Math.PI * 2);
        ctx.fill();

        // Solid Cel-Shaded Core Sphere
        ctx.fillStyle = glowColor;
        ctx.beginPath();
        ctx.arc(0, 0, 7.4 + Math.sin(animTime * 0.18) * 0.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = inkLine;
        ctx.lineWidth = 1.35;
        ctx.stroke();

        // Inner Sacred Diamond Rune & Specular Highlight
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(0, -3.6); ctx.lineTo(2.8, 0); ctx.lineTo(0, 3.6); ctx.lineTo(-2.8, 0);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(-2.2, -2.5, 2.4, 1.4, -0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

      } else if (classId === 'MIKO' && ART_UPGRADE.w_hammer) {
        drawWarHammerV2(ctx, trimColor, glowColor, animTime, inkLine, activeSlash);
      } else if (classId === 'MIKO') {
        // Colossal War-Hammer with beveled impact plates, gold studs & braided shrine tassel
        ctx.fillStyle = '#2d1c28';
        ctx.beginPath();
        ctx.roundRect(-24, -2.4, 78, 4.8, 1.2);
        ctx.fill();
        ctx.strokeStyle = inkLine;
        ctx.lineWidth = 1.3;
        ctx.stroke();

        // Gold Pommel & Grip Rings
        ctx.fillStyle = trimColor;
        ctx.fillRect(-26, -3.6, 4.5, 7.2);
        ctx.strokeRect(-26, -3.6, 4.5, 7.2);
        ctx.fillRect(36, -3.4, 5.0, 6.8);
        ctx.strokeRect(36, -3.4, 5.0, 6.8);

        // Colossal Heavy Hammer Head Block with Bevel Shading
        ctx.translate(48, 0);
        const hGrad = ctx.createLinearGradient(-14, -24, 14, 24);
        hGrad.addColorStop(0, '#475569');
        hGrad.addColorStop(0.5, '#1e293b');
        hGrad.addColorStop(1, '#0f172a');
        ctx.fillStyle = hGrad;
        ctx.beginPath();
        ctx.moveTo(-11, -24);
        ctx.lineTo(11, -24);
        ctx.lineTo(14.5, -18);
        ctx.lineTo(14.5, 18);
        ctx.lineTo(11, 24);
        ctx.lineTo(-11, 24);
        ctx.lineTo(-14.5, 18);
        ctx.lineTo(-14.5, -18);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = inkLine;
        ctx.lineWidth = 1.4;
        ctx.stroke();

        // Inner Bevel Frame & Gold Impact Plates
        ctx.strokeStyle = trimColor;
        ctx.lineWidth = 1.1;
        ctx.strokeRect(-9.5, -18.5, 19.0, 37.0);
        ctx.fillStyle = trimColor;
        ctx.fillRect(-10.5, -26.5, 21, 4.2);
        ctx.strokeRect(-10.5, -26.5, 21, 4.2);
        ctx.fillRect(-10.5, 22.3, 21, 4.2);
        ctx.strokeRect(-10.5, 22.3, 21, 4.2);

        // Glowing Core Tomoe Seal on Hammer Center
        ctx.fillStyle = glowColor;
        ctx.beginPath();
        ctx.arc(0, 0, 5.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.1;
        ctx.stroke();

        // Top Spike Crown on Hammer Tip
        ctx.fillStyle = trimColor;
        ctx.beginPath();
        ctx.moveTo(14.5, -4.8);
        ctx.lineTo(23.5, 0);
        ctx.lineTo(14.5, 4.8);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = inkLine;
        ctx.lineWidth = 1.25;
        ctx.stroke();

      } else if (classId === 'MAGE' && ART_UPGRADE.w_staff) {
        drawAstralStaffV2(ctx, trimColor, glowColor, animTime, inkLine, activeSlash);
      } else if (classId === 'MAGE') {
        // Astral Archmage Staff with filigree crescent wings, orbiting rings & levitating mana crystal
        ctx.fillStyle = '#1e162b';
        ctx.beginPath();
        ctx.roundRect(-26, -2.1, 82, 4.2, 1.2);
        ctx.fill();
        ctx.strokeStyle = inkLine;
        ctx.lineWidth = 1.25;
        ctx.stroke();

        // Gold Astral Grip Rings & Butt Cap
        ctx.fillStyle = trimColor;
        ctx.fillRect(-28, -3.2, 4.5, 6.4);
        ctx.strokeRect(-28, -3.2, 4.5, 6.4);
        ctx.fillRect(16, -2.8, 3.8, 5.6);
        ctx.strokeRect(16, -2.8, 3.8, 5.6);
        ctx.fillRect(48, -3.4, 5.2, 6.8);
        ctx.strokeRect(48, -3.4, 5.2, 6.8);

        // Crescent Finial Head at Staff Tip
        ctx.translate(62, 0);
        ctx.fillStyle = trimColor;
        ctx.beginPath();
        ctx.arc(0, 0, 12.8, -Math.PI * 0.78, Math.PI * 0.78, false);
        ctx.arc(3.5, 0, 9.2, Math.PI * 0.68, -Math.PI * 0.68, true);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = inkLine;
        ctx.lineWidth = 1.3;
        ctx.stroke();

        // Orbiting Filigree Ring & Levitating Mana Crystal
        const pulse = Math.sin(animTime * 0.14) * 1.2;
        const glowGrad = ctx.createRadialGradient(2, 0, 1, 2, 0, 13 + pulse);
        glowGrad.addColorStop(0, '#ffffff');
        glowGrad.addColorStop(0.5, glowColor);
        glowGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glowGrad;
        ctx.beginPath();
        ctx.arc(2, 0, 13 + pulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = trimColor;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.ellipse(2, 0, 9.5, 4.2, animTime * 0.08, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = glowColor;
        ctx.beginPath();
        ctx.moveTo(8.8, 0);
        ctx.lineTo(2.0, -4.8);
        ctx.lineTo(-3.6, 0);
        ctx.lineTo(2.0, 4.8);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.1;
        ctx.stroke();

      } else if (classId === 'CLERIC' && ART_UPGRADE.w_wand) {
        drawSacredWandV2(ctx, trimColor, glowColor, animTime, inkLine, activeSlash);
      } else if (classId === 'CLERIC') {
        // Sacred Cleric Wand: Closed the gap between the hand and forearm by shifting wand handle and grip band
        ctx.save();
        ctx.translate(-2, 0);

        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.roundRect(-6, -2.0, 40, 4.0, 1.5);
        ctx.fill();
        ctx.strokeStyle = inkLine;
        ctx.lineWidth = 1.25;
        ctx.stroke();

        // Gold Pommel & Grip Bands
        ctx.fillStyle = trimColor;
        ctx.fillRect(-8, -3.0, 3.5, 6.0);
        ctx.strokeRect(-8, -3.0, 3.5, 6.0);
        ctx.fillRect(10, -2.6, 3.5, 5.2);
        ctx.strokeRect(10, -2.6, 3.5, 5.2);
        ctx.fillRect(24, -3.2, 4.0, 6.4);
        ctx.strokeRect(24, -3.2, 4.0, 6.4);

        // Winged Celestial Finial at Wand Tip
        ctx.translate(34, 0);
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = inkLine;
        ctx.lineWidth = 1.2;
        [-1, 1].forEach(side => {
          ctx.beginPath();
          ctx.moveTo(0, side * 2);
          ctx.quadraticCurveTo(4, side * 13, -4, side * 16);
          ctx.quadraticCurveTo(-6, side * 9, -2, side * 2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        });

        // Golden Halo Ring & Glowing Sacred Heart Gem
        ctx.strokeStyle = trimColor;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(2, 0, 8.5, 0, Math.PI * 2);
        ctx.stroke();

        const wPulse = Math.sin(animTime * 0.15) * 1.1;
        const wGlow = ctx.createRadialGradient(2, 0, 1, 2, 0, 11 + wPulse);
        wGlow.addColorStop(0, '#ffffff');
        wGlow.addColorStop(0.55, glowColor);
        wGlow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = wGlow;
        ctx.beginPath();
        ctx.arc(2, 0, 11 + wPulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = glowColor;
        ctx.beginPath();
        ctx.moveTo(7.5, 0);
        ctx.lineTo(2, -4.5);
        ctx.lineTo(-3.5, 0);
        ctx.lineTo(2, 4.5);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.0;
        ctx.stroke();
        ctx.restore();

      } else if (classId === 'WHIPPER') {
        // Segmented Thorn Whip: Physically anchored to the handle in the character's hand!
        // Uncoils and extends directly from the hilt during LMB, RMB Upwards Launch, and Q Grapple Pull.
        if (!_weaponSkin) {
        ctx.fillStyle = '#1e162b';
        ctx.beginPath();
        ctx.roundRect(-14, -2.4, 18, 4.8, 1.4);
        ctx.fill();
        ctx.strokeStyle = inkLine;
        ctx.lineWidth = 1.25;
        ctx.stroke();

        // Gold Pommel & Serpent Guard Collar
        ctx.fillStyle = trimColor;
        ctx.beginPath();
        ctx.arc(-14.5, 0, 3.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillRect(2, -4.5, 3.8, 9.0);
        ctx.strokeRect(2, -4.5, 3.8, 9.0);
        }

        let cp1x, cp1y, cp2x, cp2y, tipX, tipY;
        let segCount = 6;
        let showCrackTip = false;

        if (activeSlash && activeSlash.classId === 'WHIPPER') {
          const prog = 1 - activeSlash.life / activeSlash.maxLife;
          // Smooth uncoil-and-retract extension curve
          const extend = prog < 0.38
            ? Math.sin((prog / 0.38) * Math.PI * 0.5)
            : Math.max(0.22, Math.cos(((prog - 0.38) / 0.62) * Math.PI * 0.45));
          showCrackTip = prog > 0.15 && prog < 0.72;

          if (activeSlash.upwardsWhip) {
            // RMB / Heavy Launch: Physical whip uncoils low and snaps high into an upwards uppercut arc
            const reach = 108 * extend;
            cp1x = 5.5 + reach * 0.36;
            cp1y = 26 * (1 - prog * 0.5);
            cp2x = 5.5 + reach * 0.72;
            cp2y = -18 - prog * 42;
            tipX = 5.5 + reach * 0.86;
            tipY = -58 * extend - prog * 22;
            segCount = 9;
          } else if (activeSlash.whipPull) {
            // Q Grapple Pull: Whip shoots straight out from the handle
            const reach = 128 * extend;
            const wave = Math.sin(prog * Math.PI * 3) * 8 * (1 - extend * 0.5);
            cp1x = 5.5 + reach * 0.33;
            cp1y = -wave;
            cp2x = 5.5 + reach * 0.66;
            cp2y = wave;
            tipX = 5.5 + reach;
            tipY = 0;
            segCount = 10;
          } else {
            // LMB Basic 1-4: Physical whip uncoils and cracks across the swing arc directly from the hilt
            const snapDir = activeSlash.dir || 1;
            const reach = (activeSlash.heavy ? 114 : 98) * extend;
            const sweep = (prog - 0.42) * 1.65 * snapDir;
            cp1x = 5.5 + reach * 0.34;
            cp1y = -snapDir * 24 * (1 - prog) + sweep * 14;
            cp2x = 5.5 + reach * 0.68;
            cp2y = snapDir * 22 * prog + sweep * 22;
            tipX = 5.5 + Math.cos(sweep * 0.45) * reach;
            tipY = Math.sin(sweep * 0.45) * reach + snapDir * 10 * Math.sin(prog * Math.PI);
            segCount = 8;
          }
        } else if (typeof _poseWeapon !== 'undefined' && _poseWeapon && _poseWeapon.whipDrape) {
          // Idle pose: the lash is drawn later, over the shoulder (drawWhipDrape, called by the rig after the arm)
          _whipDrapeLater = { M: ctx.getTransform(), skin: _weaponSkin, trimColor, glowColor, inkLine, animTime };
          cp1x = 10; cp1y = 0; cp2x = 12; cp2y = 0; tipX = 14; tipY = 0; segCount = 1; // (only the handle is kept now)
          ctx.save(); ctx.beginPath(); ctx.rect(-40, -40, 47.4, 80); ctx.clip(); _whipDrapeLater.clip = true;
        } else {
          // Idle / Moving: Compact coiled serpentine lash undulating naturally near the hand
          const wave1 = Math.sin(animTime * 0.12) * 5.5;
          const wave2 = Math.cos(animTime * 0.12) * 7.5;
          cp1x = 18;
          cp1y = -12 + wave1;
          cp2x = 30;
          cp2y = 14 + wave2;
          tipX = 42;
          tipY = -4 + wave1 * 0.6;
          segCount = 5;
        }

        if (_weaponSkin) {
          drawWhipSkin(_weaponSkin, ctx, trimColor, glowColor, inkLine, activeSlash, cp1x, cp1y, cp2x, cp2y, tipX, tipY, segCount, showCrackTip, animTime);
        } else if (ART_UPGRADE.w_whip) {
          drawWhipV2(ctx, trimColor, glowColor, inkLine, activeSlash, cp1x, cp1y, cp2x, cp2y, tipX, tipY, segCount, showCrackTip, animTime);
        } else {
        // 1. Dark Iron Core Whip Cord connected directly to the handle collar (5.5, 0)
        ctx.strokeStyle = inkLine;
        ctx.lineWidth = activeSlash ? 4.4 : 3.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(5.5, 0);
        ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, tipX, tipY);
        ctx.stroke();

        // 2. Inner Flexible Spine Highlight
        ctx.strokeStyle = glowColor;
        ctx.lineWidth = activeSlash ? 2.2 : 1.7;
        ctx.stroke();

        // 3. Segmented Gold Thorn Vertebrae Nodes along the Bezier Whip Cord
        ctx.fillStyle = trimColor;
        ctx.strokeStyle = inkLine;
        ctx.lineWidth = 0.95;
        for (let s = 1; s <= segCount; s++) {
          const u = s / (segCount + 1);
          const iu = 1 - u;
          const bx = (iu * iu * iu) * 5.5 + 3 * (iu * iu * u) * cp1x + 3 * (iu * u * u) * cp2x + (u * u * u) * tipX;
          const by = 3 * (iu * iu * u) * cp1y + 3 * (iu * u * u) * cp2y + (u * u * u) * tipY;
          const rad = (activeSlash ? 2.4 : 2.0) * (1 - u * 0.35);
          ctx.beginPath();
          ctx.arc(bx, by, rad, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // 4. Barbed Scorpion-Stinger Blade Tip oriented along the end tangent
        const tanX = tipX - cp2x;
        const tanY = tipY - cp2y;
        const tipAng = Math.atan2(tanY, tanX);
        ctx.save();
        ctx.translate(tipX, tipY);
        ctx.rotate(tipAng);
        ctx.fillStyle = glowColor;
        ctx.strokeStyle = inkLine;
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(8.5, 0);
        ctx.lineTo(-1.8, -4.6);
        ctx.lineTo(1.2, 0);
        ctx.lineTo(-1.8, 4.6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Physical Sonic Whip-Crack Pop at the Stinger Tip during active extension
        if (showCrackTip) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(4, 0, 7.5, 0, Math.PI * 2);
          ctx.moveTo(12, 0); ctx.lineTo(18, 0);
          ctx.moveTo(4, -8); ctx.lineTo(4, -13);
          ctx.moveTo(4, 8); ctx.lineTo(4, 13);
          ctx.stroke();
        }
        ctx.restore();
        }
        if (_whipDrapeLater && _whipDrapeLater.clip) { _whipDrapeLater.clip = false; ctx.restore(); }
      } else if (classId === 'GUNNER') {
        // Rune Pistol: long-slide sidearm with a glowing spirit core, gold rune inlay and muzzle ring.
        // Barrel runs along +x above the fist; the grip sits inside the hand.
        const steel = '#211b2e', steelDark = '#15111f', steelLight = '#3a3150';
        ctx.lineJoin = 'round';
        if (_weaponSkin) {
          drawPistolSkin(_weaponSkin, ctx, trimColor, glowColor, inkLine, animTime);
        } else {

        // Grip (angled back, wrapped in trim-colored panels)
        ctx.fillStyle = steelDark;
        ctx.beginPath();
        ctx.moveTo(-4.6, -3.2); ctx.lineTo(2.2, -3.2); ctx.lineTo(0.6, 7.4);
        ctx.quadraticCurveTo(-2.6, 8.6, -5.6, 7.0); ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = inkLine; ctx.lineWidth = 1.1; ctx.stroke();
        ctx.fillStyle = trimColor; ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.moveTo(-3.6, -1.6); ctx.lineTo(0.8, -1.6); ctx.lineTo(-0.4, 5.8); ctx.lineTo(-4.2, 5.4); ctx.closePath();
        ctx.fill(); ctx.globalAlpha = 1;
        ctx.strokeStyle = steelDark; ctx.lineWidth = 0.5;
        ctx.beginPath();
        for (let k = 0; k < 4; k++) { ctx.moveTo(-3.8 + k * 0.35, -0.4 + k * 1.5); ctx.lineTo(0.5 - k * 0.3, -0.4 + k * 1.5); }
        ctx.stroke();

        // Trigger guard + trigger
        ctx.strokeStyle = trimColor; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.arc(4.4, -1.6, 2.5, 0.1, Math.PI * 0.95); ctx.stroke();
        ctx.strokeStyle = inkLine; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.moveTo(4.0, -3.2); ctx.quadraticCurveTo(4.6, -1.6, 3.6, -0.6); ctx.stroke();

        // Frame (lower body) under the slide
        ctx.fillStyle = steel;
        ctx.beginPath(); ctx.roundRect(-5.2, -4.6, 21.5, 3.0, 1.0); ctx.fill();
        ctx.strokeStyle = inkLine; ctx.lineWidth = 1.0; ctx.stroke();

        // Slide (top) with front/rear sights
        const slideGrad = ctx.createLinearGradient(0, -9.6, 0, -4.4);
        slideGrad.addColorStop(0, steelLight);
        slideGrad.addColorStop(0.5, steel);
        slideGrad.addColorStop(1, steelDark);
        ctx.fillStyle = slideGrad;
        ctx.beginPath(); ctx.roundRect(-6.4, -9.4, 27.6, 5.2, 1.6); ctx.fill();
        ctx.strokeStyle = inkLine; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.fillStyle = steelDark;
        ctx.fillRect(-5.4, -10.6, 2.2, 1.4);
        ctx.fillRect(18.0, -10.4, 1.6, 1.2);
        // Serrations at the back of the slide
        ctx.strokeStyle = inkLine; ctx.lineWidth = 0.55;
        ctx.beginPath();
        for (let k = 0; k < 4; k++) { ctx.moveTo(-4.6 + k * 1.1, -8.8); ctx.lineTo(-4.6 + k * 1.1, -5.0); }
        ctx.stroke();

        // Glowing spirit core window + gold rune inlay line
        const pulse = 0.65 + 0.35 * Math.sin(animTime * 0.18);
        ctx.fillStyle = glowColor; ctx.globalAlpha = pulse;
        ctx.beginPath(); ctx.roundRect(3.0, -8.2, 11.0, 2.4, 1.1); ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.fillRect(4.0, -7.7, 3.0, 0.7);
        ctx.strokeStyle = trimColor; ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(-1.0, -5.1); ctx.lineTo(16.5, -5.1);
        ctx.moveTo(1.2, -8.6); ctx.lineTo(1.2, -5.6);
        ctx.stroke();

        // Muzzle ring
        ctx.fillStyle = trimColor;
        ctx.beginPath(); ctx.roundRect(20.4, -9.8, 2.6, 6.0, 0.9); ctx.fill();
        ctx.strokeStyle = inkLine; ctx.lineWidth = 0.9; ctx.stroke();
        ctx.fillStyle = steelDark;
        ctx.beginPath(); ctx.arc(23.0, -6.8, 0.9, 0, Math.PI * 2); ctx.fill();

        drawPistolPolish(ctx, trimColor, glowColor, inkLine);
        }
        if (_gunMuzzleCapture) { // where the muzzle (23, -6.8) lands on the fighter's scratch canvas
          const m = ctx.getTransform();
          _gunMuzzleCapture.bx = m.a * 23 + m.c * -6.8 + m.e;
          _gunMuzzleCapture.by = m.b * 23 + m.d * -6.8 + m.f;
        }

        // Charge-ups at the muzzle (tells): launch shot = spinning glow orb, Repulsor = white rings closing in
        const gs = activeSlash && activeSlash.classId === 'GUNNER' ? activeSlash : null;
        if (gs && gs.charge > 0) {
          ctx.save();
          ctx.translate(25, -6.8);
          const r = 3 + gs.charge * 7;
          const cg = ctx.createRadialGradient(0, 0, 0.5, 0, 0, r * 1.8);
          cg.addColorStop(0, '#ffffff'); cg.addColorStop(0.45, glowColor); cg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = cg;
          ctx.beginPath(); ctx.arc(0, 0, r * 1.8, 0, Math.PI * 2); ctx.fill();
          ctx.rotate(animTime * 0.4);
          ctx.strokeStyle = trimColor; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.ellipse(0, 0, r * 1.3, r * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        }
        if (gs && gs.repulseCharge > 0) {
          ctx.save();
          ctx.translate(25, -6.8);
          const c = gs.repulseCharge;
          for (let k = 0; k < 3; k++) {
            const rr = (1 - ((c + k / 3) % 1)) * 22 + 3;
            ctx.globalAlpha = 0.35 + 0.65 * c;
            ctx.strokeStyle = k === 1 ? trimColor : '#ffffff';
            ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.ellipse(0, 0, rr * 0.45, rr, 0, 0, Math.PI * 2); ctx.stroke();
          }
          ctx.globalAlpha = 1;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(0, 0, 2 + c * 4, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }

        // Muzzle flash right after a round is fired
        const flash = activeSlash && activeSlash.classId === 'GUNNER' ? (activeSlash.flash || 0) : 0;
        if (flash > 0) {
          const k = flash / 4;
          ctx.save();
          ctx.translate(24.5, -6.8);
          const fg = ctx.createRadialGradient(0, 0, 0.5, 0, 0, 12 * k + 4);
          fg.addColorStop(0, '#ffffff');
          fg.addColorStop(0.35, '#fff3c4');
          fg.addColorStop(0.7, glowColor);
          fg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = fg;
          ctx.beginPath(); ctx.arc(4, 0, 12 * k + 4, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.moveTo(0, -2.2); ctx.lineTo(16 * k + 4, 0); ctx.lineTo(0, 2.2);
          ctx.moveTo(1, -1); ctx.lineTo(6 * k + 3, -7 * k - 2); ctx.lineTo(3, 0.5);
          ctx.moveTo(1, 1); ctx.lineTo(6 * k + 3, 7 * k + 2); ctx.lineTo(3, -0.5);
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.restore();
    }

    // draped whip: from the handle up over the top of the near shoulder and down behind the back. ctx is in the spine
    // frame (called by the rig right after the front arm), so the lash lies ON the shoulder instead of through it.
    function drawWhipDrape(ctx) {
      const D = _whipDrapeLater; _whipDrapeLater = null;
      if (!D || !_whipShoulderM) return;
      const SP = ctx.getTransform(), Hi = D.M.inverse();
      const dev = (x, y) => SP.transformPoint(new DOMPoint(x, y));
      const sd = _whipShoulderM.transformPoint(new DOMPoint(0, 0));
      const toH = p => Hi.transformPoint(p);
      const S = toH(sd);
      const o = dev(0, 0), vec = (x, y) => { const q = dev(x, y), a = toH(new DOMPoint(sd.x + q.x - o.x, sd.y + q.y - o.y)); return [a.x - S.x, a.y - S.y]; };
      const up = vec(0, -1), back = vec(-1, 0), down = vec(0, 1), fwd = vec(1, 0);
      const P = (u, b, d, f) => [S.x + up[0] * u + back[0] * b + down[0] * d + fwd[0] * f, S.y + up[1] * u + back[1] * b + down[1] * d + fwd[1] * f];
      const sw = Math.sin(D.animTime * 0.06) * 0.8;
      const c1 = P(9, 0, 0, 3), c2 = P(10, 9, 0, 0), tp = P(0, 9 + sw, 24, 0);
      ctx.save(); ctx.setTransform(D.M);
      ctx.beginPath(); ctx.rect(-400, -400, 800, 800); ctx.rect(-19, -6, 26.4, 12); ctx.clip('evenodd');   // everything but the handle (already drawn in the hand)
      if (D.skin) drawWhipSkin(D.skin, ctx, D.trimColor, D.glowColor, D.inkLine, null, c1[0], c1[1], c2[0], c2[1], tp[0], tp[1], 7, false, D.animTime);
      else drawWhipV2(ctx, D.trimColor, D.glowColor, D.inkLine, null, c1[0], c1[1], c2[0], c2[1], tp[0], tp[1], 7, false, D.animTime);
      ctx.restore();
    }
