    // ============================================================================
    // 12ZC. FACE V3 (male, BODY V2 only): a detailed face in the same head frame / silhouette as FACE V2 (12r), so
    //   every hairstyle, hat and mask still fits. 3/4 view facing +x; near eye at x -0.9, far eye at x 6.8.
    //   - Skin: light-to-shadow form gradient, bang shadow on the forehead, temple + cheekbone + jaw planes with soft
    //     edges, nose shadow plane, faint cheek warmth, chin / cheekbone highlights, rim light on the far cheek.
    //   - Eyes: sclera with a lid shadow, iris with a dark limbal ring, radial fibres, a lit lower crescent, pupil,
    //     3 catchlights; tapered lash line with a few outer lashes, double-lid crease, lower lid + waterline,
    //     pink inner corner, soft under-eye shadow.
    //   - Brows: filled base + individual hair strokes; nose: bridge highlight, side plane, nostril, tip shine;
    //     mouth: tapered upper-lip line, lower-lip shading + highlight, philtrum, corner shadows; ear: helix,
    //     antihelix, concha, tragus, lobe.
    //   Expressions kept: blink, hurt (squeezed eyes, gritted teeth), shout (teeth + tongue), Shinobi mask (12r).
    // ============================================================================
    const _FV3_LINE = 'rgba(88, 40, 30, 0.6)';
    function _fv3Blob(ctx, x, y, rx, ry, rot, rgb, a) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(rx, ry);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, `rgba(${rgb}, ${a})`); g.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }

    function _fv3Eye(ctx, eye, eyeCol, inkLine, skin) {
      const a = _almond(eye), o = a.o, n = eye.isNear;
      ctx.save();
      // sclera with the upper lid's shadow
      ctx.save();
      const sg = ctx.createLinearGradient(0, eye.cy - eye.ry, 0, eye.cy + eye.ry);
      sg.addColorStop(0, '#c9bcd6'); sg.addColorStop(0.45, '#f6f2fb'); sg.addColorStop(1, '#ffffff');
      ctx.fillStyle = sg; ctx.fill(a.p); ctx.clip(a.p);
      // iris
      const irX = eye.cx + (n ? 0.55 : -0.15), irY = eye.cy + 0.3, irR = n ? 1.95 : 1.5;
      const ig = ctx.createRadialGradient(irX, irY + irR * 0.35, irR * 0.1, irX, irY, irR);
      ig.addColorStop(0, shadeHexColor(eyeCol, 0.45)); ig.addColorStop(0.55, eyeCol); ig.addColorStop(1, shadeHexColor(eyeCol, -0.55));
      ctx.fillStyle = ig; ctx.beginPath(); ctx.ellipse(irX, irY, irR * 0.88, irR, 0, 0, Math.PI * 2); ctx.fill();
      // radial fibres
      ctx.strokeStyle = shadeHexColor(eyeCol, -0.4); ctx.globalAlpha = 0.45; ctx.lineWidth = 0.14;
      ctx.beginPath();
      for (let k = 0; k < 14; k++) { const t = k / 14 * Math.PI * 2; ctx.moveTo(irX + Math.cos(t) * irR * 0.3, irY + Math.sin(t) * irR * 0.36); ctx.lineTo(irX + Math.cos(t) * irR * 0.8, irY + Math.sin(t) * irR * 0.9); }
      ctx.stroke(); ctx.globalAlpha = 1;
      // lit lower crescent (light passing through the iris)
      ctx.fillStyle = shadeHexColor(eyeCol, 0.55); ctx.globalAlpha = 0.55;
      ctx.beginPath(); ctx.ellipse(irX, irY + irR * 0.5, irR * 0.55, irR * 0.32, 0, 0, Math.PI); ctx.fill(); ctx.globalAlpha = 1;
      // limbal ring + pupil
      ctx.strokeStyle = shadeHexColor(eyeCol, -0.7); ctx.lineWidth = 0.32;
      ctx.beginPath(); ctx.ellipse(irX, irY, irR * 0.88, irR, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#0a0610'; ctx.beginPath(); ctx.ellipse(irX, irY + 0.05, irR * 0.34, irR * 0.46, 0, 0, Math.PI * 2); ctx.fill();
      // upper lid's cast shadow over the iris
      const lg = ctx.createLinearGradient(0, eye.cy - eye.ry, 0, eye.cy);
      lg.addColorStop(0, 'rgba(30, 12, 40, 0.55)'); lg.addColorStop(1, 'rgba(30, 12, 40, 0)');
      ctx.fillStyle = lg; ctx.fillRect(eye.cx - eye.rx - 1, eye.cy - eye.ry - 1, eye.rx * 2 + 2, eye.ry + 1);
      // catchlights: sharp main, small secondary, soft reflected arc
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(irX - irR * 0.38, irY - irR * 0.3, n ? 0.62 : 0.48, n ? 0.48 : 0.38, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(irX + irR * 0.42, irY + irR * 0.42, n ? 0.26 : 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 0.22;
      ctx.beginPath(); ctx.arc(irX, irY, irR * 0.7, 0.4, 1.4); ctx.stroke();
      ctx.restore();
      // inner corner (caruncle)
      if (n) { // inner corner: a soft pink tint inside the near eye only (on the far eye it sits against the nose)
        ctx.save(); ctx.clip(a.p);
        _fv3Blob(ctx, a.ix + o * 0.2, a.iy, 0.55, 0.45, 0, '225, 130, 130', 0.4);
        ctx.restore();
      }
      // tapered upper lash line (thick in the middle-outer part, thin at the inner corner)
      ctx.fillStyle = inkLine;
      ctx.beginPath();
      ctx.moveTo(a.ix, a.iy - 0.05);
      ctx.bezierCurveTo(eye.cx - o * eye.rx * 0.6, eye.cy - eye.ry * 0.98 - 0.35, eye.cx + o * eye.rx * 0.45, eye.cy - eye.ry * 0.98 - 0.95, a.ox + o * 0.7, a.oy - 0.75);
      ctx.lineTo(a.ox - o * 0.05, a.oy + 0.3);
      ctx.bezierCurveTo(eye.cx + o * eye.rx * 0.45, eye.cy - eye.ry * 0.98 + 0.28, eye.cx - o * eye.rx * 0.6, eye.cy - eye.ry * 0.98 + 0.3, a.ix, a.iy + 0.12);
      ctx.closePath(); ctx.fill();
      // a few outer lashes
      ctx.fillStyle = inkLine;
      for (let k = 0; k < 2; k++) { // two short tapered lashes flicking out of the outer end of the lash line
        const bx = a.ox - o * (0.5 + k * 0.7), by = a.oy - 0.55 - k * 0.15;
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + o * 0.55, by - 0.35, bx + o * 1.05, by - 0.2 + k * 0.1);
        ctx.quadraticCurveTo(bx + o * 0.5, by - 0.1, bx - o * 0.15, by + 0.15); ctx.closePath(); ctx.fill();
      }
      // dark wedge at the outer corner
      ctx.beginPath(); ctx.moveTo(a.ox + o * 0.7, a.oy - 0.75); ctx.lineTo(a.ox - o * 0.95, a.oy + 0.05); ctx.lineTo(a.ox - o * 0.7, a.oy + 0.8); ctx.closePath(); ctx.fill();
      // upper-lid skin fold: a soft shadow band between the lash line and the crease
      ctx.save(); ctx.globalAlpha = 0.35;
      _fv3Blob(ctx, eye.cx + o * eye.rx * 0.15, eye.cy - eye.ry * 1.22, eye.rx * 0.6, eye.ry * 0.2, 0, '150, 80, 70', 0.4);
      ctx.restore();
      // double-lid crease
      ctx.strokeStyle = 'rgba(120, 60, 50, 0.38)'; ctx.lineWidth = 0.35;
      ctx.beginPath(); ctx.moveTo(eye.cx - o * eye.rx * 0.55, eye.cy - eye.ry * 1.42); ctx.quadraticCurveTo(eye.cx + o * eye.rx * 0.3, eye.cy - eye.ry * 1.78, a.ox + o * 0.15, a.oy - 1.2); ctx.stroke();
      // lower lid line (outer 2/3) + waterline highlight just inside it
      ctx.strokeStyle = 'rgba(70, 30, 35, 0.7)'; ctx.lineWidth = 0.5;
      ctx.beginPath(); ctx.moveTo(a.ox, a.oy + 0.15); ctx.bezierCurveTo(eye.cx + o * eye.rx * 0.55, eye.cy + eye.ry * 0.72, eye.cx - o * eye.rx * 0.2, eye.cy + eye.ry * 0.8, a.ix + o * 0.9, a.iy + 0.15); ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 236, 236, 0.75)'; ctx.lineWidth = 0.28;
      ctx.beginPath(); ctx.moveTo(a.ox - o * 0.5, a.oy + 0.2); ctx.bezierCurveTo(eye.cx + o * eye.rx * 0.45, eye.cy + eye.ry * 0.5, eye.cx - o * eye.rx * 0.2, eye.cy + eye.ry * 0.58, a.ix + o * 0.9, a.iy - 0.05); ctx.stroke();
      ctx.restore();
      return a;
    }

    function _fv3Brow(ctx, eye, a, darkHair, isHurt) {
      const o = a.o;
      const by = eye.cy - eye.ry - 1.7 - (eye.isNear || isHurt ? 0 : 0.6);
      const inner = eye.cx - o * (eye.rx + 0.1), outer = eye.cx + o * (eye.rx + 0.9);
      ctx.fillStyle = darkHair;
      ctx.beginPath();
      if (isHurt) {
        ctx.moveTo(inner, by - 0.8); ctx.quadraticCurveTo(eye.cx, by - 0.2, outer, by + 0.6);
        ctx.lineTo(outer - o * 0.3, by + 1.2); ctx.quadraticCurveTo(eye.cx, by + 0.7, inner, by + 0.35);
      } else {
        ctx.moveTo(inner, by + 0.35); ctx.quadraticCurveTo(eye.cx, by - 0.5, outer, by + 0.05);
        ctx.lineTo(outer - o * 0.35, by + 0.7); ctx.quadraticCurveTo(eye.cx, by + 0.45, inner, by + 1.45);
      }
      ctx.closePath(); ctx.fill();
      // individual hairs: short strokes slanting toward the tail
      ctx.strokeStyle = shadeHexColor(darkHair, -0.35); ctx.lineWidth = 0.18;
      ctx.beginPath();
      for (let k = 0; k < 9; k++) {
        const t = k / 8, x = inner + (outer - inner) * t, y = by + 0.9 - t * 0.6 + (isHurt ? -0.4 * (1 - t) : 0);
        ctx.moveTo(x, y); ctx.lineTo(x + o * 0.75, y - 0.55 + t * 0.2);
      }
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 0.2;
      ctx.beginPath(); ctx.moveTo(inner + o * 0.4, by + 0.25); ctx.quadraticCurveTo(eye.cx, by - 0.25, outer - o * 0.4, by + 0.15); ctx.stroke();
    }

    function drawMaleFaceV3(ctx, cfg, isBlinking, poseState, skin, inkLine) {
      ctx.save();
      const hairCol = cfg.hairColor, darkHair = shadeHexColor(hairCol, -0.25);
      const eyeCol = cfg.eyeColor || cfg.glowColor;
      const light = shadeHexColor(skin.base, 0.08);

      // cranium cap (so no gap shows under any hairstyle)
      ctx.fillStyle = hairCol;
      ctx.beginPath(); ctx.moveTo(-11.2, 1.5); ctx.bezierCurveTo(-12.8, -5.5, -11.5, -15.5, -0.5, -15.5); ctx.bezierCurveTo(9.8, -15.5, 11.2, -7.5, 9.8, 0.5); ctx.closePath(); ctx.fill();

      const facePath = _maleFacePathV2();
      // 1. skin base: the same tone as the neck (a lighter face reads as a mask), lit very gently
      ctx.fillStyle = skin.base; ctx.fill(facePath);
      ctx.save(); ctx.clip(facePath);
      _fv3Blob(ctx, 4.5, -1.5, 9, 9, 0, '255, 248, 240', 0.16);                   // soft key light, front-right
      // 2. shadow side: one wide smooth gradient (no hard cel band)
      const sg = ctx.createLinearGradient(-10.5, 0, -2.5, 0);
      sg.addColorStop(0, 'rgba(120, 55, 50, 0.3)'); sg.addColorStop(1, 'rgba(120, 55, 50, 0)');
      ctx.fillStyle = sg; ctx.fillRect(-12, -14, 12, 28);
      // 3. jaw / under-chin: soft gradient toward the neck
      const jg = ctx.createLinearGradient(0, 6, 0, 12.6);
      jg.addColorStop(0, 'rgba(120, 55, 50, 0)'); jg.addColorStop(1, 'rgba(120, 55, 50, 0.22)');
      ctx.fillStyle = jg; ctx.fillRect(-11, 6, 22, 8);
      // 4. bangs' shadow on the forehead: light and soft
      const bg = ctx.createLinearGradient(0, -13, 0, -7);
      bg.addColorStop(0, 'rgba(80, 35, 45, 0.22)'); bg.addColorStop(1, 'rgba(80, 35, 45, 0)');
      ctx.fillStyle = bg; ctx.fillRect(-11, -14, 22, 8);
      // 5. gentle form: cheekbone hollow, nose side + under-nose, lower lip, a touch of warmth, soft highlights
      _fv3Blob(ctx, -4.2, 5.2, 2.6, 3.6, 0.3, '120, 55, 50', 0.1);
      _fv3Blob(ctx, 3.3, 2.4, 0.7, 2.0, 0.05, '120, 55, 50', 0.14);
      _fv3Blob(ctx, 3.7, 5.3, 1.3, 0.4, 0, '120, 55, 50', 0.16);
      _fv3Blob(ctx, 2.8, 9.0, 1.4, 0.5, 0, '120, 55, 50', 0.12);
      _fv3Blob(ctx, 7.4, 3.8, 2.0, 1.2, -0.2, '235, 130, 120', 0.08);
      _fv3Blob(ctx, 4.5, 3.6, 0.5, 0.4, 0, '255, 255, 255', 0.3);                // nose tip shine
      _fv3Blob(ctx, 7.8, 2.0, 1.4, 0.6, -0.4, '255, 255, 255', 0.14);            // cheekbone
      _fv3Blob(ctx, 4.2, 10.4, 0.9, 0.5, 0, '255, 255, 255', 0.12);              // chin
      ctx.restore();

      // 6. jaw contour: one smooth stroke, slightly lighter than the outer outline
      ctx.strokeStyle = inkLine; ctx.lineCap = 'round'; ctx.lineWidth = 1.05;
      ctx.beginPath(); ctx.moveTo(-9.5, -4.5); ctx.bezierCurveTo(-10.0, 0.2, -9.6, 3.0, -7.9, 5.4); ctx.bezierCurveTo(-5.8, 8.4, -0.4, 11.4, 3.4, 12.2);
      ctx.bezierCurveTo(4.6, 12.3, 6.0, 11.3, 7.7, 8.9); ctx.bezierCurveTo(9.4, 6.5, 10.5, 3.2, 10.5, -0.2); ctx.bezierCurveTo(10.6, -3.0, 10.1, -5.8, 8.7, -8.2); ctx.stroke();

      // 7. ear: helix, antihelix, concha shadow, tragus, lobe
      ctx.fillStyle = skin.base;
      ctx.beginPath(); ctx.ellipse(-7.9, 1.2, 2.3, 3.5, -0.22, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.ellipse(-7.9, 1.2, 2.3, 3.5, -0.22, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = skin.shadow; ctx.beginPath(); ctx.ellipse(-7.5, 1.4, 1.3, 2.1, -0.2, 0, Math.PI * 2); ctx.fill();   // concha
      ctx.fillStyle = 'rgba(235, 120, 110, 0.25)'; ctx.beginPath(); ctx.ellipse(-8.6, 0.4, 0.8, 2.2, -0.2, 0, Math.PI * 2); ctx.fill(); // warm helix
      ctx.restore();
      ctx.strokeStyle = inkLine; ctx.lineWidth = 1.05;
      ctx.beginPath(); ctx.ellipse(-7.9, 1.2, 2.3, 3.5, -0.22, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = _FV3_LINE; ctx.lineWidth = 0.55;
      ctx.beginPath(); ctx.arc(-7.7, 0.8, 1.3, -1.6, 1.3); ctx.stroke();                         // antihelix
      ctx.beginPath(); ctx.moveTo(-6.4, 1.4); ctx.quadraticCurveTo(-6.0, 2.2, -6.6, 2.8); ctx.stroke(); // tragus
      ctx.beginPath(); ctx.moveTo(-8.6, 3.6); ctx.quadraticCurveTo(-7.8, 4.4, -7.0, 3.9); ctx.stroke(); // lobe

      // 8. eyes + brows
      const isHurt = poseState === 'HURT' || poseState === 'HITSTUN' || poseState === 'LAUNCHED' || poseState === 'WALL_SPLAT';
      const eyes = [{ cx: -0.9, cy: 1.0, rx: 3.5, ry: 1.85, isNear: true }, { cx: 7.25, cy: 0.8, rx: 2.05, ry: 1.55, isNear: false }];
      for (const eye of eyes) {
        let a;
        if (isBlinking || isHurt) {
          a = _almond(eye);
          ctx.strokeStyle = inkLine; ctx.lineWidth = isHurt ? 1.2 : 0.9;
          ctx.beginPath();
          if (isHurt) {
            const w = eye.rx * 0.68, h = eye.isNear ? 1.0 : 0.85, mx = eye.cx + a.o * 0.3;
            ctx.moveTo(mx + a.o * w, eye.cy - h); ctx.lineTo(mx - a.o * w * 0.7, eye.cy + 0.1); ctx.lineTo(mx + a.o * w, eye.cy + h + 0.15);
          } else {
            const w = eye.rx * 0.65, mx = eye.cx + a.o * eye.rx * 0.12, y = eye.cy + 0.35;
            ctx.moveTo(mx - a.o * w, y - 0.1); ctx.quadraticCurveTo(mx, y + 0.75, mx + a.o * w, y - 0.15); ctx.lineTo(mx + a.o * (w + 0.45), y - 0.45);
          }
          ctx.stroke();
          if (!isHurt) { // two tiny lashes on the closed lid
            const w = eye.rx * 0.65, mx = eye.cx + a.o * eye.rx * 0.12, y = eye.cy + 0.35;
            ctx.lineWidth = 0.25; ctx.beginPath();
            for (let k = 0; k < 2; k++) { const x = mx + a.o * w * (0.35 + k * 0.35); ctx.moveTo(x, y + 0.45 - k * 0.12); ctx.lineTo(x + a.o * 0.2, y + 0.85 - k * 0.12); }
            ctx.stroke();
          }
        } else {
          a = _fv3Eye(ctx, eye, eyeCol, inkLine, skin);
        }
        _fv3Brow(ctx, eye, a, darkHair, isHurt);
      }

      // 9. nose: nostril + tip contour + subtle bridge line
      ctx.strokeStyle = inkLine; ctx.lineWidth = 0.85;
      ctx.beginPath(); ctx.moveTo(4.4, 1.6); ctx.quadraticCurveTo(5.35, 3.4, 5.0, 4.05); ctx.quadraticCurveTo(4.6, 4.5, 3.9, 4.35); ctx.stroke();
      ctx.fillStyle = 'rgba(90, 35, 30, 0.38)';
      ctx.beginPath(); ctx.ellipse(4.15, 4.15, 0.36, 0.18, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(120, 60, 50, 0.22)'; ctx.lineWidth = 0.35;
      ctx.beginPath(); ctx.moveTo(3.9, -0.6); ctx.quadraticCurveTo(4.15, 0.3, 4.3, 1.2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(3.3, 3.2); ctx.quadraticCurveTo(2.9, 4.0, 3.5, 4.45); ctx.stroke();      // nose wing (ala)

      // 10. mouth
      const isShouting = ['ATTACK1', 'ATTACK2', 'ATTACK3', 'HEAVY_LAUNCH', 'DUNK_SLAM', 'ULTIMATE'].includes(poseState);
      if (cfg.outfitId === 4) {
        _maleMaskV2(ctx, cfg, facePath, inkLine);
      } else if (isHurt || isShouting) {
        // open mouth: dark interior, upper teeth row (gritted when hurt), tongue, lip edges
        const m = new Path2D();
        if (isHurt) { m.moveTo(1.0, 7.4); m.quadraticCurveTo(2.9, 6.5, 4.8, 7.2); m.quadraticCurveTo(3.9, 8.6, 2.8, 8.65); m.quadraticCurveTo(1.6, 8.6, 1.0, 7.4); }
        else { m.moveTo(1.1, 6.5); m.quadraticCurveTo(2.9, 5.8, 4.8, 6.3); m.quadraticCurveTo(4.4, 9.0, 2.7, 9.1); m.quadraticCurveTo(1.3, 8.8, 1.1, 6.5); }
        m.closePath();
        ctx.fillStyle = '#4a0f1e'; ctx.fill(m);
        ctx.save(); ctx.clip(m);
        ctx.fillStyle = '#f4f1f6';
        ctx.beginPath(); ctx.moveTo(0.8, 5.6); ctx.lineTo(5.0, 5.6); ctx.lineTo(5.0, isHurt ? 7.55 : 6.9); ctx.quadraticCurveTo(2.9, isHurt ? 7.95 : 7.3, 0.8, isHurt ? 7.75 : 7.1); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(150, 140, 170, 0.7)'; ctx.lineWidth = 0.15;   // tooth separations
        ctx.beginPath(); for (const x of [2.0, 2.9, 3.8]) { ctx.moveTo(x, 5.8); ctx.lineTo(x, isHurt ? 7.7 : 7.1); } ctx.stroke();
        if (isHurt) { ctx.fillStyle = '#ece8f0'; ctx.beginPath(); ctx.moveTo(1.2, 8.7); ctx.quadraticCurveTo(2.9, 7.9, 4.6, 8.5); ctx.lineTo(4.6, 9); ctx.lineTo(1.2, 9); ctx.closePath(); ctx.fill(); }
        else { ctx.fillStyle = '#c2415a'; ctx.beginPath(); ctx.ellipse(2.9, 9.0, 1.4, 0.75, 0, 0, Math.PI * 2); ctx.fill(); }
        ctx.restore();
        ctx.strokeStyle = inkLine; ctx.lineWidth = 0.8; ctx.stroke(m);
        if (isHurt) { // sweat bead
          ctx.fillStyle = 'rgba(186, 230, 253, 0.9)';
          ctx.beginPath(); ctx.moveTo(9.4, -4.2); ctx.quadraticCurveTo(10.3, -2.6, 9.4, -2.0); ctx.quadraticCurveTo(8.5, -2.6, 9.4, -4.2); ctx.fill();
          ctx.strokeStyle = inkLine; ctx.lineWidth = 0.4; ctx.stroke();
        }
      } else {
        // confident smirk: tapered upper-lip line, lifted corner, lower-lip shading + highlight
        ctx.fillStyle = inkLine;
        ctx.beginPath();
        ctx.moveTo(0.7, 7.25); ctx.quadraticCurveTo(2.5, 7.85, 3.9, 7.0); ctx.quadraticCurveTo(4.6, 6.6, 5.05, 5.95);
        ctx.quadraticCurveTo(4.75, 6.95, 3.95, 7.45); ctx.quadraticCurveTo(2.5, 8.35, 0.7, 7.55); ctx.closePath(); ctx.fill();
        ctx.lineWidth = 0.5; ctx.strokeStyle = inkLine; // little upturn at the lifted corner
        ctx.beginPath(); ctx.moveTo(4.95, 6.0); ctx.quadraticCurveTo(5.3, 6.0, 5.4, 5.75); ctx.stroke();
        _fv3Blob(ctx, 2.6, 8.9, 1.3, 0.38, 0, '110, 50, 40', 0.3);                                         // lower-lip shadow
        ctx.strokeStyle = _FV3_LINE; ctx.lineWidth = 0.45;
        _fv3Blob(ctx, 5.0, 6.7, 0.35, 0.5, 0.3, '120, 55, 45', 0.22);                                     // corner dimple (soft)
        ctx.beginPath(); ctx.moveTo(1.9, 8.55); ctx.quadraticCurveTo(2.8, 8.85, 3.7, 8.5); ctx.stroke();     // lower lip edge
        _fv3Blob(ctx, 2.95, 5.95, 0.32, 0.55, 0, '120, 55, 45', 0.22);                                    // philtrum (soft groove)
        _fv3Blob(ctx, 2.8, 8.2, 0.7, 0.25, 0, '255, 255, 255', 0.4);                                         // lower lip shine
        _fv3Blob(ctx, 0.6, 7.6, 0.5, 0.4, 0, '110, 50, 40', 0.3);                                            // corner shadow
      }
      ctx.restore();
    }

    (function () {
      const face = drawMatureHeadAndFace;
      drawMatureHeadAndFace = function (ctx, cfg, isFemale, isBlinking, poseState, skin, inkLine) {
        if (!isFemale && _bv) { drawMaleFaceV3(ctx, cfg, isBlinking, poseState, skin, inkLine); return; }
        return face.apply(this, arguments);
      };
    })();
