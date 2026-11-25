    // ============================================================================
    // 12XB. GACHA OUTFITS, WAVE 2 (won from the Outfit Wheel; never sold, never worn by bots)
    //   MALE 13: ABYSSAL DRAGON SOVEREIGN - open sleeveless war-coat over a fitted dark shirt (muscles show), standing collar, violet
    //   lining with glowing rune trim, wide sash with a gold dragon-head buckle, split coat tails, one dragon-scale
    //   pauldron, rune bracers, scale greaves. Ambient: a spectral dragon coils behind him.
    //   FEMALE 13: STARFALL ORACLE - star-dusted crop halter (bare midriff, navel star chain), low crescent sash,
    //   long sheer skirt with high slits over short panels, bare shoulders with detached sheer sleeves, bare
    //   thighs + over-knee star boots. Ambient: a crescent moon with orbiting stars behind her; star tiara.
    // ============================================================================
    OUTFITS.MALE.push({ id: 13, name: 'Abyssal Dragon Sovereign', desc: 'Open War-Coat, Dragon Sash, Scale Pauldron & Spectral Dragon', gacha: true });
    OUTFITS.FEMALE.push({ id: 13, name: 'Starfall Oracle', desc: 'Starlit Crop Halter, Slit Sheer Skirt, Moon & Orbiting Stars', gacha: true });
    GACHA_OUTFIT_PRESETS.M13 = { outfitColor: '#17121f', secondaryColor: '#4c1d95', underShirtColor: '#2e1065', legwearColor: '#120e1a', footwearColor: '#1e1730', trimColor: '#d4af37', glowColor: '#a855f7' };
    GACHA_OUTFIT_PRESETS.F13 = { outfitColor: '#1e2a5a', secondaryColor: '#312e81', underShirtColor: '#e0e7ff', legwearColor: '#0f172a', footwearColor: '#1e1b4b', trimColor: '#e2e8f0', glowColor: '#93c5fd' };

    const _GO_TAU = Math.PI * 2;
    function _goStar(ctx, x, y, r, col, a) { // 4-point sparkle
      ctx.save(); ctx.globalAlpha = a === undefined ? 1 : a; ctx.fillStyle = col; ctx.beginPath();
      ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r); ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r);
      ctx.fill(); ctx.restore();
    }
    function _goRnd(s) { return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

    // ---------------------------------------------------------------- MALE 13
    function _adDragon(ctx, C, t, ink) {
      const N = 26, pts = [];
      for (let i = 0; i <= N; i++) {
        const u = i / N;
        pts.push([-26 + u * 46 + Math.sin(u * 7.2 + t * 0.05) * (14 - u * 6), -4 - u * 92 + Math.cos(u * 5.5 + t * 0.05) * 6]);
      }
      const W = i => 1.6 + Math.sin((i / N) * Math.PI) * 6.2 + (i / N) * 2.4;
      const au = ctx.createRadialGradient(0, -50, 8, 0, -50, 70);
      au.addColorStop(0, 'rgba(168, 85, 247, 0.22)'); au.addColorStop(1, 'rgba(76, 29, 149, 0)');
      ctx.fillStyle = au; ctx.beginPath(); ctx.ellipse(0, -50, 52, 68, 0, 0, _GO_TAU); ctx.fill();
      const nrm = i => { const n = pts[Math.min(N, i + 1)], q = pts[Math.max(0, i - 1)]; return Math.atan2(n[1] - q[1], n[0] - q[0]) + Math.PI / 2; };
      const body = () => {
        ctx.beginPath();
        pts.forEach(([x, y], i) => { const a = nrm(i); const px = x + Math.cos(a) * W(i), py = y + Math.sin(a) * W(i); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); });
        for (let i = N; i >= 0; i--) { const [x, y] = pts[i], a = nrm(i); ctx.lineTo(x - Math.cos(a) * W(i), y - Math.sin(a) * W(i)); }
        ctx.closePath();
      };
      const g = ctx.createLinearGradient(-30, 0, 30, -100);
      g.addColorStop(0, 'rgba(46, 16, 101, 0.75)'); g.addColorStop(0.5, 'rgba(126, 34, 206, 0.85)'); g.addColorStop(1, 'rgba(192, 132, 252, 0.9)');
      ctx.save(); ctx.shadowColor = C.glow; ctx.shadowBlur = 12; body(); ctx.fillStyle = g; ctx.fill(); ctx.restore();
      body(); ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.stroke();
      ctx.strokeStyle = 'rgba(233, 213, 255, 0.55)'; ctx.lineWidth = 0.55;
      for (let i = 2; i < N - 1; i++) { const [x, y] = pts[i], n = pts[i + 1]; const a = Math.atan2(n[1] - y, n[0] - x); ctx.beginPath(); ctx.arc(x, y, W(i) * 0.55, a + 0.6, a + Math.PI - 0.6); ctx.stroke(); }
      ctx.fillStyle = C.trim;
      for (let i = 3; i < N - 2; i += 2) {
        const [x, y] = pts[i], n = pts[i + 1], a = Math.atan2(n[1] - y, n[0] - x) - Math.PI / 2;
        const bx = x + Math.cos(a) * W(i), by = y + Math.sin(a) * W(i);
        ctx.beginPath(); ctx.moveTo(bx - Math.cos(a + 1.57) * 1.4, by - Math.sin(a + 1.57) * 1.4); ctx.lineTo(bx + Math.cos(a) * 4.2, by + Math.sin(a) * 4.2); ctx.lineTo(bx + Math.cos(a + 1.57) * 1.4, by + Math.sin(a + 1.57) * 1.4); ctx.fill();
      }
      const [hx, hy] = pts[N];
      ctx.save(); ctx.translate(hx + 2, hy + 2); ctx.rotate(0.35);
      ctx.save(); ctx.shadowColor = C.glow; ctx.shadowBlur = 10;
      ctx.fillStyle = '#9333ea'; ctx.beginPath();
      ctx.moveTo(-8, -4); ctx.quadraticCurveTo(0, -9, 10, -5); ctx.lineTo(19, -2.5); ctx.quadraticCurveTo(21, 0, 18, 1.5); ctx.lineTo(10, 3); ctx.quadraticCurveTo(2, 7, -7, 5); ctx.closePath(); ctx.fill(); ctx.restore();
      ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.stroke();
      ctx.fillStyle = '#6b21a8'; ctx.beginPath(); ctx.moveTo(4, 3); ctx.lineTo(17, 2.5); ctx.quadraticCurveTo(12, 7, 3, 6.5); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f5f3ff'; ctx.beginPath(); ctx.moveTo(12, 2); ctx.lineTo(13, 4.4); ctx.lineTo(14, 2); ctx.moveTo(15.5, 1.8); ctx.lineTo(16.3, 3.8); ctx.lineTo(17.1, 1.7); ctx.fill();
      ctx.fillStyle = C.trim; ctx.strokeStyle = ink; ctx.lineWidth = 0.7;
      [[-3, -6, -14, -15], [1, -7, -6, -18]].forEach(([x0, y0, x1, y1]) => { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2 + 3, (y0 + y1) / 2, x1, y1); ctx.lineTo(x0 + 3, y0 + 1); ctx.closePath(); ctx.fill(); ctx.stroke(); });
      ctx.save(); ctx.shadowColor = '#f0abfc'; ctx.shadowBlur = 8; ctx.fillStyle = '#fdf4ff'; ctx.beginPath(); ctx.ellipse(6, -3, 2.2, 1.1, -0.2, 0, _GO_TAU); ctx.fill(); ctx.restore();
      ctx.strokeStyle = 'rgba(233, 213, 255, 0.85)'; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(15, 0); ctx.bezierCurveTo(22, 4, 24, 12, 30, 13); ctx.moveTo(14, -3); ctx.bezierCurveTo(22, -8, 26, -6, 31, -10); ctx.stroke();
      ctx.restore();
      const [tx, ty] = pts[0];
      for (let k = 0; k < 3; k++) _goStar(ctx, tx - 4 - k * 4, ty + 2 - k * 3, 2.2 - k * 0.5, '#e9d5ff', 0.8 - k * 0.2);
    }
    function _adRune(ctx, pts, glow) { // short glowing zig-zag rune line
      ctx.save(); ctx.shadowColor = glow; ctx.shadowBlur = 5; ctx.strokeStyle = '#e9d5ff'; ctx.lineWidth = 0.6;
      ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); ctx.restore();
    }

    EXTRA_OUTFITS.M13 = {
      back(ctx, cfg, r, t, ink, f) { _adDragon(ctx, _xoCols(cfg), t, ink); },
      torso(ctx, cfg, r, skin, ink) {
        const C = _xoCols(cfg), sway = (r.coatFlare || 0) * 2.6;
        // split coat tails (behind the hips, swinging with each leg)
        const tail = (pivX, ang, outerX, dOut, innerTop, innerHem) => _xoPanel(ctx, pivX, ang, () => {
          const g = ctx.createLinearGradient(0, -36, 0, -8); g.addColorStop(0, C.base); g.addColorStop(1, shadeHexColor(C.base, -0.18));
          ctx.fillStyle = g; _xoPanelPath(ctx, -37, outerX, dOut, innerTop, innerHem, -9.5, 1.6); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.0; ctx.stroke();
          _xoHemLine(ctx, outerX, dOut, innerHem, -9.5, 0.9, C.trim, 0.8);
          _xoHemLine(ctx, outerX, dOut, innerHem, -9.5, 2.0, C.sec, 0.9);
        });
        tail(-4.0, (r.legL_hip || 0) * 0.45 - sway * 0.02, -9.4, -5.2, -1.2, -2.0);
        tail(4.6, (r.legR_hip || 0) * 0.45 - sway * 0.02, 9.8, 5.6, 2.6, 3.6);
        // fitted dark under-shirt (chest covered, musculature still shows through the cloth)
        const shirt = shadeHexColor(C.under, 0.22);
        _swChest(ctx, { base: shirt, shadow: shadeHexColor(shirt, -0.35) }, ink);
        ctx.save(); _xoMaleBody(ctx, -35); ctx.clip(); // faint scale weave on the cloth
        ctx.strokeStyle = 'rgba(196, 181, 253, 0.06)'; ctx.lineWidth = 0.35;
        for (let y = -62; y < -35; y += 2.2) for (let x = -12 + ((y / 2.2) % 2 ? 1.1 : 0); x < 12; x += 2.2) { ctx.beginPath(); ctx.arc(x, y, 1.1, 0.2, Math.PI - 0.2); ctx.stroke(); }
        ctx.restore();
        ctx.fillStyle = shirt; // high neck
        ctx.beginPath(); ctx.moveTo(-4.4, -66.6); ctx.quadraticCurveTo(0.8, -65.0, 5.8, -66.4); ctx.lineTo(6.0, -62.4); ctx.quadraticCurveTo(0.8, -60.6, -4.6, -62.6); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = 0.8; ctx.stroke();
        // open sleeveless coat: side panels from the shoulders to the waist, chest left open
        const panel = (outer, inner) => {
          ctx.beginPath();
          ctx.moveTo(outer[0], outer[1]);
          ctx.bezierCurveTo(outer[2], outer[3], outer[4], outer[5], outer[6], outer[7]);
          ctx.lineTo(inner[0], inner[1]);
          ctx.bezierCurveTo(inner[2], inner[3], inner[4], inner[5], inner[6], inner[7]);
          ctx.closePath();
        };
        const L = [[-11.7, -62.4, -14.0, -55.0, -9.8, -45.0, -6.4, -35.0], [-3.6, -35.4, -6.6, -44.0, -7.4, -54.0, -5.6, -63.2]];
        const R = [[11.7, -62.0, 13.9, -53.0, 9.2, -44.0, 6.6, -35.0], [8.6, -35.4, 9.6, -44.0, 10.2, -54.0, 7.6, -63.0]];
        [L, R].forEach(([o, i], k) => {
          const g = ctx.createLinearGradient(o[0], 0, i[0], 0);
          g.addColorStop(0, shadeHexColor(C.base, k ? 0.06 : -0.2)); g.addColorStop(1, C.base);
          ctx.fillStyle = g; panel(o, i); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.0; ctx.stroke();
          // violet lining peeking along the open edge + gold piping
          ctx.strokeStyle = C.sec; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(i[0], i[1]); ctx.bezierCurveTo(i[2], i[3], i[4], i[5], i[6], i[7]); ctx.stroke();
          ctx.strokeStyle = C.trim; ctx.lineWidth = 0.55; ctx.stroke();
          // scale texture on the coat
          ctx.save(); panel(o, i); ctx.clip();
          ctx.strokeStyle = 'rgba(167, 139, 250, 0.22)'; ctx.lineWidth = 0.45;
          for (let y = -60; y < -36; y += 2.6) for (let x = (k ? 6 : -14) + ((y / 2.6) % 2 ? 1.3 : 0); x < (k ? 14 : -3); x += 2.6) { ctx.beginPath(); ctx.arc(x, y, 1.3, 0.2, Math.PI - 0.2); ctx.stroke(); }
          ctx.restore();
        });
        _adRune(ctx, [[-8.6, -56], [-7.2, -53], [-8.8, -50], [-7.4, -47]], C.glow);
        _adRune(ctx, [[10.4, -56], [9.0, -53], [10.6, -50], [9.2, -47]], C.glow);
        // standing collar behind the neck
        ctx.fillStyle = shadeHexColor(C.base, -0.1);
        ctx.beginPath(); ctx.moveTo(-6.4, -63.4); ctx.lineTo(-7.6, -69.0); ctx.quadraticCurveTo(-2.0, -66.4, 0.6, -66.6); ctx.lineTo(0.6, -64.0); ctx.closePath(); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 0.8; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(8.4, -63.2); ctx.lineTo(9.8, -68.8); ctx.quadraticCurveTo(4.0, -66.4, 1.4, -66.6); ctx.lineTo(1.4, -64.0); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = C.trim; ctx.lineWidth = 0.5;
        ctx.beginPath(); ctx.moveTo(-7.4, -68.4); ctx.quadraticCurveTo(-2.0, -66.0, 0.6, -66.2); ctx.moveTo(9.6, -68.2); ctx.quadraticCurveTo(4.0, -66.0, 1.4, -66.2); ctx.stroke();
        // wide violet sash + gold dragon-head buckle
        ctx.fillStyle = C.sec;
        ctx.beginPath(); ctx.moveTo(-7.4, -39.6); ctx.quadraticCurveTo(0.6, -37.8, 8.4, -39.8); ctx.lineTo(9.0, -33.6); ctx.quadraticCurveTo(0.6, -31.8, -7.8, -33.4); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.stroke();
        ctx.strokeStyle = shadeHexColor(C.sec, -0.3); ctx.lineWidth = 0.5;
        ctx.beginPath(); ctx.moveTo(-7.0, -36.6); ctx.quadraticCurveTo(0.6, -34.8, 8.6, -36.8); ctx.stroke();
        ctx.fillStyle = _xoMetal(ctx, C.trim, -2, 5);
        ctx.beginPath(); ctx.moveTo(-1.6, -39.2); ctx.lineTo(4.6, -39.4); ctx.lineTo(5.6, -36.6); ctx.lineTo(4.4, -33.4); ctx.lineTo(-1.4, -33.2); ctx.lineTo(-2.4, -36.2); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = 0.7; ctx.stroke();
        ctx.strokeStyle = '#7c4a03'; ctx.lineWidth = 0.5; // dragon face lines
        ctx.beginPath(); ctx.moveTo(-0.6, -37.8); ctx.quadraticCurveTo(1.6, -36.2, 3.8, -37.8); ctx.moveTo(0.2, -35.0); ctx.lineTo(1.6, -34.2); ctx.lineTo(3.0, -35.0); ctx.stroke();
        ctx.save(); ctx.shadowColor = C.glow; ctx.shadowBlur = 5; ctx.fillStyle = '#c084fc';
        ctx.beginPath(); ctx.arc(0.4, -37.2, 0.6, 0, _GO_TAU); ctx.arc(2.8, -37.2, 0.6, 0, _GO_TAU); ctx.fill(); ctx.restore();
        // hanging sash end
        ctx.fillStyle = shadeHexColor(C.sec, -0.08);
        ctx.beginPath(); ctx.moveTo(6.0, -34.0); ctx.lineTo(8.4, -34.2); ctx.quadraticCurveTo(9.4 - sway, -27, 8.6 - sway, -20.5); ctx.lineTo(6.2 - sway, -21.0); ctx.quadraticCurveTo(7.0 - sway, -27, 6.0, -34.0); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = 0.6; ctx.stroke();
        ctx.fillStyle = C.trim; ctx.fillRect(6.0 - sway, -21.4, 2.8, 0.9);
      },
      detail: [],
      arm: { bareU: true, bareF: true, bell: false, bulk: 1.113 },
      upper(ctx, cfg, far, ink) { // tribal dragon tattoo wrapping the bare upper arm (claw blades round a coiling spine)
        ctx.save();
        ctx.fillStyle = far ? 'rgba(20, 12, 34, 0.6)' : 'rgba(22, 12, 38, 0.88)';
        const blade = (x0, y0, cx, cy, x1, y1, w) => { // tapered crescent stroke: thick in the middle, sharp at both ends
          const nx = -(y1 - y0), ny = x1 - x0, l = Math.hypot(nx, ny) || 1;
          ctx.beginPath(); ctx.moveTo(x0, y0);
          ctx.quadraticCurveTo(cx + nx / l * w, cy + ny / l * w, x1, y1);
          ctx.quadraticCurveTo(cx - nx / l * w, cy - ny / l * w, x0, y0); ctx.fill();
        };
        ctx.beginPath(); ctx.moveTo(-4.6, 0); ctx.lineTo(4.6, 0); ctx.lineTo(3.8, 14.2); ctx.lineTo(-3.8, 14.2); ctx.closePath(); ctx.clip(); // stay on the skin
        blade(-3.9, 0.8, 3.4, 5.2, -2.4, 13.4, 1.9);    // main coiling spine
        const q = u => [(1 - u) * (1 - u) * -3.9 + 2 * u * (1 - u) * 3.4 + u * u * -2.4, (1 - u) * (1 - u) * 0.8 + 2 * u * (1 - u) * 5.2 + u * u * 13.4];
        const thorn = (u, tx, ty, bend, w) => { // a hooked claw rooted in the spine: wide at the root, sharp at the tip
          const [bx, by] = q(u), dx = tx - bx, dy = ty - by, l = Math.hypot(dx, dy) || 1, px = -dy / l, py = dx / l;
          const cx = (bx + tx) / 2 + px * bend, cy = (by + ty) / 2 + py * bend;
          ctx.beginPath(); ctx.moveTo(bx + px * w, by + py * w); ctx.quadraticCurveTo(cx + px * w * 0.4, cy + py * w * 0.4, tx, ty);
          ctx.quadraticCurveTo(cx - px * w * 0.6, cy - py * w * 0.6, bx - px * w, by - py * w); ctx.closePath(); ctx.fill();
        };
        thorn(0.28, 4.4, 1.2, 1.0, 1.2);     // outer claws hook up toward the shoulder
        thorn(0.48, 4.6, 4.8, 0.9, 1.1);
        thorn(0.68, 3.8, 8.6, 0.8, 1.0);
        thorn(0.40, -4.4, 3.2, -0.9, 0.9);   // inner claws
        thorn(0.80, -4.2, 9.2, -0.8, 0.8);
        ctx.beginPath(); const [hx, hy] = q(0.02); ctx.arc(hx + 0.6, hy + 0.2, 1.0, 0, Math.PI * 2); ctx.fill(); // knot where it starts
        if (!far) { // faint violet glow along the spine, like the runes
          ctx.strokeStyle = 'rgba(192, 132, 252, 0.5)'; ctx.lineWidth = 0.4;
          ctx.beginPath(); ctx.moveTo(-3.4, 1.6); ctx.quadraticCurveTo(2.6, 5.2, -2.0, 12.6); ctx.stroke();
        }
        ctx.restore();
      },
      // (no pauldrons: bare shoulders; the gacha flair is the spinning dragon-glow aura, drawn by the wrapper below)
      fore(ctx, cfg, far, ink) {
        const C = _xoCols(cfg);
        _xoBracer(ctx, C.base, C.trim, ink, far, 4.4, 13.6);
        if (!far) _adRune(ctx, [[-1.4, 6.0], [1.0, 8.0], [-1.0, 10.0], [1.2, 12.0]], C.glow);
      },
      legs: { W: [7.0, 6.0, 5.3, 3.6], cloth: c => c.leg, hip: c => c.leg },
      thigh(ctx, cfg, ink) { _xoThighFolds(ctx, ink, 2); },
      calf(ctx, cfg, ink, W, sh) {
        const C = _xoCols(cfg);
        _xoGreave(ctx, C, ink, W, sh, true);
        _adRune(ctx, [[0.2, 6], [1.6, 8.6], [-0.8, 11], [0.8, 13.6]], C.glow);
      }
    };

    // ---------------------------------------------------------------- FEMALE 13
    EXTRA_OUTFITS.F13 = {
      back(ctx, cfg, r, t, ink, f) {
        const C = _xoCols(cfg), cx = 2, cy = -66, R = 34;
        const g0 = ctx.createRadialGradient(cx, cy, 10, cx, cy, R + 22); g0.addColorStop(0, 'rgba(147,197,253,0.30)'); g0.addColorStop(1, 'rgba(147,197,253,0)');
        ctx.fillStyle = g0; ctx.beginPath(); ctx.arc(cx, cy, R + 22, 0, _GO_TAU); ctx.fill();
        ctx.save();
        ctx.beginPath(); ctx.arc(cx, cy, R, 0, _GO_TAU); ctx.clip();
        ctx.beginPath(); ctx.rect(cx - 200, cy - 200, 400, 400); ctx.arc(cx + 13, cy - 10, R * 0.84, 0, _GO_TAU, true); ctx.clip('evenodd');
        const g = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R); g.addColorStop(0, '#f8fafc'); g.addColorStop(0.55, '#c7d2fe'); g.addColorStop(1, '#818cf8');
        ctx.fillStyle = g; ctx.fillRect(cx - R - 2, cy - R - 2, R * 2 + 4, R * 2 + 4);
        ctx.restore();
        ctx.save(); ctx.shadowColor = C.glow; ctx.shadowBlur = 16; ctx.strokeStyle = 'rgba(224,231,255,0.7)'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(cx, cy, R, 0.75, 4.75); ctx.stroke(); ctx.restore();
        ctx.strokeStyle = 'rgba(30, 27, 75, 0.85)'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(cx, cy, R, 0.75, 4.75); ctx.stroke();
        ctx.fillStyle = 'rgba(99, 102, 241, 0.25)';
        [[-24, 6, 3], [-18, 18, 2.2], [-27, -8, 1.8], [-12, 26, 1.6]].forEach(([x, y, rr]) => { ctx.beginPath(); ctx.arc(cx + x, cy + y, rr, 0, _GO_TAU); ctx.fill(); });
        ctx.strokeStyle = 'rgba(224, 231, 255, 0.35)'; ctx.lineWidth = 0.6;
        ctx.beginPath(); ctx.ellipse(cx, cy + 8, R + 12, 9, -0.25, 0, _GO_TAU); ctx.stroke();
        for (let k = 0; k < 7; k++) {
          const a = t * 0.02 + k * _GO_TAU / 7, x = cx + Math.cos(a) * (R + 12), y = cy + 8 + Math.sin(a) * 9;
          ctx.save(); ctx.translate(x, y); ctx.rotate(-0.25); _goStar(ctx, 0, 0, 2.2 + (k % 3) * 0.8, k % 2 ? '#fde68a' : '#ffffff', 0.95); ctx.restore();
        }
        ctx.strokeStyle = 'rgba(224, 231, 255, 0.55)'; ctx.lineWidth = 0.5;
        const cs = [[-40, -96], [-30, -104], [-19, -98], [-12, -110]];
        ctx.beginPath(); cs.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
        cs.forEach(([x, y]) => _goStar(ctx, x, y, 1.8, '#ffffff'));
      },
      headGlow(ctx, cfg, t) { const g = ctx.createRadialGradient(0, -12, 2, 0, -12, 14); g.addColorStop(0, 'rgba(219,234,254,0.5)'); g.addColorStop(1, 'rgba(219,234,254,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -12, 14, 0, _GO_TAU); ctx.fill(); },
      headFront(ctx, cfg, t) { // silver star tiara
        ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(-9, -10.6); ctx.quadraticCurveTo(0, -14.6, 9, -10.6); ctx.stroke();
        ctx.strokeStyle = '#1b1424'; ctx.lineWidth = 0.35; ctx.stroke();
        ctx.save(); ctx.shadowColor = '#93c5fd'; ctx.shadowBlur = 7; _goStar(ctx, 0, -15.6, 3.6, '#ffffff'); ctx.restore();
        _goStar(ctx, -5.5, -13.4, 1.6, '#c7d2fe'); _goStar(ctx, 5.5, -13.4, 1.6, '#c7d2fe');
      },
      torso(ctx, cfg, r, skin, ink) {
        const C = _xoCols(cfg), sway = (r.coatFlare || 0) * 2.4;
        // long sheer skirt with high slits (two sheer layers that part at the thighs) over short star panels
        const panel = (pivX, ang, outerX, dOut, innerTop, innerHem, back) => _xoPanel(ctx, pivX, ang, () => {
          ctx.fillStyle = back ? '#c7d2fe' : '#e0e7ff'; ctx.globalAlpha = 0.42;
          _xoPanelPath(ctx, -36, outerX, dOut * 1.3, innerTop - (back ? 0 : 1.6), innerHem - (back ? 0 : 4.4), 0.5, 2.0); ctx.fill();
          ctx.globalAlpha = 0.6; ctx.strokeStyle = C.trim; ctx.lineWidth = 0.45; ctx.stroke(); ctx.globalAlpha = 1;
          const g = ctx.createLinearGradient(0, -36, 0, -24);
          g.addColorStop(0, back ? C.sec : C.base); g.addColorStop(1, shadeHexColor(back ? C.sec : C.base, -0.15));
          ctx.fillStyle = g; _xoPanelPath(ctx, -36, outerX, dOut * 0.7, innerTop, innerHem, -24.5, 1.4); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.stroke();
          _xoHemLine(ctx, outerX, dOut * 0.7, innerHem, -24.5, 0.8, C.trim, 0.6);
          const R2 = _goRnd(back ? 3 : 11);
          for (let k = 0; k < 7; k++) _goStar(ctx, outerX + (innerHem - outerX) * R2(), -34 + R2() * 9, 0.5 + R2() * 0.6, R2() < 0.3 ? '#fde68a' : '#e0e7ff', 0.85);
          for (let k = 0; k < 6; k++) _goStar(ctx, outerX + dOut * 1.2 * R2() + (innerHem - outerX) * R2() * 0.6, -20 + R2() * 18, 0.6, '#ffffff', 0.7);
        });
        panel(-3.8, (r.legL_hip || 0) * 0.55, -8.0, -4.8, 0.4, 0.0, true);
        panel(4.4, (r.legR_hip || 0) * 0.55, 8.8, 5.2, 2.4, 3.2, false);
        // bare torso (midriff), then the crop halter on top
        ctx.fillStyle = skin.base; _xoFemTop(ctx); ctx.fill();
        ctx.fillStyle = skin.shadow; ctx.globalAlpha = 0.45; _xoFemShadow(ctx); ctx.fill(); ctx.globalAlpha = 1;
        ctx.strokeStyle = ink; ctx.globalAlpha = 0.35; ctx.lineWidth = 0.6; // soft waist + navel
        ctx.beginPath(); ctx.moveTo(1.8, -42.4); ctx.quadraticCurveTo(2.2, -41.2, 1.8, -40.4); ctx.stroke(); ctx.globalAlpha = 1;
        // halter: covers the bust only, ends just under it with a curved hem
        const top = () => {
          ctx.beginPath();
          ctx.moveTo(-7.4, -58.8);
          ctx.bezierCurveTo(-9.4, -54.0, -8.8, -50.0, -7.6, -46.6);
          ctx.quadraticCurveTo(1.0, -43.6, 9.0, -45.6);
          ctx.bezierCurveTo(13.4, -47.5, 14.0, -53.8, 9.2, -57.5);
          ctx.quadraticCurveTo(5.0, -58.6, 1.8, -56.2);   // sweetheart dip
          ctx.quadraticCurveTo(-2.4, -58.8, -7.4, -58.8);
          ctx.closePath();
        };
        const tg = ctx.createLinearGradient(-9, -58, 12, -45); tg.addColorStop(0, shadeHexColor(C.base, -0.15)); tg.addColorStop(0.6, C.base); tg.addColorStop(1, shadeHexColor(C.base, 0.12));
        ctx.fillStyle = tg; top(); ctx.fill();
        _xoBust(ctx, C.base);
        ctx.save(); top(); ctx.clip(); // stars on the cloth
        const R1 = _goRnd(7); for (let k = 0; k < 22; k++) _goStar(ctx, -9 + R1() * 22, -59 + R1() * 14, 0.45 + R1() * 0.8, R1() < 0.25 ? '#fde68a' : '#e0e7ff', 0.7 + R1() * 0.3);
        ctx.restore();
        top(); ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.stroke();
        ctx.strokeStyle = C.trim; ctx.lineWidth = 0.6; // silver hem
        ctx.beginPath(); ctx.moveTo(-7.4, -47.3); ctx.quadraticCurveTo(1.0, -44.3, 9.0, -46.3); ctx.stroke();
        // halter straps up to the neck + crescent clasp at the sternum
        ctx.strokeStyle = C.base; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(-3.4, -58.0); ctx.lineTo(-2.4, -64.0); ctx.moveTo(6.4, -57.6); ctx.lineTo(4.6, -64.0); ctx.stroke();
        ctx.strokeStyle = C.trim; ctx.lineWidth = 0.4; ctx.stroke();
        ctx.fillStyle = C.trim; ctx.beginPath(); ctx.arc(1.8, -55.6, 1.5, 0.6, 5.6); ctx.arc(2.6, -55.9, 1.15, 5.4, 0.8, true); ctx.closePath(); ctx.fill();
        // navel star chain draped across the midriff
        ctx.strokeStyle = C.trim; ctx.lineWidth = 0.35;
        ctx.beginPath(); ctx.moveTo(-7.0, -39.6); ctx.quadraticCurveTo(1.8, -36.8, 8.2, -40.0); ctx.moveTo(1.8, -45.0); ctx.lineTo(1.8, -40.6); ctx.stroke();
        ctx.save(); ctx.shadowColor = C.glow; ctx.shadowBlur = 5; _goStar(ctx, 1.8, -40.2, 1.5, '#ffffff'); ctx.restore();
        // low crescent sash on the hips (the skirt hangs from it)
        ctx.fillStyle = C.sec;
        ctx.beginPath(); ctx.moveTo(-7.8, -36.4); ctx.quadraticCurveTo(0.6, -34.4, 8.4, -36.8); ctx.lineTo(8.6, -33.6); ctx.quadraticCurveTo(0.6, -31.4, -8.0, -33.4); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = 0.8; ctx.stroke();
        ctx.strokeStyle = C.trim; ctx.lineWidth = 0.45; ctx.beginPath(); ctx.moveTo(-7.6, -35.6); ctx.quadraticCurveTo(0.6, -33.6, 8.4, -36.0); ctx.stroke();
        ctx.save(); ctx.shadowColor = C.glow; ctx.shadowBlur = 6; ctx.fillStyle = '#f8fafc';
        ctx.beginPath(); ctx.arc(-3.6, -34.6, 1.9, 0.5, 5.8); ctx.arc(-2.7, -35.0, 1.5, 5.5, 0.8, true); ctx.closePath(); ctx.fill(); ctx.restore();
        ctx.strokeStyle = shadeHexColor(C.sec, -0.1); ctx.lineWidth = 1.0; // ribbon tails
        ctx.beginPath(); ctx.moveTo(-4.0, -33.4); ctx.quadraticCurveTo(-4.8, -28, -5.6 + sway, -23); ctx.moveTo(-3.0, -33.4); ctx.quadraticCurveTo(-3.0, -29, -3.2 + sway, -25); ctx.stroke();
        _xoFemTopOutline(ctx, ink);
      },
      detail: [],
      arm: { bareU: true, bareF: true, bell: false },
      upper(ctx, cfg, far, ink) { // thin silver armlet
        const C = _xoCols(cfg);
        ctx.strokeStyle = far ? shadeHexColor(C.trim, -0.25) : C.trim; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.ellipse(0, 9.2, 3.3, 0.9, 0, 0, Math.PI * 2); ctx.stroke();
        if (!far) _goStar(ctx, 1.6, 9.2, 1.1, '#ffffff');
      },
      fore(ctx, cfg, far, ink) { // detached sheer sleeve flaring to the wrist, star cuff
        const C = _xoCols(cfg);
        ctx.fillStyle = '#c7d2fe'; ctx.globalAlpha = far ? 0.38 : 0.5;
        ctx.beginPath(); ctx.moveTo(-3.0, 2.6); ctx.lineTo(3.0, 2.6); ctx.quadraticCurveTo(6.6, 9, 6.6, 14.4); ctx.quadraticCurveTo(0, 16.2, -6.0, 14.4); ctx.quadraticCurveTo(-6.4, 9, -3.0, 2.6); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 1; ctx.strokeStyle = C.trim; ctx.lineWidth = 0.5; ctx.stroke();
        ctx.fillStyle = C.base; ctx.fillRect(-3.1, 2.0, 6.2, 1.4); ctx.strokeStyle = ink; ctx.lineWidth = 0.4; ctx.strokeRect(-3.1, 2.0, 6.2, 1.4);
        if (!far) { const R = _goRnd(5); for (let k = 0; k < 5; k++) _goStar(ctx, -4 + R() * 8, 5 + R() * 9, 0.5 + R() * 0.5, '#ffffff', 0.8); }
        if (!far) { ctx.save(); ctx.shadowColor = '#93c5fd'; ctx.shadowBlur = 5; _goStar(ctx, 0, 11.5, 1.8, '#ffffff'); ctx.restore(); }
      },
      legs: { W: [5.6, 4.6, 4.5, 2.7], cloth: c => c.foot, hip: c => c.sec, thighBare: true, calfBare: false },
      calf(ctx, cfg, ink, W, sh) { // over-knee boots with a star at the top
        const C = _xoCols(cfg);
        _xoTallBoot(ctx, C, ink, W, sh, -2.4);
        ctx.fillStyle = C.trim; ctx.fillRect(-W[1] - 0.9, -1.4, W[1] * 2 + 1.8, 0.8);
        ctx.save(); ctx.shadowColor = C.glow; ctx.shadowBlur = 5; _goStar(ctx, 0.4, 1.6, 1.6, '#ffffff'); ctx.restore();
      }
    };

    // ---- Abyssal Dragon Sovereign: spinning abyssal glow around him (two tilted rings of light + orbiting embers).
    // Drawn around every drawing of the fighter (matches, Customize turntable, portraits): back halves behind the body,
    // front halves in front of it. Drawing only.
    (function () {
      const TAU = Math.PI * 2;
      function rgba(hex, a) { const n = parseInt((hex || '#a855f7').replace('#', '').slice(0, 6), 16); return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`; }
      function aura(ctx, f, x, y, k, front) {
        const t = (f.animTime || 0);
        ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
        const glow = '#c084fc';                                                       // the dragon's violet
        const rings = [[-50, 30, 9, 0.05, -0.16], [-32, 25, 7.5, -0.065, 0.2]];      // height, rx, ry, spin, tilt
        const fm = front ? 0.65 : 1;                                                  // lighter where it crosses his body
        const half = (a0, a1) => [Math.max(a0, front ? 0 : Math.PI), Math.min(a1, front ? Math.PI : TAU)];
        for (const [hy, rx, ry, spd, tilt] of rings) {
          ctx.save(); ctx.translate(0, hy); ctx.rotate(tilt);
          const h0 = front ? 0 : Math.PI, h1 = h0 + Math.PI;                          // this half of the ring
          // a faint haze under crisp thin lines of light
          ctx.strokeStyle = rgba(glow, 0.06 * fm); ctx.lineWidth = 6;
          ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, h0, h1); ctx.stroke();
          ctx.strokeStyle = rgba(glow, 0.42 * fm); ctx.lineWidth = 1.0;
          ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, h0, h1); ctx.stroke();
          ctx.strokeStyle = rgba('#e9d5ff', 0.22 * fm); ctx.lineWidth = 0.5;
          ctx.beginPath(); ctx.ellipse(0, 0, rx + 2.6, ry + 1.1, 0, h0, h1); ctx.stroke();
          // three streaks of light racing round the ring (bright head, fading tail)
          for (let j = 0; j < 3; j++) {
            const a = ((t * spd * 1.6 + j * TAU / 3) % TAU + TAU) % TAU, dir = spd > 0 ? 1 : -1;
            for (let s = 0; s < 4; s++) {
              const e0 = a - dir * 0.22 * s, e1 = a - dir * 0.22 * (s + 1);
              for (const off of [0, TAU]) {                                           // handle wrap past 0
                const [b0, b1] = half(Math.min(e0, e1) + off, Math.max(e0, e1) + off);
                if (b1 <= b0) continue;
                ctx.strokeStyle = rgba(s ? glow : '#f5d0fe', (0.75 - s * 0.17) * fm); ctx.lineWidth = 1.8 - s * 0.35;
                ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, b0, b1); ctx.stroke();
              }
            }
          }
          ctx.restore();
        }
        // subtle drifting sparkles (like the Starfall Oracle's stars): rise, twinkle, fade. No blur, no gradients.
        for (let k = 0; k < 8; k++) {
          if ((k % 2 === 0) !== front) continue;
          const P = 200 + k * 23, life = ((t + k * 61) % P) / P;
          const px = Math.sin(k * 2.4) * 26 + Math.sin(t * 0.03 + k) * 4, py = -14 - life * 72;
          const a = Math.sin(life * Math.PI) * (0.55 + 0.3 * Math.sin(t * 0.15 + k * 1.7));
          if (a > 0.04) _goStar(ctx, px, py, 1.1 + (k % 3) * 0.4, k % 3 ? '#e9d5ff' : '#f5d0fe', a * fm);
        }
        if (!front) {                                                                  // soft abyssal glow behind him
          const g = ctx.createRadialGradient(0, -48, 6, 0, -48, 62);
          g.addColorStop(0, rgba('#a855f7', 0.12 + 0.05 * Math.sin(t * 0.07))); g.addColorStop(1, rgba('#a855f7', 0));
          ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -48, 50, 70, 0, 0, TAU); ctx.fill();
        }
        ctx.restore();
      }
      const isSov = f => f && f.config && f.config.gender !== 'FEMALE' && f.config.outfitId === 13;
      const _draw = drawDonghuaFighter;
      drawDonghuaFighter = function (ctx, f, x, y, scale, isGhost) {
        if (isGhost || !isSov(f)) return _draw.apply(this, arguments);
        const k = scale || 1;
        aura(ctx, f, x, y, k, false);
        const r = _draw.apply(this, arguments);
        aura(ctx, f, x, y, k, true);
        return r;
      };
    })();
