    // ============================================================================
    // 12J. BEACH ARENA: "SUNSET TIDE COVE" (SANDBAR ISLAND, SURF, PALMS, TIKI TORCHES & SETTING SUN)
    // ============================================================================

    // Deterministic pseudo-random so sand ripples / shells stay in place every frame
    function _beachRand(seed) {
      const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
      return x - Math.floor(x);
    }

    // Sand ripples, shells & starfish scattered across the sandbar (world coords)
    const BEACH_RIPPLES = Array.from({ length: 110 }, (_, i) => {
      const a = _beachRand(i) * Math.PI * 2;
      const d = Math.sqrt(_beachRand(i + 500)) * 600;
      return { x: Math.cos(a) * d, y: Math.sin(a) * d, len: 26 + _beachRand(i + 900) * 34, rot: -0.45 + (_beachRand(i + 1300) - 0.5) * 0.35 };
    });
    const BEACH_SHELLS = Array.from({ length: 26 }, (_, i) => {
      const a = _beachRand(i + 2000) * Math.PI * 2;
      const d = 180 + _beachRand(i + 2100) * 470;
      return { x: Math.cos(a) * d, y: Math.sin(a) * d, kind: i % 4, rot: _beachRand(i + 2200) * 6.28, s: 0.8 + _beachRand(i + 2300) * 0.5 };
    });

    // Tiki torches around the shoreline
    const BEACH_TIKIS = Array.from({ length: 8 }, (_, i) => {
      const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
      return { ang, idx: i };
    });

    // Rim-light color for props: warm sunset by day, cool moonlight at night
    function beachRim(alpha) {
      return (typeof isNightNow === 'function' && isNightNow()) ? `rgba(170, 195, 255, ${alpha})` : `rgba(255, 160, 100, ${alpha})`;
    }

    // --------------------------------------------------------------------------
    // SKY & SEA BACKDROP (screen space)
    // --------------------------------------------------------------------------
    function drawSunsetBackdrop(ctx, W, H) {
      const now = Date.now() * 0.001;
      const hz = H * 0.42; // horizon line
      const sunX = W * 0.5, sunR = Math.min(W, H) * 0.11;

      // 1. Sky: violet dusk overhead melting into rose, tangerine and gold at the horizon
      const sky = ctx.createLinearGradient(0, 0, 0, hz);
      sky.addColorStop(0, '#1f1440');
      sky.addColorStop(0.3, '#4d2366');
      sky.addColorStop(0.55, '#a13a6e');
      sky.addColorStop(0.78, '#ec6a4c');
      sky.addColorStop(1, '#ffc066');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, hz + 2);

      // First evening stars in the violet band
      ctx.save();
      for (let i = 0; i < 40; i++) {
        const sx = _beachRand(i + 40) * W, sy = _beachRand(i + 90) * hz * 0.38;
        ctx.globalAlpha = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(now * 1.6 + i * 1.7));
        ctx.fillStyle = '#fff4e0';
        ctx.fillRect(sx, sy, 1.6, 1.6);
      }
      ctx.restore();

      // 2. Sun halo + setting sun, sliced by thin bands of haze
      const halo = ctx.createRadialGradient(sunX, hz, sunR * 0.5, sunX, hz, Math.max(W, H) * 0.55);
      halo.addColorStop(0, 'rgba(255, 214, 140, 0.75)');
      halo.addColorStop(0.25, 'rgba(255, 140, 90, 0.35)');
      halo.addColorStop(1, 'rgba(255, 100, 90, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, W, hz + 2);

      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, W, hz); ctx.clip();
      const sunG = ctx.createLinearGradient(0, hz - sunR, 0, hz + sunR * 0.3);
      sunG.addColorStop(0, '#fff3c2');
      sunG.addColorStop(0.55, '#ffb347');
      sunG.addColorStop(1, '#ff6f4a');
      ctx.fillStyle = sunG;
      ctx.beginPath(); ctx.arc(sunX, hz + sunR * 0.28, sunR, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f07a4f';
      for (let k = 0; k < 4; k++) {
        const by = hz - sunR * (0.12 + k * 0.17);
        ctx.globalAlpha = 0.75 - k * 0.15;
        ctx.fillRect(sunX - sunR * 1.2, by, sunR * 2.4, 2 + (3 - k) * 0.9);
      }
      ctx.restore();

      // 3. Long flat sunset clouds: lit pink tops, violet undersides, slowly drifting
      const clouds = [
        { y: 0.16, x: 0.14, w: 0.34, h: 0.035, sp: 4 },
        { y: 0.24, x: 0.62, w: 0.42, h: 0.04, sp: 6 },
        { y: 0.31, x: 0.05, w: 0.3, h: 0.028, sp: 8 },
        { y: 0.36, x: 0.72, w: 0.26, h: 0.022, sp: 10 },
        { y: 0.09, x: 0.48, w: 0.28, h: 0.03, sp: 3 }
      ];
      for (const c of clouds) {
        const span = W * 1.4;
        const cx = ((c.x * W + now * c.sp) % span + span) % span - W * 0.2;
        const cy = hz * c.y / 0.42, cw = W * c.w, ch = H * c.h;
        ctx.fillStyle = 'rgba(92, 38, 104, 0.75)';
        ctx.beginPath(); ctx.ellipse(cx, cy + ch * 0.35, cw * 0.5, ch * 0.55, 0, 0, Math.PI * 2); ctx.fill();
        const cg = ctx.createLinearGradient(0, cy - ch, 0, cy + ch);
        cg.addColorStop(0, 'rgba(255, 196, 160, 0.95)');
        cg.addColorStop(0.5, 'rgba(244, 114, 142, 0.85)');
        cg.addColorStop(1, 'rgba(120, 52, 120, 0.6)');
        ctx.fillStyle = cg;
        ctx.beginPath(); ctx.ellipse(cx, cy, cw * 0.5, ch * 0.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(cx - cw * 0.18, cy - ch * 0.35, cw * 0.22, ch * 0.45, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(cx + cw * 0.2, cy - ch * 0.2, cw * 0.18, ch * 0.4, 0, 0, Math.PI * 2); ctx.fill();
      }

      // 4. Distant island silhouettes on the horizon (with tiny palm tufts)
      const islands = [{ x: 0.12, w: 0.2, h: 0.045 }, { x: 0.86, w: 0.26, h: 0.06 }, { x: 0.68, w: 0.08, h: 0.02 }];
      ctx.fillStyle = '#3b1d4f';
      for (const is of islands) {
        const ix = W * is.x, iw = W * is.w, ih = H * is.h;
        ctx.beginPath();
        ctx.moveTo(ix - iw / 2, hz + 1);
        ctx.bezierCurveTo(ix - iw * 0.3, hz - ih, ix + iw * 0.1, hz - ih * 1.2, ix + iw / 2, hz + 1);
        ctx.closePath(); ctx.fill();
        if (is.w > 0.15) {
          const px = ix - iw * 0.05, py = hz - ih * 0.95;
          ctx.strokeStyle = '#3b1d4f'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(px, py + 4); ctx.quadraticCurveTo(px + 3, py - 10, px + 2, py - 22); ctx.stroke();
          for (let k = 0; k < 5; k++) {
            const a = -Math.PI + k * Math.PI / 4;
            ctx.beginPath(); ctx.moveTo(px + 2, py - 22);
            ctx.quadraticCurveTo(px + 2 + Math.cos(a) * 9, py - 26 + Math.sin(a) * 4, px + 2 + Math.cos(a) * 15, py - 18 + Math.abs(Math.cos(a)) * 6);
            ctx.stroke();
          }
        }
      }

      // 5. Sea: warm reflection at the horizon fading into deep indigo water
      const sea = ctx.createLinearGradient(0, hz, 0, H);
      sea.addColorStop(0, '#f58a5c');
      sea.addColorStop(0.07, '#c4517a');
      sea.addColorStop(0.3, '#5a2f72');
      sea.addColorStop(0.65, '#2c2a62');
      sea.addColorStop(1, '#162447');
      ctx.fillStyle = sea;
      ctx.fillRect(0, hz, W, H - hz);

      // Shimmering sun-path reflection: stacked glints narrowing toward the horizon
      ctx.save();
      for (let i = 0; i < 34; i++) {
        const t = i / 34;
        const y = hz + 3 + Math.pow(t, 1.5) * (H - hz) * 0.85;
        const wBase = sunR * (0.5 + t * 2.4);
        const flick = 0.5 + 0.5 * Math.sin(now * 3.1 + i * 2.3);
        const off = Math.sin(now * 1.3 + i) * wBase * 0.25;
        ctx.globalAlpha = (1 - t) * 0.75 * flick + 0.08;
        ctx.fillStyle = i % 3 === 0 ? '#fff1c4' : '#ffb067';
        ctx.fillRect(sunX - wBase / 2 + off, y, wBase * (0.4 + 0.6 * flick), 2 + t * 3);
      }
      // Scattered wave glints across the bay
      for (let i = 0; i < 70; i++) {
        const gx = _beachRand(i + 3000) * W;
        const gy = hz + 6 + _beachRand(i + 3100) * (H - hz);
        const tw = 0.5 + 0.5 * Math.sin(now * 2 + i * 1.9);
        ctx.globalAlpha = tw * 0.35;
        ctx.fillStyle = '#ffc9a3';
        ctx.fillRect(gx + Math.sin(now + i) * 6, gy, 10 + (gy - hz) * 0.03, 1.5);
      }
      ctx.restore();

      // 6. A few gulls gliding past
      ctx.save();
      ctx.strokeStyle = '#2a1238';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const span = W + 200;
        const gx = ((now * (22 + i * 7) + i * 330) % span) - 100;
        const gy = hz * (0.3 + i * 0.12) + Math.sin(now * 0.8 + i * 2) * 10;
        const flap = Math.sin(now * 5 + i) * 3;
        const s = 1 - i * 0.2;
        ctx.beginPath();
        ctx.moveTo(gx - 10 * s, gy - 2 * s + flap);
        ctx.quadraticCurveTo(gx - 4 * s, gy - 6 * s, gx, gy);
        ctx.quadraticCurveTo(gx + 4 * s, gy - 6 * s, gx + 10 * s, gy - 2 * s + flap);
        ctx.stroke();
      }
      ctx.restore();
    }

    // --------------------------------------------------------------------------
    // SANDBAR FLOOR, SHALLOWS & SURF (world space, drawn under everything)
    // --------------------------------------------------------------------------
    function _beachRing(ctx, scale, z, wobble, phase) {
      const segs = 72;
      ctx.beginPath();
      for (let i = 0; i <= segs; i++) {
        const ang = (i / segs) * Math.PI * 2;
        const r = getArenaRadiusAtAngle(ang) * scale + (wobble ? Math.sin(ang * 14 + phase) * wobble : 0);
        const p = toIso(Math.cos(ang) * r, Math.sin(ang) * r, z);
        if (i === 0) ctx.moveTo(p.isoX, p.isoY); else ctx.lineTo(p.isoX, p.isoY);
      }
      ctx.closePath();
    }

    function _isoCircle(ctx, r) {
      ctx.beginPath();
      for (let i = 0; i <= 48; i++) {
        const a = (i / 48) * Math.PI * 2;
        const p = toIso(Math.cos(a) * r, Math.sin(a) * r, 0);
        if (i === 0) ctx.moveTo(p.isoX, p.isoY); else ctx.lineTo(p.isoX, p.isoY);
      }
      ctx.closePath();
    }

    function drawSunsetBeachArena(ctx) {
      const now = Date.now() * 0.001;

      // 1. Shallow lagoon water around the sandbar (turquoise turning violet as it deepens)
      ctx.save();
      // Many faint stacked layers = a soft gradient that melts into the open sea (no hard outer edge)
      const layers = 12;
      for (let k = 0; k < layers; k++) {
        const u = k / (layers - 1);            // 0 = far out, 1 = right at the shore
        const scale = 1.62 - u * 0.56;
        const r = Math.round(60 + u * 50), g = Math.round(90 + u * 100), bl = Math.round(140 + u * 45);
        ctx.fillStyle = `rgba(${r}, ${g}, ${bl}, ${0.05 + u * 0.09})`;
        _beachRing(ctx, scale, -4, 0, 0); ctx.fill();
      }
      // Warm sky reflection shimmer on the shallows
      ctx.strokeStyle = 'rgba(255, 170, 120, 0.14)';
      ctx.lineWidth = 3;
      _beachRing(ctx, 1.2, -4, 8, now * 0.6);
      ctx.stroke();

      // 2. Incoming surf lines rolling toward the shore
      for (let k = 0; k < 3; k++) {
        const t = (now * 0.13 + k / 3) % 1;
        const s = 1.32 - t * 0.3;
        ctx.globalAlpha = Math.sin(t * Math.PI) * 0.7;
        ctx.strokeStyle = '#fff1e8';
        ctx.lineWidth = 2.6 + (1 - t) * 1.2;
        _beachRing(ctx, s, -3, 10, now * 1.4 + k);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // 3. Wet sand band, shimmering with the sunset
      ctx.fillStyle = '#9c5e57';
      _beachRing(ctx, 1.03, 0, 0, 0); ctx.fill();
      ctx.strokeStyle = 'rgba(255, 175, 140, 0.35)';
      ctx.lineWidth = 9;
      _beachRing(ctx, 0.985, 0, 4, now * 0.8); ctx.stroke();

      // 4. Dry sand: warm peach center fading to rosy-amber edges
      const c = toIso(0, 0, 0);
      const sand = ctx.createRadialGradient(c.isoX, c.isoY, 30, c.isoX, c.isoY, 760);
      sand.addColorStop(0, '#f4c08e');
      sand.addColorStop(0.55, '#e3a273');
      sand.addColorStop(1, '#c47b62');
      ctx.fillStyle = sand;
      _beachRing(ctx, 0.95, 0, 6, 0.7); ctx.fill();

      // Lacy foam where the water meets the sand (washes in and out)
      const wash = Math.sin(now * 0.9) * 0.012;
      ctx.strokeStyle = 'rgba(255, 248, 240, 0.85)';
      ctx.lineWidth = 4;
      _beachRing(ctx, 1.035 + wash, 0, 7, now * 2.1); ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 248, 240, 0.4)';
      ctx.lineWidth = 2;
      _beachRing(ctx, 1.06 + wash, 0, 9, now * 2.1 + 1.5); ctx.stroke();

      // 5. Wind ripples in the sand
      ctx.lineCap = 'round';
      for (const rp of BEACH_RIPPLES) {
        const cs = Math.cos(rp.rot), sn = Math.sin(rp.rot);
        const a = toIso(rp.x - cs * rp.len / 2, rp.y - sn * rp.len / 2, 0);
        const b = toIso(rp.x + cs * rp.len / 2, rp.y + sn * rp.len / 2, 0);
        const m = toIso(rp.x - sn * 6, rp.y + cs * 6, 0);
        ctx.strokeStyle = 'rgba(176, 106, 82, 0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(a.isoX, a.isoY); ctx.quadraticCurveTo(m.isoX, m.isoY, b.isoX, b.isoY); ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 222, 185, 0.45)';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(a.isoX, a.isoY - 2); ctx.quadraticCurveTo(m.isoX, m.isoY - 2, b.isoX, b.isoY - 2); ctx.stroke();
      }

      // 6. Sun-sigil dueling ring raked into the sand at the center
      const groove = (r, w) => {
        ctx.strokeStyle = 'rgba(160, 92, 74, 0.65)'; ctx.lineWidth = w;
        _isoCircle(ctx, r); ctx.stroke();
        ctx.save(); ctx.translate(0, -1.6);
        ctx.strokeStyle = 'rgba(255, 220, 182, 0.55)'; ctx.lineWidth = w * 0.45;
        _isoCircle(ctx, r); ctx.stroke();
        ctx.restore();
      };
      groove(335, 4);
      groove(120, 3.5);
      groove(60, 2.5);
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        const r1 = 140, r2 = k % 2 ? 205 : 255;
        const p1 = toIso(Math.cos(a) * r1, Math.sin(a) * r1, 0);
        const p2 = toIso(Math.cos(a) * r2, Math.sin(a) * r2, 0);
        ctx.strokeStyle = 'rgba(160, 92, 74, 0.55)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(p1.isoX, p1.isoY); ctx.lineTo(p2.isoX, p2.isoY); ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 220, 182, 0.5)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(p1.isoX, p1.isoY - 1.6); ctx.lineTo(p2.isoX, p2.isoY - 1.6); ctx.stroke();
      }
      // Ring of half-buried shells along the outer groove
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * Math.PI * 2 + 0.13;
        const p = toIso(Math.cos(a) * 335, Math.sin(a) * 335, 0);
        ctx.fillStyle = k % 2 ? '#fde9d9' : '#f7b9a8';
        ctx.beginPath(); ctx.ellipse(p.isoX, p.isoY, 5.5, 3, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(120, 64, 60, 0.6)'; ctx.lineWidth = 1; ctx.stroke();
      }

      // 7. Scattered shells & starfish
      for (const sh of BEACH_SHELLS) {
        const p = toIso(sh.x, sh.y, 0);
        ctx.save();
        ctx.translate(p.isoX, p.isoY);
        ctx.scale(sh.s, sh.s * 0.6);
        ctx.rotate(sh.rot);
        if (sh.kind === 0) {
          // starfish
          ctx.fillStyle = '#ff7a59';
          ctx.beginPath();
          for (let k = 0; k < 10; k++) {
            const r = k % 2 ? 3.2 : 9, a = k * Math.PI / 5;
            if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          }
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = '#a63e3a'; ctx.lineWidth = 1.2; ctx.stroke();
        } else if (sh.kind === 1) {
          // scallop
          ctx.fillStyle = '#ffe2cc';
          ctx.beginPath(); ctx.moveTo(0, 5); ctx.arc(0, 5, 8, Math.PI * 1.1, Math.PI * 1.9); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = '#c28470'; ctx.lineWidth = 1;
          ctx.stroke();
          ctx.beginPath();
          for (let k = -2; k <= 2; k++) { ctx.moveTo(0, 5); ctx.lineTo(k * 2.6, -2); }
          ctx.stroke();
        } else if (sh.kind === 2) {
          // spiral conch
          ctx.fillStyle = '#f2c9a5';
          ctx.beginPath(); ctx.ellipse(0, 0, 8, 4.5, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#9e6150'; ctx.lineWidth = 1.1; ctx.stroke();
          ctx.beginPath(); ctx.arc(-3, 0, 2.6, 0, Math.PI * 1.6); ctx.stroke();
        } else {
          // pebble
          ctx.fillStyle = '#8b6a78';
          ctx.beginPath(); ctx.ellipse(0, 0, 5, 3.6, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255, 190, 150, 0.6)';
          ctx.beginPath(); ctx.ellipse(1.2, -1, 2, 1.2, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
      ctx.restore();
    }

    // --------------------------------------------------------------------------
    // LANDMARK OBSTACLES: PALMS, TIDE-POOL ROCKS & A BEACHED ROWBOAT
    // --------------------------------------------------------------------------
    function _beachShadow(ctx, rx, ry, ox = 0, oy = 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(70, 24, 60, 0.32)';
      ctx.beginPath(); ctx.ellipse(ox, oy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    function drawBeachObstacle(ctx, obs) {
      const b = toIso(obs.x, obs.y, 0);
      const t = Date.now() * 0.001;
      const isFront = (obs.x + obs.y) > 450;
      ctx.save();
      ctx.translate(b.isoX, b.isoY);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      if (obs.kind === 'PALM') drawBeachPalm(ctx, obs, t, isFront);
      else if (obs.kind === 'TIDE_ROCKS') drawBeachRocks(ctx, obs, t);
      else if (obs.kind === 'ROWBOAT') drawBeachRowboat(ctx, obs, t);
      ctx.restore();
    }

    function drawBeachPalm(ctx, obs, t, isFront) {
      const lean = obs.lean || 0.3;
      _beachShadow(ctx, 62, 15, 26, 10);
      // sand mound
      ctx.fillStyle = '#d99a72';
      ctx.beginPath(); ctx.ellipse(0, 0, 32, 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255, 214, 170, 0.6)';
      ctx.beginPath(); ctx.ellipse(4, -3, 18, 5, 0, 0, Math.PI * 2); ctx.fill();

      if (isFront) ctx.globalAlpha = 0.72;
      const topX = lean * 70, topY = -235;
      const ctrlX = lean * 6, ctrlY = -125;
      const pt = (u) => ({
        x: (1 - u) * (1 - u) * 0 + 2 * (1 - u) * u * ctrlX + u * u * topX,
        y: 2 * (1 - u) * u * ctrlY + u * u * topY
      });
      // Ringed trunk built from overlapping segments (back-lit: dark with an orange rim)
      const N = 12;
      for (let i = 0; i < N; i++) {
        const p0 = pt(i / N), p1 = pt((i + 1) / N);
        const w0 = 15 - i * 0.55, w1 = 15 - (i + 1) * 0.55;
        ctx.fillStyle = i % 2 ? '#4a2b22' : '#5a3628';
        ctx.beginPath();
        ctx.moveTo(p0.x - w0 / 2, p0.y); ctx.lineTo(p1.x - w1 / 2 - 1.5, p1.y);
        ctx.lineTo(p1.x + w1 / 2 + 1.5, p1.y); ctx.lineTo(p0.x + w0 / 2, p0.y);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#2b1416'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(p1.x - w1 / 2 - 1.5, p1.y); ctx.lineTo(p1.x + w1 / 2 + 1.5, p1.y); ctx.stroke();
        ctx.strokeStyle = beachRim(0.85); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(p0.x + w0 / 2 - 1, p0.y); ctx.lineTo(p1.x + w1 / 2, p1.y); ctx.stroke();
      }
      // Coconuts
      [[-6, 8], [5, 9], [-1, 14]].forEach(([dx, dy]) => {
        ctx.fillStyle = '#3d2419';
        ctx.beginPath(); ctx.arc(topX + dx, topY + dy, 6.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = beachRim(0.5);
        ctx.beginPath(); ctx.arc(topX + dx + 2, topY + dy - 2, 2.2, 0, Math.PI * 2); ctx.fill();
      });
      // Fronds: drooping feathered leaves swaying in the sea breeze
      const fronds = 9;
      for (let i = 0; i < fronds; i++) {
        const base = -Math.PI + (i / (fronds - 1)) * Math.PI;
        const a = base + Math.sin(t * 1.3 + i * 0.7 + obs.x) * 0.06;
        const len = 92 + (i % 3) * 14;
        const dx = Math.cos(a), dy = Math.sin(a);
        const tip = { x: topX + dx * len, y: topY + dy * len * 0.45 + 40 + Math.abs(dx) * 22 };
        const ctrl = { x: topX + dx * len * 0.55, y: topY + dy * len * 0.3 - 22 };
        const nx = -(tip.y - topY), ny = tip.x - topX;
        const nl = Math.hypot(nx, ny) || 1;
        const w = 13;
        ctx.fillStyle = i % 2 ? '#1d4a37' : '#245a40';
        ctx.beginPath();
        ctx.moveTo(topX, topY);
        ctx.quadraticCurveTo(ctrl.x + nx / nl * w, ctrl.y + ny / nl * w, tip.x, tip.y);
        ctx.quadraticCurveTo(ctrl.x - nx / nl * w, ctrl.y - ny / nl * w, topX, topY);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#0f2a20'; ctx.lineWidth = 1.4; ctx.stroke();
        // leaflet notches
        ctx.strokeStyle = '#0f2a20'; ctx.lineWidth = 1;
        ctx.beginPath();
        for (let k = 1; k < 6; k++) {
          const u = k / 6;
          const mx = (1 - u) * (1 - u) * topX + 2 * (1 - u) * u * ctrl.x + u * u * tip.x;
          const my = (1 - u) * (1 - u) * topY + 2 * (1 - u) * u * ctrl.y + u * u * tip.y;
          const ww = w * (1 - u) * 0.9;
          ctx.moveTo(mx, my); ctx.lineTo(mx + nx / nl * ww, my + ny / nl * ww + 3);
          ctx.moveTo(mx, my); ctx.lineTo(mx - nx / nl * ww, my - ny / nl * ww + 3);
        }
        ctx.stroke();
        // sunset rim light along the midrib
        ctx.strokeStyle = beachRim(0.75); ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(topX, topY); ctx.quadraticCurveTo(ctrl.x, ctrl.y, tip.x, tip.y); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    function drawBeachRocks(ctx, obs, t) {
      _beachShadow(ctx, 70, 20, 10, 8);
      // tide pool in front of the rocks
      ctx.save();
      ctx.translate(26, 16);
      ctx.fillStyle = '#4f8fa6';
      ctx.beginPath(); ctx.ellipse(0, 0, 30, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#8c5a52'; ctx.lineWidth = 2.5; ctx.stroke();
      const sh = 0.5 + 0.5 * Math.sin(t * 2);
      ctx.fillStyle = beachRim(0.35 + sh * 0.25);
      ctx.beginPath(); ctx.ellipse(-6, -3, 14, 3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff7a59';
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const r = k % 2 ? 2.2 : 6, a = k * Math.PI / 5 + 0.3;
        const x = 12 + Math.cos(a) * r, y = 2 + Math.sin(a) * r * 0.6;
        if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath(); ctx.fill();
      ctx.restore();

      const boulder = (x, y, rx, ry) => {
        ctx.fillStyle = '#3f3150';
        ctx.beginPath();
        ctx.moveTo(x - rx, y);
        ctx.bezierCurveTo(x - rx, y - ry * 1.3, x + rx * 0.6, y - ry * 1.5, x + rx, y - ry * 0.3);
        ctx.quadraticCurveTo(x + rx * 0.9, y + ry * 0.35, x, y + ry * 0.3);
        ctx.quadraticCurveTo(x - rx * 0.8, y + ry * 0.3, x - rx, y);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#1e1428'; ctx.lineWidth = 2.2; ctx.stroke();
        // lit face (sun behind-right)
        ctx.fillStyle = isNightNow() ? '#55557e' : '#7a4d68';
        ctx.beginPath();
        ctx.moveTo(x + rx * 0.05, y - ry * 1.15);
        ctx.bezierCurveTo(x + rx * 0.6, y - ry * 1.3, x + rx * 0.95, y - ry * 0.7, x + rx * 0.9, y - ry * 0.25);
        ctx.quadraticCurveTo(x + rx * 0.4, y - ry * 0.5, x + rx * 0.05, y - ry * 1.15);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = beachRim(0.85); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x - rx * 0.2, y - ry * 1.2); ctx.quadraticCurveTo(x + rx * 0.5, y - ry * 1.45, x + rx * 0.92, y - ry * 0.5); ctx.stroke();
        // barnacle dots
        ctx.fillStyle = '#d8c3b8';
        for (let k = 0; k < 4; k++) {
          ctx.beginPath(); ctx.arc(x - rx * 0.5 + k * rx * 0.25, y - ry * 0.2 + (k % 2) * 3, 1.4, 0, Math.PI * 2); ctx.fill();
        }
      };
      boulder(-26, 0, 30, 34);
      boulder(14, 6, 26, 26);
      boulder(-2, 14, 18, 14);
      // seaweed draped over the rocks
      ctx.strokeStyle = '#2f6b45'; ctx.lineWidth = 3;
      for (let k = 0; k < 3; k++) {
        const sx = -30 + k * 18, sw = Math.sin(t * 1.5 + k) * 2;
        ctx.beginPath(); ctx.moveTo(sx, -28 + k * 8); ctx.quadraticCurveTo(sx + 4 + sw, -12 + k * 6, sx + sw, 4 + k * 4); ctx.stroke();
      }
    }

    function drawBeachRowboat(ctx, obs, t) {
      _beachShadow(ctx, 78, 20, 6, 10);
      ctx.save();
      ctx.rotate(-0.38);
      // hull (outer planks)
      ctx.fillStyle = '#6b3d2c';
      ctx.beginPath();
      ctx.moveTo(-72, -6);
      ctx.quadraticCurveTo(-40, 26, 20, 24);
      ctx.quadraticCurveTo(66, 20, 76, -10);
      ctx.quadraticCurveTo(10, -2, -72, -6);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#2a1410'; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.strokeStyle = '#4e2a1f'; ctx.lineWidth = 1.4;
      for (let k = 1; k < 4; k++) {
        ctx.beginPath(); ctx.moveTo(-70 + k * 4, -4 + k * 6); ctx.quadraticCurveTo(0, 6 + k * 6, 72 - k * 3, -8 + k * 6); ctx.stroke();
      }
      // painted stripe
      ctx.strokeStyle = '#2f7f8f'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(-68, -2); ctx.quadraticCurveTo(0, 8, 72, -6); ctx.stroke();
      // interior
      ctx.fillStyle = '#a8693f';
      ctx.beginPath();
      ctx.moveTo(-66, -8);
      ctx.quadraticCurveTo(0, -20, 70, -12);
      ctx.quadraticCurveTo(10, -1, -66, -8);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#2a1410'; ctx.lineWidth = 2; ctx.stroke();
      // gunwale rim light
      ctx.strokeStyle = beachRim(0.9); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-66, -8); ctx.quadraticCurveTo(0, -20, 70, -12); ctx.stroke();
      // bench seats
      ctx.fillStyle = '#7d4a2f';
      [-24, 22].forEach(x => { ctx.fillRect(x - 4, -14, 8, 9); ctx.strokeStyle = '#2a1410'; ctx.lineWidth = 1.2; ctx.strokeRect(x - 4, -14, 8, 9); });
      // oar lying across, coiled rope
      ctx.strokeStyle = '#c99060'; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(-44, -30); ctx.lineTo(56, 2); ctx.stroke();
      ctx.fillStyle = '#c99060';
      ctx.beginPath(); ctx.ellipse(62, 4, 11, 4.5, 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#2a1410'; ctx.lineWidth = 1.3; ctx.stroke();
      ctx.strokeStyle = '#e8d2a8'; ctx.lineWidth = 2;
      for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.ellipse(-48, -6, 8 - k * 2.4, 3.6 - k, 0, 0, Math.PI * 2); ctx.stroke(); }
      ctx.restore();
    }

    // --------------------------------------------------------------------------
    // TIKI TORCHES (shoreline props, depth-sorted with fighters)
    // --------------------------------------------------------------------------
    function getBeachTikiPositions() {
      return BEACH_TIKIS.map(tk => {
        const r = getArenaRadiusAtAngle(tk.ang) - 20;
        return { x: Math.cos(tk.ang) * r, y: Math.sin(tk.ang) * r, idx: tk.idx };
      });
    }

    function drawTikiTorch(ctx, tk) {
      const base = toIso(tk.x, tk.y, 0);
      const top = toIso(tk.x, tk.y, 92);
      const isFront = (tk.x + tk.y) > 450;
      const t = Date.now() * 0.008 + tk.idx * 1.7;
      ctx.save();
      // warm light pool on the sand
      ctx.save();
      ctx.translate(base.isoX, base.isoY); ctx.scale(1, 0.5);
      const poolR = isNightNow() ? 120 : 80;
      const pool = ctx.createRadialGradient(0, 0, 4, 0, 0, poolR);
      pool.addColorStop(0, isNightNow() ? 'rgba(255, 190, 100, 0.6)' : 'rgba(255, 190, 100, 0.35)');
      pool.addColorStop(1, 'rgba(255, 120, 60, 0)');
      ctx.fillStyle = pool;
      ctx.beginPath(); ctx.arc(0, 0, poolR, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      if (isFront) ctx.globalAlpha = 0.72;
      // bamboo pole with lashings
      ctx.strokeStyle = '#2a160e'; ctx.lineWidth = 9; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(base.isoX, base.isoY); ctx.lineTo(top.isoX, top.isoY + 10); ctx.stroke();
      ctx.strokeStyle = '#8a5a32'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(base.isoX, base.isoY); ctx.lineTo(top.isoX, top.isoY + 10); ctx.stroke();
      ctx.strokeStyle = '#3e2716'; ctx.lineWidth = 2;
      for (let k = 1; k < 4; k++) {
        const y = base.isoY + (top.isoY - base.isoY) * k / 4;
        ctx.beginPath(); ctx.moveTo(base.isoX - 3.5, y); ctx.lineTo(base.isoX + 3.5, y); ctx.stroke();
      }
      // woven torch cup
      ctx.fillStyle = '#5b3a20';
      ctx.beginPath();
      ctx.moveTo(top.isoX - 9, top.isoY - 6); ctx.lineTo(top.isoX + 9, top.isoY - 6);
      ctx.lineTo(top.isoX + 5, top.isoY + 12); ctx.lineTo(top.isoX - 5, top.isoY + 12);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#1e1008'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.strokeStyle = '#a8763e'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(top.isoX - 8, top.isoY - 1); ctx.lineTo(top.isoX + 8, top.isoY - 1);
      ctx.moveTo(top.isoX - 6.5, top.isoY + 5); ctx.lineTo(top.isoX + 6.5, top.isoY + 5); ctx.stroke();
      // flame
      const fl = Math.sin(t) * 3, fl2 = Math.cos(t * 1.3) * 2;
      const glow = ctx.createRadialGradient(top.isoX, top.isoY - 16, 2, top.isoX, top.isoY - 16, 34);
      glow.addColorStop(0, 'rgba(255, 240, 200, 0.9)');
      glow.addColorStop(0.4, 'rgba(255, 160, 60, 0.45)');
      glow.addColorStop(1, 'rgba(255, 90, 40, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(top.isoX, top.isoY - 16, 34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff7a2f';
      ctx.beginPath();
      ctx.moveTo(top.isoX - 8, top.isoY - 6);
      ctx.quadraticCurveTo(top.isoX - 10, top.isoY - 24, top.isoX + fl, top.isoY - 38 + fl2);
      ctx.quadraticCurveTo(top.isoX + 10, top.isoY - 24, top.isoX + 8, top.isoY - 6);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd36b';
      ctx.beginPath();
      ctx.moveTo(top.isoX - 4, top.isoY - 6);
      ctx.quadraticCurveTo(top.isoX - 5, top.isoY - 18, top.isoX + fl * 0.6, top.isoY - 27 + fl2);
      ctx.quadraticCurveTo(top.isoX + 5, top.isoY - 18, top.isoX + 4, top.isoY - 6);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    // Ambient particles for the beach: drifting warm sun-motes and sea-spray glints
    function drawBeachMote(ctx, pet) {
      const glowR = pet.size * 1.8;
      const pulse = 0.5 + 0.5 * Math.sin(Date.now() * 0.004 + pet.x * 0.05);
      const g = ctx.createRadialGradient(0, 0, 0.4, 0, 0, glowR);
      if (isNightNow()) {
        // bioluminescent sea-spray sparkles
        g.addColorStop(0, `rgba(200, 255, 255, ${0.75 * pulse + 0.2})`);
        g.addColorStop(0.5, `rgba(80, 220, 255, ${0.4 * pulse})`);
        g.addColorStop(1, 'rgba(60, 160, 255, 0)');
      } else if (Math.abs(Math.round(pet.size * 10)) % 3 === 0) {
        g.addColorStop(0, `rgba(255, 255, 255, ${0.7 * pulse + 0.2})`);
        g.addColorStop(1, 'rgba(180, 230, 255, 0)');
      } else {
        g.addColorStop(0, `rgba(255, 226, 160, ${0.65 * pulse + 0.2})`);
        g.addColorStop(0.5, `rgba(255, 150, 90, ${0.35 * pulse})`);
        g.addColorStop(1, 'rgba(255, 120, 80, 0)');
      }
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, glowR, 0, Math.PI * 2); ctx.fill();
    }
