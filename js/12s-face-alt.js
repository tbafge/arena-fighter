    // ============================================================================
    // 12S. ALTERNATIVE MALE FACE ("heroic protagonist"): an upgrade of the original round face that keeps its
    //   energy: open, bright eyes (squared-off upper lid, gradient iris with ring + catchlights), thick determined
    //   brows, a firm-but-not-sharp jaw, a short nose with a shadow plane, a set mouth with one corner tucked.
    //   Only used when ART_UPGRADE.maleFaceStyle === 'alt' (default stays the reference-based V2 face).
    // ============================================================================
    Object.assign(ART_UPGRADE, { maleFaceStyle: 'v2' });

    function drawMaleFaceAlt(ctx, cfg, isBlinking, poseState, skin, inkLine) {
      ctx.save();
      const baseCol = cfg.hairColor;
      const darkHair = shadeHexColor(baseCol, -0.3);
      const eyeCol = cfg.eyeColor || cfg.glowColor;

      ctx.fillStyle = baseCol;
      ctx.beginPath();
      ctx.moveTo(-11.2, 1.5);
      ctx.bezierCurveTo(-12.8, -5.5, -11.5, -15.5, -0.5, -15.5);
      ctx.bezierCurveTo(9.8, -15.5, 11.2, -7.5, 9.8, 0.5);
      ctx.closePath();
      ctx.fill();

      // Firm jaw: a broader version of the original outline with a clear (rounded) jaw corner and a squared chin
      const face = new Path2D();
      face.moveTo(-9.6, -10.2);
      face.bezierCurveTo(-10.4, -2.4, -10.0, 3.4, -8.0, 6.6);
      face.bezierCurveTo(-6.2, 9.4, -2.0, 11.4, 1.6, 11.9);
      face.lineTo(4.6, 11.8);
      face.bezierCurveTo(6.6, 11.4, 9.2, 8.2, 10.2, 3.6);
      face.bezierCurveTo(10.9, -1.6, 10.6, -10.8, 0.5, -13.0);
      face.bezierCurveTo(-6.0, -13.2, -9.2, -12.0, -9.6, -10.2);
      face.closePath();
      ctx.fillStyle = skin.base;
      ctx.fill(face);

      ctx.save();
      ctx.clip(face);
      ctx.fillStyle = skin.shadow;
      ctx.beginPath();
      ctx.moveTo(-9.8, -6.8);
      ctx.bezierCurveTo(-10.3, -0.8, -9.8, 3.8, -7.8, 6.8);
      ctx.bezierCurveTo(-6.0, 9.6, -2.2, 11.4, 1.0, 12.0);
      ctx.bezierCurveTo(-2.6, 9.6, -4.6, 7.4, -5.4, 4.0);
      ctx.lineTo(-6.0, -6.8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = skin.deep; ctx.globalAlpha = 0.35;     // jaw underside
      ctx.beginPath(); ctx.moveTo(-8.0, 6.8); ctx.bezierCurveTo(-6.0, 9.8, -1.8, 11.8, 4.6, 12.0); ctx.lineTo(4.6, 13.4); ctx.lineTo(-8.6, 7.8); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(255,255,255,0.18)';              // cheekbone + bridge highlight
      ctx.beginPath(); ctx.ellipse(8.0, 3.0, 1.5, 0.75, -0.3, 0, Math.PI * 2); ctx.ellipse(4.5, 1.2, 0.45, 1.3, 0.1, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      ctx.strokeStyle = inkLine; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.moveTo(-9.6, -4.5); ctx.bezierCurveTo(-10.1, 0.6, -9.8, 3.8, -8.0, 6.6);
      ctx.bezierCurveTo(-6.2, 9.4, -2.0, 11.4, 1.6, 11.9); ctx.lineTo(4.6, 11.8);
      ctx.bezierCurveTo(6.6, 11.4, 9.2, 8.2, 10.2, 3.6);
      ctx.bezierCurveTo(10.7, -0.4, 10.2, -5.4, 8.6, -8.2);
      ctx.stroke();

      ctx.fillStyle = skin.base;
      ctx.beginPath(); ctx.ellipse(-7.9, 1.4, 2.4, 3.6, -0.22, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = inkLine; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.strokeStyle = skin.deep; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.arc(-7.7, 1.4, 1.25, -1.2, 1.6); ctx.stroke();

      const isHurt = poseState === 'HURT' || poseState === 'HITSTUN' || poseState === 'LAUNCHED' || poseState === 'WALL_SPLAT';
      const eyes = [{ cx: -0.6, cy: 0.9, rx: 2.85, ry: 2.15, isNear: true }, { cx: 6.5, cy: 0.7, rx: 1.85, ry: 1.95, isNear: false }];
      for (const eye of eyes) {
        const o = eye.isNear ? -1 : 1;                       // outer-corner direction
        const ox = eye.cx + o * eye.rx, ix = eye.cx - o * eye.rx;
        // squared-off eye: nearly flat upper lid that drops at the outer corner, rounded lower lid
        const p = new Path2D();
        p.moveTo(ix, eye.cy - eye.ry * 0.55);
        p.lineTo(eye.cx + o * eye.rx * 0.45, eye.cy - eye.ry * 0.95);
        p.quadraticCurveTo(ox, eye.cy - eye.ry * 0.9, ox, eye.cy - eye.ry * 0.1);
        p.quadraticCurveTo(eye.cx + o * eye.rx * 0.5, eye.cy + eye.ry * 1.05, eye.cx - o * eye.rx * 0.3, eye.cy + eye.ry * 0.95);
        p.quadraticCurveTo(ix, eye.cy + eye.ry * 0.7, ix, eye.cy - eye.ry * 0.55);
        p.closePath();
        if (isBlinking || isHurt) {
          ctx.strokeStyle = inkLine; ctx.lineWidth = 1.5;
          ctx.beginPath();
          if (isHurt) {
            const w = eye.rx * 0.65, h = eye.isNear ? 0.95 : 0.8, mx = eye.cx + o * 0.3;
            ctx.moveTo(mx + o * w, eye.cy - h); ctx.lineTo(mx - o * w * 0.7, eye.cy + 0.1); ctx.lineTo(mx + o * w, eye.cy + h + 0.15);
          } else {
            ctx.moveTo(ix, eye.cy + 0.2); ctx.quadraticCurveTo(eye.cx, eye.cy + 1.2, ox, eye.cy + 0.1);
          }
          ctx.stroke();
        } else {
          ctx.save();
          ctx.fillStyle = '#ffffff'; ctx.fill(p); ctx.clip(p);
          const irX = eye.cx + (eye.isNear ? 0.5 : -0.1), irY = eye.cy + 0.2, irRx = eye.isNear ? 1.85 : 1.4, irRy = eye.isNear ? 2.15 : 1.9;
          const g = ctx.createLinearGradient(0, irY - irRy, 0, irY + irRy);
          g.addColorStop(0, shadeHexColor(eyeCol, -0.5)); g.addColorStop(0.55, eyeCol); g.addColorStop(1, shadeHexColor(eyeCol, 0.5));
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.ellipse(irX, irY, irRx, irRy, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = shadeHexColor(eyeCol, -0.65); ctx.lineWidth = 0.4; ctx.stroke();
          ctx.fillStyle = '#0b0712';
          ctx.beginPath(); ctx.ellipse(irX, irY, irRx * 0.42, irRy * 0.48, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(30, 15, 40, 0.32)';
          ctx.fillRect(eye.cx - eye.rx - 1, eye.cy - eye.ry - 1, eye.rx * 2 + 2, eye.ry * 0.8);
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.rect(irX - irRx * 0.55, irY - irRy * 0.5, eye.isNear ? 1.0 : 0.75, eye.isNear ? 0.85 : 0.65);   // square-ish key light
          ctx.arc(irX + irRx * 0.4, irY + irRy * 0.45, eye.isNear ? 0.35 : 0.26, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          // bold squared upper lid line with one short tick at the outer corner
          ctx.strokeStyle = inkLine; ctx.lineWidth = 1.9;
          ctx.beginPath();
          ctx.moveTo(ix, eye.cy - eye.ry * 0.55);
          ctx.lineTo(eye.cx + o * eye.rx * 0.45, eye.cy - eye.ry * 0.95);
          ctx.quadraticCurveTo(ox, eye.cy - eye.ry * 0.9, ox, eye.cy - eye.ry * 0.1);
          ctx.stroke();
          // single short outer tick (masculine: no lash fans)
          ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.moveTo(ox, eye.cy - eye.ry * 0.3); ctx.lineTo(ox + o * 0.6, eye.cy - eye.ry * 0.5); ctx.stroke();
          ctx.lineWidth = 0.65;
          ctx.beginPath();
          ctx.moveTo(ox, eye.cy + eye.ry * 0.1);
          ctx.quadraticCurveTo(eye.cx + o * eye.rx * 0.5, eye.cy + eye.ry * 1.05, eye.cx - o * eye.rx * 0.2, eye.cy + eye.ry * 0.95);
          ctx.stroke();
        }
        // thick determined brows: angled down toward the nose
        ctx.fillStyle = darkHair;
        const by = eye.cy - eye.ry - 1.4;
        const inner = eye.cx - o * (eye.rx + 0.1), outer = eye.cx + o * (eye.rx + 0.9);
        ctx.beginPath();
        if (isHurt) {
          ctx.moveTo(inner, by - 0.6); ctx.lineTo(outer, by + 0.6); ctx.lineTo(outer - o * 0.3, by + 1.4); ctx.lineTo(inner, by + 0.6);
        } else {
          ctx.moveTo(inner, by + 0.9); ctx.quadraticCurveTo(eye.cx, by - 0.8, outer, by - 0.3);
          ctx.lineTo(outer - o * 0.4, by + 0.65); ctx.quadraticCurveTo(eye.cx, by + 0.4, inner, by + 2.0);
        }
        ctx.closePath(); ctx.fill();
      }

      // short nose with a shadow plane
      ctx.fillStyle = skin.shadow;
      ctx.beginPath(); ctx.moveTo(3.6, 1.0); ctx.quadraticCurveTo(3.2, 3.2, 3.8, 4.5); ctx.lineTo(4.9, 4.3); ctx.quadraticCurveTo(4.1, 2.8, 4.2, 1.2); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = inkLine; ctx.lineWidth = 1.0;
      ctx.beginPath(); ctx.moveTo(4.4, 1.8); ctx.quadraticCurveTo(5.4, 3.6, 5.0, 4.2); ctx.quadraticCurveTo(4.6, 4.6, 3.9, 4.4); ctx.stroke();

      const isShouting = ['ATTACK1', 'ATTACK2', 'ATTACK3', 'HEAVY_LAUNCH', 'DUNK_SLAM', 'ULTIMATE'].includes(poseState);
      if (cfg.outfitId === 4 && typeof _maleMaskV2 === 'function') {
        _maleMaskV2(ctx, cfg, face, inkLine);
      } else if (isShouting || isHurt) {
        const m = new Path2D();
        if (isHurt) { m.moveTo(1.1, 7.6); m.quadraticCurveTo(2.9, 6.6, 4.7, 7.4); m.quadraticCurveTo(3.8, 8.9, 2.8, 8.9); m.quadraticCurveTo(1.6, 8.8, 1.1, 7.6); }
        else { m.moveTo(0.9, 6.5); m.lineTo(4.8, 6.3); m.quadraticCurveTo(4.4, 9.2, 2.8, 9.3); m.quadraticCurveTo(1.2, 9.0, 0.9, 6.5); }
        m.closePath();
        ctx.fillStyle = '#6b1a2a'; ctx.fill(m);
        ctx.save(); ctx.clip(m); ctx.fillStyle = '#ffffff'; ctx.fillRect(0.5, 6.0, 4.6, isHurt ? 1.5 : 0.8); ctx.restore();
        ctx.strokeStyle = inkLine; ctx.lineWidth = 1.0; ctx.stroke(m);
      } else {
        // set, determined mouth: straight line, one corner tucked, lower-lip shade
        ctx.strokeStyle = inkLine; ctx.lineWidth = 1.15;
        ctx.beginPath(); ctx.moveTo(0.9, 7.1); ctx.lineTo(3.9, 6.95); ctx.quadraticCurveTo(4.5, 6.9, 4.7, 6.55); ctx.stroke();
        ctx.strokeStyle = skin.deep; ctx.lineWidth = 0.75;
        ctx.beginPath(); ctx.moveTo(1.9, 8.15); ctx.quadraticCurveTo(2.8, 8.45, 3.6, 8.1); ctx.stroke();
      }
      ctx.restore();
    }
