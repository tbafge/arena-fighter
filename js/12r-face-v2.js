    // ============================================================================
    // 12R. FACE V2 (male): slim young-masculine face — V-shaped jaw with a defined angle and pointed chin,
    //   narrow upturned almond eyes with a heavy upper lash line (lid covers the top of the iris), straight low
    //   brows, thin nose with a side plane, small smirk, cheekbone shading instead of blush.
    //   Same head-local frame as drawMatureHeadAndFace (3/4 view facing +x). Toggle: ART_UPGRADE.faceV2Male.
    // ============================================================================
    Object.assign(ART_UPGRADE, { faceV2Male: true });

    function _maleFacePathV2() {
      const p = new Path2D();
      p.moveTo(-9.4, -10.2);
      p.bezierCurveTo(-10.2, -3.0, -9.8, 2.4, -7.9, 5.4);    // near cheek down to the jaw angle (under the ear)
      p.bezierCurveTo(-5.8, 8.4, -0.4, 11.4, 3.4, 12.2);     // jawline to the chin
      p.bezierCurveTo(4.6, 12.3, 6.0, 11.3, 7.7, 8.9);       // chin point to far jaw
      p.bezierCurveTo(9.4, 6.5, 10.5, 3.2, 10.5, -0.2);      // far cheekbone
      p.bezierCurveTo(10.8, -5.0, 10.3, -11.0, 0.5, -13.0);  // temple
      p.bezierCurveTo(-6.0, -13.2, -9.0, -12.0, -9.4, -10.2);
      p.closePath();
      return p;
    }

    // Almond eye: outer corner is toward the ear for the near eye (-x) and toward +x for the far eye
    function _almond(eye) {
      const o = eye.isNear ? -1 : 1;                 // direction of the outer corner
      const ox = eye.cx + o * (eye.rx + 0.3), oy = eye.cy - 0.2;    // outer corner, only a touch raised (less angled)
      const ix = eye.cx - o * eye.rx, iy = eye.cy + 0.2;            // inner corner (tear duct side)
      const p = new Path2D();
      p.moveTo(ix, iy);
      p.bezierCurveTo(eye.cx - o * eye.rx * 0.6, eye.cy - eye.ry * 0.95, eye.cx + o * eye.rx * 0.45, eye.cy - eye.ry * 0.95, ox, oy); // upper lid (flat, angular)
      p.bezierCurveTo(eye.cx + o * eye.rx * 0.55, eye.cy + eye.ry * 0.7, eye.cx - o * eye.rx * 0.5, eye.cy + eye.ry * 0.75, ix, iy);   // lower lid (flat)
      p.closePath();
      return { p, ox, oy, ix, iy, o };
    }

    function drawMaleFaceV2(ctx, cfg, isBlinking, poseState, skin, inkLine) {
      ctx.save();
      const baseCol = cfg.hairColor;
      const darkHair = shadeHexColor(baseCol, -0.25);
      const eyeCol = cfg.eyeColor || cfg.glowColor;

      // Cranium cap (same as the original, so no gaps show under any hairstyle)
      ctx.fillStyle = baseCol;
      ctx.beginPath();
      ctx.moveTo(-11.2, 1.5);
      ctx.bezierCurveTo(-12.8, -5.5, -11.5, -15.5, -0.5, -15.5);
      ctx.bezierCurveTo(9.8, -15.5, 11.2, -7.5, 9.8, 0.5);
      ctx.closePath();
      ctx.fill();

      const facePath = _maleFacePathV2();
      ctx.fillStyle = skin.base;
      ctx.fill(facePath);

      // Cel shading: near temple + under the cheekbone down the jaw (gives the face its structure)
      ctx.save();
      ctx.clip(facePath);
      ctx.fillStyle = skin.shadow;
      ctx.beginPath();
      ctx.moveTo(-9.6, -7.0);
      ctx.bezierCurveTo(-10.2, -1.0, -9.6, 3.4, -7.6, 5.8);
      ctx.bezierCurveTo(-5.4, 8.8, -1.4, 11.0, 2.0, 11.9);
      ctx.bezierCurveTo(-1.6, 9.4, -3.6, 7.6, -4.6, 5.0);      // cheekbone hollow
      ctx.quadraticCurveTo(-5.4, 2.8, -5.0, 1.6);
      ctx.lineTo(-6.2, -7.0);
      ctx.closePath();
      ctx.fill();
      // far cheek hollow (thin)
      ctx.beginPath();
      ctx.moveTo(10.6, 1.6);
      ctx.bezierCurveTo(10.0, 4.8, 9.0, 7.0, 7.4, 9.0);
      ctx.quadraticCurveTo(8.2, 6.2, 8.6, 3.2);
      ctx.closePath();
      ctx.fill();
      // under-chin / jaw underside darker band
      ctx.fillStyle = skin.deep;
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.moveTo(-7.6, 5.6);
      ctx.bezierCurveTo(-5.6, 8.6, -0.6, 11.6, 3.4, 12.4);
      ctx.lineTo(3.4, 13.4);
      ctx.lineTo(-8.0, 6.4);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
      // faint highlight on the far cheekbone and nose bridge
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.beginPath();
      ctx.ellipse(7.8, 2.6, 1.4, 0.7, -0.4, 0, Math.PI * 2);
      ctx.ellipse(4.4, 1.4, 0.4, 1.2, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Jaw / chin ink line (thicker at the jaw angle, thinner toward the chin like a brush stroke)
      ctx.strokeStyle = inkLine;
      ctx.lineCap = 'round';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-9.5, -4.5);
      ctx.bezierCurveTo(-10.0, 0.2, -9.6, 3.0, -7.9, 5.4);
      ctx.bezierCurveTo(-5.8, 8.4, -0.4, 11.4, 3.4, 12.2);
      ctx.stroke();
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(3.4, 12.2);
      ctx.bezierCurveTo(4.6, 12.3, 6.0, 11.3, 7.7, 8.9);
      ctx.bezierCurveTo(9.4, 6.5, 10.5, 3.2, 10.5, -0.2);
      ctx.bezierCurveTo(10.6, -3.0, 10.1, -5.8, 8.7, -8.2);
      ctx.stroke();

      // Ear (same place as before, slightly slimmer) + helix
      ctx.fillStyle = skin.base;
      ctx.beginPath();
      ctx.ellipse(-7.9, 1.2, 2.3, 3.5, -0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = inkLine;
      ctx.lineWidth = 1.15;
      ctx.stroke();
      ctx.strokeStyle = skin.deep;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.arc(-7.7, 1.2, 1.2, -1.2, 1.6);
      ctx.stroke();

      // Eyes
      const isHurt = poseState === 'HURT' || poseState === 'HITSTUN' || poseState === 'LAUNCHED' || poseState === 'WALL_SPLAT';
      const eyes = [
        { cx: -0.9, cy: 1.0, rx: 3.4, ry: 1.75, isNear: true },   // heavy-lidded: cool, unimpressed
        { cx: 6.8, cy: 0.8, rx: 2.2, ry: 1.55, isNear: false }
      ];
      for (const eye of eyes) {
        const a = _almond(eye);
        if (isBlinking || isHurt) {
          ctx.strokeStyle = inkLine;
          ctx.lineWidth = isHurt ? 1.3 : 1.55;
          ctx.beginPath();
          if (isHurt) {
            // compact squeezed-shut '>' '<' (points toward the nose), well inside the eye area
            const w = eye.rx * 0.68, h = eye.isNear ? 1.0 : 0.85, mx = eye.cx + a.o * 0.3;
            ctx.moveTo(mx + a.o * w, eye.cy - h);
            ctx.lineTo(mx - a.o * w * 0.7, eye.cy + 0.1);
            ctx.lineTo(mx + a.o * w, eye.cy + h + 0.15);
          } else {
            // closed: a calm downward arc with the lash flick kept
            ctx.moveTo(a.ix, a.iy);
            ctx.quadraticCurveTo(eye.cx, eye.cy + 1.1, a.ox, a.oy + 0.3);
            ctx.lineTo(a.ox + a.o * 0.7, a.oy - 0.2);
          }
          ctx.stroke();
        } else {
          ctx.save();
          ctx.fillStyle = '#fbfaff';
          ctx.fill(a.p);
          ctx.clip(a.p);
          // iris: large, slightly toward the nose, the upper lid covers its top
          const irX = eye.cx + (eye.isNear ? 0.55 : -0.15), irY = eye.cy + 0.35; // iris sits low under the lid
          const irR = eye.isNear ? 1.75 : 1.35;
          const g = ctx.createLinearGradient(0, irY - irR, 0, irY + irR);
          g.addColorStop(0, shadeHexColor(eyeCol, -0.55));
          g.addColorStop(0.45, eyeCol);
          g.addColorStop(1, shadeHexColor(eyeCol, 0.35));
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.ellipse(irX, irY, irR * 0.9, irR, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = shadeHexColor(eyeCol, -0.6); ctx.lineWidth = 0.35; ctx.stroke();
          ctx.fillStyle = '#0b0712';
          ctx.beginPath(); ctx.ellipse(irX, irY + 0.05, irR * 0.36, irR * 0.5, 0, 0, Math.PI * 2); ctx.fill();
          // lid shadow across the top of the eye
          ctx.fillStyle = 'rgba(40, 20, 50, 0.35)';
          ctx.fillRect(eye.cx - eye.rx - 1, eye.cy - eye.ry - 1, eye.rx * 2 + 2, eye.ry * 0.95);
          // catchlights
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(irX - irR * 0.35, irY - irR * 0.25, eye.isNear ? 0.6 : 0.45, 0, Math.PI * 2);
          ctx.arc(irX + irR * 0.35, irY + irR * 0.45, eye.isNear ? 0.3 : 0.22, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Heavy upper lash line with an outer flick (filled so it tapers toward the inner corner)
          ctx.fillStyle = inkLine;
          ctx.beginPath();
          ctx.moveTo(a.ix, a.iy - 0.1);
          ctx.bezierCurveTo(eye.cx - a.o * eye.rx * 0.6, eye.cy - eye.ry * 0.95 - 0.4, eye.cx + a.o * eye.rx * 0.45, eye.cy - eye.ry * 0.95 - 0.85, a.ox + a.o * 0.55, a.oy - 0.6);
          ctx.lineTo(a.ox - a.o * 0.05, a.oy + 0.3);
          ctx.bezierCurveTo(eye.cx + a.o * eye.rx * 0.45, eye.cy - eye.ry * 0.95 + 0.3, eye.cx - a.o * eye.rx * 0.6, eye.cy - eye.ry * 0.95 + 0.3, a.ix, a.iy + 0.15);
          ctx.closePath();
          ctx.fill();
          // short lower lash on the outer half + lid crease
          ctx.strokeStyle = inkLine;
          ctx.lineWidth = 1.05;
          ctx.globalAlpha = 1;
          ctx.beginPath();
          ctx.moveTo(a.ox, a.oy + 0.15);
          ctx.bezierCurveTo(eye.cx + a.o * eye.rx * 0.55, eye.cy + eye.ry * 0.7, eye.cx - a.o * eye.rx * 0.5, eye.cy + eye.ry * 0.75, a.ix + a.o * 0.4, a.iy + 0.05);
          ctx.stroke();
          // closed, defined outer corner (dark wedge where the lids meet) + small inner-corner tick
          ctx.fillStyle = inkLine;
          ctx.beginPath();
          ctx.moveTo(a.ox + a.o * 0.55, a.oy - 0.6);
          ctx.lineTo(a.ox - a.o * 0.9, a.oy + 0.05);
          ctx.lineTo(a.ox - a.o * 0.7, a.oy + 0.75);
          ctx.closePath();
          ctx.fill();
          ctx.lineWidth = 0.7;
          ctx.beginPath(); ctx.moveTo(a.ix, a.iy - 0.1); ctx.lineTo(a.ix - a.o * 0.45, a.iy + 0.35); ctx.stroke();
          ctx.globalAlpha = 1;
          ctx.lineWidth = 0.55;
          ctx.globalAlpha = 0.6;
          ctx.beginPath();
          ctx.moveTo(eye.cx - a.o * eye.rx * 0.5, eye.cy - eye.ry * 1.45);
          ctx.quadraticCurveTo(eye.cx + a.o * eye.rx * 0.3, eye.cy - eye.ry * 1.75, a.ox + a.o * 0.1, a.oy - 1.15);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        // Brows: low, straight, tapered; slight downward angle toward the nose (focused, confident)
        ctx.fillStyle = darkHair;
        // teasing asymmetry: the far brow sits a little higher (one raised eyebrow)
        const by = eye.cy - eye.ry - 1.5 - (eye.isNear || isHurt ? 0 : 0.6);
        const inner = eye.cx - a.o * (eye.rx + 0.1), outer = eye.cx + a.o * (eye.rx + 0.8);
        ctx.beginPath();
        if (isHurt) {
          // pained: inner ends pushed up and together
          ctx.moveTo(inner, by - 0.7);
          ctx.quadraticCurveTo(eye.cx, by - 0.2, outer, by + 0.6);
          ctx.lineTo(outer - a.o * 0.3, by + 1.25);
          ctx.quadraticCurveTo(eye.cx, by + 0.75, inner, by + 0.4);
        } else {
          ctx.moveTo(inner, by + 0.35);
          ctx.quadraticCurveTo(eye.cx, by - 0.45, outer, by + 0.05);
          ctx.lineTo(outer - a.o * 0.3, by + 0.75);
          ctx.quadraticCurveTo(eye.cx, by + 0.5, inner, by + 1.45);
        }
        ctx.closePath();
        ctx.fill();
      }

      // Nose: thin bridge, small hooked tip, shadow plane on the near side
      ctx.fillStyle = skin.shadow;
      ctx.beginPath();
      ctx.moveTo(3.4, 0.6); ctx.quadraticCurveTo(3.0, 2.8, 3.6, 4.4); ctx.lineTo(4.6, 4.2); ctx.quadraticCurveTo(3.8, 2.6, 4.0, 0.8);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = inkLine;
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.moveTo(4.3, 1.4);
      ctx.quadraticCurveTo(5.3, 3.4, 5.0, 4.0);
      ctx.quadraticCurveTo(4.6, 4.45, 3.9, 4.3);
      ctx.stroke();

      // Mouth / mask
      const isShouting = ['ATTACK1', 'ATTACK2', 'ATTACK3', 'HEAVY_LAUNCH', 'DUNK_SLAM', 'ULTIMATE'].includes(poseState);
      if (cfg.outfitId === 4) {
        _maleMaskV2(ctx, cfg, facePath, inkLine);
      } else if (isHurt) {
        // discomfort: mouth slightly open, upper teeth showing, corners pulled down, a little lopsided
        const m = new Path2D();
        m.moveTo(1.0, 7.6);
        m.quadraticCurveTo(1.7, 6.65, 2.9, 6.7);
        m.quadraticCurveTo(4.1, 6.6, 4.75, 7.4);
        m.quadraticCurveTo(3.9, 8.9, 2.8, 8.95);
        m.quadraticCurveTo(1.6, 8.85, 1.0, 7.6);
        m.closePath();
        ctx.fillStyle = '#5b1424'; ctx.fill(m);                  // open mouth
        ctx.save(); ctx.clip(m);
        ctx.fillStyle = '#f5f3f7';                               // upper teeth
        ctx.beginPath(); ctx.moveTo(0.8, 6.5); ctx.lineTo(5.0, 6.5); ctx.lineTo(5.0, 7.35); ctx.quadraticCurveTo(2.9, 7.75, 0.8, 7.45); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(244, 114, 182, 0.55)';            // tongue hint
        ctx.beginPath(); ctx.ellipse(3.0, 8.85, 1.2, 0.45, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        ctx.strokeStyle = inkLine; ctx.lineWidth = 0.95; ctx.stroke(m);
        ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.moveTo(1.0, 7.6); ctx.lineTo(0.55, 8.15); ctx.moveTo(4.75, 7.4); ctx.lineTo(5.15, 7.95); ctx.stroke(); // down-turned corners
        // a bead of sweat on the temple
        ctx.fillStyle = 'rgba(186, 230, 253, 0.9)';
        ctx.beginPath(); ctx.moveTo(9.4, -4.2); ctx.quadraticCurveTo(10.3, -2.6, 9.4, -2.0); ctx.quadraticCurveTo(8.5, -2.6, 9.4, -4.2); ctx.fill();
        ctx.strokeStyle = inkLine; ctx.lineWidth = 0.45; ctx.stroke();
      } else if (isShouting) {
        // narrower, angular open mouth (teeth line)
        ctx.fillStyle = '#7f1d2d';
        ctx.beginPath();
        ctx.moveTo(1.2, 6.6); ctx.quadraticCurveTo(2.8, 6.0, 4.6, 6.4); ctx.quadraticCurveTo(4.2, 8.6, 2.6, 8.7); ctx.quadraticCurveTo(1.4, 8.4, 1.2, 6.6);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.moveTo(1.5, 6.6); ctx.quadraticCurveTo(2.9, 6.15, 4.4, 6.5); ctx.lineTo(4.3, 7.0); ctx.quadraticCurveTo(2.9, 6.7, 1.6, 7.1); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = inkLine; ctx.lineWidth = 0.95;
        ctx.beginPath();
        ctx.moveTo(1.2, 6.6); ctx.quadraticCurveTo(2.8, 6.0, 4.6, 6.4); ctx.quadraticCurveTo(4.2, 8.6, 2.6, 8.7); ctx.quadraticCurveTo(1.4, 8.4, 1.2, 6.6);
        ctx.stroke();
      } else {
        // small confident smirk: one corner lifted
        ctx.strokeStyle = inkLine;
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(1.0, 7.3);
        ctx.quadraticCurveTo(2.6, 7.6, 3.9, 7.0);
        ctx.quadraticCurveTo(4.5, 6.85, 4.75, 6.5);   // lifted corner (kept modest)
        ctx.stroke();
        ctx.lineWidth = 0.6;
        ctx.beginPath(); ctx.moveTo(4.65, 6.3); ctx.lineTo(4.95, 6.95); ctx.stroke(); // dimple tick at the lifted corner
        ctx.strokeStyle = skin.deep;
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(2.1, 8.4);
        ctx.quadraticCurveTo(2.8, 8.65, 3.5, 8.35);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Shinobi fukumen mask (same look as the original, fitted to the V2 jaw)
    function _maleMaskV2(ctx, cfg, facePath, inkLine) {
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
      ctx.fillStyle = shadeHexColor(maskCol, -0.3);
      ctx.beginPath();
      ctx.moveTo(-10, 3.0); ctx.bezierCurveTo(-9.6, 6.0, -8.0, 8.8, -5.2, 10.4);
      ctx.quadraticCurveTo(-1.8, 11.6, 0.6, 11.2); ctx.quadraticCurveTo(-3.6, 7.6, -4.4, 3.0);
      ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = inkLine; ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-9.9, 3.6); ctx.quadraticCurveTo(0, 2.6, 10.5, 3.0);
      ctx.moveTo(-9.7, 4.2); ctx.bezierCurveTo(-9.4, 6.0, -7.6, 8.4, -5.4, 9.6);
      ctx.moveTo(10.4, 3.4); ctx.bezierCurveTo(9.8, 6.4, 8.6, 8.8, 6.6, 10.4);
      ctx.stroke();
      ctx.lineWidth = 0.8; ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.moveTo(4.2, 3.4); ctx.quadraticCurveTo(5.4, 4.6, 4.6, 5.6);
      ctx.moveTo(3.6, 6.0); ctx.quadraticCurveTo(2.2, 8.6, 0.4, 10.6);
      ctx.moveTo(-3.2, 5.4); ctx.quadraticCurveTo(-3.6, 8.0, -4.4, 10.4);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.beginPath(); ctx.ellipse(5.0, 4.6, 1.0, 0.6, 0.3, 0, Math.PI * 2); ctx.fill();
    }

    // ============================================================================
    // FACE V2 (female): refined and elegant — soft V jaw with a delicate chin, large almond eyes with layered
    //   lashes and a double-lid crease, ringed gradient iris with two catchlights, thin arched brows, tiny nose
    //   suggested by shading, small tinted lips with a highlight, light blush with hatch strokes.
    //   Toggle: ART_UPGRADE.faceV2Female.
    // ============================================================================
    Object.assign(ART_UPGRADE, { faceV2Female: true });

    function _femaleFacePathV2() {
      const p = new Path2D();
      p.moveTo(-9.2, -9.8);
      p.bezierCurveTo(-9.9, -2.4, -9.2, 3.0, -7.0, 6.2);     // near cheek (soft)
      p.bezierCurveTo(-4.8, 9.0, -0.4, 11.0, 3.2, 11.5);     // gentle jaw to the chin
      p.bezierCurveTo(4.4, 11.6, 5.8, 10.9, 7.4, 8.9);       // small rounded chin
      p.bezierCurveTo(9.1, 6.7, 10.1, 3.4, 10.1, -0.2);      // far cheek
      p.bezierCurveTo(10.4, -4.6, 10.0, -10.6, 0.5, -12.6);
      p.bezierCurveTo(-5.8, -12.8, -8.8, -11.6, -9.2, -9.8);
      p.closePath();
      return p;
    }

    function _femaleEye(eye) {
      const o = eye.isNear ? -1 : 1;
      const ox = eye.cx + o * (eye.rx + 0.35), oy = eye.cy - 0.35;   // outer corner, a little lifted
      const ix = eye.cx - o * eye.rx, iy = eye.cy + 0.45;
      const p = new Path2D();
      p.moveTo(ix, iy);
      p.bezierCurveTo(eye.cx - o * eye.rx * 0.55, eye.cy - eye.ry * 1.15, eye.cx + o * eye.rx * 0.5, eye.cy - eye.ry * 1.2, ox, oy);
      p.bezierCurveTo(eye.cx + o * eye.rx * 0.6, eye.cy + eye.ry * 1.0, eye.cx - o * eye.rx * 0.45, eye.cy + eye.ry * 1.05, ix, iy);
      p.closePath();
      return { p, ox, oy, ix, iy, o };
    }

    function drawFemaleFaceV2(ctx, cfg, isBlinking, poseState, skin, inkLine) {
      ctx.save();
      const baseCol = cfg.hairColor;
      const darkHair = shadeHexColor(baseCol, -0.28);
      const eyeCol = cfg.eyeColor || cfg.glowColor;

      ctx.fillStyle = baseCol;
      ctx.beginPath();
      ctx.moveTo(-11.2, 1.5);
      ctx.bezierCurveTo(-12.8, -5.5, -11.5, -15.5, -0.5, -15.5);
      ctx.bezierCurveTo(9.8, -15.5, 11.2, -7.5, 9.8, 0.5);
      ctx.closePath();
      ctx.fill();

      const facePath = _femaleFacePathV2();
      ctx.fillStyle = skin.base;
      ctx.fill(facePath);

      ctx.save();
      ctx.clip(facePath);
      // soft cel shadow on the near temple / jaw
      ctx.fillStyle = skin.shadow;
      ctx.beginPath();
      ctx.moveTo(-9.4, -6.6);
      ctx.bezierCurveTo(-9.9, -1.2, -9.0, 3.6, -6.8, 6.4);
      ctx.bezierCurveTo(-4.6, 9.2, -1.0, 10.9, 1.8, 11.4);
      ctx.bezierCurveTo(-1.8, 9.2, -4.0, 6.6, -4.9, 3.0);
      ctx.lineTo(-5.9, -6.6);
      ctx.closePath();
      ctx.fill();
      // under-chin shade
      ctx.fillStyle = skin.deep; ctx.globalAlpha = 0.3;
      ctx.beginPath();
      ctx.moveTo(-6.8, 6.4); ctx.bezierCurveTo(-4.6, 9.2, -0.4, 11.2, 3.2, 11.7); ctx.lineTo(3.2, 12.8); ctx.lineTo(-7.2, 7.2); ctx.closePath();
      ctx.fill(); ctx.globalAlpha = 1;
      // blush: soft ovals + three fine hatch strokes each
      ctx.fillStyle = 'rgba(244, 114, 182, 0.22)';
      ctx.beginPath();
      ctx.ellipse(-2.4, 4.4, 2.6, 1.15, -0.08, 0, Math.PI * 2);
      ctx.ellipse(7.6, 4.0, 1.6, 0.95, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(219, 39, 119, 0.45)'; ctx.lineWidth = 0.35;
      ctx.beginPath();
      for (const [x0, y0, n] of [[-3.8, 4.9, 3], [6.9, 4.5, 2]]) for (let k = 0; k < n; k++) { ctx.moveTo(x0 + k * 0.9, y0); ctx.lineTo(x0 + k * 0.9 + 0.6, y0 - 0.9); }
      ctx.stroke();
      // highlights: far cheek + nose tip
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath(); ctx.ellipse(7.9, 2.4, 1.2, 0.6, -0.4, 0, Math.PI * 2); ctx.ellipse(4.6, 3.6, 0.45, 0.3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // jaw ink line (tapers toward the chin)
      ctx.strokeStyle = inkLine; ctx.lineCap = 'round';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-9.1, -4.5); ctx.bezierCurveTo(-9.6, 0.4, -9.0, 3.4, -7.0, 6.2);
      ctx.bezierCurveTo(-4.8, 9.0, -0.4, 11.0, 3.2, 11.5);
      ctx.stroke();
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(3.2, 11.5); ctx.bezierCurveTo(4.4, 11.6, 5.8, 10.9, 7.4, 8.9);
      ctx.bezierCurveTo(9.1, 6.7, 10.1, 3.4, 10.1, -0.2);
      ctx.bezierCurveTo(10.2, -3.0, 9.6, -5.6, 8.2, -8.0);
      ctx.stroke();

      // ear (small) + helix
      ctx.fillStyle = skin.base;
      ctx.beginPath(); ctx.ellipse(-7.8, 1.5, 2.2, 3.3, -0.22, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = inkLine; ctx.lineWidth = 1.1; ctx.stroke();
      ctx.strokeStyle = skin.deep; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.arc(-7.6, 1.5, 1.15, -1.2, 1.6); ctx.stroke();

      const isHurt = poseState === 'HURT' || poseState === 'HITSTUN' || poseState === 'LAUNCHED' || poseState === 'WALL_SPLAT';
      const eyes = [
        { cx: -0.8, cy: 0.95, rx: 3.0, ry: 2.0, isNear: true },
        { cx: 6.6, cy: 0.75, rx: 1.95, ry: 1.8, isNear: false }
      ];
      for (const eye of eyes) {
        const a = _femaleEye(eye);
        if (isBlinking || isHurt) {
          ctx.strokeStyle = inkLine;
          ctx.beginPath();
          if (isHurt) {
            const w = eye.rx * 0.68, h = eye.isNear ? 1.05 : 0.9, mx = eye.cx + a.o * 0.3;
            ctx.lineWidth = 1.3;
            ctx.moveTo(mx + a.o * w, eye.cy - h);
            ctx.lineTo(mx - a.o * w * 0.7, eye.cy + 0.1);
            ctx.lineTo(mx + a.o * w, eye.cy + h + 0.15);
            ctx.stroke();
          } else {
            // closed: smiling-curve lid with lashes hanging down
            ctx.lineWidth = 1.5;
            ctx.moveTo(a.ix, eye.cy + 0.3);
            ctx.quadraticCurveTo(eye.cx, eye.cy + 1.6, a.ox, eye.cy + 0.1);
            ctx.stroke();
            ctx.lineWidth = 0.6;
            ctx.beginPath();
            for (let k = 0; k < 3; k++) { const t = 0.55 + k * 0.17; const x = a.ix + (a.ox - a.ix) * t, y = eye.cy + 0.3 + Math.sin(t * Math.PI) * 1.1; ctx.moveTo(x, y); ctx.lineTo(x + a.o * 0.5, y + 0.8); }
            ctx.stroke();
          }
        } else {
          ctx.save();
          ctx.fillStyle = '#ffffff';
          ctx.fill(a.p);
          ctx.clip(a.p);
          // iris fills most of the eye and the upper lid rests on it (calm, not wide-eyed)
          const irX = eye.cx + (eye.isNear ? 0.45 : -0.1), irY = eye.cy + 0.35;
          const irRx = eye.isNear ? 2.0 : 1.5, irRy = eye.isNear ? 2.2 : 1.9;
          const g = ctx.createLinearGradient(0, irY - irRy, 0, irY + irRy);
          g.addColorStop(0, shadeHexColor(eyeCol, -0.55));
          g.addColorStop(0.5, eyeCol);
          g.addColorStop(1, shadeHexColor(eyeCol, 0.45));
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.ellipse(irX, irY, irRx, irRy, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = shadeHexColor(eyeCol, -0.7); ctx.lineWidth = 0.7; ctx.stroke();        // iris ring (bold: reads when zoomed out)
          ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 0.3;                         // inner sparkle ring
          ctx.beginPath(); ctx.ellipse(irX, irY + 0.4, irRx * 0.7, irRy * 0.55, 0, 0.2, Math.PI - 0.2); ctx.stroke();
          ctx.fillStyle = '#0b0712';
          ctx.beginPath(); ctx.ellipse(irX, irY, irRx * 0.44, irRy * 0.5, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(40, 20, 50, 0.3)';                                                 // lid shadow
          ctx.fillRect(eye.cx - eye.rx - 1, eye.cy - eye.ry - 1, eye.rx * 2 + 2, eye.ry * 0.85);
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.ellipse(irX - irRx * 0.35, irY - irRy * 0.32, eye.isNear ? 1.0 : 0.72, eye.isNear ? 0.78 : 0.58, -0.4, 0, Math.PI * 2);
          ctx.arc(irX + irRx * 0.4, irY + irRy * 0.45, eye.isNear ? 0.38 : 0.28, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // upper lash line (thick, tapered) + layered lash flicks at the outer corner
          ctx.fillStyle = inkLine;
          ctx.beginPath();
          ctx.moveTo(a.ix, a.iy - 0.1);
          ctx.bezierCurveTo(eye.cx - a.o * eye.rx * 0.55, eye.cy - eye.ry * 1.15 - 0.55, eye.cx + a.o * eye.rx * 0.5, eye.cy - eye.ry * 1.2 - 1.0, a.ox + a.o * 0.9, a.oy - 1.1);
          ctx.lineTo(a.ox, a.oy + 0.25);
          ctx.bezierCurveTo(eye.cx + a.o * eye.rx * 0.5, eye.cy - eye.ry * 1.1 + 0.4, eye.cx - a.o * eye.rx * 0.55, eye.cy - eye.ry * 1.0 + 0.35, a.ix, a.iy + 0.15);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = inkLine; ctx.lineWidth = 0.6;
          ctx.beginPath();
          ctx.moveTo(a.ox + a.o * 0.4, a.oy - 0.7); ctx.quadraticCurveTo(a.ox + a.o * 1.3, a.oy - 1.2, a.ox + a.o * 1.6, a.oy - 2.0);
          ctx.moveTo(a.ox - a.o * 0.4, a.oy - 1.15); ctx.quadraticCurveTo(a.ox + a.o * 0.4, a.oy - 1.9, a.ox + a.o * 0.55, a.oy - 2.6);
          ctx.stroke();
          // double-lid crease
          ctx.lineWidth = 0.5; ctx.globalAlpha = 0.65;
          ctx.beginPath();
          ctx.moveTo(eye.cx - a.o * eye.rx * 0.55, eye.cy - eye.ry * 1.45);
          ctx.quadraticCurveTo(eye.cx + a.o * eye.rx * 0.2, eye.cy - eye.ry * 1.75, a.ox + a.o * 0.2, a.oy - 1.6);
          ctx.stroke();
          // light lower lash line on the outer half
          ctx.globalAlpha = 1; ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(a.ox - a.o * 0.1, a.oy + 0.45);
          ctx.quadraticCurveTo(eye.cx + a.o * eye.rx * 0.55, eye.cy + eye.ry * 1.0, eye.cx, eye.cy + eye.ry * 1.0);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        // full, shaped brows: rounded thicker head near the nose, gentle arch, fine tapered tail (pained when hurt)
        const browCol = shadeHexColor(baseCol, -0.48);
        const by = eye.cy - eye.ry - 1.8;   // sits a touch lower: relaxed, not surprised
        const inner = eye.cx - a.o * (eye.rx - 0.1), outer = eye.cx + a.o * (eye.rx + 1.1);
        const peakX = eye.cx + a.o * eye.rx * 0.45;
        const brow = new Path2D();
        if (isHurt) {
          brow.moveTo(inner, by - 0.9);
          brow.quadraticCurveTo(eye.cx, by - 0.6, outer, by + 0.8);
          brow.quadraticCurveTo(eye.cx, by + 0.55, inner, by + 0.35);
          brow.quadraticCurveTo(inner - a.o * 0.45, by - 0.25, inner, by - 0.9);
        } else {
          // relaxed: low, soft arch (almost straight), tail drops gently
          brow.moveTo(inner, by + 0.15);                                  // top of the head
          brow.quadraticCurveTo(peakX - a.o * 1.0, by - 0.45, peakX, by - 0.4);   // up to a low arch
          brow.quadraticCurveTo(peakX + a.o * 1.1, by - 0.3, outer, by + 0.85);  // down to the fine tail
          brow.quadraticCurveTo(peakX + a.o * 0.9, by + 0.35, peakX, by + 0.4);  // underside of the tail
          brow.quadraticCurveTo(eye.cx - a.o * 0.4, by + 0.5, inner, by + 1.25);  // underside to the head
          brow.quadraticCurveTo(inner - a.o * 0.5, by + 0.7, inner, by + 0.15);   // rounded head
        }
        brow.closePath();
        ctx.fillStyle = browCol;
        ctx.fill(brow);
        // fine hair strokes inside the brow (lighter), pointing toward the tail
        ctx.save();
        ctx.clip(brow);
        ctx.strokeStyle = shadeHexColor(baseCol, -0.15); ctx.globalAlpha = 0.55; ctx.lineWidth = 0.28;
        ctx.beginPath();
        for (let k = 0; k < 4; k++) {
          const t = 0.12 + k * 0.2, x = inner + (outer - inner) * t;
          ctx.moveTo(x, by + 0.9 - t * 0.6); ctx.lineTo(x + a.o * 0.9, by - 0.3 - t * 0.2);
        }
        ctx.stroke();
        ctx.restore();
        ctx.strokeStyle = shadeHexColor(baseCol, -0.6); ctx.lineWidth = 0.3; ctx.globalAlpha = 0.6;
        ctx.stroke(brow);
        ctx.globalAlpha = 1;
      }

      // nose: just a small tip shadow + a short line
      ctx.fillStyle = skin.shadow;
      ctx.beginPath(); ctx.ellipse(4.0, 4.0, 0.75, 0.45, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = inkLine; ctx.lineWidth = 0.85;
      ctx.beginPath(); ctx.moveTo(4.6, 2.8); ctx.quadraticCurveTo(5.2, 3.9, 4.4, 4.25); ctx.stroke();

      // mouth
      const isShouting = ['ATTACK1', 'ATTACK2', 'ATTACK3', 'HEAVY_LAUNCH', 'DUNK_SLAM', 'ULTIMATE'].includes(poseState);
      const lipCol = shadeHexColor('#e0607e', 0);
      if (isHurt) {
        // slightly open, pained
        const m = new Path2D();
        m.moveTo(1.3, 7.5); m.quadraticCurveTo(2.9, 6.8, 4.4, 7.35); m.quadraticCurveTo(3.8, 8.7, 2.8, 8.75); m.quadraticCurveTo(1.7, 8.6, 1.3, 7.5); m.closePath();
        ctx.fillStyle = '#5b1424'; ctx.fill(m);
        ctx.save(); ctx.clip(m); ctx.fillStyle = '#f5f3f7'; ctx.fillRect(1, 6.6, 4, 0.95); ctx.restore();
        ctx.strokeStyle = inkLine; ctx.lineWidth = 0.85; ctx.stroke(m);
      } else if (isShouting) {
        const m = new Path2D();
        m.moveTo(1.4, 6.6); m.quadraticCurveTo(2.9, 6.2, 4.3, 6.55); m.quadraticCurveTo(4.0, 8.9, 2.85, 8.95); m.quadraticCurveTo(1.7, 8.8, 1.4, 6.6); m.closePath();
        ctx.fillStyle = '#7f1d2d'; ctx.fill(m);
        ctx.save(); ctx.clip(m);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(1, 6.2, 4, 0.75);
        ctx.fillStyle = 'rgba(244,114,182,0.6)'; ctx.beginPath(); ctx.ellipse(2.9, 8.8, 1.1, 0.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        ctx.strokeStyle = inkLine; ctx.lineWidth = 0.9; ctx.stroke(m);
      } else {
        // small closed lips: tinted lower lip + highlight, soft line
        ctx.fillStyle = lipCol; ctx.globalAlpha = 0.55;
        ctx.beginPath(); ctx.moveTo(1.6, 7.0); ctx.quadraticCurveTo(2.8, 8.4, 4.1, 6.9); ctx.quadraticCurveTo(2.8, 7.3, 1.6, 7.0); ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.beginPath(); ctx.ellipse(2.9, 7.55, 0.5, 0.18, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = inkLine; ctx.lineWidth = 0.95;
        ctx.beginPath(); ctx.moveTo(1.3, 6.85); ctx.quadraticCurveTo(2.0, 7.1, 2.8, 6.95); ctx.quadraticCurveTo(3.6, 7.05, 4.35, 6.7); ctx.stroke();
      }
      ctx.restore();
    }
