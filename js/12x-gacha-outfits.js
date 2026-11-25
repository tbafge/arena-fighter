    // ============================================================================
    // 12X. GACHA OUTFITS (won from the Gacha Wheel; never sold in the Shop, never worn by bots)
    //   FEMALE 12: SERAPH'S GRACE - floating gold halo, layered feathered wings, high-neck halter bodice with
    //   gold filigree and a heart gem, bare arms with gold armlets + sheer feather-trimmed cuffs, split chiffon
    //   skirt with a feather hem, garter stockings and white boots with little ankle wings.
    //   Uses the extraOutfit() hooks (torso / arm / upper / fore / legs / thigh / calf / shoe) plus the new
    //   back (wings) and headBack / headFront (halo) layers added in 12-rig-kinematics.
    // ============================================================================
    OUTFITS.FEMALE.push({ id: 12, name: "Seraph's Grace", desc: 'Halo, Feathered Wings, Gold Filigree Halter & Chiffon Skirt', gacha: true });
    // Colours applied when the outfit is put on (all still editable)
    const GACHA_OUTFIT_PRESETS = {
      F12: { outfitColor: '#f8fafc', secondaryColor: '#e2e8f0', underShirtColor: '#fef3c7', legwearColor: '#ffffff', footwearColor: '#f8fafc', trimColor: '#f5c542', glowColor: '#fde68a' }
    };

    // One soft feather: quill from (0,0) along +y, length L, half-width w, slight curve c
    function _sfFeather(ctx, L, w, c, fill, ink, tip) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(w * 1.1, L * 0.25, w + c, L * 0.7, c * 1.4, L);
      ctx.bezierCurveTo(-w * 0.7 + c, L * 0.72, -w * 1.05, L * 0.3, 0, 0);
      ctx.closePath();
      const fg = ctx.createLinearGradient(0, 0, 0, L);
      fg.addColorStop(0, shadeHexColor(fill, -0.1)); fg.addColorStop(0.35, fill); fg.addColorStop(1, fill);
      ctx.fillStyle = fg; ctx.fill();
      if (tip) { // thin gold-dipped tip
        ctx.save(); ctx.clip();
        ctx.fillStyle = tip; ctx.globalAlpha = 0.9;
        ctx.fillRect(-w * 2, L * 0.9, w * 4 + Math.abs(c) * 2, L * 0.2);
        ctx.restore();
      }
      ctx.strokeStyle = ink; ctx.lineWidth = 0.55; ctx.stroke();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)'; ctx.lineWidth = 0.35; // quill
      ctx.beginPath(); ctx.moveTo(0, 0.4); ctx.quadraticCurveTo(c * 0.6 + w * 0.15, L * 0.55, c * 1.3, L * 0.92); ctx.stroke();
    }

    // A whole wing in its own frame: root at (0,0), the arm sweeps up and back (-x), feathers hang below it
    function _sfWing(ctx, C, ink, s, flap, dark) {
      const white = dark ? '#e3e7f0' : '#ffffff', shade = dark ? '#cfd5e2' : '#f1f4f9';
      ctx.save();
      ctx.scale(s, s);
      ctx.rotate(-flap);
      // primaries (longest, at the wing tip) -> secondaries -> coverts, back to front
      const arm = [[0, 0], [-7, -9], [-15, -17], [-23, -22], [-30, -24]];
      const P = t => { // point along the wing arm
        const i = Math.min(arm.length - 2, Math.floor(t * (arm.length - 1))), u = t * (arm.length - 1) - i;
        return [arm[i][0] + (arm[i + 1][0] - arm[i][0]) * u, arm[i][1] + (arm[i + 1][1] - arm[i][1]) * u];
      };
      const row = (n, t0, t1, L0, L1, w, ang0, ang1, fill, tip) => {
        for (let k = n - 1; k >= 0; k--) {
          const t = t0 + (t1 - t0) * (k / (n - 1)), [x, y] = P(t);
          ctx.save(); ctx.translate(x, y); ctx.rotate(ang0 + (ang1 - ang0) * (k / (n - 1)) + flap * 0.4 * t);
          _sfFeather(ctx, L0 + (L1 - L0) * (k / (n - 1)), w, -1.2, fill, ink, tip);
          ctx.restore();
        }
      };
      row(6, 0.62, 1.0, 22, 30, 2.5, 0.55, 0.95, white, C.trim);     // primaries
      row(6, 0.18, 0.66, 15, 20, 2.6, 0.12, 0.45, shade, null);       // secondaries
      row(6, 0.05, 0.88, 7, 9, 2.4, 0.05, 0.6, white, null);          // coverts
      // leading edge (the wing "arm") with a gold rim
      ctx.strokeStyle = ink; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(0, 0); arm.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.stroke();
      ctx.strokeStyle = white; ctx.lineWidth = 2.2; ctx.stroke();
      ctx.strokeStyle = C.trim; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(0, -1.2); arm.forEach(([x, y]) => ctx.lineTo(x, y - 1.2)); ctx.stroke();
      ctx.restore();
    }

    // Halo: an ellipse above the head; back half drawn before the head, front half after the hair
    function _sfHalo(ctx, C, t, half) {
      const bob = Math.sin(t * 0.05) * 1.0;
      const cx = -1.0, cy = -28.0 + bob, rx = 11.5, ry = 3.4, tilt = -0.14;
      ctx.save();
      ctx.translate(cx, cy); ctx.rotate(tilt);
      const a0 = half === 'back' ? Math.PI : 0, a1 = half === 'back' ? Math.PI * 2 : Math.PI;
      if (half === 'glow') { // soft glow (separate back layer, so it never picks up the ink outline)
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const pulse = 0.75 + 0.45 * (0.5 + 0.5 * Math.sin(t * 0.045)); // the halo glow breathes
        const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 17 + pulse * 2);
        g.addColorStop(0, 'rgba(254, 243, 199, 0)'); g.addColorStop(0.6, `rgba(253, 230, 138, ${0.2 * pulse})`); g.addColorStop(1, 'rgba(253, 230, 138, 0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 17, 7, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore(); ctx.restore();
        return;
      }
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#7c4a03'; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, a0, a1); ctx.stroke();
      ctx.strokeStyle = C.trim; ctx.lineWidth = 2.3;
      ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, a0, a1); ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 251, 235, 0.9)'; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.ellipse(0, -0.5, rx - 0.6, ry - 0.5, 0, a0 + 0.3, a1 - 0.3); ctx.stroke();
      if (half === 'front') { // little sparkle riding the ring
        const a = (t * 0.03) % (Math.PI * 2), sx = Math.cos(a) * rx, sy = Math.sin(a) * ry;
        if (Math.sin(a) > 0) {
          ctx.fillStyle = '#fffbeb';
          ctx.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 0.5 : 1.9, b = i * Math.PI / 4; ctx.lineTo(sx + Math.cos(b) * r, sy + Math.sin(b) * r); } ctx.closePath(); ctx.fill();
        }
      }
      ctx.restore();
    }

    EXTRA_OUTFITS.F12 = {
      // ---------- wings (behind everything, spine frame) ----------
      back(ctx, cfg, r, t, ink, f) {
        const C = _xoCols(cfg);
        const air = f && f.z > 4;
        const flap = Math.sin(t * (air ? 0.32 : 0.07)) * (air ? 0.28 : 0.07) + (r.coatFlare || 0) * 0.08;
        ctx.save(); ctx.translate(-1.0, -55.0); ctx.rotate(0.42); _sfWing(ctx, C, ink, 0.92, flap * 0.8, true); ctx.restore();   // far wing, raised so it peeks over
        ctx.save(); ctx.translate(-5.0, -52.0); ctx.rotate(-0.06); _sfWing(ctx, C, ink, 1.0, flap, false); ctx.restore();       // near wing
      },
      headGlow(ctx, cfg, t) { _sfHalo(ctx, _xoCols(cfg), t, 'glow'); },
      headBack(ctx, cfg, t) { _sfHalo(ctx, _xoCols(cfg), t, 'back'); },
      headFront(ctx, cfg, t) { _sfHalo(ctx, _xoCols(cfg), t, 'front'); },

      // ---------- skirt + bodice ----------
      torso(ctx, cfg, r, skin, ink) {
        const C = _xoCols(cfg);
        const sway = (r.coatFlare || 0) * 2.4;
        // split chiffon skirt: opaque panels to mid-thigh, sheer layer to the knee with a feather hem
        const panel = (pivX, ang, outerX, dOut, innerTop, innerHem, back) => _xoPanel(ctx, pivX, ang, () => {
          // sheer long layer
          ctx.fillStyle = '#f8fafc'; ctx.globalAlpha = 0.7;
          _xoPanelPath(ctx, -37, outerX, dOut * 1.15, innerTop, innerHem, -4.0, 2.2); ctx.fill();
          ctx.globalAlpha = 0.55; ctx.strokeStyle = C.trim; ctx.lineWidth = 0.5; ctx.stroke(); ctx.globalAlpha = 1;
          // opaque panel
          const g = ctx.createLinearGradient(0, -37, 0, -14);
          g.addColorStop(0, back ? C.sec : C.base); g.addColorStop(1, shadeHexColor(back ? C.sec : C.base, -0.1));
          ctx.fillStyle = g;
          _xoPanelPath(ctx, -37, outerX, dOut, innerTop, innerHem, -15.5, 1.4);
          ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 1.0; ctx.stroke();
          // soft folds
          ctx.strokeStyle = ink; ctx.globalAlpha = 0.18; ctx.lineWidth = 0.6;
          ctx.beginPath();
          for (let k = 1; k <= 2; k++) { const u = k / 3, x = outerX + (innerTop - outerX) * u; ctx.moveTo(x, -34); ctx.quadraticCurveTo(x + dOut * (1 - u) * 0.6, -24, x + dOut * (1 - u) + (innerHem - innerTop) * u, -16); }
          ctx.stroke(); ctx.globalAlpha = 1;
          // feather scallops along the hem, gold rim
          const x0 = outerX + dOut, x1 = innerHem, n = 5;
          for (let k = 0; k < n; k++) {
            const x = x0 + (x1 - x0) * (k + 0.5) / n;
            ctx.save(); ctx.translate(x, -16.2); ctx.rotate((k - 2) * 0.12);
            _sfFeather(ctx, 4.2, 1.4, 0, back ? C.sec : '#ffffff', ink, C.trim);
            ctx.restore();
          }
          _xoHemLine(ctx, outerX, dOut, innerHem, -15.5, 1.0, C.trim, 0.75);
        });
        panel(-3.8, (r.legL_hip || 0) * 0.5, -8.0, -4.6, 0.4, 0.0, true);
        panel(4.4, (r.legR_hip || 0) * 0.5, 8.8, 5.0, 2.4, 3.2, false);

        // halter bodice (white with a soft pearl gradient)
        const bg = ctx.createLinearGradient(-9, -60, 12, -36);
        bg.addColorStop(0, shadeHexColor(C.base, -0.12)); bg.addColorStop(0.5, C.base); bg.addColorStop(1, shadeHexColor(C.under, 0.05));
        ctx.fillStyle = bg;
        _xoFemTop(ctx); ctx.fill();
        ctx.fillStyle = shadeHexColor(C.base, -0.2); ctx.globalAlpha = 0.28; _xoFemShadow(ctx); ctx.fill(); ctx.globalAlpha = 1;
        _xoBust(ctx, C.base);
        // gold filigree: a vertical line with mirrored scrolls
        ctx.strokeStyle = C.trim; ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.moveTo(1.6, -55.5); ctx.lineTo(1.6, -38.5);
        [[-50, 1], [-45, -1], [-41, 1]].forEach(([y, d]) => {
          ctx.moveTo(1.6, y); ctx.bezierCurveTo(-1.6, y - 1.2, -2.8, y + 1.6, -0.6, y + 2.0);
          ctx.moveTo(1.6, y); ctx.bezierCurveTo(4.8, y - 1.2, 6.0, y + 1.6, 3.8, y + 2.0);
        });
        ctx.stroke();
        // heart gem at the sternum
        ctx.fillStyle = C.trim;
        ctx.beginPath(); ctx.moveTo(1.6, -51.6); ctx.bezierCurveTo(-1.6, -54.6, -2.2, -57.6, 1.6, -56.6); ctx.bezierCurveTo(5.4, -57.6, 4.8, -54.6, 1.6, -51.6); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = 0.6; ctx.stroke();
        const gem = ctx.createRadialGradient(1.0, -55.4, 0.2, 1.6, -54.6, 2.4);
        gem.addColorStop(0, '#ffffff'); gem.addColorStop(1, C.glow);
        ctx.fillStyle = gem;
        ctx.beginPath(); ctx.moveTo(1.6, -52.6); ctx.bezierCurveTo(-0.6, -54.6, -0.9, -56.4, 1.6, -55.8); ctx.bezierCurveTo(4.1, -56.4, 3.8, -54.6, 1.6, -52.6); ctx.closePath(); ctx.fill();
        // high halter collar band (gold) with the straps going round the neck
        ctx.fillStyle = C.trim;
        ctx.beginPath();
        ctx.moveTo(-4.6, -62.4); ctx.quadraticCurveTo(0.8, -60.2, 6.2, -62.4);
        ctx.lineTo(6.0, -60.4); ctx.quadraticCurveTo(0.8, -58.0, -4.4, -60.4);
        ctx.closePath(); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 0.8; ctx.stroke();
        ctx.strokeStyle = '#fffbeb'; ctx.lineWidth = 0.4;
        ctx.beginPath(); ctx.moveTo(-4.0, -61.4); ctx.quadraticCurveTo(0.8, -59.2, 5.6, -61.4); ctx.stroke();
        // gold corset waist with criss-cross lacing + a ribbon sash tail
        ctx.fillStyle = C.trim;
        ctx.beginPath();
        ctx.moveTo(-7.8, -40.2); ctx.quadraticCurveTo(0.6, -38.6, 8.4, -40.4);
        ctx.lineTo(8.3, -35.6); ctx.quadraticCurveTo(0.6, -34.0, -7.8, -35.4);
        ctx.closePath(); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.stroke();
        ctx.strokeStyle = '#7c4a03'; ctx.lineWidth = 0.45;
        ctx.beginPath();
        for (let k = 0; k < 3; k++) { const y = -39.4 + k * 1.4; ctx.moveTo(0.0, y); ctx.lineTo(3.0, y + 1.4); ctx.moveTo(3.0, y); ctx.lineTo(0.0, y + 1.4); }
        ctx.stroke();
        ctx.strokeStyle = ink; ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.moveTo(6.6, -36.6); ctx.bezierCurveTo(8.6, -30, 7.8 - sway, -24, 9.4 - sway, -19); ctx.stroke();
        ctx.strokeStyle = C.under; ctx.lineWidth = 1.2; ctx.stroke();
        _xoFemTopOutline(ctx, ink);
      },
      detail: [],
      arm: { bareU: true, bareF: true, bell: false },
      upper(ctx, cfg, far, ink) { // gold armlet with a tiny wing
        const C = _xoCols(cfg);
        ctx.fillStyle = far ? shadeHexColor(C.trim, -0.2) : C.trim;
        ctx.beginPath(); ctx.ellipse(0, 7.6, 3.6, 1.2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = 0.6; ctx.stroke();
        if (!far) { ctx.save(); ctx.translate(-2.6, 7.0); ctx.rotate(2.3); _sfFeather(ctx, 4.0, 1.2, 0, '#ffffff', ink, C.trim); ctx.restore(); }
      },
      fore(ctx, cfg, far, ink) { // sheer cuff that flares toward the wrist, feather trim
        const C = _xoCols(cfg);
        ctx.fillStyle = '#ffffff'; ctx.globalAlpha = far ? 0.6 : 0.75;
        ctx.beginPath();
        ctx.moveTo(-2.8, 5.0); ctx.lineTo(2.8, 5.0); ctx.quadraticCurveTo(5.6, 10, 5.4, 13.6); ctx.quadraticCurveTo(0, 15.2, -5.0, 13.6); ctx.quadraticCurveTo(-5.4, 10, -2.8, 5.0);
        ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
        ctx.strokeStyle = C.trim; ctx.lineWidth = 0.6; ctx.stroke();
        ctx.fillStyle = C.trim; ctx.fillRect(-2.9, 4.6, 5.8, 0.8);
        if (!far) for (let k = 0; k < 3; k++) { ctx.save(); ctx.translate(-3.2 + k * 3.2, 13.6); ctx.rotate((k - 1) * 0.35); _sfFeather(ctx, 3.0, 1.0, 0, '#ffffff', ink, null); ctx.restore(); }
      },
      legs: { W: [5.6, 4.6, 4.5, 2.7], cloth: c => c.leg, hip: c => c.sec, thighBare: false, calfBare: false },
      thigh(ctx, cfg, ink, W) { // garter: gold band + tiny bow near the top of the stocking
        const C = _xoCols(cfg);
        ctx.fillStyle = C.trim;
        ctx.beginPath(); ctx.moveTo(-W[0], 3.0); ctx.quadraticCurveTo(0, 4.4, W[0], 2.6); ctx.lineTo(W[0], 4.2); ctx.quadraticCurveTo(0, 6.0, -W[0], 4.6); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = 0.6; ctx.stroke();
        ctx.fillStyle = C.glow;
        ctx.beginPath(); ctx.ellipse(1.4, 4.0, 1.4, 0.8, 0.4, 0, Math.PI * 2); ctx.ellipse(3.6, 4.0, 1.4, 0.8, -0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      },
      calf(ctx, cfg, ink, W, sh) { // white boots with gold lacing and an ankle wing
        const C = _xoCols(cfg);
        _xoTallBoot(ctx, C, ink, W, sh, 2.0);
        ctx.strokeStyle = C.trim; ctx.lineWidth = 0.55;
        ctx.beginPath();
        for (let k = 0; k < 4; k++) { const y = 5 + k * 3; ctx.moveTo(-1.6, y); ctx.lineTo(1.6, y + 1.6); ctx.moveTo(1.6, y); ctx.lineTo(-1.6, y + 1.6); }
        ctx.stroke();
        ctx.fillStyle = C.trim; ctx.fillRect(-W[1] - 0.9, 2.0, W[1] * 2 + 1.8, 1.1);
        ctx.save(); ctx.translate(-W[3] - 0.4, 14.5); ctx.rotate(2.0);
        for (let k = 0; k < 3; k++) { ctx.save(); ctx.rotate(k * 0.32); _sfFeather(ctx, 4.6 - k * 0.8, 1.2, 0, '#ffffff', ink, C.trim); ctx.restore(); }
        ctx.restore();
      },
      shoe(ctx, cfg, ink) {
        const C = _xoCols(cfg);
        ctx.fillStyle = C.trim; ctx.beginPath(); ctx.ellipse(5.6, 1.8, 1.4, 0.8, 0, 0, Math.PI * 2); ctx.fill();
      }
    };

    // ============================================================================
    // MALE 12: STORM FIST - a bandaged martial artist (from the user's sketch). Bare chest, a thick bandage wrap
    // (sarashi) from under the pecs to the hips, bare extra-thick arms (arm.bulk) with pulsing lightning-rune
    // tattoos, fingerless black gloves with bandage wraps up the forearm (small arcs crackle at the fists), and very
    // wide flowing Asian-style trousers down to simple slippers. Ambient: static sparks + electric footsteps.
    // ============================================================================
    OUTFITS.MALE.push({ id: 12, name: 'Storm Fist', desc: 'Long Scarf, Bandage Wraps, Fingerless Gloves & Wide Trousers', gacha: true });
    GACHA_OUTFIT_PRESETS.M12 = { outfitColor: '#1f1d24', secondaryColor: '#7f1d1d', underShirtColor: '#efe7d6', legwearColor: '#1f1d24', footwearColor: '#121016', trimColor: '#f5c542', glowColor: '#fb923c' };

    function _swBolt(ctx, x0, y0, x1, y1, n, amp, seed) { // jagged lightning polyline
      ctx.moveTo(x0, y0);
      for (let i = 1; i < n; i++) {
        const t = i / n, j = (Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453) % 1;
        ctx.lineTo(x0 + (x1 - x0) * t + (j - 0.5) * amp * 2, y0 + (y1 - y0) * t + (i % 2 ? 1 : -1) * amp * 0.4);
      }
      ctx.lineTo(x1, y1);
    }
    // Heavy chest drawn for this outfit (broader pecs, deeper abs than the default bare torso)
    function _swChest(ctx, skin, ink) {
      ctx.fillStyle = skin.base;
      ctx.beginPath();
      ctx.moveTo(-11.6, -62.2);
      ctx.bezierCurveTo(-14.0, -55.0, -9.6, -45.0, -6.0, -35.0);   // V-taper: waist 33% narrower than the default
      ctx.quadraticCurveTo(0.1, -33.4, 6.2, -35.0);
      ctx.bezierCurveTo(9.0, -44.0, 13.8, -53.0, 11.6, -61.8);
      ctx.quadraticCurveTo(0, -63.6, -11.6, -62.2);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = skin.shadow;
      ctx.beginPath(); // pec undershadows, heavier
      ctx.moveTo(-6.4, -50.8); ctx.quadraticCurveTo(-0.6, -47.6, 3.8, -50.6); ctx.quadraticCurveTo(-0.6, -45.4, -6.4, -50.8);
      ctx.moveTo(4.2, -50.6); ctx.quadraticCurveTo(8.6, -47.6, 11.8, -51.0); ctx.quadraticCurveTo(8.6, -45.8, 4.2, -50.6);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
      ctx.beginPath(); ctx.ellipse(0.0, -55.0, 3.6, 2.0, -0.15, 0, Math.PI * 2); ctx.ellipse(7.8, -55.0, 2.8, 1.8, 0.15, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = ink; ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-6.4, -59.6); ctx.quadraticCurveTo(-1.6, -58.2, 1.2, -59.0);
      ctx.moveTo(3.2, -59.0); ctx.quadraticCurveTo(7.0, -58.2, 9.8, -59.8);
      ctx.moveTo(3.8, -57.2); ctx.lineTo(3.8, -37.0);
      ctx.moveTo(-6.2, -50.8); ctx.quadraticCurveTo(-0.4, -48.0, 3.6, -50.8);
      ctx.moveTo(4.0, -50.8); ctx.quadraticCurveTo(8.4, -48.0, 11.6, -51.0);
      ctx.moveTo(-0.8, -46.0); ctx.quadraticCurveTo(1.5, -45.0, 3.5, -46.0);
      ctx.moveTo(4.2, -46.0); ctx.quadraticCurveTo(6.6, -45.0, 8.4, -46.0);
      ctx.moveTo(-0.5, -41.8); ctx.quadraticCurveTo(1.5, -40.9, 3.5, -41.8);
      ctx.moveTo(4.2, -41.8); ctx.quadraticCurveTo(6.4, -40.9, 8.0, -41.8);
      ctx.moveTo(-1.8, -48.6); ctx.bezierCurveTo(-2.4, -43.8, -1.4, -39.4, -0.6, -36.0);
      ctx.moveTo(9.0, -48.6); ctx.bezierCurveTo(8.8, -43.8, 6.6, -39.4, 5.4, -36.0);
      ctx.stroke();
    }

    // horizontal bandage band between y0 and y1 across a torso of half-width hw (slight tilt, shading, edge line)
    function _sfBand(ctx, x0, x1, y0, y1, tilt, col, ink) {
      ctx.beginPath();
      ctx.moveTo(x0, y0 + tilt); ctx.quadraticCurveTo((x0 + x1) / 2, y0 + 1.0, x1, y0 - tilt);
      ctx.lineTo(x1, y1 - tilt); ctx.quadraticCurveTo((x0 + x1) / 2, y1 + 1.0, x0, y1 + tilt);
      ctx.closePath();
      const g = ctx.createLinearGradient(x0, 0, x1, 0);
      g.addColorStop(0, shadeHexColor(col, -0.22)); g.addColorStop(0.55, col); g.addColorStop(1, shadeHexColor(col, 0.06));
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = ink; ctx.lineWidth = 0.6; ctx.stroke();
    }

    EXTRA_OUTFITS.M12 = {
      // long scarf tails trailing behind (back layer: behind the body AND the back hair)
      back(ctx, cfg, r, t, ink, f) {
        const C = _xoCols(cfg);
        const speed = f ? Math.min(1, Math.hypot(f.vx || 0, f.vy || 0) / 6) : 0;
        const lift = 14 + speed * 18 + (f && f.z > 4 ? 10 : 0);   // tails stream out more when moving / airborne
        const tail = (len, w, ph, dy, col) => {
          const N = 14, pts = [];
          for (let i = 0; i <= N; i++) {
            const u = i / N;
            const x = -7.5 - u * len * (0.45 + lift / 60);
            const y = -64 + dy + u * len * (0.9 - lift / 50) + Math.sin(t * 0.12 + ph - u * 5) * (1.2 + u * 4.5);
            pts.push([x, y]);
          }
          ctx.beginPath();
          pts.forEach(([x, y], i) => { const ww = w * (1 - (i / N) * 0.35); if (i) ctx.lineTo(x, y - ww); else ctx.moveTo(x, y - ww); });
          for (let i = N; i >= 0; i--) { const [x, y] = pts[i], ww = w * (1 - (i / N) * 0.35); ctx.lineTo(x, y + ww); }
          ctx.closePath();
          ctx.fillStyle = col; ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.0; ctx.stroke();
          // frayed end
          const [ex, ey] = pts[N];
          ctx.strokeStyle = col; ctx.lineWidth = 0.9;
          ctx.beginPath(); for (let k = -1; k <= 1; k++) { ctx.moveTo(ex, ey + k * w * 0.5); ctx.lineTo(ex - 3, ey + k * w * 0.6 + 1); } ctx.stroke();
        };
        // faint ki aura behind the body (breathing; stronger in the air)
        const ap = 0.5 + 0.5 * Math.sin(t * 0.05), air = f && f.z > 4 ? 1.4 : 1;
        const au = ctx.createRadialGradient(0, -44, 6, 0, -44, 40);
        au.addColorStop(0, `rgba(251, 146, 60, ${(0.10 + 0.08 * ap) * air})`); au.addColorStop(0.6, `rgba(234, 88, 12, ${(0.05 + 0.04 * ap) * air})`); au.addColorStop(1, 'rgba(234, 88, 12, 0)');
        ctx.fillStyle = au; ctx.beginPath(); ctx.ellipse(0, -44, 30, 42, 0, 0, Math.PI * 2); ctx.fill();
        tail(60, 6.0, 1.3, 2.5, shadeHexColor(C.sec, -0.15));
        tail(70, 7.2, 0, -1.5, shadeHexColor(C.sec, 0.12));
      },
      torso(ctx, cfg, r, skin, ink) {
        const C = _xoCols(cfg);
        const bandage = C.under, sway = (r.coatFlare || 0) * 2;
        ctx.save(); ctx.translate(0.5, 0); ctx.scale(1.06, 1); ctx.translate(-0.5, 0); // broad build
        _swChest(ctx, skin, ink);
        // slightly bigger trapezius: muscle slopes from the neck down to the shoulders (reads as a heavier build)
        const trap = (nx, sx) => { // nx = neck side x, sx = shoulder x
          ctx.beginPath();
          ctx.moveTo(nx, -66.6); ctx.quadraticCurveTo(nx + (sx - nx) * 0.45, -65.2, sx, -61.6);
          ctx.lineTo(sx - (sx - nx) * 0.15, -60.6); ctx.quadraticCurveTo(nx + (sx - nx) * 0.4, -61.8, nx - (sx - nx) * 0.05, -61.4);
          ctx.closePath();
        };
        [[-3.0, -11.8], [5.0, 11.8]].forEach(([nx, sx]) => {
          ctx.fillStyle = skin.base; trap(nx, sx); ctx.fill();
          ctx.fillStyle = skin.shadow; ctx.globalAlpha = 0.5;
          ctx.beginPath(); ctx.moveTo(nx, -66.0); ctx.quadraticCurveTo(nx + (sx - nx) * 0.4, -63.4, sx - (sx - nx) * 0.1, -61.2); ctx.lineTo(nx + (sx - nx) * 0.3, -61.6); ctx.closePath(); ctx.fill();
          ctx.globalAlpha = 1;
          ctx.strokeStyle = ink; ctx.lineWidth = 1.1;
          ctx.beginPath(); ctx.moveTo(nx, -66.6); ctx.quadraticCurveTo(nx + (sx - nx) * 0.45, -65.2, sx, -61.6); ctx.stroke();
        });
        // scarf wrapped round the neck (the head covers its top; the long tails are in the back layer)
        ctx.fillStyle = C.sec;
        // (sits low on the neck base, slimmer: a snug wrap rather than a big collar under the chin)
        ctx.beginPath(); ctx.moveTo(-7.2, -65.4); ctx.quadraticCurveTo(0.4, -62.4, 7.6, -65.2); ctx.lineTo(8.0, -61.8); ctx.quadraticCurveTo(0.6, -58.6, -7.6, -62.0); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.stroke();
        ctx.strokeStyle = shadeHexColor(C.sec, -0.35); ctx.lineWidth = 0.6;
        ctx.beginPath(); ctx.moveTo(-6.2, -63.6); ctx.quadraticCurveTo(0.6, -60.8, 7.2, -63.4); ctx.stroke();
        ctx.fillStyle = shadeHexColor(C.sec, -0.12); // knot at the back of the neck where the tails start
        ctx.beginPath(); ctx.ellipse(-7.4, -63.6, 2.4, 2.1, 0.4, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 0.7; ctx.stroke();
        // thick bandage wrap (sarashi): overlapping bands from under the pecs down to the hips
        const edgeL = y => -6.0 + (y + 35) * 0.38, edgeR = y => 6.2 - (y + 35) * 0.36; // follow the V-taper
        const bands = [[-48.6, -45.2, 0.5], [-45.8, -42.4, -0.4], [-43.0, -39.6, 0.6], [-40.2, -36.8, -0.3], [-37.4, -33.8, 0.4]];
        bands.forEach(([y0, y1, tilt], n) => _sfBand(ctx, edgeL(y0) - 0.4, edgeR(y0) + 0.4, y0, y1, tilt, n % 2 ? shadeHexColor(bandage, -0.05) : bandage, ink));
        // a few creases + the loose tucked end with a short trailing tail
        ctx.strokeStyle = shadeHexColor(bandage, -0.3); ctx.lineWidth = 0.45;
        ctx.beginPath(); [[-5, -44], [2, -41.2], [3.8, -38.4], [-2.6, -35.6]].forEach(([x, y]) => { ctx.moveTo(x, y); ctx.lineTo(x + 2.2, y + 0.6); }); ctx.stroke();
        ctx.fillStyle = bandage;
        ctx.beginPath(); ctx.moveTo(5.0, -38.0); ctx.lineTo(7.0, -36.6); ctx.quadraticCurveTo(8.4 - sway, -31.0, 7.2 - sway, -27.2); ctx.lineTo(5.8 - sway, -27.8); ctx.quadraticCurveTo(6.6 - sway, -31.4, 5.0, -36.0); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = 0.6; ctx.stroke();
        // pant waist folding over just below the wrap
        const yoke = ctx.createLinearGradient(-10, 0, 10, 0);
        yoke.addColorStop(0, shadeHexColor(C.leg, -0.2)); yoke.addColorStop(0.6, C.leg); yoke.addColorStop(1, shadeHexColor(C.leg, 0.12));
        // the hip piece fades out over its last few units, so it melts into the trouser legs (no separate panel)
        const lh = C.leg.replace('#', ''), lrgb = [0, 2, 4].map(i => parseInt(lh.slice(i, i + 2), 16)).join(', ');
        const yfade = ctx.createLinearGradient(0, -34, 0, -20.4);
        yfade.addColorStop(0, `rgba(${lrgb}, 1)`); yfade.addColorStop(0.45, `rgba(${lrgb}, 1)`); yfade.addColorStop(1, `rgba(${lrgb}, 0)`);
        ctx.fillStyle = yfade; // pants rise from the narrow waist and widen over the hips into the wide legs
        // (no hem across the legs: the bottom splits at the crotch and runs straight into the two trouser legs)
        ctx.beginPath(); ctx.moveTo(-6.6, -34.2); ctx.quadraticCurveTo(0.1, -32.8, 6.8, -34.2);
        ctx.bezierCurveTo(8.6, -31.0, 10.2, -28.0, 10.8, -21.0);
        ctx.quadraticCurveTo(6.0, -19.6, 1.6, -20.4); ctx.quadraticCurveTo(0.4, -23.6, 0.0, -25.2);
        ctx.quadraticCurveTo(-0.6, -23.6, -2.0, -20.4); ctx.quadraticCurveTo(-6.2, -19.6, -10.6, -21.0);
        ctx.bezierCurveTo(-10.0, -28.0, -8.4, -31.0, -6.6, -34.2); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.moveTo(6.8, -34.2); ctx.bezierCurveTo(8.6, -31.0, 10.2, -28.0, 10.8, -21.0);   // sides only
        ctx.moveTo(-6.6, -34.2); ctx.bezierCurveTo(-8.4, -31.0, -10.0, -28.0, -10.6, -21.0);
        ctx.moveTo(1.2, -21.4); ctx.quadraticCurveTo(0.4, -23.6, 0.0, -25.2); ctx.quadraticCurveTo(-0.5, -23.6, -1.6, -21.4); // crotch seam
        ctx.stroke();
        ctx.strokeStyle = ink; ctx.globalAlpha = 0.3; ctx.lineWidth = 0.7; // gathered pleats at the waist
        ctx.beginPath(); [-4, -1, 2.4, 5].forEach(x => { ctx.moveTo(x, -32.6); ctx.quadraticCurveTo(x * 1.25, -28.4, x * 1.5, -24.4); }); ctx.stroke(); ctx.globalAlpha = 1;
        ctx.fillStyle = C.leg;
        ctx.beginPath(); ctx.moveTo(-6.6, -34.4); ctx.quadraticCurveTo(0.1, -33.0, 6.8, -34.4); ctx.lineTo(7.2, -31.6); ctx.quadraticCurveTo(0.1, -30.0, -7.0, -31.6); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.stroke();
        ctx.strokeStyle = C.sec; ctx.lineWidth = 1.1; // thin dark-red drawstring
        ctx.beginPath(); ctx.moveTo(-6.4, -33.0); ctx.quadraticCurveTo(0.1, -31.4, 6.8, -33.0); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(3.0, -31.2); ctx.quadraticCurveTo(3.8, -27.4, 2.8 - sway, -24.8); ctx.moveTo(4.2, -31.2); ctx.quadraticCurveTo(5.4, -28.0, 5.0 - sway, -25.6); ctx.stroke();
        // torso outline over the bandages
        ctx.strokeStyle = ink; ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-11.6, -62.2); ctx.bezierCurveTo(-14.0, -55.0, -9.6, -45.0, -6.0, -35.0);
        ctx.moveTo(6.2, -35.0); ctx.bezierCurveTo(9.0, -44.0, 13.8, -53.0, 11.6, -61.8);
        ctx.stroke();
        ctx.restore();
      },
      detail: [],
      arm: { bareU: true, bareF: true, bell: false, bulk: 1.15, smoothElbow: true }, // 15% thicker than the default (Shirtless Brawler) arms
      upper(ctx, cfg, far, ink) {
        const C = _xoCols(cfg);
        const t = performance.now() * 0.001;
        ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.globalAlpha = 0.7; // deltoid cap + biceps split
        ctx.beginPath(); ctx.moveTo(-5.0, 3.8); ctx.quadraticCurveTo(0.6, 6.8, 5.4, 3.2); ctx.moveTo(1.8, 7.0); ctx.quadraticCurveTo(3.8, 10.0, 2.8, 13.0); ctx.stroke();
        ctx.globalAlpha = 1;
        // tribal storm tattoo, kept between the shoulder and the elbow so it never crosses a joint; clipped to the
        // arm's own silhouette and drawn with curved bands so it wraps the muscle instead of sitting flat on it
        const len = 14.2, w0 = 4.6 * 1.15, w1 = 3.8 * 1.15, wm = w0 + 1.4 * 1.15;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(-w0, 0); ctx.bezierCurveTo(-wm, len * .32, -w1 - 0.8, len * .72, -w1, len);
        ctx.lineTo(w1, len); ctx.bezierCurveTo(w1 + 0.8, len * .72, wm, len * .32, w0, 0); ctx.closePath();
        ctx.clip();
        const ink2 = far ? 'rgba(27, 20, 36, 0.55)' : 'rgba(27, 20, 36, 0.9)';
        const wrap = (y, sag) => { ctx.moveTo(-wm, y); ctx.quadraticCurveTo(0, y + sag, wm, y - 0.6); }; // band following the cylinder
        ctx.strokeStyle = ink2; ctx.lineWidth = 1.1;
        ctx.beginPath(); wrap(2.4, 1.4); wrap(8.0, 1.6); ctx.stroke();
        // a jagged lightning ribbon wrapping round between the bands (zigzag following the arm's curve)
        ctx.fillStyle = ink2;
        ctx.beginPath();
        const N = 8, curve = x => 1.7 * (1 - (x / wm) * (x / wm));
        const zig = k => (k % 2 ? 1.1 : -1.1);
        for (let k = 0; k <= N; k++) { const x = -wm + (2 * wm) * k / N; const y = 4.6 + curve(x) + zig(k); if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
        for (let k = N; k >= 0; k--) { const x = -wm + (2 * wm) * k / N + 0.5; const y = 6.4 + curve(x) + zig(k); ctx.lineTo(x, y); }
        ctx.closePath(); ctx.fill();
        // small arrow tips pointing in from each band
        ctx.beginPath();
        [-2.6, 2.6].forEach(x => { const c = curve(x); ctx.moveTo(x - 0.9, 2.6 + c * 0.9); ctx.lineTo(x + 0.9, 2.6 + c * 0.9); ctx.lineTo(x, 4.2 + c); ctx.closePath(); });
        [0].forEach(x => { const c = curve(x); ctx.moveTo(x - 0.9, 8.0 + c); ctx.lineTo(x + 0.9, 8.0 + c); ctx.lineTo(x, 6.6 + c); ctx.closePath(); });
        ctx.fill();
        if (!far) { // thin cyan line inside the bands that slowly pulses
          const pulse = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(performance.now() * 0.0024));
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = pulse;
          ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 0.45;
          ctx.beginPath(); wrap(3.0, 1.4); wrap(7.4, 1.6); ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      },
      fore(ctx, cfg, far, ink) { // bandage wraps from the wrist up the forearm; arcs crackle at the fist
        const C = _xoCols(cfg);
        const b = far ? shadeHexColor(C.under, -0.18) : C.under;
        for (let k = 0; k < 4; k++) {
          const y = 6.2 + k * 2.1, w0 = 4.4 - k * 0.25, w1 = 4.2 - k * 0.25;
          ctx.fillStyle = k % 2 ? shadeHexColor(b, -0.06) : b;
          ctx.beginPath(); ctx.moveTo(-w0, y + 0.8); ctx.lineTo(w0, y - 0.6); ctx.lineTo(w1, y + 1.7); ctx.lineTo(-w1, y + 3.0); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 0.5; ctx.stroke();
        }
        // ki gathering in the fists: a soft warm glow that breathes, with a brighter core (both arms)
        const t = performance.now() * 0.001, pulse = 0.6 + 0.4 * (0.5 + 0.5 * Math.sin(t * 2.2 + (far ? 1.5 : 0)));
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const kg = ctx.createRadialGradient(0, 16.5, 0.5, 0, 16.5, 7.5);
        kg.addColorStop(0, `rgba(255, 237, 213, ${0.55 * pulse})`); kg.addColorStop(0.35, `rgba(251, 146, 60, ${0.35 * pulse})`); kg.addColorStop(1, 'rgba(234, 88, 12, 0)');
        ctx.fillStyle = kg; ctx.beginPath(); ctx.arc(0, 16.5, 7.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      },
      hand(ctx, cfg, ink) { // fingerless black glove: palm + back of the hand, fingertips bare
        ctx.fillStyle = '#16131c';
        ctx.beginPath();
        ctx.moveTo(-2.6, -0.8); ctx.quadraticCurveTo(0, -0.2, 2.6, -0.8);
        ctx.quadraticCurveTo(3.4, 1.4, 3.0, 3.0); ctx.quadraticCurveTo(0.2, 3.9, -2.9, 3.0);
        ctx.quadraticCurveTo(-3.4, 1.2, -2.6, -0.8);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 0.5;
        ctx.beginPath(); ctx.moveTo(-1.8, 2.6); ctx.quadraticCurveTo(0.2, 3.2, 2.2, 2.5); ctx.stroke();
      },
      legs: { W: [8.2, 7.6, 7.2, 6.8], cloth: c => c.leg, hip: c => c.leg, thighBare: false, calfBare: false },
      thigh(ctx, cfg, ink, W) { // loose fabric folds
        ctx.strokeStyle = ink; ctx.globalAlpha = 0.3; ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.moveTo(-2.4, 2); ctx.quadraticCurveTo(-3.6, 8, -2.0, 14); ctx.moveTo(2.8, 4); ctx.quadraticCurveTo(3.8, 9, 2.6, 15); ctx.stroke();
        ctx.globalAlpha = 1;
      },
      calf(ctx, cfg, ink, W, sh) { // wide trouser leg flaring out to the ankle, hanging over the slipper
        const C = _xoCols(cfg);
        const col = shadeHexColor(C.leg, sh);
        const g = ctx.createLinearGradient(-W[1] - 3, 0, W[1] + 3, 0);
        g.addColorStop(0, shadeHexColor(col, -0.2)); g.addColorStop(0.6, col); g.addColorStop(1, shadeHexColor(col, 0.14));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(-W[1] - 0.4, -1.0); ctx.quadraticCurveTo(0, 0.4, W[1] + 0.4, -1.2);
        ctx.bezierCurveTo(W[1] + 1.6, 6, W[1] + 2.8, 12, W[1] + 3.4, 18.8);
        ctx.quadraticCurveTo(0, 20.6, -W[1] - 3.0, 18.8);
        ctx.bezierCurveTo(-W[1] - 2.4, 12, -W[1] - 1.4, 6, -W[1] - 0.4, -1.0);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = 1.1;   // sides + hem only: no line across the knee
        ctx.beginPath(); ctx.moveTo(W[1] + 0.4, -1.2); ctx.bezierCurveTo(W[1] + 1.6, 6, W[1] + 2.8, 12, W[1] + 3.4, 18.8);
        ctx.quadraticCurveTo(0, 20.6, -W[1] - 3.0, 18.8); ctx.bezierCurveTo(-W[1] - 2.4, 12, -W[1] - 1.4, 6, -W[1] - 0.4, -1.0); ctx.stroke();
        ctx.strokeStyle = ink; ctx.globalAlpha = 0.32; ctx.lineWidth = 0.7; // hanging folds
        ctx.beginPath(); ctx.moveTo(-1.6, 2); ctx.quadraticCurveTo(-2.8, 10, -3.4, 18.4); ctx.moveTo(2.4, 3); ctx.quadraticCurveTo(3.6, 11, 4.4, 18.6); ctx.stroke();
        ctx.globalAlpha = 1;
      }
    };
