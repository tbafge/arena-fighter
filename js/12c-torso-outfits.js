    // ============================================================================
    // 12C. 3/4 PERSPECTIVE ANIME TORSO & SEPARATE PLEATED SKIRT / HIP PIECE
    // ============================================================================
    // [color, width(or dot radius), alpha, dashed, points] — 2-pt = line, 4-pt = curve, 1-pt = dot
    const OUTFIT_DETAIL = {
      M0: [['ink',.8,.55,0,[[-10.5,-57],[-7,-53,-6,-46]]],['ink',.8,.5,0,[[-9.5,-51],[-6.5,-46,-7,-41.5]]],['ink',.7,.5,0,[[9.5,-56],[7,-51,7.5,-45]]],['dark',.9,.35,0,[[1.4,-59.5],[1.8,-41]]],['light',.7,.6,1,[[1.4,-59],[1.8,-41.5]]],['light',1,.35,0,[[-9.5,-60.5],[-5,-62,-1,-60.5]]],['glow',1.2,.9,0,[[-10,-44.5],[-5,-43.6,-1,-44]]],['ink',.7,.6,0,[[-9,-41.5],[-4,-40.8,0.5,-41.5]]],['ink',.7,.6,0,[[6,-41.5],[8,-40.8,10,-41.5]]],['ink',.6,.4,1,[[-11,-58],[-12.4,-50,-10,-42]]],['glow',.9,.85,0,[[2.6,-34.5]]]],
      M1: [['ink',.8,.5,0,[[-9,-47],[-6.5,-41,-8,-36]]],['ink',.8,.5,0,[[9,-47],[7.5,-41,8.6,-36]]],['ink',.6,.45,0,[[-9.5,-50],[-6.5,-49]]],['ink',.6,.45,0,[[-9.2,-47.5],[-6.4,-46.6]]],['ink',.6,.45,0,[[10,-50],[7.4,-49]]],['ink',.6,.45,0,[[9.8,-47.5],[7.5,-46.6]]],['ink',.8,.5,0,[[-9.5,-61],[-6,-59.5,-3,-60.2]]],['ink',.7,.45,0,[[-11,-58],[-9.5,-55,-9.8,-52]]],['dark',3,.1,0,[[-1.5,-45],[-1,-37]]],['ink',.7,.5,0,[[-8,-36.5],[-4,-35,-1,-34.5]]],['ink',.7,.5,0,[[-8,-36],[-6,-33.5]]],['ink',.7,.5,0,[[2,-36.5],[3,-32]]],['ink',.7,.5,0,[[6,-36.5],[6.5,-32]]]],
      M2: [['dark',.6,.3,0,[[4,-48],[4.4,-36]]],['dark',.6,.3,0,[[6,-50],[6.3,-36]]],['dark',.6,.3,0,[[8,-54],[8.2,-36]]],['ink',.7,.45,0,[[-7,-44],[-3,-42,1,-43]]],['ink',.7,.4,0,[[-9,-39],[-5,-37,-1,-38.5]]],['ink',.8,.6,0,[[-9.5,-42.5],[-5.5,-41.8]]],['trim',.7,.8,1,[[-5.8,-60.5],[-1.5,-55.5,-1,-50]]],['trim',1.1,.9,0,[[-2,-40]]],['trim',1.1,.9,0,[[-2.4,-36.5]]],['trim',.8,.85,0,[[-6.8,-51.5],[-4.8,-50.2,-3.2,-51.5]]]],
      M3: [['ink',.7,.3,0,[[-9,-58],[-8.6,-50,-7.2,-42.5]]],['ink',.7,.3,0,[[9.6,-57],[9,-51,8.4,-47.5]]]],
      M4: [['ink',.7,.3,0,[[-9,-58],[-8.6,-50,-7.2,-42.5]]],['ink',.7,.3,0,[[9.6,-57],[9,-51,8.4,-47.5]]],['ink',.6,.3,0,[[-3,-49],[-1,-45,-2,-41.5]]]],
      M5: [['ink',.8,.5,0,[[-9.5,-57],[-7.5,-47,-8,-38]]],['ink',.8,.5,0,[[-6,-58],[-3,-48,0,-39]]],['ink',.8,.5,0,[[9,-56],[8.2,-47,7.5,-38]]],['trim',.9,.9,0,[[-2,-57]]],['trim',.9,.9,0,[[0,-52.5]]],['trim',.9,.9,0,[[2.2,-47.5]]],['trim',.9,.9,0,[[4,-42.5]]],['ink',.7,.5,0,[[-6,-38],[-5.5,-31.5]]],['ink',.7,.5,0,[[-2,-37.5],[-1.5,-31]]],['ink',.7,.5,0,[[3,-37.5],[3.5,-31]]],['ink',.7,.5,0,[[7,-38],[7,-31.5]]]],
      M6: [['ink',.7,.4,0,[[-8.2,-53.2],[-4.4,-52.8],[-4.5,-49.8],[-6.3,-48.7],[-8.1,-49.7],[-8.2,-53.2]]],['ink',.8,.35,0,[[-9.8,-60],[-11,-52,-10,-45]]],['ink',.8,.35,0,[[9.8,-60],[11,-52,10,-45]]],['ink',.7,.3,0,[[-8.8,-42],[-5,-39.4]]],['ink',.7,.3,0,[[-8.4,-44.4],[-4.6,-41.2]]],['ink',.7,.3,0,[[8.8,-42.2],[5.2,-39.6]]],['dark',.55,.4,0,[[-6.3,-51.4]]]],
      M7: [['ink',.85,.55,0,[[-9.5,-57],[-3.5,-49,4.5,-40]]],['ink',.85,.55,0,[[-7.5,-52],[-1.5,-45,6.5,-37.5]]],['ink',.8,.5,0,[[-8.5,-45],[-2.5,-40,3.5,-36.5]]],['trim',.9,.85,1,[[-5.5,-61.2],[1.5,-49.5,8.2,-38.5]]],['glow',1.2,.9,0,[[2.5,-34.5]]],['ink',.7,.5,0,[[-6.5,-36.5],[-6,-31.5]]],['ink',.7,.5,0,[[5.5,-36.5],[6,-31.5]]]],
      F0: [['trim',.7,.7,1,[[-7.2,-59.5],[-2,-57,-3,-44.5]]],['light',.6,.35,0,[[-2,-55],[-1.5,-46]]],['light',.6,.35,0,[[3,-55.5],[3.5,-46]]],['glow',1,.85,0,[[-7,-45.5],[0,-44.8,8,-45.4]]],['ink',.7,.4,0,[[2,-40.5],[2.6,-39.5]]],['ink',.7,.5,0,[[-8.2,-36],[-8.6,-25]]],['ink',.7,.5,0,[[8.8,-36],[9.2,-25]]],['dark',.6,.6,0,[[-4,-34.9]]],['dark',.6,.6,0,[[-6.5,-34.9]]]],
      F1: [['ink',.8,.5,0,[[-9,-31],[-12,-26,-13,-22.5]]],['ink',.8,.5,0,[[0,-30],[-1,-26,-1,-20.5]]],['ink',.8,.5,0,[[6,-31],[9,-26,11,-22.5]]],['trim',1.1,.9,0,[[-2,-42]]],['trim',1.1,.9,0,[[-2.2,-38]]],['light',.6,.55,1,[[-7.2,-59],[-6,-47,-7.4,-35]]],['glow',1.6,.8,0,[[-7,-46.5],[0,-45.5,8,-46.5]]]],
      F2: [['trim',1.2,.9,0,[[-3,-60],[0,-57]]],['trim',1.2,.9,0,[[0.5,-57],[3,-55.5]]],['trim',.9,.9,0,[[-6,-30]]],['trim',.9,.9,0,[[-4,-24]]],['trim',.9,.9,0,[[-6,-18]]],['trim',.9,.9,0,[[8,-30]]],['trim',.9,.9,0,[[9,-24]]],['ink',.7,.4,0,[[-6,-34],[-8,-25,-8,-15]]],['ink',.7,.4,0,[[6,-34],[8.5,-25,8,-14]]],['ink',.7,.4,0,[[-6,-50],[-1,-47,5,-45]]]],
      F3: [['trim',.8,.8,0,[[-5.5,-54],[2,-50,8,-52]]],['trim',.8,.8,0,[[-4,-48],[2,-43,6,-46]]],['light',.8,.9,0,[[-5,-52.5]]],['light',.8,.9,0,[[8,-54]]],['light',.8,.9,0,[[2.5,-37]]],['ink',.8,.6,0,[[-13,-25],[-2.5,-27]]],['ink',.8,.6,0,[[-12,-29],[-2,-31]]]],
      F4: [['light',.5,.3,0,[[-1,-53],[7.5,-47]]],['light',.5,.3,0,[[7.8,-53],[0.5,-47]]],['light',.5,.3,0,[[4,-58],[4,-46.5]]],['glow',.8,.8,0,[[-5,-30],[-2,-27.5]]],['glow',.8,.8,0,[[-2,-30],[-5,-27.5]]],['ink',.7,.5,0,[[-6,-39],[-5.5,-35.2]]],['ink',.7,.5,0,[[0,-39],[0,-35.2]]],['ink',.7,.5,0,[[5,-39],[5.5,-35.2]]]],
      F5: [['ink',.8,.45,0,[[-7,-56],[-5,-46,-7,-40]]],['ink',.8,.5,0,[[-9,-30],[-11,-20,-12,-12.5]]],['ink',.8,.5,0,[[-4,-30],[-5,-22,-6,-12]]],['ink',.8,.5,0,[[5,-30],[6.5,-22,8,-12]]],['ink',.8,.5,0,[[10,-30],[12,-20,13,-13]]],['trim',1,.9,0,[[-10,-17]]],['trim',1,.9,0,[[7,-17]]],['trim',1,.9,0,[[-1.5,-24]]],['light',.8,.6,0,[[-2.5,-60],[6,-45]]],['glow',1.2,.8,0,[[-14,-12.8],[0,-11,14.8,-12.8]]]],
      F6: [['ink',.7,.4,0,[[-4.4,-35],[-5.8,-22.6]]],['ink',.7,.4,0,[[6.6,-35],[8.2,-22.6]]],['ink',.7,.35,0,[[-8,-34],[-11.8,-23]]],['ink',.7,.35,0,[[8.6,-34],[12.8,-23]]],['ink',.7,.3,0,[[-3,-49.5],[-3.6,-35.5]]],['ink',.7,.3,0,[[5.8,-49.5],[5.9,-35.5]]],['dark',.55,.5,0,[[1.2,-45]]],['dark',.55,.5,0,[[1.3,-41]]]],
      F7: [['trim',.85,.9,0,[[-1.8,-54],[4.8,-51]]],['trim',.85,.9,0,[[4.8,-54],[-1.8,-51]]],['trim',.85,.9,0,[[-1.5,-49.5],[4.5,-46.5]]],['trim',.85,.9,0,[[4.5,-49.5],[-1.5,-46.5]]],['trim',.85,.9,0,[[-1.2,-45],[4.2,-42]]],['trim',.85,.9,0,[[4.2,-45],[-1.2,-42]]],['glow',1.2,.95,0,[[1.8,-59.8]]],['ink',.8,.55,0,[[-9,-31],[-12,-25,-13.5,-20]]],['ink',.8,.55,0,[[6,-31],[9.5,-25,11.5,-20]]],['trim',.9,.85,1,[[-12.5,-22],[0,-19,13,-22]]]]
    };
    function drawOutfitDetail(ctx, cfg, isFemale, ink) {
      const list = OUTFIT_DETAIL[(isFemale ? 'F' : 'M') + (cfg.outfitId || 0)];
      if (!list) return;
      const C = { ink, light: '#ffffff', dark: '#0a0614', trim: cfg.trimColor, glow: cfg.glowColor };
      ctx.save();
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const e of list) {
        const p = e[4];
        ctx.globalAlpha = e[2];
        ctx.strokeStyle = ctx.fillStyle = C[e[0]];
        ctx.lineWidth = e[1];
        ctx.setLineDash(e[3] ? [1.8, 1.5] : []);
        ctx.beginPath();
        if (p.length === 1) { ctx.arc(p[0][0], p[0][1], e[1], 0, Math.PI * 2); ctx.fill(); continue; }
        ctx.moveTo(p[0][0], p[0][1]);
        for (let i = 1; i < p.length; i++) {
          const q = p[i];
          if (q.length === 4) ctx.quadraticCurveTo(q[0], q[1], q[2], q[3]); else ctx.lineTo(q[0], q[1]);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
    function drawSculptedTorso(ctx, cfg, isFemale, r, skin, inkLine) {
      // Clip the torso to a smooth organic silhouette (V-taper / hourglass) so polygon corners are cut away; hips and skirts stay unclipped
      ctx.save();
      ctx.beginPath();
      if (!isFemale) {
        ctx.moveTo(-12.5, -57); ctx.bezierCurveTo(-13.5, -64, -6, -67.5, 0.5, -67.5); ctx.bezierCurveTo(7, -67.5, 13.8, -64, 13.2, -57);
        ctx.bezierCurveTo(12.4, -49, 10.8, -42, 9.6, -36.5); ctx.lineTo(30, -36.5); ctx.lineTo(30, 30); ctx.lineTo(-30, 30); ctx.lineTo(-30, -36.5); ctx.lineTo(-9.8, -36.5);
        ctx.bezierCurveTo(-11, -42, -12, -49, -12.5, -57);
      } else {
        ctx.moveTo(-9.5, -58); ctx.bezierCurveTo(-10.5, -65, -4, -67.5, 1, -67.5); ctx.bezierCurveTo(8, -67.5, 15, -64, 14.5, -56);
        ctx.bezierCurveTo(14, -50, 10, -43, 8.6, -36.5); ctx.lineTo(30, -36.5); ctx.lineTo(30, 30); ctx.lineTo(-30, 30); ctx.lineTo(-30, -36.5); ctx.lineTo(-8.6, -36.5);
        ctx.bezierCurveTo(-10, -43, -10.2, -52, -9.5, -58);
      }
      ctx.closePath();
      ctx.clip();
      drawSculptedTorsoRaw(ctx, cfg, isFemale, r, skin, inkLine);
      drawOutfitDetail(ctx, cfg, isFemale, inkLine);
      if (typeof outfitV2Torso === 'function') outfitV2Torso(ctx, cfg, isFemale, inkLine); // OUTFITS V2 (12zd)
      drawMaleTorsoDetail(ctx); // art-upgrade torso shading (male & female, each switchable)
      ctx.restore();

      // Smooth side outlines + shoulder/collar seam blending where torso meets arms and neck
      ctx.save();
      ctx.strokeStyle = inkLine; ctx.lineWidth = 1.45; ctx.lineCap = 'round';
      ctx.beginPath();
      if (!isFemale) {
        ctx.moveTo(-10.5, -61.2); ctx.quadraticCurveTo(-12.2, -59.5, -12.5, -57);
        ctx.bezierCurveTo(-12, -49, -11, -42, -9.8, -36.5);
        ctx.moveTo(10.5, -61.0); ctx.quadraticCurveTo(12.8, -59.2, 13.2, -57);
        ctx.bezierCurveTo(12.4, -49, 10.8, -42, 9.6, -36.5);
      } else {
        ctx.moveTo(-7.8, -60.5); ctx.quadraticCurveTo(-9.2, -59.5, -9.5, -58);
        ctx.bezierCurveTo(-10.2, -52, -10, -43, -8.6, -36.5);
      }
      ctx.stroke();
      ctx.restore();
    }
    function drawSculptedTorsoRaw(ctx, cfg, isFemale, r, skin, inkLine) {
      ctx.save();
      const baseCol = cfg.outfitColor;
      const underCol = cfg.underShirtColor || (isFemale ? '#ffffff' : '#12101b');
      const secCol = cfg.secondaryColor || shadeHexColor(baseCol, -0.15);
      const darkCol = shadeHexColor(baseCol, -0.25);
      const id = cfg.outfitId || 0;
      const XO = extraOutfit(cfg, isFemale); // outfits 8..11 live in js/12o-extra-outfits.js
      if (XO && XO.torso) { XO.torso(ctx, cfg, r, skin, inkLine); ctx.restore(); return; }

      if (isFemale) {
        // ========================================================================
        // 1. DISTINCT LOWER HIP / BOTTOMS SILHOUETTE PER FEMALE OUTFIT (0..5)
        // ========================================================================
        if (id === 0) {
          // 0: STREET CROP JACKET -> High-Waist Belted Street Shorts with Curved Hem & Buckle
          const shortGrad = ctx.createLinearGradient(-8, -36, 9, -24);
          shortGrad.addColorStop(0, shadeHexColor(secCol, -0.22));
          shortGrad.addColorStop(0.55, secCol);
          shortGrad.addColorStop(1, shadeHexColor(secCol, 0.1));
          ctx.fillStyle = shortGrad;
          ctx.beginPath();
          ctx.moveTo(-7.8, -36.5);
          ctx.quadraticCurveTo(0, -35.4, 8.4, -36.5);
          ctx.bezierCurveTo(9.4, -32.0, 9.6, -28.0, 9.2, -24.5);
          ctx.quadraticCurveTo(5.2, -23.8, 1.2, -25.5);
          ctx.quadraticCurveTo(0, -28.5, -0.6, -25.5);
          ctx.quadraticCurveTo(-4.8, -23.8, -8.6, -24.5);
          ctx.bezierCurveTo(-9.0, -28.0, -8.6, -32.0, -7.8, -36.5);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = inkLine;
          ctx.lineWidth = 1.35;
          ctx.stroke();

          // Curved contour tech belt & glowing buckle
          ctx.fillStyle = '#14121d';
          ctx.beginPath();
          ctx.moveTo(-8.2, -36.6);
          ctx.quadraticCurveTo(0.2, -35.2, 8.6, -36.6);
          ctx.lineTo(8.8, -33.4);
          ctx.quadraticCurveTo(0.2, -32.0, -8.4, -33.4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = cfg.glowColor;
          ctx.beginPath();
          ctx.roundRect(0.4, -36.2, 3.8, 3.0, 0.9);
          ctx.fill();
        } else if (id === 2) {
          // 2: MODERN CLUB QIPAO -> Form-Fitting Long Silk Cheongsam Skirt with Curved Side Slit
          const qGrad = ctx.createLinearGradient(-8, -36, 10, -12);
          qGrad.addColorStop(0, shadeHexColor(baseCol, -0.24));
          qGrad.addColorStop(0.55, baseCol);
          qGrad.addColorStop(1, shadeHexColor(baseCol, 0.14));
          ctx.fillStyle = qGrad;
          ctx.beginPath();
          ctx.moveTo(-7.5, -36);
          ctx.quadraticCurveTo(0.5, -35, 8.5, -36);
          ctx.bezierCurveTo(10.8, -28, 10.6, -18, 8.6, -11);
          ctx.quadraticCurveTo(5.8, -19.5, 2.8, -28.5);
          ctx.bezierCurveTo(-0.5, -21, -4.5, -15, -8.2, -13);
          ctx.bezierCurveTo(-9.6, -22, -9.0, -30, -7.5, -36);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = cfg.trimColor;
          ctx.lineWidth = 1.55;
          ctx.stroke();
        } else if (id === 3) {
          // 3: ASTRAL VALKYRIE -> Curved Armored Tasset Hip-Plates + Battle Skirt
          ctx.fillStyle = secCol;
          ctx.beginPath();
          ctx.moveTo(-7.5, -36);
          ctx.quadraticCurveTo(0.5, -35, 8.5, -36);
          ctx.bezierCurveTo(11.5, -30, 13.0, -25, 13.5, -22);
          ctx.quadraticCurveTo(0.5, -19.5, -12.5, -22);
          ctx.bezierCurveTo(-11.5, -26, -9.5, -31, -7.5, -36);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = inkLine;
          ctx.lineWidth = 1.3;
          ctx.stroke();

          // Curved Metallic Side-Hip Armor Tasset
          ctx.fillStyle = '#e2e8f0';
          ctx.beginPath();
          ctx.moveTo(-8.5, -36.5);
          ctx.quadraticCurveTo(-4.5, -35.2, -1.0, -35.0);
          ctx.bezierCurveTo(-2.0, -28.0, -3.2, -23.0, -4.5, -19.5);
          ctx.quadraticCurveTo(-9.8, -20.5, -14.5, -23.5);
          ctx.bezierCurveTo(-13.0, -28.5, -10.5, -33.0, -8.5, -36.5);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = cfg.trimColor;
          ctx.lineWidth = 1.45;
          ctx.stroke();
        } else if (id === 4) {
          // 4: KUNOICHI BATTLE SUIT -> High-Cut Stealth Leotard Pelvis + Exposed Hip Skin Windows
          ctx.fillStyle = skin.base;
          ctx.beginPath();
          ctx.ellipse(-5.5, -31.5, 3.2, 4.5, 0.2, 0, Math.PI * 2);
          ctx.ellipse(5.8, -31.5, 3.0, 4.5, -0.2, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = baseCol;
          ctx.beginPath();
          ctx.moveTo(-5.2, -36.5);
          ctx.quadraticCurveTo(0.2, -35.5, 5.6, -36.5);
          ctx.bezierCurveTo(4.2, -31.0, 3.4, -27.0, 2.6, -23.5);
          ctx.quadraticCurveTo(0, -22.5, -2.5, -23.5);
          ctx.bezierCurveTo(-3.2, -27.0, -4.0, -31.0, -5.2, -36.5);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = cfg.trimColor;
          ctx.lineWidth = 1.3;
          ctx.stroke();
        } else if (id === 5) {
          // 5: SHRINE MAIDEN HAORI -> Billowing Curved Hakama Culottes with Gold Waist Obi
          const hakGrad = ctx.createLinearGradient(-12, -36, 14, -12);
          hakGrad.addColorStop(0, shadeHexColor(secCol, -0.22));
          hakGrad.addColorStop(0.55, secCol);
          hakGrad.addColorStop(1, shadeHexColor(secCol, 0.08));
          ctx.fillStyle = hakGrad;
          ctx.beginPath();
          ctx.moveTo(-8.0, -36.5);
          ctx.quadraticCurveTo(0.4, -35.2, 8.8, -36.5);
          ctx.bezierCurveTo(12.8, -28.0, 14.8, -19.0, 15.5, -12.5);
          ctx.quadraticCurveTo(8.8, -10.5, 2.2, -11.5);
          ctx.quadraticCurveTo(0.2, -21.0, -1.8, -11.5);
          ctx.quadraticCurveTo(-8.2, -10.5, -14.5, -12.5);
          ctx.bezierCurveTo(-13.5, -19.0, -11.2, -28.0, -8.0, -36.5);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = inkLine;
          ctx.lineWidth = 1.38;
          ctx.stroke();

          // Curved Hakama pleats & waist obi
          ctx.strokeStyle = shadeHexColor(secCol, -0.3);
          ctx.lineWidth = 1.05;
          ctx.beginPath();
          ctx.moveTo(-4.5, -35); ctx.quadraticCurveTo(-6.2, -23, -7.5, -12);
          ctx.moveTo(4.8, -35); ctx.quadraticCurveTo(6.8, -23, 8.2, -12);
          ctx.stroke();
          ctx.fillStyle = cfg.trimColor;
          ctx.beginPath();
          ctx.moveTo(-8.2, -37.0);
          ctx.quadraticCurveTo(0.4, -35.6, 8.8, -37.0);
          ctx.lineTo(8.8, -34.0);
          ctx.quadraticCurveTo(0.4, -32.6, -8.2, -34.0);
          ctx.closePath();
          ctx.fill();
        } else if (id === 6) {
          // 6: CLASSIC MAID -> Puffy A-line black skirt, scalloped white petticoat frill, frilled white waist apron & hip bow
          // Petticoat frill peeking out under the hem
          ctx.fillStyle = underCol;
          ctx.beginPath();
          const px0 = -15.2, px1 = 16.0, pn = 7, py = -18.8;
          ctx.moveTo(px0, -23.5); ctx.lineTo(px1, -23.5);
          for (let q = 0; q < pn; q++) {
            const xa = px1 - (px1 - px0) * q / pn, xb = px1 - (px1 - px0) * (q + 1) / pn;
            ctx.quadraticCurveTo((xa + xb) / 2, py + 2.8, xb, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = inkLine; ctx.lineWidth = 1.0; ctx.stroke();

          // Black skirt body
          const maidGrad = ctx.createLinearGradient(-12, -36, 14, -21);
          maidGrad.addColorStop(0, shadeHexColor(secCol, -0.2));
          maidGrad.addColorStop(0.55, secCol);
          maidGrad.addColorStop(1, shadeHexColor(secCol, 0.12));
          ctx.fillStyle = maidGrad;
          ctx.beginPath();
          ctx.moveTo(-7.5, -36);
          ctx.quadraticCurveTo(0.5, -34.8, 8.5, -36);
          ctx.bezierCurveTo(12.5, -31, 14.5, -26, 15.2, -22.5);
          ctx.quadraticCurveTo(0, -19.4, -14.2, -22.5);
          ctx.bezierCurveTo(-12.5, -27, -10.5, -31, -7.5, -36);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = inkLine; ctx.lineWidth = 1.35; ctx.stroke();

          // Frilled white waist apron (front panel with scalloped hem)
          ctx.fillStyle = underCol;
          ctx.beginPath();
          ctx.moveTo(-4.8, -35.8);
          ctx.quadraticCurveTo(1.2, -34.6, 7.0, -35.8);
          ctx.lineTo(8.6, -22.6);
          for (let q = 0; q < 4; q++) {
            const xa = 8.6 - 14.4 * q / 4, xb = 8.6 - 14.4 * (q + 1) / 4;
            ctx.quadraticCurveTo((xa + xb) / 2, -20.2, xb, -22.6);
          }
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = inkLine; ctx.lineWidth = 1.05; ctx.stroke();
          // Apron waistband
          ctx.fillStyle = shadeHexColor(underCol, -0.08);
          ctx.beginPath();
          ctx.moveTo(-5.6, -37.4); ctx.lineTo(7.8, -37.4); ctx.lineTo(7.4, -34.8); ctx.lineTo(-5.2, -34.8);
          ctx.closePath();
          ctx.fill(); ctx.stroke();

          // Apron-string bow on the near hip (two loops + knot + short tails)
          ctx.fillStyle = underCol;
          ctx.strokeStyle = inkLine; ctx.lineWidth = 0.85;
          ctx.beginPath(); ctx.ellipse(10.6, -35.4, 3.0, 1.7, -0.45, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.ellipse(10.8, -32.6, 3.0, 1.7, 0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.arc(8.9, -34.1, 1.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        } else if (id === 7) {
          // 7: GOTHIC ROSE CORSET -> Ruffled Lace Petticoat + Asymmetrical Tiered Bustle Overskirt
          // White/Under-color scalloped lace petticoat ruffle
          ctx.fillStyle = underCol;
          ctx.beginPath();
          ctx.moveTo(-14.2, -23.5);
          ctx.quadraticCurveTo(-7.0, -19.5, 0, -22.5);
          ctx.quadraticCurveTo(7.5, -19.5, 15.0, -23.5);
          ctx.lineTo(16.2, -19.2);
          ctx.quadraticCurveTo(7.5, -15.8, 0, -18.8);
          ctx.quadraticCurveTo(-7.0, -15.8, -15.2, -19.2);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = inkLine;
          ctx.lineWidth = 1.1;
          ctx.stroke();

          // Main Gothic Bustle Skirt with high-low arched front cutout
          const gothGrad = ctx.createLinearGradient(-12, -36, 14, -20);
          gothGrad.addColorStop(0, shadeHexColor(secCol, -0.28));
          gothGrad.addColorStop(0.55, secCol);
          gothGrad.addColorStop(1, shadeHexColor(secCol, 0.1));
          ctx.fillStyle = gothGrad;
          ctx.beginPath();
          ctx.moveTo(-7.8, -36.5);
          ctx.quadraticCurveTo(0.5, -35.0, 8.6, -36.5);
          ctx.bezierCurveTo(12.8, -30.5, 14.8, -25.0, 15.4, -21.0);
          ctx.quadraticCurveTo(8.5, -19.5, 4.2, -24.5);
          ctx.quadraticCurveTo(0.5, -28.5, -3.2, -24.5);
          ctx.quadraticCurveTo(-8.0, -19.5, -14.4, -21.0);
          ctx.bezierCurveTo(-13.2, -25.5, -11.0, -30.5, -7.8, -36.5);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = cfg.trimColor;
          ctx.lineWidth = 1.35;
          ctx.stroke();

          // Twin Accent Rose Bows at the bustle hips
          [-5.2, 6.2].forEach(rx => {
            ctx.fillStyle = cfg.glowColor;
            ctx.beginPath();
            ctx.arc(rx, -34.2, 2.1, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = inkLine;
            ctx.lineWidth = 0.95;
            ctx.stroke();
          });
        } else {
          // 1: ACADEMY UNIFORM -> Flared Scalloped Multi-Pleated School Skirt + Ruffled Underskirt
          ctx.fillStyle = '#f8fafc';
          ctx.beginPath();
          ctx.moveTo(-13.5, -24);
          ctx.quadraticCurveTo(0, -20.5, 14.5, -24);
          ctx.lineTo(16.0, -20.5);
          ctx.quadraticCurveTo(0, -17.0, -15.0, -20.5);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = inkLine;
          ctx.lineWidth = 1.05;
          ctx.stroke();

          const skirtBase = shadeHexColor(secCol, -0.04);
          const skirtDark = shadeHexColor(secCol, -0.28);
          ctx.fillStyle = skirtBase;
          ctx.beginPath();
          ctx.moveTo(-7.5, -36);
          ctx.quadraticCurveTo(0.5, -34.8, 8.5, -36);
          ctx.bezierCurveTo(12.5, -31, 14.5, -26, 15.2, -22.5);
          ctx.quadraticCurveTo(0, -19.0, -14.2, -22.5);
          ctx.bezierCurveTo(-12.5, -27, -10.5, -31, -7.5, -36);
          ctx.closePath();
          ctx.fill();

          for (let p = 0; p < 6; p++) {
            const t0 = p / 6, t1 = (p + 0.52) / 6;
            const xTop0 = -7.0 + t0 * 15.0, xTop1 = -7.0 + t1 * 15.0;
            const xBot0 = -13.6 + t0 * 28.0, xBot1 = -13.6 + t1 * 28.0;
            ctx.fillStyle = skirtDark;
            ctx.beginPath();
            ctx.moveTo(xTop0, -34.5);
            ctx.lineTo(xTop1, -34.5);
            ctx.quadraticCurveTo((xTop1 + xBot1) * 0.5, -28.0, xBot1, -22.0);
            ctx.quadraticCurveTo((xBot0 + xBot1) * 0.5, -21.2, xBot0, -22.0);
            ctx.closePath();
            ctx.fill();
          }
          // Curved waistband instead of boxy strokeRect
          ctx.fillStyle = skirtDark;
          ctx.beginPath();
          ctx.moveTo(-7.6, -36.2);
          ctx.quadraticCurveTo(0.5, -34.8, 8.6, -36.2);
          ctx.lineTo(8.5, -34.2);
          ctx.quadraticCurveTo(0.5, -32.8, -7.5, -34.2);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = inkLine;
          ctx.lineWidth = 1.25;
          ctx.stroke();
        }

        // ========================================================================
        // 2. DISTINCT FEMALE UPPER TORSO TOPS PER OUTFIT (0..5)
        // ========================================================================
        // Base 3/4 bust silhouette with soft volumetric shading gradient
        const topBaseHex = id === 0 ? skin.base : (id === 5 ? underCol : baseCol);
        const topGrad = ctx.createLinearGradient(-9, -58, 12, -38);
        topGrad.addColorStop(0, shadeHexColor(topBaseHex, -0.18));
        topGrad.addColorStop(0.5, topBaseHex);
        topGrad.addColorStop(1, shadeHexColor(topBaseHex, 0.1));
        ctx.fillStyle = topGrad;
        ctx.beginPath();
        ctx.moveTo(-7.5, -60);
        ctx.bezierCurveTo(-10.2, -53, -8.5, -45, -6.8, -39);
        ctx.quadraticCurveTo(-7.4, -36.5, -7.8, -34.5);
        ctx.quadraticCurveTo(0.5, -32.4, 8.2, -35.0);
        ctx.bezierCurveTo(7.4, -40, 7.6, -44, 8.4, -46.5);
        ctx.bezierCurveTo(13.4, -47.5, 14.0, -53.8, 9.2, -57.5);
        ctx.quadraticCurveTo(7.5, -59.5, 5.5, -60.5);
        ctx.closePath();
        ctx.fill();

        // Soft under-bust crescent shading & specular bust highlight
        ctx.fillStyle = shadeHexColor(topBaseHex, -0.22);
        ctx.beginPath();
        ctx.moveTo(0.5, -47.5);
        ctx.quadraticCurveTo(5.8, -44.8, 9.2, -47.2);
        ctx.quadraticCurveTo(5.8, -43.2, 0.5, -47.5);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
        ctx.beginPath();
        ctx.ellipse(6.2, -52.2, 2.8, 1.7, -0.2, 0, Math.PI * 2);
        ctx.fill();

        if (id === 0) {
          // 0: STREET CROP JACKET -> Curved Sport Bustier + Open Bolero Jacket
          ctx.fillStyle = underCol;
          ctx.beginPath();
          ctx.moveTo(-6.5, -56);
          ctx.quadraticCurveTo(1.5, -54.5, 9.5, -56);
          ctx.bezierCurveTo(13.5, -52, 13.0, -47, 8.4, -45.5);
          ctx.quadraticCurveTo(0.5, -44.2, -7.2, -45.5);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = baseCol;
          ctx.beginPath();
          ctx.moveTo(-7.8, -60.5);
          ctx.quadraticCurveTo(-4.2, -61.2, -1.0, -60.5);
          ctx.bezierCurveTo(-1.2, -53.0, -1.8, -47.5, -2.2, -43.5);
          ctx.quadraticCurveTo(-5.5, -43.2, -8.5, -44.5);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = cfg.trimColor;
          ctx.lineWidth = 1.45;
          ctx.stroke();
        } else if (id === 1) {
          // 1: ACADEMY UNIFORM -> Curved Blazer Panel, Ribbons, Collar & Fluttering Tie
          ctx.fillStyle = darkCol;
          ctx.beginPath();
          ctx.moveTo(-7.5, -60);
          ctx.lineTo(-1.8, -60);
          ctx.bezierCurveTo(-1.0, -50, -0.2, -41, 0.5, -33.6);
          ctx.quadraticCurveTo(-4.0, -33.6, -7.8, -34.5);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = underCol;
          ctx.beginPath();
          ctx.moveTo(-2.0, -47.2);
          ctx.quadraticCurveTo(3.6, -46.0, 9.2, -47.2);
          ctx.lineTo(9.0, -45.0);
          ctx.quadraticCurveTo(3.6, -43.8, -2.0, -45.0);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = underCol;
          ctx.beginPath();
          ctx.moveTo(-4.2, -61.5);
          ctx.quadraticCurveTo(-1.0, -58.0, 1.8, -55.5);
          ctx.quadraticCurveTo(4.5, -56.2, 6.8, -57.5);
          ctx.lineTo(4.8, -61.5);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = cfg.glowColor;
          ctx.beginPath();
          ctx.moveTo(2.2, -57.5);
          ctx.lineTo(6.2, -56.5);
          ctx.bezierCurveTo(7.2, -53.0, 7.6, -50.5, 7.2, -48.5);
          ctx.quadraticCurveTo(5.2, -46.8, 3.6, -48.2);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = cfg.trimColor;
          ctx.beginPath(); ctx.arc(3.8, -56.2, 2.0, 0, Math.PI * 2); ctx.fill();
        } else if (id === 2) {
          // 2: MODERN CLUB QIPAO -> Curved Mandarin Collar, Keyhole Window & Gold Piping
          ctx.fillStyle = skin.base;
          ctx.beginPath();
          ctx.ellipse(4.8, -53.5, 3.6, 2.5, -0.15, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = cfg.trimColor;
          ctx.lineWidth = 1.35;
          ctx.stroke();

          ctx.fillStyle = baseCol;
          ctx.beginPath();
          ctx.moveTo(-4.0, -62.0);
          ctx.quadraticCurveTo(0.8, -60.8, 5.4, -62.0);
          ctx.lineTo(5.2, -58.8);
          ctx.quadraticCurveTo(0.8, -57.6, -3.8, -58.8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (id === 3) {
          // 3: ASTRAL VALKYRIE -> Curved Winged Battle Cuirass & Glowing Core Gem
          const valkGrad = ctx.createLinearGradient(-6, -56, 10, -36);
          valkGrad.addColorStop(0, shadeHexColor(underCol, -0.18));
          valkGrad.addColorStop(0.5, underCol);
          valkGrad.addColorStop(1, shadeHexColor(underCol, -0.28));
          ctx.fillStyle = valkGrad;
          ctx.beginPath();
          ctx.moveTo(-6.5, -56);
          ctx.quadraticCurveTo(1.5, -54.2, 9.5, -56);
          ctx.bezierCurveTo(13.2, -51, 12.5, -46, 7.8, -44);
          ctx.quadraticCurveTo(5.2, -39, 2.5, -35);
          ctx.quadraticCurveTo(-2.0, -39, -5.8, -44);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = cfg.trimColor;
          ctx.lineWidth = 1.55;
          ctx.stroke();

          ctx.fillStyle = cfg.glowColor;
          ctx.beginPath();
          ctx.arc(4.2, -51.5, 2.8, 0, Math.PI * 2);
          ctx.fill();
        } else if (id === 4) {
          // 4: KUNOICHI BATTLE SUIT -> Curved Diamond Mesh Cutout, Ninja Scarf Collar & Sash
          ctx.fillStyle = underCol;
          ctx.beginPath();
          ctx.moveTo(1.5, -58.5);
          ctx.quadraticCurveTo(5.2, -56.0, 7.8, -53.0);
          ctx.quadraticCurveTo(6.2, -49.2, 4.0, -46.5);
          ctx.quadraticCurveTo(1.0, -49.2, -1.2, -53.0);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = cfg.trimColor;
          ctx.lineWidth = 1.2;
          ctx.stroke();

          ctx.fillStyle = cfg.glowColor;
          ctx.beginPath();
          ctx.moveTo(-4.6, -62.4);
          ctx.quadraticCurveTo(0.8, -60.8, 5.8, -62.2);
          ctx.lineTo(5.4, -58.4);
          ctx.quadraticCurveTo(0.8, -57.0, -4.4, -58.4);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = cfg.trimColor;
          ctx.beginPath();
          ctx.moveTo(-7.5, -39.0);
          ctx.quadraticCurveTo(0.5, -37.5, 8.2, -39.0);
          ctx.lineTo(8.0, -35.0);
          ctx.quadraticCurveTo(0.5, -33.5, -7.5, -35.0);
          ctx.closePath();
          ctx.fill();
        } else if (id === 5) {
          // 5: SHRINE MAIDEN HAORI -> White Kosode with Crossed Collar & Curved Haori Side
          ctx.strokeStyle = cfg.glowColor;
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.moveTo(-3.2, -60.5); ctx.quadraticCurveTo(1.5, -52.5, 5.8, -44.5);
          ctx.moveTo(6.2, -60.5); ctx.quadraticCurveTo(3.2, -53.5, 0.2, -46.5);
          ctx.stroke();

          ctx.fillStyle = baseCol;
          ctx.beginPath();
          ctx.moveTo(-7.8, -60.5);
          ctx.lineTo(-1.5, -60.5);
          ctx.bezierCurveTo(-1.8, -53.0, -2.2, -47.0, -2.5, -42.0);
          ctx.quadraticCurveTo(-5.5, -41.2, -8.5, -42.0);
          ctx.closePath();
          ctx.fill();
        } else if (id === 6) {
          // 6: CLASSIC MAID -> black fitted bodice (base fill above), white bib apron with frilled straps, round collar & ribbon bow
          // Apron bib over the chest/waist
          ctx.fillStyle = underCol;
          ctx.beginPath();
          ctx.moveTo(-3.2, -50.6);
          ctx.quadraticCurveTo(1.6, -49.4, 6.4, -50.6);
          ctx.lineTo(6.0, -35.0);
          ctx.quadraticCurveTo(1.2, -33.8, -3.6, -35.0);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = inkLine; ctx.lineWidth = 1.0; ctx.stroke();
          // Over-the-shoulder apron straps
          ctx.lineCap = 'round';
          ctx.strokeStyle = inkLine; ctx.lineWidth = 3.8;
          ctx.beginPath(); ctx.moveTo(-2.4, -50.2); ctx.lineTo(-5.0, -60.4); ctx.moveTo(5.4, -50.2); ctx.lineTo(6.4, -60.4); ctx.stroke();
          ctx.strokeStyle = underCol; ctx.lineWidth = 2.3;
          ctx.beginPath(); ctx.moveTo(-2.4, -50.2); ctx.lineTo(-5.0, -60.4); ctx.moveTo(5.4, -50.2); ctx.lineTo(6.4, -60.4); ctx.stroke();

          // Round white collar
          ctx.fillStyle = underCol;
          ctx.beginPath();
          ctx.moveTo(-6.2, -61.0);
          ctx.quadraticCurveTo(0.8, -55.2, 7.8, -60.6);
          ctx.lineTo(8.2, -58.4);
          ctx.quadraticCurveTo(1.0, -52.4, -6.6, -58.6);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = inkLine; ctx.lineWidth = 1.0; ctx.stroke();

          // Ribbon bow at the collar
          ctx.fillStyle = cfg.glowColor;
          ctx.strokeStyle = inkLine; ctx.lineWidth = 0.75;
          ctx.beginPath(); ctx.moveTo(1.2, -55.0); ctx.lineTo(-2.8, -57.2); ctx.lineTo(-2.8, -52.8); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(1.2, -55.0); ctx.lineTo(5.2, -57.2); ctx.lineTo(5.2, -52.8); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.arc(1.2, -55.0, 1.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        } else if (id === 7) {
          // 7: GOTHIC ROSE CORSET -> Off-Shoulder Sweetheart Bustier, Jeweled Choker & Lace-Up Basque Corset
          // Exposed bare upper chest & shoulders above the sweetheart corset line
          ctx.fillStyle = skin.base;
          ctx.beginPath();
          ctx.moveTo(-6.8, -60.5);
          ctx.lineTo(7.2, -60.5);
          ctx.lineTo(8.8, -54.2);
          ctx.quadraticCurveTo(4.5, -56.8, 1.5, -53.8);
          ctx.quadraticCurveTo(-2.5, -56.8, -6.8, -54.2);
          ctx.closePath();
          ctx.fill();

          // Jeweled Gothic Velvet Choker at neck base
          ctx.strokeStyle = '#14111f';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(-3.4, -60.2);
          ctx.quadraticCurveTo(1.2, -58.8, 5.2, -60.2);
          ctx.stroke();

          // Structured Center Corset Stomacher Panel (in underShirtColor) tapering to a V-point at the waist
          ctx.fillStyle = underCol;
          ctx.beginPath();
          ctx.moveTo(-2.8, -55.0);
          ctx.quadraticCurveTo(1.5, -53.2, 5.8, -55.0);
          ctx.lineTo(4.2, -35.5);
          ctx.lineTo(1.5, -33.2);
          ctx.lineTo(-1.4, -35.5);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = cfg.trimColor;
          ctx.lineWidth = 1.35;
          ctx.stroke();
        }

        // Crisp Outer Outline of Female Upper Torso
        ctx.strokeStyle = inkLine;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-7.5, -60);
        ctx.bezierCurveTo(-10.2, -53, -8.5, -45, -6.8, -39);
        ctx.quadraticCurveTo(-7.4, -36.5, -7.8, -34.5);
        ctx.quadraticCurveTo(0.5, -32.4, 8.2, -35.0);
        ctx.bezierCurveTo(7.4, -40, 7.6, -44, 8.4, -46.5);
        ctx.bezierCurveTo(13.4, -47.5, 14.0, -53.8, 9.2, -57.5);
        ctx.quadraticCurveTo(7.5, -59.5, 5.5, -60.5);
        ctx.stroke();

      } else {
        // ========================================================================
        // MALE HAND-DRAWN ANIME TORSO — 6 DISTINCT SILHOUETTES & ANATOMY
        // ========================================================================
        const lightCol = shadeHexColor(baseCol, 0.16);
        const secDark = shadeHexColor(secCol, -0.25);

        // Helper for sculpted male upper chest / clavicle / pectoral anatomy (used on Shirtless 1 & Open Haori 5)
        const drawMaleChestAnatomy = (fullBare) => {
          if (_bv && typeof bodyV2Chest === 'function') { bodyV2Chest(ctx, fullBare, skin, inkLine); return; } // BODY V2 (12zb)
          // 1. Base 3/4 Muscular Torso Silhouette (Broad lats & deltoid shelf tapering to waist)
          ctx.fillStyle = skin.base;
          ctx.beginPath();
          ctx.moveTo(-11.2, -62.0);
          ctx.bezierCurveTo(-13.4, -55.0, -11.4, -46.0, -8.8, -35.0);
          ctx.quadraticCurveTo(0.5, -33.2, 9.0, -35.0);
          ctx.bezierCurveTo(10.6, -44.0, 13.0, -53.0, 11.0, -61.5);
          ctx.quadraticCurveTo(0, -63.2, -11.2, -62.0);
          ctx.closePath();
          ctx.fill();

          // 2. 2-Tone Anime Cel-Shading on Left/Back Lat, Under-Pecs & Abdominal Linea Alba
          ctx.fillStyle = skin.shadow;
          ctx.beginPath();
          ctx.moveTo(-11.2, -62.0);
          ctx.bezierCurveTo(-13.4, -55.0, -11.4, -46.0, -8.8, -35.0);
          ctx.lineTo(-2.2, -34.5);
          ctx.bezierCurveTo(-3.2, -44.0, -4.5, -53.0, -2.8, -62.0);
          ctx.closePath();
          ctx.fill();

          // Under-pectoral shelf cel-shadows
          ctx.beginPath();
          ctx.moveTo(-5.8, -51.5);
          ctx.quadraticCurveTo(-0.5, -49.2, 3.8, -51.2);
          ctx.quadraticCurveTo(-0.5, -47.2, -5.8, -51.5);
          ctx.moveTo(4.2, -51.2);
          ctx.quadraticCurveTo(8.2, -49.2, 11.4, -51.5);
          ctx.quadraticCurveTo(8.2, -47.5, 4.2, -51.2);
          ctx.fill();

          // Soft specular highlights on upper pecs & abs
          ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
          ctx.beginPath();
          ctx.ellipse(0.2, -54.8, 3.2, 1.8, -0.15, 0, Math.PI * 2);
          ctx.ellipse(7.5, -54.8, 2.4, 1.6, 0.15, 0, Math.PI * 2);
          ctx.fill();

          // 3. Hand-Drawn Anime Anatomical Linework (Clavicles, Pecs, Serratus & 6-Pack Abs)
          ctx.strokeStyle = inkLine;
          ctx.lineWidth = 1.15;
          ctx.beginPath();
          // Clavicles & sternal notch
          ctx.moveTo(-6.2, -59.5); ctx.quadraticCurveTo(-1.5, -58.2, 1.2, -59.0);
          ctx.moveTo(3.2, -59.0); ctx.quadraticCurveTo(6.8, -58.2, 9.5, -59.6);
          // Pectoral lower contours & center sternum cleavage
          ctx.moveTo(3.8, -57.2); ctx.lineTo(3.8, -36.5);
          ctx.moveTo(-5.6, -51.4); ctx.quadraticCurveTo(-0.2, -49.4, 3.6, -51.4);
          ctx.moveTo(4.0, -51.4); ctx.quadraticCurveTo(8.0, -49.4, 11.2, -51.4);
          if (fullBare) {
            // Sculpted 6-pack abdominal contours & serratus ribs
            ctx.moveTo(-0.8, -46.8); ctx.quadraticCurveTo(1.5, -46.0, 3.5, -46.8);
            ctx.moveTo(4.2, -46.8); ctx.quadraticCurveTo(6.5, -46.0, 8.2, -46.8);
            ctx.moveTo(-0.5, -42.5); ctx.quadraticCurveTo(1.5, -41.8, 3.5, -42.5);
            ctx.moveTo(4.2, -42.5); ctx.quadraticCurveTo(6.2, -41.8, 7.8, -42.5);
            // Outer rectus abdominis curve
            ctx.moveTo(-1.6, -49.0); ctx.bezierCurveTo(-2.4, -44.0, -1.8, -39.5, -1.0, -36.0);
            ctx.moveTo(8.6, -49.0); ctx.bezierCurveTo(9.0, -44.0, 8.4, -39.5, 7.6, -36.0);
          }
          ctx.stroke();
        };

        if (id === 0) {
          // ====================================================================
          // OUTFIT 0: URBAN TECHWEAR (Cropped Hooded Street Bomber & Compression Inner)
          // ====================================================================
          // 1. Fitted compression inner shirt covering full chest & waist (no hollow center gap!)
          ctx.fillStyle = underCol;
          ctx.beginPath();
          ctx.moveTo(-9.5, -60.5);
          ctx.lineTo(9.5, -60.5);
          ctx.lineTo(8.6, -33.5);
          ctx.quadraticCurveTo(0, -31.8, -8.6, -33.5);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = inkLine;
          ctx.lineWidth = 1.25;
          ctx.stroke();

          // Tech belt with angled metallic buckle at waist
          ctx.fillStyle = '#1e1b2e';
          ctx.beginPath();
          ctx.moveTo(-9.4, -36.5);
          ctx.quadraticCurveTo(0, -34.8, 9.4, -36.5);
          ctx.lineTo(9.2, -32.8);
          ctx.quadraticCurveTo(0, -31.0, -9.2, -32.8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = cfg.glowColor;
          ctx.beginPath();
          ctx.moveTo(0.5, -36.2); ctx.lineTo(4.8, -36.0); ctx.lineTo(4.2, -32.8); ctx.lineTo(0.0, -33.0);
          ctx.closePath();
          ctx.fill();

          // 2. Cropped Puffed Tech Bomber Jacket Panels (Left & Right open over inner tee)
          ctx.fillStyle = baseCol;
          ctx.beginPath();
          ctx.moveTo(-11.4, -62.0);
          ctx.bezierCurveTo(-13.8, -54.0, -12.2, -46.5, -9.6, -40.5);
          ctx.quadraticCurveTo(-3.5, -39.2, 0.5, -40.8);
          ctx.lineTo(1.2, -59.5);
          ctx.lineTo(5.2, -59.5);
          ctx.lineTo(5.8, -40.8);
          ctx.quadraticCurveTo(8.5, -39.8, 10.2, -41.0);
          ctx.bezierCurveTo(12.2, -47.0, 13.4, -54.0, 11.2, -61.5);
          ctx.closePath();
          ctx.fill();

          // 2-tone cel shadow on left bomber panel
          ctx.fillStyle = darkCol;
          ctx.beginPath();
          ctx.moveTo(-11.4, -62.0);
          ctx.bezierCurveTo(-13.8, -54.0, -12.2, -46.5, -9.6, -40.5);
          ctx.lineTo(-4.2, -40.2);
          ctx.bezierCurveTo(-5.8, -47.5, -6.2, -54.5, -4.5, -61.5);
          ctx.closePath();
          ctx.fill();

          // Diagonal Tactical Chest Harness Strap + Glowing Cyber Emblem
          ctx.fillStyle = '#0f0d18';
          ctx.beginPath();
          ctx.moveTo(-8.8, -59.5);
          ctx.lineTo(-4.8, -60.2);
          ctx.lineTo(8.2, -43.5);
          ctx.lineTo(4.4, -42.5);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = cfg.glowColor;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(-6.8, -55.0); ctx.lineTo(-1.2, -54.2);
          ctx.moveTo(6.2, -54.5); ctx.lineTo(9.8, -53.8);
          ctx.stroke();

          // High Funnel Tech Hood / Windbreaker Collar framing the neck
          ctx.fillStyle = secCol;
          ctx.beginPath();
          ctx.moveTo(-8.2, -60.5);
          ctx.bezierCurveTo(-9.5, -65.5, -4.5, -67.5, 0.5, -65.5);
          ctx.bezierCurveTo(5.2, -67.2, 9.2, -65.0, 8.0, -60.2);
          ctx.quadraticCurveTo(3.5, -57.2, 2.5, -57.5);
          ctx.quadraticCurveTo(-2.5, -57.2, -8.2, -60.5);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = inkLine;
          ctx.lineWidth = 1.35;
          ctx.stroke();

          // Crisp Outer Bomber Jacket Outline & Fabric Folds
          ctx.beginPath();
          ctx.moveTo(-11.4, -62.0);
          ctx.bezierCurveTo(-13.8, -54.0, -12.2, -46.5, -9.6, -40.5);
          ctx.quadraticCurveTo(-3.5, -39.2, 0.5, -40.8);
          ctx.lineTo(1.2, -59.5);
          ctx.moveTo(5.2, -59.5);
          ctx.lineTo(5.8, -40.8);
          ctx.quadraticCurveTo(8.5, -39.8, 10.2, -41.0);
          ctx.bezierCurveTo(12.2, -47.0, 13.4, -54.0, 11.2, -61.5);
          ctx.stroke();

        } else if (id === 1) {
          // ====================================================================
          // OUTFIT 1: SHIRTLESS BRAWLER (Sculpted Anatomy, Prayer Beads & Torn Sash — No Tattoo)
          // ====================================================================
          drawMaleChestAnatomy(true);

          // Martial Master Prayer Beads (Juzu Necklace) draped around the collarbones
          const beadCount = 9;
          for (let b = 0; b < beadCount; b++) {
            const t = b / (beadCount - 1);
            const bx = -6.2 + t * 13.6;
            const by = -60.5 + Math.sin(t * Math.PI) * 5.2;
            ctx.fillStyle = b === 4 ? cfg.glowColor : cfg.trimColor;
            ctx.beginPath();
            ctx.arc(bx, by, b === 4 ? 2.1 : 1.55, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = inkLine;
            ctx.lineWidth = 0.9;
            ctx.stroke();
          }

          // Wrapped Cloth Martial Waist Sash & Sculpted Knot
          ctx.fillStyle = cfg.trimColor;
          ctx.beginPath();
          ctx.moveTo(-9.2, -37.2);
          ctx.quadraticCurveTo(0.5, -35.2, 9.4, -37.2);
          ctx.lineTo(9.0, -31.8);
          ctx.quadraticCurveTo(0.5, -29.8, -8.8, -31.8);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = inkLine;
          ctx.lineWidth = 1.3;
          ctx.stroke();

          // Sash cloth fold lines & side knot
          ctx.beginPath();
          ctx.moveTo(-7.5, -34.5); ctx.quadraticCurveTo(0, -32.8, 7.8, -34.2);
          ctx.stroke();
          ctx.fillStyle = shadeHexColor(cfg.trimColor, -0.15);
          ctx.beginPath();
          ctx.ellipse(-6.5, -34.2, 2.8, 3.2, -0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Outer Torso Muscle Contour Outline
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(-11.2, -62.0);
          ctx.bezierCurveTo(-13.4, -55.0, -11.4, -46.0, -8.8, -35.0);
          ctx.moveTo(9.0, -35.0);
          ctx.bezierCurveTo(10.6, -44.0, 13.0, -53.0, 11.0, -61.5);
          ctx.stroke();

        } else if (id === 2) {
          // ====================================================================
          // OUTFIT 2: ACADEMY UNBUTTONED (Open Blazer with Lapels, Knit Vest, Dress Shirt & Tie)
          // ====================================================================
          // 1. Untucked Dress Shirt Base & V-Neck Sweater Vest
          ctx.fillStyle = '#f8fafc';
          ctx.beginPath();
          ctx.moveTo(-9.5, -61.5);
          ctx.lineTo(9.5, -61.5);
          ctx.lineTo(8.8, -33.0);
          ctx.quadraticCurveTo(2.5, -30.5, -8.8, -33.0);
          ctx.closePath();
          ctx.fill();

          // Fitted Customizable Knit Vest over Shirt
          ctx.fillStyle = underCol;
          ctx.beginPath();
          ctx.moveTo(-8.5, -60.5);
          ctx.lineTo(2.5, -49.5);
          ctx.lineTo(8.5, -60.5);
          ctx.lineTo(8.4, -35.0);
          ctx.quadraticCurveTo(2.5, -33.2, -8.4, -35.0);
          ctx.closePath();
          ctx.fill();

          // Gold/Trim V-neck ribbing on vest
          ctx.strokeStyle = cfg.trimColor;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(-6.2, -60.2);
          ctx.lineTo(2.5, -49.2);
          ctx.lineTo(7.8, -60.2);
          ctx.stroke();

          // 2. Loosened Fluttering School Tie with Gold Tie-Clip
          ctx.fillStyle = cfg.glowColor;
          ctx.beginPath();
          ctx.moveTo(1.2, -58.5);
          ctx.lineTo(4.4, -58.5);
          ctx.bezierCurveTo(5.6, -51.0, 6.8, -44.0, 5.2, -38.5);
          ctx.lineTo(2.8, -36.0);
          ctx.lineTo(0.8, -39.0);
          ctx.bezierCurveTo(2.0, -44.5, 1.8, -51.0, 1.2, -58.5);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = inkLine;
          ctx.lineWidth = 1.1;
          ctx.stroke();

          // Tie-clip
          ctx.fillStyle = cfg.trimColor;
          ctx.beginPath();
          ctx.moveTo(1.5, -47.5); ctx.lineTo(5.4, -47.0); ctx.lineTo(5.2, -45.6); ctx.lineTo(1.4, -46.1);
          ctx.closePath();
          ctx.fill();

          // 3. Unbuttoned Flared Academy Blazer Panels with Notched Lapels & Crest
          ctx.fillStyle = baseCol;
          ctx.beginPath();
          // Left near blazer side
          ctx.moveTo(-11.2, -62.0);
          ctx.lineTo(-3.2, -61.5);
          ctx.lineTo(-0.5, -51.0);
          ctx.bezierCurveTo(-1.2, -43.0, -2.5, -37.0, -3.5, -33.0);
          ctx.quadraticCurveTo(-7.5, -32.8, -10.2, -34.5);
          ctx.bezierCurveTo(-11.2, -43.5, -13.0, -53.5, -11.2, -62.0);
          // Right far blazer edge
          ctx.moveTo(6.8, -61.2);
          ctx.lineTo(11.0, -61.2);
          ctx.bezierCurveTo(12.6, -53.0, 11.2, -43.5, 10.2, -34.2);
          ctx.lineTo(6.8, -33.5);
          ctx.bezierCurveTo(7.4, -42.5, 7.6, -51.5, 6.8, -61.2);
          ctx.closePath();
          ctx.fill();

          // Notched Lapel Collar & Gold Academy Pocket Crest
          ctx.fillStyle = darkCol;
          ctx.beginPath();
          ctx.moveTo(-5.8, -61.8);
          ctx.lineTo(-1.2, -56.5);
          ctx.lineTo(-3.2, -54.8);
          ctx.lineTo(-1.0, -49.5);
          ctx.lineTo(-5.2, -53.5);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = cfg.trimColor;
          ctx.lineWidth = 1.25;
          ctx.stroke();

          // White popped dress shirt collar points at neck
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.moveTo(-4.8, -62.2); ctx.lineTo(0.8, -56.8); ctx.lineTo(2.4, -58.8);
          ctx.moveTo(6.2, -62.0); ctx.lineTo(4.2, -56.8); ctx.lineTo(2.4, -58.8);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = inkLine;
          ctx.lineWidth = 1.15;
          ctx.stroke();

          // Crisp Outer Blazer Outline
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(-11.2, -62.0);
          ctx.bezierCurveTo(-13.0, -53.5, -11.2, -43.5, -10.2, -34.5);
          ctx.quadraticCurveTo(-7.5, -32.8, -3.5, -33.0);
          ctx.lineTo(-0.5, -51.0);
          ctx.lineTo(-3.2, -61.5);
          ctx.moveTo(6.8, -61.2);
          ctx.lineTo(11.0, -61.2);
          ctx.bezierCurveTo(12.6, -53.0, 11.2, -43.5, 10.2, -34.2);
          ctx.lineTo(6.8, -33.5);
          ctx.stroke();

        } else if (id === 3 || id === 4) {
          // ====================================================================
          // OUTFIT 3: IMMORTAL HANFU ROBE (Jiaoling cross-collar pao, wide collar band, sash, jade pei & split robe skirt)
          // OUTFIT 4: SHINOBI SHOZOKU (Wrap jacket over kusari mail, dark obi, tucked tanto & tattsuke-bakama waist)
          // ====================================================================
          const hanfu = id === 3;
          const bandCol = hanfu ? secCol : shadeHexColor(baseCol, -0.32);

          // Cross-collar band helper: V-side edge + outer edge, optional off-white inner-robe edging and trim piping
          const collarBand = (vA, vC, vB, oB, oC, oA, lining) => {
            if (lining) {
              ctx.fillStyle = lining;
              ctx.beginPath();
              ctx.moveTo(vA[0] + 1.1, vA[1]); ctx.quadraticCurveTo(vC[0] + 1.1, vC[1] - 0.4, vB[0] + 0.5, vB[1] - 1.1);
              ctx.lineTo(oB[0], oB[1]); ctx.quadraticCurveTo(oC[0], oC[1], oA[0], oA[1]);
              ctx.closePath(); ctx.fill();
            }
            ctx.fillStyle = bandCol;
            ctx.beginPath();
            ctx.moveTo(vA[0], vA[1]); ctx.quadraticCurveTo(vC[0], vC[1], vB[0], vB[1]);
            ctx.lineTo(oB[0], oB[1]); ctx.quadraticCurveTo(oC[0], oC[1], oA[0], oA[1]);
            ctx.closePath(); ctx.fill();
            if (hanfu) {
              ctx.strokeStyle = cfg.trimColor; ctx.lineWidth = 0.6; ctx.globalAlpha = 0.85;
              ctx.beginPath();
              ctx.moveTo(vA[0] + 0.5, vA[1] + 0.3); ctx.quadraticCurveTo(vC[0] - 0.2, vC[1] + 0.7, vB[0] - 0.2, vB[1] + 0.8);
              ctx.stroke(); ctx.globalAlpha = 1;
            }
            ctx.strokeStyle = inkLine; ctx.lineWidth = 0.95;
            ctx.beginPath();
            ctx.moveTo(vA[0], vA[1]); ctx.quadraticCurveTo(vC[0], vC[1], vB[0], vB[1]);
            ctx.moveTo(oB[0], oB[1]); ctx.quadraticCurveTo(oC[0], oC[1], oA[0], oA[1]);
            ctx.stroke();
          };

          if (hanfu) {
            // 0. Split robe skirt (two panels that follow each thigh), drawn first so the bodice overlaps the waist
            const panel = (pivX, ang, outerX, hemCtrl, innerTop, innerHem, back) => {
              ctx.save();
              ctx.translate(pivX, -35); ctx.rotate(ang); ctx.translate(-pivX, 35);
              const col = back ? darkCol : baseCol;
              ctx.fillStyle = col;
              ctx.beginPath();
              ctx.moveTo(outerX[0], -37.5);
              ctx.bezierCurveTo(outerX[0] + outerX[1] * 0.35, -29, outerX[0] + outerX[1] * 0.75, -20, outerX[0] + outerX[1], -11.2);
              ctx.quadraticCurveTo(hemCtrl[0], hemCtrl[1], innerHem, -10.8);
              ctx.lineTo(innerTop, -37.5);
              ctx.closePath(); ctx.fill();
              // hem band
              ctx.strokeStyle = bandCol; ctx.lineWidth = 2.4;
              ctx.beginPath(); ctx.moveTo(outerX[0] + outerX[1] * 0.98, -12.2);
              ctx.quadraticCurveTo(hemCtrl[0], hemCtrl[1] - 1.1, innerHem, -11.9); ctx.stroke();
              ctx.strokeStyle = cfg.trimColor; ctx.lineWidth = 0.6;
              ctx.beginPath(); ctx.moveTo(outerX[0] + outerX[1] * 0.97, -13.6);
              ctx.quadraticCurveTo(hemCtrl[0], hemCtrl[1] - 2.5, innerHem, -13.3); ctx.stroke();
              // soft drape folds
              ctx.strokeStyle = inkLine; ctx.globalAlpha = 0.35; ctx.lineWidth = 0.75;
              ctx.beginPath();
              const mid = (outerX[0] + innerTop) * 0.5;
              ctx.moveTo(mid, -33); ctx.quadraticCurveTo(mid + outerX[1] * 0.3, -24, mid + outerX[1] * 0.55, -14);
              ctx.stroke(); ctx.globalAlpha = 1;
              // outline
              ctx.strokeStyle = inkLine; ctx.lineWidth = 1.15;
              ctx.beginPath();
              ctx.moveTo(outerX[0], -37.5);
              ctx.bezierCurveTo(outerX[0] + outerX[1] * 0.35, -29, outerX[0] + outerX[1] * 0.75, -20, outerX[0] + outerX[1], -11.2);
              ctx.quadraticCurveTo(hemCtrl[0], hemCtrl[1], innerHem, -10.8);
              ctx.lineTo(innerTop, -36);
              ctx.stroke();
              ctx.restore();
            };
            panel(-4.2, (r.legL_hip || 0) * 0.5, [-9.4, -3.4], [-5.5, -9.4], 2.4, 2.8, true);
            panel(5, (r.legR_hip || 0) * 0.5, [9.6, 3.4], [6.2, -9.6], -1.6, -1.2, false);
            // front opening edge band down the overlapping panel
            ctx.save();
            ctx.translate(5, -35); ctx.rotate((r.legR_hip || 0) * 0.5); ctx.translate(-5, 35);
            ctx.fillStyle = bandCol;
            ctx.beginPath();
            ctx.moveTo(-1.6, -37); ctx.lineTo(0.9, -37); ctx.lineTo(1.3, -11.3); ctx.lineTo(-1.2, -11.0); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = cfg.trimColor; ctx.lineWidth = 0.6;
            ctx.beginPath(); ctx.moveTo(0.5, -36.5); ctx.lineTo(0.9, -12); ctx.stroke();
            ctx.strokeStyle = inkLine; ctx.lineWidth = 1.0;
            ctx.beginPath(); ctx.moveTo(-1.6, -37); ctx.lineTo(-1.2, -11.0); ctx.stroke();
            ctx.restore();
          } else {
            // 0. Tattsuke-bakama waist: loose trouser top gathered under the obi
            ctx.fillStyle = secCol;
            ctx.beginPath();
            ctx.moveTo(-9.4, -35.5); ctx.lineTo(9.6, -35.5);
            ctx.quadraticCurveTo(10.8, -30, 10.4, -25.5);
            ctx.quadraticCurveTo(0.4, -23.6, -10.2, -25.5);
            ctx.quadraticCurveTo(-10.6, -30, -9.4, -35.5);
            ctx.closePath(); ctx.fill();
            ctx.strokeStyle = inkLine; ctx.globalAlpha = 0.4; ctx.lineWidth = 0.75;
            ctx.beginPath();
            ctx.moveTo(-4, -33); ctx.quadraticCurveTo(-4.6, -29, -5.4, -25);
            ctx.moveTo(3.6, -33); ctx.quadraticCurveTo(4.2, -29, 4.8, -24.6);
            ctx.stroke(); ctx.globalAlpha = 1;
          }

          // 1. Robe / jacket body with tapered waist + 2-tone shadow side
          ctx.fillStyle = baseCol;
          ctx.beginPath();
          ctx.moveTo(-11.2, -62.0);
          ctx.bezierCurveTo(-13.2, -54.0, -11.0, -45.0, -8.8, -35.5);
          ctx.lineTo(9.0, -35.5);
          ctx.bezierCurveTo(11.0, -45.0, 12.8, -54.0, 11.0, -61.5);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = darkCol;
          ctx.beginPath();
          ctx.moveTo(-11.2, -62.0);
          ctx.bezierCurveTo(-13.2, -54.0, -11.0, -45.0, -8.8, -35.5);
          ctx.lineTo(-3.4, -35.5);
          ctx.bezierCurveTo(-4.6, -45.5, -6.0, -54.0, -4.8, -62.0);
          ctx.closePath();
          ctx.fill();

          // 2. Neck opening: inner robe (hanfu) or kusari chain-mail (shinobi)
          ctx.fillStyle = underCol;
          ctx.beginPath();
          ctx.moveTo(-4.4, -62.6); ctx.lineTo(2.4, -51.6); ctx.lineTo(6.0, -62.4); ctx.closePath();
          ctx.fill();
          if (!hanfu) {
            ctx.save(); ctx.clip();
            ctx.strokeStyle = shadeHexColor(underCol, 0.45); ctx.globalAlpha = 0.55; ctx.lineWidth = 0.5;
            ctx.beginPath();
            for (let k = -8; k <= 8; k += 1.6) {
              ctx.moveTo(k - 6, -63); ctx.lineTo(k + 6, -51);
              ctx.moveTo(k + 6, -63); ctx.lineTo(k - 6, -51);
            }
            ctx.stroke();
            ctx.restore();
          }

          // 3. Cross collar: right panel (under), then left panel crossing over to the right hip (left-over-right)
          const lining = hanfu ? '#ece6d6' : null;
          collarBand([5.6, -62.6], [4.4, -58], [2.6, -54.2], [4.6, -52.6], [6.8, -57.4], [8.6, -61.8], lining);
          collarBand([-3.4, -62.6], [2.6, -55.4], [10.4, -46.4], [10.2, -42.4], [0.0, -51.4], [-6.8, -62.2], lining);

          // 4. Waist: wide cloth sash (hanfu yaodai) / dark obi (shinobi)
          const sashCol = hanfu ? bandCol : shadeHexColor(baseCol, -0.45);
          ctx.fillStyle = sashCol;
          ctx.beginPath();
          ctx.moveTo(-9.6, -40.6);
          ctx.quadraticCurveTo(0.5, -38.8, 9.8, -40.6);
          ctx.lineTo(9.4, -33.6);
          ctx.quadraticCurveTo(0.5, -31.6, -9.3, -33.6);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = inkLine; ctx.lineWidth = 1.1; ctx.stroke();
          // cord through the middle of the sash
          ctx.strokeStyle = cfg.trimColor; ctx.lineWidth = hanfu ? 1.1 : 0.9;
          ctx.beginPath();
          ctx.moveTo(-9.4, -37.0); ctx.quadraticCurveTo(0.5, -35.2, 9.6, -37.0);
          ctx.stroke();

          if (hanfu) {
            // Sash knot with two hanging ties
            ctx.fillStyle = bandCol;
            ctx.beginPath(); ctx.ellipse(6.2, -36.6, 2.2, 1.8, 0.2, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = inkLine; ctx.lineWidth = 0.9; ctx.stroke();
            const tieSway = (r.legR_hip || 0) * 0.35;
            ctx.save();
            ctx.translate(6.2, -35.4); ctx.rotate(tieSway);
            ctx.fillStyle = bandCol;
            ctx.beginPath();
            ctx.moveTo(-1.2, 0); ctx.quadraticCurveTo(-2.2, 7, -1.4, 13.5); ctx.lineTo(0.4, 13.0); ctx.quadraticCurveTo(-0.2, 6.5, 0.6, 0);
            ctx.moveTo(0.6, 0); ctx.quadraticCurveTo(2.0, 6, 3.0, 11.0); ctx.lineTo(4.6, 10.4); ctx.quadraticCurveTo(3.4, 5.5, 1.8, 0);
            ctx.fill();
            ctx.strokeStyle = inkLine; ctx.lineWidth = 0.8; ctx.stroke();
            ctx.restore();

            // Jade pei pendant on a silk cord with tassel
            const peiSway = (r.legL_hip || 0) * 0.3;
            ctx.save();
            ctx.translate(-2.4, -34.2); ctx.rotate(peiSway);
            ctx.strokeStyle = cfg.trimColor; ctx.lineWidth = 0.75;
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 6.4); ctx.stroke();
            ctx.fillStyle = cfg.glowColor;
            ctx.beginPath(); ctx.arc(0, 8.8, 2.5, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = inkLine; ctx.lineWidth = 0.8; ctx.stroke();
            ctx.fillStyle = 'rgba(255,255,255,0.55)';
            ctx.beginPath(); ctx.arc(-0.8, 8.0, 0.7, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = sashCol;
            ctx.beginPath(); ctx.arc(0, 8.8, 0.8, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = cfg.trimColor; ctx.lineWidth = 0.6;
            ctx.beginPath();
            ctx.moveTo(0, 11.3); ctx.lineTo(0, 12.6);
            for (let t = -1; t <= 1; t++) { ctx.moveTo(0, 12.6); ctx.lineTo(t * 0.9, 17.2); }
            ctx.stroke();
            ctx.restore();
          } else {
            // Obi knot on the near hip
            ctx.fillStyle = sashCol;
            ctx.beginPath(); ctx.ellipse(7.0, -36.8, 1.9, 1.6, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = inkLine; ctx.lineWidth = 0.85; ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(6.2, -35.6); ctx.lineTo(5.2, -30.6); ctx.lineTo(6.8, -30.8);
            ctx.moveTo(7.8, -35.6); ctx.lineTo(9.0, -31.4); ctx.lineTo(10.2, -32.0);
            ctx.fill(); ctx.stroke();

            // Tanto tucked diagonally through the obi: wrapped grip, small tsuba, lacquered scabbard
            ctx.save();
            ctx.translate(-5.6, -38.6); ctx.rotate(-0.62);
            ctx.fillStyle = '#16121e';
            ctx.beginPath(); ctx.roundRect(0, -1.05, 13.5, 2.1, 1.0); ctx.fill();
            ctx.strokeStyle = inkLine; ctx.lineWidth = 0.75; ctx.stroke();
            ctx.fillStyle = cfg.trimColor;
            ctx.beginPath(); ctx.ellipse(0, 0, 0.7, 1.8, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#2a2433';
            ctx.beginPath(); ctx.roundRect(-5.2, -0.95, 4.6, 1.9, 0.8); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = cfg.trimColor; ctx.lineWidth = 0.45;
            ctx.beginPath();
            for (let k = -4.6; k < -1; k += 1.2) { ctx.moveTo(k, -0.9); ctx.lineTo(k + 0.6, 0.9); ctx.moveTo(k + 0.6, -0.9); ctx.lineTo(k, 0.9); }
            ctx.stroke();
            ctx.restore();
          }

          // 5. Crisp outer outline
          ctx.strokeStyle = inkLine;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(-11.2, -62.0);
          ctx.bezierCurveTo(-13.2, -54.0, -11.0, -45.0, -8.8, -35.5);
          ctx.moveTo(9.0, -35.5);
          ctx.bezierCurveTo(11.0, -45.0, 12.8, -54.0, 11.0, -61.5);
          ctx.stroke();

        } else if (id === 5) {
          // ====================================================================
          // OUTFIT 5: SOVEREIGN SILK HAORI (Open-Chest Ronin Kimono & Draped Haori Coat)
          // ====================================================================
          // 1. Bare Sculpted Upper Chest & Collarbones visible through the deep V-opening
          drawMaleChestAnatomy(false);

          // 2. Draped Silk Haori & Kimono Robe Halves framing the bare chest
          ctx.fillStyle = baseCol;
          ctx.beginPath();
          // Left side robe & wide lapel
          ctx.moveTo(-11.5, -62.0);
          ctx.lineTo(-3.8, -61.8);
          ctx.bezierCurveTo(-1.2, -53.0, 1.5, -45.0, 4.8, -36.5);
          ctx.lineTo(-9.2, -35.5);
          ctx.bezierCurveTo(-11.5, -44.5, -13.5, -53.5, -11.5, -62.0);
          // Right side robe edge
          ctx.moveTo(6.8, -61.5);
          ctx.lineTo(11.2, -61.5);
          ctx.bezierCurveTo(13.0, -53.0, 11.2, -44.0, 9.2, -35.5);
          ctx.lineTo(3.2, -36.5);
          ctx.bezierCurveTo(5.8, -45.0, 6.8, -53.5, 6.8, -61.5);
          ctx.closePath();
          ctx.fill();

          // Gold/Trim Inner Kimono Collar Band along the deep V-chest opening
          ctx.strokeStyle = cfg.trimColor;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(-4.0, -61.8);
          ctx.bezierCurveTo(-1.0, -53.0, 1.8, -45.0, 5.0, -37.0);
          ctx.moveTo(7.2, -61.5);
          ctx.bezierCurveTo(6.8, -53.5, 5.2, -47.0, 2.2, -41.5);
          ctx.stroke();

          // Ceremonial Braided Haori-Himo Chest Cord with Tassel
          ctx.strokeStyle = cfg.glowColor;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(-2.5, -49.5);
          ctx.quadraticCurveTo(2.5, -47.2, 6.8, -49.5);
          ctx.stroke();
          ctx.fillStyle = cfg.trimColor;
          ctx.beginPath();
          ctx.arc(2.4, -48.2, 2.0, 0, Math.PI * 2);
          ctx.fill();

          // Wide Pleated Martial Obi Sash with Layered Knot at Waist
          ctx.fillStyle = secCol;
          ctx.beginPath();
          ctx.moveTo(-9.6, -38.8);
          ctx.quadraticCurveTo(0.5, -36.8, 9.6, -38.8);
          ctx.lineTo(9.4, -31.2);
          ctx.quadraticCurveTo(0.5, -29.2, -9.4, -31.2);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = inkLine;
          ctx.lineWidth = 1.35;
          ctx.stroke();

          // Golden Obi-Jime Cord tied around the center of the Obi
          ctx.strokeStyle = cfg.trimColor;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(-9.4, -34.8);
          ctx.quadraticCurveTo(0.5, -33.0, 9.4, -34.8);
          ctx.stroke();

          // Crisp Outer Haori Ink Outline
          ctx.strokeStyle = inkLine;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(-11.5, -62.0);
          ctx.bezierCurveTo(-13.5, -53.5, -11.5, -44.5, -9.2, -35.5);
          ctx.moveTo(9.2, -35.5);
          ctx.bezierCurveTo(11.2, -44.0, 13.0, -53.0, 11.2, -61.5);
          ctx.stroke();

        } else if (id === 6) {
          // ====================================================================
          // OUTFIT 6: EXECUTIVE DRESS SHIRT (shirt only — tucked shirt, silk tie, belt & trousers; NO jacket/vest)
          // ====================================================================
          const shirtCol = cfg.underShirtColor || '#f8fafc';
          const pantsCol = cfg.secondaryColor || '#1e293b';

          // 1. Trouser waistband (under the tucked-in shirt tail)
          const trouserGrad = ctx.createLinearGradient(-10, -36, 10, -31);
          trouserGrad.addColorStop(0, shadeHexColor(pantsCol, -0.18));
          trouserGrad.addColorStop(1, pantsCol);
          ctx.fillStyle = trouserGrad;
          ctx.beginPath();
          ctx.moveTo(-9.4, -37.0); ctx.lineTo(9.4, -37.0);
          ctx.lineTo(9.0, -30.5); ctx.lineTo(-9.0, -30.5);
          ctx.closePath();
          ctx.fill();

          // 2. Dress-shirt body: soft 2-tone cel shading (shadow on the back side, light on the front)
          const shirtGrad = ctx.createLinearGradient(-11, 0, 11, 0);
          shirtGrad.addColorStop(0, shadeHexColor(shirtCol, -0.16));
          shirtGrad.addColorStop(0.45, shirtCol);
          shirtGrad.addColorStop(1, shadeHexColor(shirtCol, 0.05));
          ctx.fillStyle = shirtGrad;
          ctx.beginPath();
          // Same silhouette as the torso clip/outline so no empty gap appears between shirt and body edge
          ctx.moveTo(-10.6, -62.0);
          ctx.quadraticCurveTo(-12.4, -60.6, -12.5, -57.0);
          ctx.bezierCurveTo(-12.0, -49.0, -11.0, -42.0, -9.8, -37.4);
          ctx.lineTo(9.6, -37.4);
          ctx.bezierCurveTo(10.8, -42.0, 12.4, -49.0, 13.2, -57.0);
          ctx.quadraticCurveTo(12.9, -60.6, 10.6, -62.0);
          ctx.closePath();
          ctx.fill();

          // Gentle fold shadow under the chest & pulling at the tucked waist
          ctx.fillStyle = shadeHexColor(shirtCol, -0.10);
          ctx.globalAlpha = 0.55;
          ctx.beginPath();
          ctx.moveTo(-9.6, -47.5); ctx.quadraticCurveTo(0, -45.2, 9.6, -47.5);
          ctx.lineTo(9.4, -45.6); ctx.quadraticCurveTo(0, -43.4, -9.4, -45.6);
          ctx.closePath();
          ctx.fill();
          ctx.globalAlpha = 1;

          // 3. Leather belt (drawn over the shirt tail) with polished buckle
          ctx.fillStyle = '#17121f';
          ctx.fillRect(-9.6, -37.6, 19.2, 3.3);
          ctx.strokeStyle = inkLine;
          ctx.lineWidth = 1.1;
          ctx.strokeRect(-9.6, -37.6, 19.2, 3.3);
          ctx.fillStyle = cfg.trimColor;
          ctx.beginPath(); ctx.roundRect(-1.9, -38.0, 3.8, 4.1, 0.8); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#17121f';
          ctx.fillRect(-0.6, -36.8, 1.2, 2.4);

          // 4. Silk necktie: Windsor knot + tapered blade (lies flat down the placket, tip above the belt)
          const tieCol = cfg.glowColor;
          ctx.fillStyle = tieCol;
          ctx.beginPath();
          ctx.moveTo(-1.35, -57.6); ctx.lineTo(1.35, -57.6);
          ctx.lineTo(2.7, -41.0); ctx.lineTo(0, -38.4); ctx.lineTo(-2.7, -41.0);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = shadeHexColor(tieCol, -0.22);
          ctx.beginPath();
          ctx.moveTo(-1.35, -57.6); ctx.lineTo(0, -57.6); ctx.lineTo(0, -38.4); ctx.lineTo(-2.7, -41.0);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = inkLine; ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(-1.35, -57.6); ctx.lineTo(-2.7, -41.0); ctx.lineTo(0, -38.4); ctx.lineTo(2.7, -41.0); ctx.lineTo(1.35, -57.6);
          ctx.stroke();
          // Knot
          ctx.fillStyle = shadeHexColor(tieCol, 0.12);
          ctx.beginPath();
          ctx.moveTo(-2.1, -61.4); ctx.lineTo(2.1, -61.4); ctx.lineTo(1.5, -57.2); ctx.lineTo(-1.5, -57.2);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          // Gold tie-clip
          ctx.fillStyle = cfg.trimColor;
          ctx.fillRect(-1.9, -50.2, 3.8, 1.3);
          ctx.strokeStyle = inkLine; ctx.lineWidth = 0.6; ctx.strokeRect(-1.9, -50.2, 3.8, 1.3);

          // 5. Shirt collar: two pointed wings folded over the tie knot
          ctx.fillStyle = shirtCol;
          ctx.strokeStyle = inkLine; ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(-0.9, -62.2); ctx.lineTo(-6.3, -61.2); ctx.lineTo(-3.4, -55.4); ctx.lineTo(-0.9, -58.6);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(0.9, -62.2); ctx.lineTo(6.3, -61.2); ctx.lineTo(3.4, -55.4); ctx.lineTo(0.9, -58.6);
          ctx.closePath(); ctx.fill(); ctx.stroke();

          // (Side outlines are drawn by drawSculptedTorso so shirt, arms and neck share one clean contour)

        } else if (id === 7) {
          // ====================================================================
          // OUTFIT 7: ASURA MONK GARB (One-Shoulder Draped Kasaya Robe, Bare Right Chest & Giant Rosary)
          // ====================================================================
          // 1. Bare Sculpted Right Pectoral, Clavicle & Ribs on the exposed side
          drawMaleChestAnatomy(true);

          // 2. Asymmetrical One-Shoulder Draped Monk Kasaya Robe (Covers left shoulder, drapes diagonally to right hip)
          const monkGrad = ctx.createLinearGradient(-12, -62, 9, -34);
          monkGrad.addColorStop(0, darkCol);
          monkGrad.addColorStop(0.6, baseCol);
          monkGrad.addColorStop(1, lightCol);
          ctx.fillStyle = monkGrad;
          ctx.beginPath();
          ctx.moveTo(-11.5, -62.0);
          ctx.lineTo(-2.5, -62.0);
          ctx.bezierCurveTo(1.8, -53.5, 6.2, -44.5, 9.2, -35.5);
          ctx.lineTo(-9.2, -35.5);
          ctx.bezierCurveTo(-11.5, -44.5, -13.5, -53.5, -11.5, -62.0);
          ctx.closePath();
          ctx.fill();

          // Gold Brocade Kasaya Border Trim Band along the diagonal chest drape
          ctx.fillStyle = secCol;
          ctx.beginPath();
          ctx.moveTo(-4.8, -62.0);
          ctx.lineTo(-1.8, -62.0);
          ctx.bezierCurveTo(2.4, -53.5, 6.8, -44.5, 9.4, -35.8);
          ctx.lineTo(6.2, -35.8);
          ctx.bezierCurveTo(3.5, -44.5, -0.8, -53.5, -4.8, -62.0);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = cfg.trimColor;
          ctx.lineWidth = 1.5;
          ctx.stroke();

          // 3. Oversized Sacred Asura Prayer Beads (Draped diagonally from neck across the bare chest)
          const monkBeads = [
            [-5.2, -60.2], [-2.2, -57.8], [1.2, -55.0], [4.6, -52.2],
            [7.5, -49.2], [9.2, -45.8]
          ];
          monkBeads.forEach((mb, bIdx) => {
            ctx.fillStyle = bIdx === 2 ? cfg.glowColor : cfg.trimColor;
            ctx.beginPath();
            ctx.arc(mb[0], mb[1], bIdx === 2 ? 2.5 : 2.0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = inkLine;
            ctx.lineWidth = 1.0;
            ctx.stroke();
          });

          // 4. Heavy Braided Rope Waist Obi & Hanging Scripture Talisman Tab
          ctx.fillStyle = underCol;
          ctx.beginPath();
          ctx.moveTo(-9.5, -38.2);
          ctx.quadraticCurveTo(0.5, -36.2, 9.5, -38.2);
          ctx.lineTo(9.2, -31.5);
          ctx.quadraticCurveTo(0.5, -29.5, -9.2, -31.5);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = inkLine;
          ctx.lineWidth = 1.35;
          ctx.stroke();

          // Braided Gold Shimenawa Waist Cord & Talisman Scroll
          ctx.strokeStyle = cfg.trimColor;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(-9.4, -34.8);
          ctx.quadraticCurveTo(0.5, -32.8, 9.4, -34.8);
          ctx.stroke();

          ctx.fillStyle = '#f8fafc';
          ctx.beginPath();
          ctx.moveTo(1.5, -33.2);
          ctx.lineTo(5.2, -33.0);
          ctx.lineTo(4.8, -24.5);
          ctx.lineTo(1.0, -24.8);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = cfg.glowColor;
          ctx.lineWidth = 1.1;
          ctx.stroke();

          // Crisp Outer Kasaya & Muscular Chest Outline
          ctx.strokeStyle = inkLine;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(-11.5, -62.0);
          ctx.bezierCurveTo(-13.5, -53.5, -11.5, -44.5, -9.2, -35.5);
          ctx.moveTo(9.2, -35.5);
          ctx.bezierCurveTo(11.0, -44.0, 13.0, -53.0, 11.0, -61.5);
          ctx.stroke();
        }
      }

      if (XO && XO.torsoAfter) XO.torsoAfter(ctx, cfg, r, skin, inkLine); // upgrade layer on top of the original outfit
      ctx.restore();
    }
