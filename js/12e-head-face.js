    // ============================================================================
    // 12E. SEPARATE NECK CYLINDER & 3/4 PERSPECTIVE ANIME HEAD & EXPRESSIVE EYES
    // ============================================================================
    function drawNeckSegment(ctx, headX, headY, skin, inkLine) {
      ctx.save();
      // Compact, half-height curved anime neck bridging cleanly into the collarbones with zero grey gaps
      ctx.fillStyle = skin.base;
      ctx.beginPath();
      ctx.moveTo(headX - 3.6, headY + 8.5);
      ctx.lineTo(headX + 2.8, headY + 8.5);
      ctx.bezierCurveTo(headX + 3.0, headY + 11.5, 4.2, -60.5, 5.6, -57.2);
      ctx.quadraticCurveTo(0, -55.4, -5.8, -57.2);
      ctx.bezierCurveTo(-4.2, -60.5, headX - 3.6, headY + 11.5, headX - 3.6, headY + 8.5);
      ctx.closePath();
      ctx.fill();

      // Subtle warm skin-toned under-chin shadow crescent (never muddy/grey)
      ctx.fillStyle = skin.shadow;
      ctx.beginPath();
      ctx.moveTo(headX - 3.4, headY + 9.2);
      ctx.lineTo(headX + 2.6, headY + 9.2);
      ctx.lineTo(headX + 2.4, headY + 11.8);
      ctx.quadraticCurveTo(headX - 0.5, headY + 12.8, headX - 3.4, headY + 12.2);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = inkLine;
      ctx.lineWidth = 1.28;
      ctx.beginPath();
      ctx.moveTo(headX - 3.4, headY + 9.2);
      ctx.bezierCurveTo(headX - 3.4, headY + 11.8, -3.6, -60.5, -4.0, -59.0);
      ctx.moveTo(headX + 2.6, headY + 9.2);
      ctx.bezierCurveTo(headX + 2.6, headY + 11.8, 3.2, -60.5, 3.6, -59.0);
      ctx.stroke();
      ctx.restore();
    }

    function drawMatureHeadAndFace(ctx, cfg, isFemale, isBlinking, poseState, skin, inkLine) {
      if (!isFemale && ART_UPGRADE.maleFaceStyle === 'alt' && typeof drawMaleFaceAlt === 'function') {
        drawMaleFaceAlt(ctx, cfg, isBlinking, poseState, skin, inkLine); // 12s: alternative male face
        return;
      }
      if (!isFemale && ART_UPGRADE.faceV2Male && typeof drawMaleFaceV2 === 'function') {
        drawMaleFaceV2(ctx, cfg, isBlinking, poseState, skin, inkLine); // 12r: upgraded male face
        return;
      }
      if (isFemale && ART_UPGRADE.faceV2Female && typeof drawFemaleFaceV2 === 'function') {
        drawFemaleFaceV2(ctx, cfg, isBlinking, poseState, skin, inkLine); // 12r: upgraded female face
        return;
      }
      ctx.save();
      const baseCol = cfg.hairColor;
      const darkHair = shadeHexColor(baseCol, -0.22);
      const eyeCol = cfg.eyeColor || cfg.glowColor;

      // 1. Upper Cranium Hair Cap (Kept strictly above y = +1.5 and using baseCol so NO grey zone ever pokes out below hairstyles!)
      ctx.fillStyle = baseCol;
      ctx.beginPath();
      ctx.moveTo(-11.2, 1.5);
      ctx.bezierCurveTo(-12.8, -5.5, -11.5, -15.5, -0.5, -15.5);
      ctx.bezierCurveTo(9.8, -15.5, 11.2, -7.5, 9.8, 0.5);
      ctx.closePath();
      ctx.fill();

      // 2. Softened Hand-Drawn 3/4 Anime Head, Cheekbone & Chin Contour (Full high forehead dome so zero under-cap shows through)
      const facePath = new Path2D();
      if (isFemale) {
        facePath.moveTo(-9.2, -9.8);
        facePath.bezierCurveTo(-9.8, -2.0, -8.6, 4.6, -5.0, 7.6);
        facePath.bezierCurveTo(-2.2, 9.9, 1.2, 10.9, 3.6, 10.7);
        facePath.bezierCurveTo(6.4, 10.4, 9.2, 7.2, 9.9, 3.0);
        facePath.bezierCurveTo(10.6, -2.0, 10.4, -10.5, 0.5, -12.6);
        facePath.bezierCurveTo(-5.8, -12.8, -8.8, -11.6, -9.2, -9.8);
      } else {
        facePath.moveTo(-9.6, -10.2);
        facePath.bezierCurveTo(-10.4, -2.0, -9.0, 5.0, -5.4, 8.2);
        facePath.bezierCurveTo(-2.4, 10.6, 1.4, 11.6, 4.0, 11.3);
        facePath.bezierCurveTo(6.8, 10.9, 9.6, 7.6, 10.4, 2.8);
        facePath.bezierCurveTo(11.0, -2.2, 10.6, -10.8, 0.5, -13.0);
        facePath.bezierCurveTo(-6.0, -13.2, -9.2, -12.0, -9.6, -10.2);
      }
      facePath.closePath();

      ctx.fillStyle = skin.base;
      ctx.fill(facePath);

      // Left/Back Temple & Jawline Cel-Shadow
      ctx.fillStyle = skin.shadow;
      ctx.beginPath();
      ctx.moveTo(-8.8, -6.5);
      ctx.bezierCurveTo(-9.6, -1.0, -8.5, 4.8, -5.2, 7.6);
      ctx.quadraticCurveTo(-1.5, 9.8, 1.5, 10.4);
      ctx.quadraticCurveTo(-3.8, 6.8, -5.2, -1.0);
      ctx.lineTo(-5.8, -6.5);
      ctx.closePath();
      ctx.fill();

      // Soft Cheek Blush
      ctx.fillStyle = skin.blush;
      ctx.beginPath();
      ctx.ellipse(-1.2, 4.2, 2.5, 1.25, -0.1, 0, Math.PI * 2);
      ctx.ellipse(7.2, 3.8, 1.7, 1.05, 0.1, 0, Math.PI * 2);
      ctx.fill();

      // Smooth Jaw, Chin & Cheek Ink Outline
      ctx.strokeStyle = inkLine;
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      if (isFemale) {
        ctx.moveTo(-8.8, -4.5);
        ctx.bezierCurveTo(-9.2, 0.5, -8.2, 4.8, -5.0, 7.6);
        ctx.bezierCurveTo(-2.2, 9.9, 1.2, 10.9, 3.6, 10.7);
        ctx.bezierCurveTo(6.4, 10.4, 9.2, 7.2, 9.9, 3.0);
        ctx.bezierCurveTo(10.4, -1.2, 9.6, -5.5, 8.2, -8.0);
      } else {
        ctx.moveTo(-9.4, -4.5);
        ctx.bezierCurveTo(-9.8, 0.5, -8.8, 5.0, -5.4, 8.2);
        ctx.bezierCurveTo(-2.4, 10.6, 1.4, 11.6, 4.0, 11.3);
        ctx.bezierCurveTo(6.8, 10.9, 9.6, 7.6, 10.4, 2.8);
        ctx.bezierCurveTo(10.8, -1.2, 10.0, -5.5, 8.5, -8.2);
      }
      ctx.stroke();

      // 3. Distinct Near Anime Ear (Positioned at x = -7.8, y = 1.5)
      ctx.fillStyle = skin.base;
      ctx.beginPath();
      ctx.ellipse(-7.8, 1.5, 2.5, 3.6, -0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = inkLine;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Inner Ear Helix Curve
      ctx.strokeStyle = skin.deep;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(-7.6, 1.5, 1.3, -1.2, 1.6);
      ctx.stroke();

      // 4. 3/4 Dual Anime Eyes (Uses dedicated eyeColor channel!)
      const isHurt = poseState === 'HURT' || poseState === 'HITSTUN' || poseState === 'LAUNCHED' || poseState === 'WALL_SPLAT';

      const eyes = [
        // Near Eye (Left/Center-Left)
        { cx: -0.6, cy: 0.6, rx: 2.7, ry: isFemale ? 3.1 : 2.3, isNear: true },
        // Far Eye (Foreshortened on Right 3/4 side)
        { cx: 6.4, cy: 0.4, rx: 1.75, ry: isFemale ? 2.75 : 2.05, isNear: false }
      ];

      for (const eye of eyes) {
        ctx.save();
        if (isBlinking || isHurt) {
          ctx.strokeStyle = inkLine;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          if (isHurt) {
            // Curved wincing '>' / '<' eyes on hitstun
            ctx.moveTo(eye.cx - eye.rx, eye.cy - 1.2);
            ctx.quadraticCurveTo(eye.cx, eye.cy + 0.2, eye.cx + (eye.isNear ? 1.2 : -0.8), eye.cy + 0.4);
            ctx.quadraticCurveTo(eye.cx, eye.cy + 0.8, eye.cx - eye.rx, eye.cy + 1.8);
          } else {
            // Gentle curved closed eyelid
            ctx.moveTo(eye.cx - eye.rx, eye.cy + 0.4);
            ctx.quadraticCurveTo(eye.cx, eye.cy + 1.8, eye.cx + eye.rx, eye.cy + 0.2);
          }
          ctx.stroke();
        } else {
          // Open Sclera Base + Clipping Region
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.ellipse(eye.cx, eye.cy, eye.rx, eye.ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.clip();

          // Vertical Anime Iris (Uses separated eyeColor!)
          const irisX = eye.cx + (eye.isNear ? 0.35 : 0.2);
          const irisRx = eye.rx * 0.72;
          const irisRy = eye.ry * 0.92;

          ctx.fillStyle = eyeCol;
          ctx.beginPath();
          ctx.ellipse(irisX, eye.cy + 0.1, irisRx, irisRy, 0, 0, Math.PI * 2);
          ctx.fill();

          // Upper Iris Dark Cel-Shadow Half
          ctx.fillStyle = shadeHexColor(eyeCol, -0.42);
          ctx.fillRect(irisX - irisRx - 1, eye.cy - irisRy - 1, irisRx * 2 + 2, irisRy * 0.95);

          // Deep Vertical Pupil
          ctx.fillStyle = '#090612';
          ctx.beginPath();
          ctx.ellipse(irisX, eye.cy + 0.15, irisRx * 0.42, irisRy * 0.48, 0, 0, Math.PI * 2);
          ctx.fill();

          // Dual Crisp White Anime Catchlights
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(irisX - irisRx * 0.38, eye.cy - irisRy * 0.35, eye.isNear ? 0.85 : 0.6, 0, Math.PI * 2);
          ctx.arc(irisX + irisRx * 0.32, eye.cy + irisRy * 0.38, eye.isNear ? 0.45 : 0.32, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Bold Upper Eyelash Arch & Winged Tip (Drawn outside clip)
        if (!isBlinking && !isHurt) {
          ctx.strokeStyle = inkLine;
          ctx.lineWidth = isFemale ? 1.85 : 1.55;
          ctx.beginPath();
          ctx.moveTo(eye.cx - eye.rx - (eye.isNear && isFemale ? 0.7 : 0.2), eye.cy - eye.ry * 0.35);
          ctx.quadraticCurveTo(eye.cx, eye.cy - eye.ry * 1.15, eye.cx + eye.rx + 0.2, eye.cy - eye.ry * 0.25);
          ctx.stroke();

          // Subtle lower lash line & upper eyelid crease
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(eye.cx - eye.rx * 0.6, eye.cy + eye.ry * 0.95);
          ctx.quadraticCurveTo(eye.cx, eye.cy + eye.ry * 1.05, eye.cx + eye.rx * 0.6, eye.cy + eye.ry * 0.88);
          ctx.moveTo(eye.cx - eye.rx * 0.7, eye.cy - eye.ry * 1.08);
          ctx.quadraticCurveTo(eye.cx, eye.cy - eye.ry * 1.35, eye.cx + eye.rx * 0.65, eye.cy - eye.ry * 1.02);
          ctx.stroke();
        }

        // Expressive Angled Eyebrows
        ctx.strokeStyle = darkHair;
        ctx.lineWidth = isFemale ? 1.25 : 1.65;
        ctx.beginPath();
        if (eye.isNear) {
          ctx.moveTo(eye.cx - eye.rx - 0.5, eye.cy - eye.ry - 1.4);
          ctx.quadraticCurveTo(eye.cx, eye.cy - eye.ry - 2.3, eye.cx + eye.rx + 0.4, eye.cy - eye.ry - 1.1);
        } else {
          ctx.moveTo(eye.cx - eye.rx - 0.2, eye.cy - eye.ry - 1.1);
          ctx.quadraticCurveTo(eye.cx, eye.cy - eye.ry - 2.1, eye.cx + eye.rx + 0.3, eye.cy - eye.ry - 1.3);
        }
        ctx.stroke();
      }

      // 5. Delicate Curved 3/4 Anime Nose Bridge & Nostril Shadow
      ctx.strokeStyle = inkLine;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(4.0, 2.0);
      ctx.quadraticCurveTo(5.0, 3.3, 4.8, 3.7);
      ctx.quadraticCurveTo(4.4, 4.1, 3.8, 4.1);
      ctx.stroke();

      // 6. Anime Mouth (Determined Line + Subtle Lower Lip Shadow vs Battle Shout)
      const isShouting = ['ATTACK1', 'ATTACK2', 'ATTACK3', 'HEAVY_LAUNCH', 'DUNK_SLAM', 'ULTIMATE'].includes(poseState);
      if (!isFemale && cfg.outfitId === 4) {
        // Shinobi Shozoku: cloth fukumen mask over nose, mouth, chin and neck
        const maskCol = cfg.outfitColor;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(-14, 3.6); ctx.quadraticCurveTo(0, 2.6, 14, 3.0); ctx.lineTo(14, 24); ctx.lineTo(-14, 24); ctx.closePath();
        ctx.clip();
        ctx.fillStyle = maskCol;
        ctx.fill(facePath);
        ctx.beginPath();
        ctx.moveTo(-8.6, 4.0); ctx.lineTo(-4.4, 17.5); ctx.quadraticCurveTo(0, 18.4, 3.6, 17.2); ctx.lineTo(6.2, 9.5); ctx.closePath();
        ctx.fill();
        // shadow on the far-from-light side of the mask
        ctx.fillStyle = shadeHexColor(maskCol, -0.3);
        ctx.beginPath();
        ctx.moveTo(-10, 3.0); ctx.bezierCurveTo(-9.6, 6.0, -8.0, 8.8, -5.2, 10.4);
        ctx.quadraticCurveTo(-1.8, 11.6, 0.6, 11.2); ctx.quadraticCurveTo(-3.6, 7.6, -4.4, 3.0);
        ctx.closePath(); ctx.fill();
        ctx.restore();
        ctx.strokeStyle = inkLine; ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-9.9, 3.6); ctx.quadraticCurveTo(0, 2.6, 10.5, 3.0);
        ctx.moveTo(-9.6, 4.2); ctx.bezierCurveTo(-9.0, 6.5, -7.6, 8.4, -5.4, 9.6);
        ctx.moveTo(10.3, 3.4); ctx.bezierCurveTo(9.6, 7.0, 8.0, 9.6, 5.6, 10.6);
        ctx.stroke();
        // nose ridge and soft cloth folds
        ctx.lineWidth = 0.8; ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.moveTo(4.2, 3.4); ctx.quadraticCurveTo(5.4, 4.6, 4.6, 5.6);
        ctx.moveTo(3.6, 6.0); ctx.quadraticCurveTo(2.2, 8.6, 0.4, 10.6);
        ctx.moveTo(-3.2, 5.4); ctx.quadraticCurveTo(-3.6, 8.0, -4.4, 10.4);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.beginPath(); ctx.ellipse(5.0, 4.6, 1.0, 0.6, 0.3, 0, Math.PI * 2); ctx.fill();
      } else if (isShouting || isHurt) {
        ctx.fillStyle = '#9f1239';
        ctx.beginPath();
        ctx.ellipse(2.8, 6.8, 1.8, 1.35, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(1.6, 5.6, 2.4, 0.7);
        ctx.strokeStyle = inkLine;
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.ellipse(2.8, 6.8, 1.8, 1.35, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.strokeStyle = inkLine;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(1.1, 6.7);
        ctx.quadraticCurveTo(2.7, 7.15, 4.3, 6.55);
        ctx.stroke();
        ctx.strokeStyle = skin.deep;
        ctx.lineWidth = 0.75;
        ctx.beginPath();
        ctx.moveTo(2.0, 7.8);
        ctx.quadraticCurveTo(2.8, 8.1, 3.5, 7.75);
        ctx.stroke();
      }

      ctx.restore();
    }

