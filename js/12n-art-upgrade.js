    // ============================================================================
    // 12N. CHARACTER ART UPGRADE (PILOT): MALE RENDERING + KATANA
    //   Everything here is switchable. Set a flag to false to get the original art back.
    //   Faces are never touched.
    // ============================================================================
    const ART_UPGRADE = {
      maleHair: true,   // darker tips, shadowed back of the head, lit rim (all 8 male hairstyles)
      maleBody: true,   // clothing creases at joints, rim light on limbs & torso, collar / waist shading
      katana: true,     // fully redrawn katana
      femaleHair: true, // same hair shading pass for all female hairstyles
      femaleBody: true, // same creases / rim light / collar & waist shading for female outfits
      outfitsV2: true,  // upgrade layers for the original 16 outfits (js/12p-outfit-upgrades.js)
      bodyV2Male: false // BODY V2 (taller proportions + detailed anatomy) for men — preview only until approved
    };
    // BODY V2 proportions (owner-approved mock "A"): legs x1.32, torso x1.12 tall / x0.92 wide, head x0.8, arms x1.05.
    // Gameplay (hitboxes, reach, movement) never changes: this is drawing only.
    const BODY_V2 = {
      MALE: { L: 1.32, T: 1.12, Wt: 0.92, H: 0.8, A: 1.05, Wl: 0.9 }
    };
    let _bv = null; // proportions of the fighter being drawn (null = classic body)
    function bodyV2For(cfg, isGhost) {
      if (cfg.gender !== 'FEMALE' && ART_UPGRADE.bodyV2Male) return BODY_V2.MALE;
      return null;
    }
    // vertical offsets derived from the proportions: leg lift, torso growth, head drop (smaller head sits lower)
    function bodyV2Offsets(bv) {
      if (!bv) return { dLeg: 0, dTop: 0, dHead: 0 };
      const dLeg = 33.5 * (bv.L - 1), dTop = 28 * (bv.T - 1);
      return { dLeg, dTop, dHead: 14 * (1 - bv.H) };
    }

    let _artMaleDraw = false;   // true while a (non-ghost) male fighter is being drawn
    let _artFemaleDraw = false; // true while a (non-ghost) female fighter is being drawn
    let _artFarLimb = false;    // true while drawing the far arm / back leg (kept in shadow: no rim light)
    const _artHairOn = () => (_artMaleDraw && ART_UPGRADE.maleHair) || (_artFemaleDraw && ART_UPGRADE.femaleHair);
    const _artBodyOn = () => (_artMaleDraw && ART_UPGRADE.maleBody) || (_artFemaleDraw && ART_UPGRADE.femaleBody);

    function _mixHex(a, b, t) {
      const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
      const ch = (sh) => Math.round(((pa >> sh) & 255) * (1 - t) + ((pb >> sh) & 255) * t);
      return '#' + [16, 8, 0].map(sh => ch(sh).toString(16).padStart(2, '0')).join('');
    }

    // --------------------------------------------------------------------------
    // HAIR: draw a hair layer offscreen, shade only its own pixels, composite back
    // --------------------------------------------------------------------------
    // One hair scratch canvas per target canvas + layer (shared canvases force the browser to stall between uses)
    const _hairLayers = new WeakMap();
    function _hairLayerFor(target, layer) {
      let e = _hairLayers.get(target);
      if (!e) { e = {}; _hairLayers.set(target, e); }
      return e[layer] || (e[layer] = document.createElement('canvas'));
    }

    // Hair shading without a scratch canvas (GPU-friendly). The old way drew the hair onto a separate full-size canvas,
    // shaded it with 'source-atop' and copied it back: on GPU-accelerated canvases each copy forces the GPU to finish all
    // pending work, which made every fighter cost ~30x more. Here every hair fill is simply filled again with the same
    // shading gradients (built in the head frame), which gives the same look straight on the target canvas.
    function _hairShades(ctx, cfg, layer) {
      const base = cfg.hairColor || '#181524';
      const n = parseInt(base.slice(1), 16);
      const isDark = (((n >> 16) & 255) + ((n >> 8) & 255) + (n & 255)) < 150;
      const lg = (x0, y0, x1, y1, stops) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
      if (layer === 'BACK') return [
        'rgba(8, 4, 16, 0.18)',
        lg(0, -4, 0, 70, [[0, 'rgba(8, 4, 16, 0)'], [1, 'rgba(8, 4, 16, 0.35)']])
      ];
      return [
        lg(-15, 0, -3, 0, [[0, 'rgba(8, 4, 16, 0.32)'], [1, 'rgba(8, 4, 16, 0)']]),
        lg(0, -3, 0, 40, [[0, 'rgba(8, 4, 16, 0)'], [0.35, 'rgba(8, 4, 16, 0.12)'], [1, 'rgba(8, 4, 16, 0.35)']]),
        lg(6, 0, 13, 0, [[0, 'rgba(255, 245, 235, 0)'], [1, isDark ? 'rgba(200, 190, 255, 0.22)' : 'rgba(255, 250, 240, 0.28)']])
      ];
    }
    function _drawHairLayerDirect(ctx, cfg, hairSway, animTime, layer, inkLine) {
      const baseT = ctx.getTransform();
      const baseInv = baseT.inverse();
      const shades = _hairShades(ctx, cfg, layer);
      const origFill = ctx.fill;
      const hairTex = typeof _hairV2On === 'function' && _hairV2On();
      const hb = cfg.hairColor || '#181524';
      const hairColours = new Set([hb, shadeHexColor(hb, -0.18), shadeHexColor(hb, -0.26), shadeHexColor(hb, 0.28), shadeHexColor(hb, -0.1), shadeHexColor(hb, -0.25), '[object CanvasGradient]']);
      ctx.fill = function (...args) {
        const fs = this.fillStyle;
        origFill.apply(this, args);
        const isPath = args[0] instanceof Path2D;
        let path = null;
        if (isPath) { path = new Path2D(); path.addPath(args[0], baseInv.multiply(this.getTransform())); }
        const rule = isPath ? args[1] : args[0];
        this.save();
        this.setTransform(baseT);     // gradients in the head frame; a current path is already fixed in device space
        this.globalAlpha = 1;
        this.globalCompositeOperation = 'source-over';
        for (const sh of shades) {
          this.fillStyle = sh;
          if (path) origFill.call(this, path, rule || 'nonzero'); else origFill.call(this, rule || 'nonzero');
        }
        // HAIR V2: plain hair masses (crowns / caps, drawn as plain shapes) get strands flowing out from the crown;
        // locks (Path2D) already carry their own strands. Hair ties / pins / ribbons are skipped (not hair colours).
        if (hairTex && layer === 'FRONT' && !path && hairColours.has(String(fs))) {
          this.clip(rule || 'nonzero');
          hairV2CrownStrands(this, hb);
        }
        this.restore();
      };
      // HAIR V2 (male): every ink line inside the hair is drawn soft (thinner, translucent), like Tousled Street Flow;
      // the outer contour is kept (dome contour / style contours flagged with _hv2FullInk, plus the fighter's ink silhouette)
      if (hairTex) {
        const origStroke = ctx.stroke;
        ctx.save(); ctx.strokeStyle = inkLine; const inkN = ctx.strokeStyle; ctx.restore();
        ctx.stroke = function (...args) {
          if (_hv2FullInk || this.strokeStyle !== inkN) return origStroke.apply(this, args);
          const lw = this.lineWidth, ga = this.globalAlpha;
          this.strokeStyle = 'rgba(27, 20, 36, 0.78)'; this.lineWidth = Math.min(lw, Math.max(0.5, lw * 0.6));
          origStroke.apply(this, args);
          this.strokeStyle = inkLine; this.lineWidth = lw; this.globalAlpha = ga;
        };
      }
      try { drawMultiLayerHair(ctx, cfg, hairSway, animTime, layer, inkLine); }
      finally { delete ctx.fill; delete ctx.stroke; }
    }

    function drawHairLayer(ctx, cfg, hairSway, animTime, layer, inkLine) {
      if (!_artHairOn()) {
        drawMultiLayerHair(ctx, cfg, hairSway, animTime, layer, inkLine);
        return;
      }
      if (!GFX.hairScratch) { _drawHairLayerDirect(ctx, cfg, hairSway, animTime, layer, inkLine); return; }
      const W = ctx.canvas.width, H = ctx.canvas.height;
      const _hairLayer = _hairLayerFor(ctx.canvas, layer);
      if (_hairLayer.width !== W || _hairLayer.height !== H) { _hairLayer.width = W; _hairLayer.height = H; }
      const h = _hairLayer.getContext('2d');
      h.setTransform(1, 0, 0, 1, 0, 0);
      h.globalCompositeOperation = 'source-over';
      h.globalAlpha = 1;
      h.clearRect(0, 0, W, H);
      h.setTransform(ctx.getTransform());
      h.lineJoin = 'round'; h.lineCap = 'round';
      drawMultiLayerHair(h, cfg, hairSway, animTime, layer, inkLine);

      // ---- shading, clipped to the hair's own pixels ----
      h.globalCompositeOperation = 'source-atop';
      const base = cfg.hairColor || '#181524';
      const isDark = (() => { const n = parseInt(base.slice(1), 16); return (((n >> 16) & 255) + ((n >> 8) & 255) + (n & 255)) < 150; })();

      if (layer === 'BACK') {
        // back hair sits in shadow: darken overall, deepest toward the tips
        h.fillStyle = 'rgba(8, 4, 16, 0.18)';
        h.fillRect(-80, -80, 160, 200);
        const g = h.createLinearGradient(0, -4, 0, 70);
        g.addColorStop(0, 'rgba(8, 4, 16, 0)'); g.addColorStop(1, 'rgba(8, 4, 16, 0.35)');
        h.fillStyle = g; h.fillRect(-80, -4, 160, 120);
      } else {
        // back-of-head shadow side & darker tips
        let g = h.createLinearGradient(-15, 0, -3, 0);
        g.addColorStop(0, 'rgba(8, 4, 16, 0.32)'); g.addColorStop(1, 'rgba(8, 4, 16, 0)');
        h.fillStyle = g; h.fillRect(-80, -60, 77, 200);
        g = h.createLinearGradient(0, -3, 0, 40);
        g.addColorStop(0, 'rgba(8, 4, 16, 0)'); g.addColorStop(0.35, 'rgba(8, 4, 16, 0.12)'); g.addColorStop(1, 'rgba(8, 4, 16, 0.35)');
        h.fillStyle = g; h.fillRect(-80, -3, 160, 120);
        // lit rim on the front/light side
        g = h.createLinearGradient(6, 0, 13, 0);
        g.addColorStop(0, 'rgba(255, 245, 235, 0)'); g.addColorStop(1, isDark ? 'rgba(200, 190, 255, 0.22)' : 'rgba(255, 250, 240, 0.28)');
        h.fillStyle = g; h.fillRect(6, -60, 60, 140);

        h.globalAlpha = 1;
      }
      h.globalCompositeOperation = 'source-over';

      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(_hairLayer, 0, 0);
      ctx.restore();
    }

    // --------------------------------------------------------------------------
    // BODY: clothing creases & rim light on limbs (called from _limb, inside its clip)
    // --------------------------------------------------------------------------
    function drawMaleLimbDetail(ctx, len, w0, w1, wm, fill, isSkin) {
      if (!_artBodyOn()) return;
      ctx.lineCap = 'round';
      if (isSkin && _artFemaleDraw) {
        // smooth skin: no muscle line, just the rim light below
      } else if (isSkin) {
        // subtle muscle separation
        ctx.strokeStyle = 'rgba(90, 40, 30, 0.18)';
        ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(-w0 * 0.2, len * 0.3); ctx.quadraticCurveTo(w0 * 0.3, len * 0.5, w1 * 0.1, len * 0.7); ctx.stroke();
      } else {
        // fabric creases bunching near the joint at the bottom, and one at the top
        ctx.strokeStyle = shadeHexColor(fill, -0.42);
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(-w1 * 0.75, len * 0.8); ctx.quadraticCurveTo(-w1 * 0.1, len * 0.86, w1 * 0.35, len * 0.78);
        ctx.moveTo(-w1 * 0.55, len * 0.9); ctx.quadraticCurveTo(0, len * 0.95, w1 * 0.6, len * 0.88);
        ctx.moveTo(-w0 * 0.7, len * 0.2); ctx.quadraticCurveTo(-w0 * 0.2, len * 0.27, w0 * 0.2, len * 0.22);
        ctx.stroke();
        ctx.strokeStyle = shadeHexColor(fill, 0.3);
        ctx.globalAlpha = 0.35;
        ctx.beginPath();
        ctx.moveTo(-w1 * 0.55, len * 0.83); ctx.quadraticCurveTo(-w1 * 0.05, len * 0.88, w1 * 0.3, len * 0.81);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      if (_artFarLimb) return;
      // lit rim along the front edge
      ctx.strokeStyle = isSkin ? 'rgba(255, 236, 220, 0.35)' : 'rgba(255, 245, 235, 0.22)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(w0 - 0.8, 1); ctx.bezierCurveTo(wm - 0.9, len * 0.32, w1 * 1.1 - 0.6, len * 0.72, w1 - 0.6, len - 1);
      ctx.stroke();
    }

    // TORSO: rim light, collar shadow & waist occlusion (called inside the torso clip)
    function drawMaleTorsoDetail(ctx) {
      if (!_artBodyOn()) return;
      ctx.save();
      // soft shadow under the chin / collar
      const cg = ctx.createRadialGradient(0.8, -61, 1, 0.8, -61, 9);
      cg.addColorStop(0, 'rgba(10, 5, 20, 0.28)'); cg.addColorStop(1, 'rgba(10, 5, 20, 0)');
      ctx.fillStyle = cg; ctx.fillRect(-12, -70, 26, 20);
      // waist occlusion
      const wg = ctx.createLinearGradient(0, -44, 0, -35);
      wg.addColorStop(0, 'rgba(10, 5, 20, 0)'); wg.addColorStop(1, 'rgba(10, 5, 20, 0.16)');
      ctx.fillStyle = wg; ctx.fillRect(-16, -44, 32, 7.5); // stops at the waist line (-36.5): below it the torso clip widens and the band poked out at the side
      // rim light down the lit side of the chest (male only: on female outfits it lands on the fabric beside the bust)
      if (_artMaleDraw) {
        ctx.strokeStyle = 'rgba(255, 245, 235, 0.3)';
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(9.4, -60.6); ctx.quadraticCurveTo(11.5, -58.8, 11.8, -56.8);
        ctx.bezierCurveTo(11.1, -49, 9.6, -42, 8.4, -37);
        ctx.stroke();
      }
      ctx.restore();
    }

    // --------------------------------------------------------------------------
    // KATANA (redrawn): steel with hamon, ridge & groove, silk-wrapped grip, gold fittings, tassel
    // Coordinates match the original weapon frame (hand at the origin, blade along +x).
    // --------------------------------------------------------------------------
    function drawKatanaV2(ctx, trimColor, glowColor, animTime, inkLine, activeSlash) {
      ctx.save();
      ctx.translate(7, 0);
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      const t = animTime || 0;
      const gold = trimColor || '#f5c542';
      const goldDark = shadeHexColor(gold, -0.35), goldLight = shadeHexColor(gold, 0.35);

      // ---- sageo tassel swinging from the pommel ----
      const sw = Math.sin(t * 0.09) * 1.6;
      ctx.strokeStyle = shadeHexColor(gold, -0.15); ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(-11, 0.6); ctx.quadraticCurveTo(-14 + sw * 0.4, 4.5, -13.5 + sw, 8.5); ctx.stroke();
      ctx.fillStyle = gold;
      ctx.beginPath(); ctx.moveTo(-14.6 + sw, 8.2); ctx.lineTo(-12.4 + sw, 8.2); ctx.lineTo(-11.8 + sw, 12.6); ctx.lineTo(-15.2 + sw, 12.6); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = goldDark; ctx.lineWidth = 0.5;
      ctx.beginPath(); for (let x = -14.6; x <= -12.2; x += 0.8) { ctx.moveTo(x + sw, 9.2); ctx.lineTo(x + sw - 0.2, 12.4); } ctx.stroke();

      // ---- tsuka (grip): ivory rayskin under dark silk wrap ----
      ctx.fillStyle = '#ece6d6';
      ctx.beginPath(); ctx.roundRect(-10, -2.35, 15.2, 4.7, 1.3); ctx.fill();
      ctx.save();
      ctx.beginPath(); ctx.roundRect(-10, -2.35, 15.2, 4.7, 1.3); ctx.clip();
      ctx.fillStyle = '#1d1828';
      for (let x = -9.6; x < 5; x += 2.9) {
        // crossing wrap bands leave ivory diamonds between them
        ctx.beginPath(); ctx.moveTo(x, -2.6); ctx.lineTo(x + 1.6, -2.6); ctx.lineTo(x + 3.2, 2.6); ctx.lineTo(x + 1.6, 2.6); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x + 1.6, -2.6); ctx.lineTo(x + 3.2, -2.6); ctx.lineTo(x + 1.6, 2.6); ctx.lineTo(x, 2.6); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.fillRect(-10, -2.35, 15.2, 1.1);
      ctx.restore();
      ctx.strokeStyle = inkLine; ctx.lineWidth = 1.15;
      ctx.beginPath(); ctx.roundRect(-10, -2.35, 15.2, 4.7, 1.3); ctx.stroke();
      // menuki ornament
      ctx.fillStyle = gold;
      ctx.beginPath(); ctx.ellipse(-2.6, 0, 1.6, 0.9, 0, 0, Math.PI * 2); ctx.fill();
      // kashira (pommel) & fuchi (collar)
      const metal = (x, w, hgt) => {
        const g = ctx.createLinearGradient(0, -hgt, 0, hgt);
        g.addColorStop(0, goldLight); g.addColorStop(0.5, gold); g.addColorStop(1, goldDark);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.roundRect(x, -hgt, w, hgt * 2, 0.9); ctx.fill();
        ctx.strokeStyle = inkLine; ctx.lineWidth = 0.9; ctx.stroke();
      };
      metal(-11.6, 2.2, 2.7);
      metal(4.4, 1.4, 2.6);

      // ---- tsuba (guard): dark iron disc seen edge-on with a gold rim ----
      const tg = ctx.createLinearGradient(5.6, -7, 7.8, 7);
      tg.addColorStop(0, '#4a4258'); tg.addColorStop(0.5, '#2a2434'); tg.addColorStop(1, '#16121e');
      ctx.fillStyle = tg;
      ctx.beginPath(); ctx.roundRect(5.7, -7.2, 2.6, 14.4, 1.3); ctx.fill();
      ctx.strokeStyle = gold; ctx.lineWidth = 0.9; ctx.stroke();
      ctx.strokeStyle = inkLine; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.roundRect(5.3, -7.6, 3.4, 15.2, 1.6); ctx.stroke();
      ctx.fillStyle = goldLight;
      for (const y of [-5, -2.4, 2.4, 5]) { ctx.beginPath(); ctx.arc(7, y, 0.45, 0, Math.PI * 2); ctx.fill(); }

      // ---- habaki (blade collar) ----
      metal(8.3, 2.6, 2.3);

      // ---- blade ----
      const bladePath = new Path2D();
      bladePath.moveTo(10.6, -2.3);
      bladePath.quadraticCurveTo(46, -4.4, 80.5, -1.1);     // spine (mune)
      bladePath.quadraticCurveTo(83.4, -0.4, 83.6, 0.2);     // kissaki point
      bladePath.quadraticCurveTo(80.5, 2.0, 76, 2.6);        // fukura curve
      bladePath.quadraticCurveTo(44, 0.7, 10.6, 2.2);        // edge (ha)
      bladePath.closePath();
      // steel body: darker spine side, bright toward the edge
      const sg = ctx.createLinearGradient(0, -4, 0, 2.6);
      sg.addColorStop(0, '#8792a4'); sg.addColorStop(0.45, '#c9d2de'); sg.addColorStop(1, '#f1f5f9');
      ctx.fillStyle = sg;
      ctx.fill(bladePath);
      ctx.save();
      ctx.clip(bladePath);
      // hamon: bright wavy temper zone along the edge
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.beginPath();
      ctx.moveTo(10.6, 3);
      for (let x = 10.6; x <= 80; x += 1.5) {
        const u = (x - 10.6) / 70;
        const edgeY = 2.2 - 1.5 * Math.sin(u * Math.PI);
        ctx.lineTo(x, edgeY - 0.75 - (0.32 + 0.3 * Math.sin(x * 0.42) + 0.16 * Math.sin(x * 1.13 + 1.7)));
      }
      ctx.lineTo(84, 3); ctx.closePath(); ctx.fill();
      // hamon line + nioi glow in the player's glow color
      ctx.strokeStyle = glowColor; ctx.globalAlpha = 0.6; ctx.lineWidth = 0.55;
      ctx.beginPath();
      for (let x = 10.6; x <= 80; x += 1.5) {
        const u = (x - 10.6) / 70;
        const y = 2.2 - 1.5 * Math.sin(u * Math.PI) - 0.75 - (0.32 + 0.3 * Math.sin(x * 0.42) + 0.16 * Math.sin(x * 1.13 + 1.7));
        if (x === 10.6) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
      // shinogi ridge line & bo-hi groove
      ctx.strokeStyle = 'rgba(70, 80, 100, 0.55)'; ctx.lineWidth = 0.55;
      ctx.beginPath(); ctx.moveTo(11, -1.2); ctx.quadraticCurveTo(46, -2.9, 76, -0.7); ctx.stroke();
      ctx.strokeStyle = 'rgba(60, 68, 88, 0.6)'; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(12.5, -1.9); ctx.quadraticCurveTo(40, -3.5, 62, -2.6); ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)'; ctx.lineWidth = 0.4;
      ctx.beginPath(); ctx.moveTo(12.5, -1.5); ctx.quadraticCurveTo(40, -3.1, 62, -2.2); ctx.stroke();
      // yokote: line marking the tip section
      ctx.strokeStyle = 'rgba(60, 68, 88, 0.6)'; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.moveTo(76.5, -1.5); ctx.lineTo(75.8, 2.4); ctx.stroke();
      // travelling light glint
      const gx = 10 + ((t * 0.9) % 140);
      const glint = ctx.createLinearGradient(gx - 8, 0, gx + 8, 0);
      glint.addColorStop(0, 'rgba(255, 255, 255, 0)'); glint.addColorStop(0.5, 'rgba(255, 255, 255, 0.85)'); glint.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = glint;
      ctx.fillRect(gx - 8, -5, 16, 9);
      ctx.restore();
      // outline + glowing edge
      ctx.strokeStyle = inkLine; ctx.lineWidth = 1.2;
      ctx.stroke(bladePath);
      const swinging = !!activeSlash;
      ctx.save();
      ctx.shadowColor = glowColor; ctx.shadowBlur = swinging ? 8 : 4;
      ctx.strokeStyle = glowColor; ctx.lineWidth = swinging ? 1.3 : 0.9; ctx.globalAlpha = swinging ? 1 : 0.85;
      ctx.beginPath(); ctx.moveTo(11, 2.0); ctx.quadraticCurveTo(44, 0.5, 76, 2.4); ctx.quadraticCurveTo(80.5, 1.8, 83.4, 0.2); ctx.stroke();
      ctx.restore();
      ctx.restore();
    }

    // ============================================================================
    // WEAPONS (redrawn). Same grip point, length and silhouette as the originals so swings,
    // slash smears and projectiles still line up. Each has its own switch.
    // ============================================================================
    Object.assign(ART_UPGRADE, { w_zanbato: true, w_orb: true, w_hammer: true, w_staff: true, w_wand: true, w_whip: true, w_pistol: true });

    function _metalGrad(ctx, x0, y0, x1, y1, base) {
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, shadeHexColor(base, 0.45));
      g.addColorStop(0.45, base);
      g.addColorStop(1, shadeHexColor(base, -0.4));
      return g;
    }
    function _glint(ctx, t, x0, x1, yTop, h, speed = 0.9) {
      const span = (x1 - x0) * 1.8;
      const gx = x0 + ((t * speed) % span);
      const g = ctx.createLinearGradient(gx - 7, 0, gx + 7, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(gx - 7, yTop, 14, h);
    }
    function _wrapBands(ctx, x0, x1, h, col, step = 2.6) {
      ctx.fillStyle = col;
      for (let x = x0; x < x1; x += step) {
        ctx.beginPath(); ctx.moveTo(x, -h); ctx.lineTo(x + step * 0.55, -h); ctx.lineTo(x + step * 1.1, h); ctx.lineTo(x + step * 0.55, h); ctx.closePath(); ctx.fill();
      }
    }

    // ---- TITAN: Zanbato greatsword ----
    function drawZanbatoV2(ctx, trimColor, glowColor, animTime, inkLine, activeSlash) {
      const t = animTime || 0, gold = trimColor;
      ctx.save();
      ctx.translate(7, 0);
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      // leather grip with diagonal wraps
      ctx.fillStyle = '#3a2418';
      ctx.beginPath(); ctx.roundRect(-23, -2.9, 23, 5.8, 1.5); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.roundRect(-23, -2.9, 23, 5.8, 1.5); ctx.clip();
      _wrapBands(ctx, -24, 0, 3.2, '#5a3a26', 3.2);
      ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(-23, -2.9, 23, 1.4);
      ctx.restore();
      ctx.strokeStyle = inkLine; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.roundRect(-23, -2.9, 23, 5.8, 1.5); ctx.stroke();
      // pommel ring
      ctx.strokeStyle = _metalGrad(ctx, -27, -3, -22, 3, gold); ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(-24.8, 0, 2.7, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = inkLine; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.arc(-24.8, 0, 3.9, 0, Math.PI * 2); ctx.arc(-24.8, 0, 1.5, 0, Math.PI * 2); ctx.stroke();
      // faceted crossguard with a glowing gem
      ctx.fillStyle = shadeHexColor(gold, 0.3);
      ctx.beginPath(); ctx.moveTo(-0.5, -10.5); ctx.lineTo(6.2, -5.2); ctx.lineTo(2.8, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = shadeHexColor(gold, -0.35);
      ctx.beginPath(); ctx.moveTo(-0.5, 10.5); ctx.lineTo(6.2, 5.2); ctx.lineTo(2.8, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = gold;
      ctx.beginPath(); ctx.moveTo(-0.5, -10.5); ctx.lineTo(2.8, 0); ctx.lineTo(-0.5, 10.5); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(6.2, -5.2); ctx.lineTo(6.2, 5.2); ctx.lineTo(2.8, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = inkLine; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(-0.5, -10.5); ctx.lineTo(6.2, -5.2); ctx.lineTo(6.2, 5.2); ctx.lineTo(-0.5, 10.5); ctx.closePath(); ctx.stroke();
      ctx.fillStyle = glowColor;
      ctx.beginPath(); ctx.moveTo(2.6, -2.6); ctx.lineTo(4.4, 0); ctx.lineTo(2.6, 2.6); ctx.lineTo(0.8, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(2.2, -0.9, 0.6, 0, Math.PI * 2); ctx.fill();
      // blade
      const blade = new Path2D();
      blade.moveTo(5, -6.8); blade.lineTo(80, -8.8); blade.lineTo(89, 0); blade.lineTo(78, 6.8); blade.lineTo(5, 5.2); blade.closePath();
      const bg = ctx.createLinearGradient(0, -9, 0, 7);
      bg.addColorStop(0, '#a5b1c2'); bg.addColorStop(0.35, '#5b6779'); bg.addColorStop(0.7, '#2f3846'); bg.addColorStop(1, '#1d2430');
      ctx.fillStyle = bg; ctx.fill(blade);
      ctx.save(); ctx.clip(blade);
      // bevelled cutting edge
      ctx.fillStyle = '#c9d3df';
      ctx.beginPath(); ctx.moveTo(5, 2.4); ctx.lineTo(78, 3.6); ctx.lineTo(89, 0); ctx.lineTo(78, 6.8); ctx.lineTo(5, 5.2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.moveTo(5, 4.4); ctx.lineTo(78, 5.9); ctx.lineTo(86, 1.6); ctx.lineTo(78, 6.8); ctx.lineTo(5, 5.2); ctx.closePath(); ctx.fill();
      // fuller channel with glowing runes
      ctx.fillStyle = '#141a24';
      ctx.beginPath(); ctx.moveTo(11, -3.8); ctx.lineTo(70, -5.0); ctx.lineTo(70, -1.8); ctx.lineTo(11, -1.0); ctx.closePath(); ctx.fill();
      const pulse = 0.55 + 0.45 * Math.sin(t * 0.1);
      ctx.strokeStyle = glowColor; ctx.globalAlpha = pulse; ctx.lineWidth = 0.75;
      ctx.beginPath();
      for (let x = 15; x < 68; x += 8) {
        const y = -2.6 - (x - 11) * 0.02;
        ctx.moveTo(x, y - 0.9); ctx.lineTo(x + 2, y + 0.6); ctx.moveTo(x + 2, y - 0.9); ctx.lineTo(x + 4, y + 0.6);
        ctx.moveTo(x + 5, y - 0.9); ctx.lineTo(x + 5, y + 0.7);
      }
      ctx.stroke(); ctx.globalAlpha = 1;
      // battle notches on the spine & rivets near the guard
      ctx.fillStyle = '#2a2234';
      for (const x of [34, 52, 61]) { ctx.beginPath(); ctx.moveTo(x - 1.4, -9); ctx.lineTo(x, -6.4 - (x - 5) * 0.026); ctx.lineTo(x + 1.4, -9); ctx.closePath(); ctx.fill(); }
      ctx.fillStyle = shadeHexColor(gold, 0.2);
      for (const [x, y] of [[9, -4.6], [9, 3.2]]) { ctx.beginPath(); ctx.arc(x, y, 0.9, 0, Math.PI * 2); ctx.fill(); }
      _glint(ctx, t, 5, 89, -10, 18);
      ctx.restore();
      ctx.strokeStyle = inkLine; ctx.lineWidth = 1.4; ctx.stroke(blade);
      ctx.save();
      ctx.shadowColor = glowColor; ctx.shadowBlur = activeSlash ? 8 : 3;
      ctx.strokeStyle = glowColor; ctx.lineWidth = activeSlash ? 1.5 : 1.0;
      ctx.beginPath(); ctx.moveTo(6, 5.1); ctx.lineTo(78, 6.7); ctx.lineTo(88.5, 0.2); ctx.stroke();
      ctx.restore();
      ctx.restore();
    }

    // ---- ONMYO: floating spirit orb ----
    function drawSpiritOrbV2(ctx, trimColor, glowColor, animTime, inkLine, activeSlash) {
      const t = animTime || 0;
      const hoverX = 14 + Math.cos(t * 0.12) * 2.5;
      const hoverY = 2 + Math.sin(t * 0.15) * 3.0;
      const s = activeSlash ? 0.55 : 1.0;
      ctx.save();
      ctx.translate(hoverX, hoverY);
      ctx.scale(s, s);
      // back halves of the gyro rings
      const ring = (rx, ry, rot, col, w, front) => {
        ctx.save(); ctx.rotate(rot);
        ctx.strokeStyle = col; ctx.lineWidth = w;
        ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2); ctx.stroke();
        // rune ticks
        ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 0.6;
        ctx.beginPath();
        for (let a = front ? 0.3 : Math.PI + 0.3; a < (front ? Math.PI : Math.PI * 2); a += 0.55) {
          const x = Math.cos(a) * rx, y = Math.sin(a) * ry;
          ctx.moveTo(x * 0.96, y * 0.96); ctx.lineTo(x * 1.04, y * 1.04);
        }
        ctx.stroke();
        ctx.restore();
      };
      const r1 = 0.35 + t * 0.08, r2 = -0.45 - t * 0.08;
      ring(12.8, 5.2, r1, trimColor, 2.0, false);
      ring(11.2, 4.4, r2, glowColor, 1.3, false);
      // aura
      const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, 15);
      aura.addColorStop(0, 'rgba(255,255,255,0.9)'); aura.addColorStop(0.45, glowColor); aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura; ctx.globalAlpha = 0.8;
      ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
      // glass sphere with a swirling tomoe core
      const R = 7.4 + Math.sin(t * 0.18) * 0.6;
      const sg = ctx.createRadialGradient(-2.5, -2.8, 0.5, 0, 0, R);
      sg.addColorStop(0, '#ffffff'); sg.addColorStop(0.35, shadeHexColor(glowColor, 0.3)); sg.addColorStop(1, shadeHexColor(glowColor, -0.45));
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.clip();
      ctx.rotate(t * 0.06);
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      for (let k = 0; k < 3; k++) {
        ctx.save(); ctx.rotate(k * Math.PI * 2 / 3);
        ctx.beginPath(); ctx.arc(0, -2.6, 1.6, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.moveTo(1.6, -2.6); ctx.quadraticCurveTo(2.6, 0.6, -0.6, 2.2); ctx.quadraticCurveTo(1.0, -0.4, -1.6, -2.6); ctx.fill();
        ctx.restore();
      }
      ctx.restore();
      ctx.strokeStyle = inkLine; ctx.lineWidth = 1.35;
      ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath(); ctx.ellipse(-2.6, -3.0, 2.2, 1.2, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(2.8, 3.0, 0.7, 0, Math.PI * 2); ctx.fill();
      // front halves of the rings
      ring(12.8, 5.2, r1, trimColor, 2.0, true);
      ring(11.2, 4.4, r2, glowColor, 1.3, true);
      // two ofuda talisman slips orbiting the orb: bigger, glowing, on a wider orbit so they read as paper charms
      // (not a stray rectangle by the hand), with a faint spirit trail behind each
      for (let k = 0; k < 2; k++) {
        const a = t * 0.05 + k * Math.PI;
        const x = Math.cos(a) * 21, y = Math.sin(a) * 8 - 3;
        for (let q = 1; q <= 3; q++) {   // trail
          const aq = a - q * 0.16;
          ctx.globalAlpha = 0.18 - q * 0.04; ctx.fillStyle = glowColor;
          ctx.beginPath(); ctx.arc(Math.cos(aq) * 21, Math.sin(aq) * 8 - 3, 2.2 - q * 0.4, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 0.1 + k) * 0.25);
        ctx.shadowColor = glowColor; ctx.shadowBlur = 4;
        ctx.fillStyle = '#fdf6e3';
        ctx.beginPath(); ctx.moveTo(-2.4, -5.2); ctx.lineTo(0, -6.6); ctx.lineTo(2.4, -5.2); ctx.lineTo(2.4, 5.6); ctx.lineTo(-2.4, 5.6); ctx.closePath(); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = inkLine; ctx.lineWidth = 0.55; ctx.stroke();
        ctx.fillStyle = '#b91c1c'; ctx.beginPath(); ctx.arc(0, -3.4, 1.0, 0, Math.PI * 2); ctx.fill();   // red seal
        ctx.strokeStyle = '#1f2937'; ctx.lineWidth = 0.5;                                               // ink script
        ctx.beginPath(); ctx.moveTo(0, -1.6); ctx.lineTo(0, 4.4); ctx.moveTo(-1.3, 0); ctx.lineTo(1.3, 0); ctx.moveTo(-1.1, 2.2); ctx.lineTo(1.1, 2.0); ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    // ---- MIKO: shrine war-hammer ----
    function drawWarHammerV2(ctx, trimColor, glowColor, animTime, inkLine) {
      const t = animTime || 0, gold = trimColor;
      ctx.save();
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      // lacquered wooden haft with grain, leather-wrapped grip
      const hg = ctx.createLinearGradient(0, -2.4, 0, 2.4);
      hg.addColorStop(0, '#6b3a2e'); hg.addColorStop(0.5, '#4a2420'); hg.addColorStop(1, '#2a1214');
      ctx.fillStyle = hg;
      ctx.beginPath(); ctx.roundRect(-24, -2.4, 78, 4.8, 1.2); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.roundRect(-24, -2.4, 78, 4.8, 1.2); ctx.clip();
      ctx.strokeStyle = 'rgba(20, 6, 8, 0.45)'; ctx.lineWidth = 0.5;
      ctx.beginPath(); for (const y of [-1.2, 0.4, 1.5]) { ctx.moveTo(-8, y); ctx.bezierCurveTo(10, y - 0.6, 24, y + 0.6, 40, y); } ctx.stroke();
      ctx.fillStyle = '#20141a'; ctx.fillRect(-21, -2.4, 14, 4.8);
      _wrapBands(ctx, -21, -7, 2.6, '#3d2a2e', 2.4);
      ctx.restore();
      ctx.strokeStyle = inkLine; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.roundRect(-24, -2.4, 78, 4.8, 1.2); ctx.stroke();
      // gold fittings
      const band = (x, w, h) => { ctx.fillStyle = _metalGrad(ctx, 0, -h, 0, h, gold); ctx.beginPath(); ctx.roundRect(x, -h, w, h * 2, 0.8); ctx.fill(); ctx.strokeStyle = inkLine; ctx.lineWidth = 1; ctx.stroke(); };
      band(-26, 4.5, 3.6); band(36, 5, 3.4);
      // shimenawa rope & shide paper below the head
      ctx.strokeStyle = '#e8d6a0'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(28.5, -3.2); ctx.lineTo(31.5, 3.2); ctx.moveTo(31.5, -3.2); ctx.lineTo(34.5, 3.2); ctx.stroke();
      ctx.strokeStyle = '#9b7b3c'; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.moveTo(28.5, -3.2); ctx.lineTo(31.5, 3.2); ctx.moveTo(31.5, -3.2); ctx.lineTo(34.5, 3.2); ctx.stroke();
      const sw = Math.sin(t * 0.1) * 1.2;
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = inkLine; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.moveTo(30.5, 3); ctx.lineTo(33, 3); ctx.lineTo(33.6 + sw, 7); ctx.lineTo(31.8 + sw, 7); ctx.lineTo(32.6 + sw, 11); ctx.lineTo(30.2 + sw, 11); ctx.lineTo(30.8 + sw * 0.6, 7); ctx.lineTo(29.6 + sw * 0.6, 7); ctx.closePath(); ctx.fill(); ctx.stroke();
      // hammer head
      ctx.translate(48, 0);
      const head = new Path2D();
      head.moveTo(-11, -24); head.lineTo(11, -24); head.lineTo(14.5, -18); head.lineTo(14.5, 18); head.lineTo(11, 24); head.lineTo(-11, 24); head.lineTo(-14.5, 18); head.lineTo(-14.5, -18); head.closePath();
      const mg = ctx.createLinearGradient(-14.5, 0, 14.5, 0);
      mg.addColorStop(0, '#1b2230'); mg.addColorStop(0.3, '#3b4658'); mg.addColorStop(0.75, '#5d6a7e'); mg.addColorStop(1, '#2a3240');
      ctx.fillStyle = mg; ctx.fill(head);
      ctx.save(); ctx.clip(head);
      // top/bottom bevel facets
      ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(-15, -24, 30, 5);
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(-15, 19, 30, 5);
      // riveted iron plate
      ctx.fillStyle = '#2b3442';
      ctx.beginPath(); ctx.roundRect(-9.5, -18.5, 19, 37, 1.5); ctx.fill();
      ctx.strokeStyle = gold; ctx.lineWidth = 1.1; ctx.stroke();
      ctx.fillStyle = shadeHexColor(gold, 0.25);
      for (const [x, y] of [[-7.2, -16.2], [7.2, -16.2], [-7.2, 16.2], [7.2, 16.2], [-7.2, 0], [7.2, 0]]) { ctx.beginPath(); ctx.arc(x, y, 0.95, 0, Math.PI * 2); ctx.fill(); }
      // scuffs
      ctx.strokeStyle = 'rgba(200, 210, 225, 0.35)'; ctx.lineWidth = 0.5;
      ctx.beginPath(); ctx.moveTo(10, -12); ctx.lineTo(13, -9); ctx.moveTo(-12, 8); ctx.lineTo(-10.5, 11.5); ctx.stroke();
      _glint(ctx, t, -15, 15, -24, 48, 0.4);
      ctx.restore();
      ctx.strokeStyle = inkLine; ctx.lineWidth = 1.4; ctx.stroke(head);
      // ribbed gold impact plates
      for (const y of [-26.5, 22.3]) {
        ctx.fillStyle = _metalGrad(ctx, 0, y, 0, y + 4.2, gold);
        ctx.beginPath(); ctx.roundRect(-10.5, y, 21, 4.2, 0.8); ctx.fill();
        ctx.strokeStyle = inkLine; ctx.lineWidth = 1; ctx.stroke();
        ctx.strokeStyle = shadeHexColor(gold, -0.4); ctx.lineWidth = 0.5;
        ctx.beginPath(); for (let x = -8; x <= 8; x += 2.7) { ctx.moveTo(x, y + 0.8); ctx.lineTo(x, y + 3.4); } ctx.stroke();
      }
      // glowing tomoe seal (three swirling commas)
      const pulse = 0.75 + 0.25 * Math.sin(t * 0.12);
      ctx.save();
      ctx.shadowColor = glowColor; ctx.shadowBlur = 6;
      ctx.fillStyle = glowColor; ctx.globalAlpha = pulse;
      ctx.beginPath(); ctx.arc(0, 0, 5.8, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#ffffff';
      ctx.save(); ctx.rotate(t * 0.02);
      for (let k = 0; k < 3; k++) {
        ctx.save(); ctx.rotate(k * Math.PI * 2 / 3);
        ctx.beginPath(); ctx.arc(0, -2.3, 1.3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.moveTo(1.3, -2.3); ctx.quadraticCurveTo(2.2, 0.4, -0.4, 1.8); ctx.quadraticCurveTo(0.9, -0.3, -1.3, -2.3); ctx.fill();
        ctx.restore();
      }
      ctx.restore();
      ctx.strokeStyle = inkLine; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, 5.8, 0, Math.PI * 2); ctx.stroke();
      // spike crown
      ctx.fillStyle = _metalGrad(ctx, 14.5, -4.8, 14.5, 4.8, gold);
      ctx.beginPath(); ctx.moveTo(14.5, -4.8); ctx.lineTo(23.5, 0); ctx.lineTo(14.5, 4.8); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = inkLine; ctx.lineWidth = 1.25; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.moveTo(15.5, -3.4); ctx.lineTo(22, -0.4); ctx.stroke();
      ctx.restore();
    }

    // ---- MAGE: astral staff ----
    function drawAstralStaffV2(ctx, trimColor, glowColor, animTime, inkLine) {
      const t = animTime || 0, gold = trimColor;
      ctx.save();
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      // dark wood shaft with a spiral gold inlay
      const sg = ctx.createLinearGradient(0, -2.1, 0, 2.1);
      sg.addColorStop(0, '#4a3a5e'); sg.addColorStop(0.5, '#2a1f3a'); sg.addColorStop(1, '#150f20');
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.roundRect(-26, -2.1, 82, 4.2, 1.2); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.roundRect(-26, -2.1, 82, 4.2, 1.2); ctx.clip();
      ctx.strokeStyle = shadeHexColor(gold, -0.2); ctx.lineWidth = 0.45; ctx.globalAlpha = 0.55;
      ctx.beginPath(); for (let x = -2; x < 14; x += 4.2) { ctx.moveTo(x, 2.2); ctx.quadraticCurveTo(x + 1.6, 0, x + 3.2, -2.2); } for (let x = 21; x < 46; x += 4.2) { ctx.moveTo(x, 2.2); ctx.quadraticCurveTo(x + 1.6, 0, x + 3.2, -2.2); } ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(-26, -2.1, 82, 1.1);
      ctx.restore();
      ctx.strokeStyle = inkLine; ctx.lineWidth = 1.25;
      ctx.beginPath(); ctx.roundRect(-26, -2.1, 82, 4.2, 1.2); ctx.stroke();
      // engraved gold bands
      for (const [x, w, h] of [[-28, 4.5, 3.2], [16, 3.8, 2.8], [48, 5.2, 3.4]]) {
        ctx.fillStyle = _metalGrad(ctx, 0, -h, 0, h, gold);
        ctx.beginPath(); ctx.roundRect(x, -h, w, h * 2, 0.8); ctx.fill();
        ctx.strokeStyle = inkLine; ctx.lineWidth = 0.9; ctx.stroke();
        ctx.strokeStyle = shadeHexColor(gold, -0.45); ctx.lineWidth = 0.4;
        ctx.beginPath(); ctx.moveTo(x + w / 2, -h + 0.6); ctx.lineTo(x + w / 2, h - 0.6); ctx.stroke();
      }
      // crescent finial
      ctx.translate(62, 0);
      const cres = new Path2D();
      cres.arc(0, 0, 12.8, -Math.PI * 0.78, Math.PI * 0.78, false);
      cres.arc(3.5, 0, 9.2, Math.PI * 0.68, -Math.PI * 0.68, true);
      cres.closePath();
      ctx.fillStyle = _metalGrad(ctx, -12, -12, 8, 12, gold);
      ctx.fill(cres);
      ctx.save(); ctx.clip(cres);
      ctx.strokeStyle = shadeHexColor(gold, -0.4); ctx.lineWidth = 0.5;
      ctx.beginPath(); ctx.arc(0.6, 0, 11.2, -Math.PI * 0.74, Math.PI * 0.74); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      for (let a = -2.0; a <= 2.0; a += 0.8) { ctx.beginPath(); ctx.arc(Math.cos(a) * 11.1, Math.sin(a) * 11.1, 0.55, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
      ctx.strokeStyle = inkLine; ctx.lineWidth = 1.3; ctx.stroke(cres);
      // glow + orbiting ring & star motes
      const pulse = Math.sin(t * 0.14) * 1.2;
      const gg = ctx.createRadialGradient(2, 0, 1, 2, 0, 13 + pulse);
      gg.addColorStop(0, '#ffffff'); gg.addColorStop(0.5, glowColor); gg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(2, 0, 13 + pulse, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = gold; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.ellipse(2, 0, 9.5, 4.2, t * 0.08, 0, Math.PI * 2); ctx.stroke();
      for (let k = 0; k < 3; k++) {
        const a = t * 0.07 + k * 2.1;
        const x = 2 + Math.cos(a) * 9.5, y = Math.sin(a) * 4.2;
        ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.1);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); for (let p = 0; p < 8; p++) { const r = p % 2 ? 0.5 : 1.5; const aa = p * Math.PI / 4; if (p === 0) ctx.moveTo(Math.cos(aa) * r, Math.sin(aa) * r); else ctx.lineTo(Math.cos(aa) * r, Math.sin(aa) * r); } ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      // faceted mana crystal
      ctx.save(); ctx.translate(2, Math.sin(t * 0.09) * 0.6);
      const facets = [
        [[6.8, 0], [0, -4.8], [0.4, 0], shadeHexColor(glowColor, 0.45)],
        [[0, -4.8], [-5.6, 0], [0.4, 0], shadeHexColor(glowColor, 0.15)],
        [[-5.6, 0], [0, 4.8], [0.4, 0], shadeHexColor(glowColor, -0.35)],
        [[0, 4.8], [6.8, 0], [0.4, 0], shadeHexColor(glowColor, -0.1)]
      ];
      for (const [a, b, c, col] of facets) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineTo(...c); ctx.closePath(); ctx.fill(); }
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.0;
      ctx.beginPath(); ctx.moveTo(6.8, 0); ctx.lineTo(0, -4.8); ctx.lineTo(-5.6, 0); ctx.lineTo(0, 4.8); ctx.closePath(); ctx.stroke();
      ctx.restore();
      ctx.restore();
    }

    // ---- CLERIC: winged sacred wand ----
    function drawSacredWandV2(ctx, trimColor, glowColor, animTime, inkLine) {
      const t = animTime || 0, gold = trimColor;
      ctx.save();
      ctx.translate(-2, 0);
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      // ivory shaft with gold filigree spiral
      const ig = ctx.createLinearGradient(0, -2, 0, 2);
      ig.addColorStop(0, '#ffffff'); ig.addColorStop(0.55, '#ece6d6'); ig.addColorStop(1, '#c9bfa8');
      ctx.fillStyle = ig;
      ctx.beginPath(); ctx.roundRect(-6, -2.0, 40, 4.0, 1.5); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.roundRect(-6, -2.0, 40, 4.0, 1.5); ctx.clip();
      ctx.strokeStyle = gold; ctx.lineWidth = 0.55;
      ctx.beginPath(); for (let x = 14; x < 24; x += 3) { ctx.moveTo(x, 2.1); ctx.quadraticCurveTo(x + 1, 0, x + 2, -2.1); } ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = inkLine; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.roundRect(-6, -2.0, 40, 4.0, 1.5); ctx.stroke();
      for (const [x, w, h] of [[-8, 3.5, 3.0], [10, 3.5, 2.6], [24, 4.0, 3.2]]) {
        ctx.fillStyle = _metalGrad(ctx, 0, -h, 0, h, gold);
        ctx.beginPath(); ctx.roundRect(x, -h, w, h * 2, 0.8); ctx.fill();
        ctx.strokeStyle = inkLine; ctx.lineWidth = 0.9; ctx.stroke();
      }
      // finial
      ctx.translate(34, 0);
      // layered feathered wings
      [-1, 1].forEach(side => {
        for (let f = 0; f < 3; f++) {
          const sc = 1 - f * 0.22;
          ctx.fillStyle = f === 0 ? '#ffffff' : (f === 1 ? '#f1f5f9' : '#e2e8f0');
          ctx.beginPath();
          ctx.moveTo(0, side * 2);
          ctx.quadraticCurveTo(4 * sc, side * 13 * sc, (-4 - f * 1.2) * sc, side * 16 * sc);
          ctx.quadraticCurveTo(-6 * sc, side * 9 * sc, -2, side * 2);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = inkLine; ctx.lineWidth = f === 0 ? 1.2 : 0.7; ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.8)'; ctx.lineWidth = 0.5;
        ctx.beginPath();
        for (let k = 0; k < 4; k++) { const y = side * (5 + k * 2.6); ctx.moveTo(-1.5 - k * 0.6, y); ctx.lineTo(1 - k * 0.2, y + side * 1.6); }
        ctx.stroke();
      });
      // halo ring with sparkles
      ctx.strokeStyle = _metalGrad(ctx, 2, -8.5, 2, 8.5, gold); ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(2, 0, 8.5, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.arc(2, 0, 8.5, -2.4, -1.2); ctx.stroke();
      const pulse = Math.sin(t * 0.15) * 1.1;
      const wg = ctx.createRadialGradient(2, 0, 1, 2, 0, 11 + pulse);
      wg.addColorStop(0, '#ffffff'); wg.addColorStop(0.55, glowColor); wg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = wg; ctx.beginPath(); ctx.arc(2, 0, 11 + pulse, 0, Math.PI * 2); ctx.fill();
      for (let k = 0; k < 4; k++) {
        const a = t * 0.05 + k * Math.PI / 2;
        const tw = 0.6 + 0.4 * Math.sin(t * 0.2 + k * 1.7);
        ctx.fillStyle = `rgba(255,255,255,${tw})`;
        ctx.beginPath(); ctx.arc(2 + Math.cos(a) * 8.5, Math.sin(a) * 8.5, 0.9, 0, Math.PI * 2); ctx.fill();
      }
      // faceted heart gem
      const facets = [
        [[7.5, 0], [2, -4.5], [2.4, 0], shadeHexColor(glowColor, 0.45)],
        [[2, -4.5], [-3.5, 0], [2.4, 0], shadeHexColor(glowColor, 0.1)],
        [[-3.5, 0], [2, 4.5], [2.4, 0], shadeHexColor(glowColor, -0.35)],
        [[2, 4.5], [7.5, 0], [2.4, 0], shadeHexColor(glowColor, -0.1)]
      ];
      for (const [a, b, c, col] of facets) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineTo(...c); ctx.closePath(); ctx.fill(); }
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.0;
      ctx.beginPath(); ctx.moveTo(7.5, 0); ctx.lineTo(2, -4.5); ctx.lineTo(-3.5, 0); ctx.lineTo(2, 4.5); ctx.closePath(); ctx.stroke();
      ctx.restore();
    }

    // ---- WHIPPER: braided thorn whip (handle + cord rendering; the motion curve comes from the original code) ----
    function drawWhipV2(ctx, trimColor, glowColor, inkLine, activeSlash, cp1x, cp1y, cp2x, cp2y, tipX, tipY, segCount, showCrackTip, animTime) {
      const gold = trimColor, t = animTime || 0;
      const P = (u) => { const iu = 1 - u; return [iu * iu * iu * 5.5 + 3 * iu * iu * u * cp1x + 3 * iu * u * u * cp2x + u * u * u * tipX, 3 * iu * iu * u * cp1y + 3 * iu * u * u * cp2y + u * u * u * tipY]; };
      const D = (u) => { const iu = 1 - u; return [3 * iu * iu * (cp1x - 5.5) + 6 * iu * u * (cp2x - cp1x) + 3 * u * u * (tipX - cp2x), 3 * iu * iu * cp1y + 6 * iu * u * (cp2y - cp1y) + 3 * u * u * (tipY - cp2y)]; };
      ctx.save();
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      // handle: leather wrap with a serpent-head guard
      ctx.fillStyle = '#2a1a22';
      ctx.beginPath(); ctx.roundRect(-14, -2.6, 18, 5.2, 1.6); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.roundRect(-14, -2.6, 18, 5.2, 1.6); ctx.clip();
      _wrapBands(ctx, -14, 4, 2.8, '#4a2e3a', 2.4);
      ctx.restore();
      ctx.strokeStyle = inkLine; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.roundRect(-14, -2.6, 18, 5.2, 1.6); ctx.stroke();
      ctx.fillStyle = _metalGrad(ctx, -17, -3, -12, 3, gold);
      ctx.beginPath(); ctx.arc(-14.5, 0, 3.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // serpent head guard (jaw open toward the cord)
      ctx.fillStyle = _metalGrad(ctx, 2, -5, 2, 5, gold);
      ctx.beginPath(); ctx.moveTo(1.6, -4.6); ctx.quadraticCurveTo(5.6, -5, 7.4, -1.4); ctx.lineTo(5.2, 0); ctx.lineTo(7.4, 1.4); ctx.quadraticCurveTo(5.6, 5, 1.6, 4.6); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = inkLine; ctx.lineWidth = 0.9; ctx.stroke();
      ctx.fillStyle = glowColor; ctx.beginPath(); ctx.arc(4.2, -2.4, 0.7, 0, Math.PI * 2); ctx.fill();
      // braided cord: dark core + alternating light braid ticks along the curve
      ctx.strokeStyle = inkLine; ctx.lineWidth = activeSlash ? 4.6 : 3.8;
      ctx.beginPath(); ctx.moveTo(5.5, 0); ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, tipX, tipY); ctx.stroke();
      ctx.strokeStyle = '#4a2e3a'; ctx.lineWidth = activeSlash ? 2.8 : 2.2; ctx.stroke();
      ctx.strokeStyle = glowColor; ctx.lineWidth = 0.8; ctx.globalAlpha = 0.85; ctx.stroke(); ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(255, 220, 230, 0.55)'; ctx.lineWidth = 0.7;
      ctx.beginPath();
      for (let u = 0.04; u < 0.97; u += 0.035) {
        const [x, y] = P(u); const [dx, dy] = D(u); const L = Math.hypot(dx, dy) || 1;
        const nx = -dy / L, ny = dx / L, tx = dx / L, ty = dy / L;
        const w = (activeSlash ? 1.6 : 1.3) * (1 - u * 0.4);
        ctx.moveTo(x - nx * w - tx * 0.6, y - ny * w - ty * 0.6); ctx.lineTo(x + nx * w + tx * 0.6, y + ny * w + ty * 0.6);
      }
      ctx.stroke();
      // thorn barbs pointing back toward the handle
      for (let s = 1; s <= segCount; s++) {
        const u = s / (segCount + 1);
        const [x, y] = P(u); const [dx, dy] = D(u); const L = Math.hypot(dx, dy) || 1;
        const tx = dx / L, ty = dy / L, nx = -ty, ny = tx;
        const sz = (activeSlash ? 2.8 : 2.3) * (1 - u * 0.35);
        for (const side of [-1, 1]) {
          ctx.fillStyle = _metalGrad(ctx, x, y - sz, x, y + sz, gold);
          ctx.beginPath();
          ctx.moveTo(x + tx * sz * 0.6, y + ty * sz * 0.6);
          ctx.lineTo(x - tx * sz * 1.2 + nx * side * sz * 1.4, y - ty * sz * 1.2 + ny * side * sz * 1.4);
          ctx.lineTo(x - tx * sz * 0.4, y - ty * sz * 0.4);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = inkLine; ctx.lineWidth = 0.6; ctx.stroke();
        }
      }
      // stinger tip
      const tipAng = Math.atan2(tipY - cp2y, tipX - cp2x);
      ctx.save();
      ctx.translate(tipX, tipY); ctx.rotate(tipAng);
      const sg = ctx.createLinearGradient(-2, 0, 9, 0);
      sg.addColorStop(0, shadeHexColor(glowColor, -0.3)); sg.addColorStop(0.6, glowColor); sg.addColorStop(1, '#ffffff');
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.moveTo(9.5, 0); ctx.lineTo(-2.2, -5); ctx.lineTo(1.2, 0); ctx.lineTo(-2.2, 5); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = inkLine; ctx.lineWidth = 1.1; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 0.5;
      ctx.beginPath(); ctx.moveTo(1.6, -0.6); ctx.lineTo(8, -0.2); ctx.stroke();
      if (showCrackTip) {
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(4, 0, 7.5, 0, Math.PI * 2);
        ctx.moveTo(12, 0); ctx.lineTo(18, 0);
        ctx.moveTo(4, -8); ctx.lineTo(4, -13);
        ctx.moveTo(4, 8); ctx.lineTo(4, 13);
        ctx.stroke();
      }
      ctx.restore();
      ctx.restore();
    }

    // ---- GUNNER: light polish layered over the Rune Pistol ----
    function drawPistolPolish(ctx, trimColor, glowColor, inkLine) {
      if (!ART_UPGRADE.w_pistol) return;
      ctx.save();
      // metallic sheen along the top of the slide
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.beginPath(); ctx.roundRect(-5.8, -9.0, 26.4, 1.2, 0.6); ctx.fill();
      // engraved rune line on the frame
      ctx.strokeStyle = shadeHexColor(trimColor, -0.3); ctx.lineWidth = 0.35; ctx.globalAlpha = 0.55;
      ctx.beginPath();
      for (let x = 0; x < 12; x += 3.4) { ctx.moveTo(x, -3.6); ctx.lineTo(x + 1.2, -2.6); ctx.lineTo(x + 2.4, -3.6); }
      ctx.stroke();
      ctx.globalAlpha = 1;
      // screws on the slide and grip
      ctx.fillStyle = '#9aa3b2';
      for (const [x, y] of [[-2.4, -6.6], [17.2, -6.6], [-2.2, 4.8]]) {
        ctx.beginPath(); ctx.arc(x, y, 0.6, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#2a2434'; ctx.lineWidth = 0.3; ctx.beginPath(); ctx.moveTo(x - 0.4, y); ctx.lineTo(x + 0.4, y); ctx.stroke();
      }
      // glow seam under the core window
      ctx.strokeStyle = glowColor; ctx.globalAlpha = 0.5; ctx.lineWidth = 0.4;
      ctx.beginPath(); ctx.moveTo(3, -5.6); ctx.lineTo(14, -5.6); ctx.stroke();
      ctx.restore();
    }
