    // ============================================================================
    // 12L. CELESTIAL SHRINE DETAIL PASS
    //   Weathered flagstones, petal drifts, light pools, living moat (koi, lilies),
    //   stone lanterns (tōrō), bronze incense censer and richer torii pillars.
    // ============================================================================
    function _shRand(seed) {
      const x = Math.sin(seed * 78.233 + 12.9898) * 43758.5453;
      return x - Math.floor(x);
    }

    function _isoPoly(ctx, pts, z = 0) {
      ctx.beginPath();
      pts.forEach((pt, i) => {
        const p = toIso(pt[0], pt[1], z);
        if (i === 0) ctx.moveTo(p.isoX, p.isoY); else ctx.lineTo(p.isoX, p.isoY);
      });
      ctx.closePath();
    }

    function _isoLine(ctx, ax, ay, bx, by, z = 0) {
      const a = toIso(ax, ay, z), b = toIso(bx, by, z);
      ctx.moveTo(a.isoX, a.isoY); ctx.lineTo(b.isoX, b.isoY);
    }

    // --------------------------------------------------------------------------
    // FLAGSTONES: per-tile tone, bevels, wear, chips and moss in the grout
    // (called right after the courtyard floor fill, inside its clip)
    // --------------------------------------------------------------------------
    function drawShrineFlagstoneDetail(ctx) {
      const W2 = SHRINE_HALF_W, H2 = SHRINE_HALF_H;
      const TW = 160, TH = 155;
      let i = 0;
      for (let gx = -W2; gx < W2; gx += TW) {
        for (let gy = -H2; gy < H2; gy += TH) {
          i++;
          const x0 = gx, x1 = Math.min(W2, gx + TW), y0 = gy, y1 = Math.min(H2, gy + TH);
          const r = _shRand(i);
          // tone variation
          ctx.fillStyle = r < 0.5 ? `rgba(255, 240, 255, ${0.015 + r * 0.06})` : `rgba(0, 0, 0, ${0.03 + (r - 0.5) * 0.12})`;
          _isoPoly(ctx, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
          ctx.fill();
          // bevel: lit back edges, shadowed front edges
          const ins = 5;
          ctx.lineWidth = 2;
          ctx.strokeStyle = 'rgba(200, 180, 255, 0.10)';
          ctx.beginPath();
          _isoLine(ctx, x0 + ins, y1 - ins, x0 + ins, y0 + ins);
          _isoLine(ctx, x0 + ins, y0 + ins, x1 - ins, y0 + ins);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)';
          ctx.beginPath();
          _isoLine(ctx, x1 - ins, y0 + ins, x1 - ins, y1 - ins);
          _isoLine(ctx, x1 - ins, y1 - ins, x0 + ins, y1 - ins);
          ctx.stroke();
          // wear stain
          if (_shRand(i + 100) < 0.45) {
            const cx = x0 + TW * (0.25 + _shRand(i + 200) * 0.5), cy = y0 + TH * (0.25 + _shRand(i + 300) * 0.5);
            const c = toIso(cx, cy, 0);
            ctx.fillStyle = 'rgba(8, 4, 16, 0.10)';
            ctx.beginPath(); ctx.ellipse(c.isoX, c.isoY, 26 + _shRand(i + 400) * 30, 10 + _shRand(i + 500) * 10, 0, 0, Math.PI * 2); ctx.fill();
          }
          // chipped corner
          if (_shRand(i + 600) < 0.35) {
            ctx.fillStyle = 'rgba(6, 3, 12, 0.55)';
            _isoPoly(ctx, [[x1 - 2, y1 - 2], [x1 - 18, y1 - 2], [x1 - 2, y1 - 16]]);
            ctx.fill();
          }
          // fine scratches
          if (_shRand(i + 700) < 0.3) {
            ctx.strokeStyle = 'rgba(10, 6, 20, 0.35)'; ctx.lineWidth = 1;
            const sx = x0 + TW * _shRand(i + 800), sy = y0 + TH * _shRand(i + 900);
            ctx.beginPath(); _isoLine(ctx, sx, sy, sx + 26, sy + 9); _isoLine(ctx, sx + 6, sy + 4, sx + 22, sy + 16); ctx.stroke();
          }
        }
      }
      // moss creeping in the grout near the walls
      for (let k = 0; k < 160; k++) {
        const onX = _shRand(k + 1000) < 0.5;
        let x, y;
        if (onX) { x = -W2 + Math.round(_shRand(k + 1100) * 10) * TW; y = -H2 + _shRand(k + 1200) * 2 * H2; }
        else { y = -H2 + Math.round(_shRand(k + 1300) * 8) * TH; x = -W2 + _shRand(k + 1400) * 2 * W2; }
        const edge = Math.max(Math.abs(x) / W2, Math.abs(y) / H2);
        if (edge < 0.62 && _shRand(k + 1500) < 0.8) continue;
        const p = toIso(x, y, 0);
        ctx.fillStyle = k % 3 ? 'rgba(52, 110, 84, 0.45)' : 'rgba(90, 150, 100, 0.4)';
        ctx.beginPath(); ctx.ellipse(p.isoX, p.isoY, 5 + _shRand(k + 1600) * 7, 2.5 + _shRand(k + 1700) * 2.5, 0, 0, Math.PI * 2); ctx.fill();
      }
    }

    // --------------------------------------------------------------------------
    // FLOOR DECOR: sakura petal drifts + light pools from flames (night)
    // --------------------------------------------------------------------------
    const SHRINE_PETAL_DRIFTS = [
      [-300, 40], [-380, -60], [40, -300], [-60, 380], [300, -30], [380, 70], [20, 300], [-40, -380],
      [-600, -560], [560, -560], [640, 260], [-720, 120], [-200, 560], [260, 560]
    ];
    function drawShrineFloorDecor(ctx) {
      const t = Date.now() * 0.001;
      SHRINE_PETAL_DRIFTS.forEach(([dx, dy], d) => {
        for (let k = 0; k < 22; k++) {
          const s = d * 50 + k;
          const px = dx + (_shRand(s) - 0.5) * 90, py = dy + (_shRand(s + 7) - 0.5) * 64;
          const p = toIso(px, py, 0);
          ctx.save();
          ctx.translate(p.isoX, p.isoY);
          ctx.rotate(_shRand(s + 13) * 6.28);
          ctx.scale(1.9, 1.05);
          ctx.fillStyle = k % 4 === 0 ? '#ffe4ec' : (k % 4 === 1 ? '#fbcfe8' : '#f9a8d4');
          ctx.beginPath();
          ctx.moveTo(0, -4.5); ctx.quadraticCurveTo(4, -1, 0, 4.5); ctx.quadraticCurveTo(-4, -1, 0, -4.5);
          ctx.fill();
          ctx.restore();
        }
      });
      if (!isNightNow()) return;
      // light pools: azure under the pillar wisps, warm under the braziers
      const pools = [];
      for (const pl of SHRINE_PILLARS) if (pl.kind === 'TORII') pools.push({ x: pl.x, y: pl.y, r: 95, c: '56, 189, 248', a: 0.16 });
      for (const pl of SHRINE_PILLARS) if (pl.kind === 'TORO') pools.push({ x: pl.x, y: pl.y, r: 80, c: '255, 190, 110', a: 0.16 });
      const W2 = SHRINE_HALF_W, H2 = SHRINE_HALF_H;
      [[-W2, -H2], [0, -H2], [W2, -H2], [W2, 0], [W2, H2], [0, H2], [-W2, H2], [-W2, 0]].forEach(([x, y]) => pools.push({ x: x * 0.97, y: y * 0.97, r: 120, c: '255, 170, 90', a: 0.14 }));
      for (const pl of pools) {
        const c = toIso(pl.x, pl.y, 0);
        const flick = 1 + Math.sin(t * 7 + pl.x) * 0.05;
        ctx.save();
        ctx.translate(c.isoX, c.isoY); ctx.scale(1, 0.5);
        const g = ctx.createRadialGradient(0, 0, 4, 0, 0, pl.r * 1.4 * flick);
        g.addColorStop(0, `rgba(${pl.c}, ${pl.a})`);
        g.addColorStop(1, `rgba(${pl.c}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(0, 0, pl.r * 1.4 * flick, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    // --------------------------------------------------------------------------
    // LIVING MOAT: koi circling the courtyard, lily pads with lotus, ripples & glints
    // --------------------------------------------------------------------------
    function _moatPoint(s) {
      // rectangle loop through the middle of the moat channel
      const W = SHRINE_HALF_W + 62, H = SHRINE_HALF_H + 62;
      const per = 4 * W + 4 * H;
      let d = ((s % 1) + 1) % 1 * per;
      if (d < 2 * W) return { x: -W + d, y: -H, dx: 1, dy: 0 };
      d -= 2 * W;
      if (d < 2 * H) return { x: W, y: -H + d, dx: 0, dy: 1 };
      d -= 2 * H;
      if (d < 2 * W) return { x: W - d, y: H, dx: -1, dy: 0 };
      d -= 2 * W;
      return { x: -W, y: H - d, dx: 0, dy: -1 };
    }

    function drawShrineMoatLife(ctx) {
      const t = Date.now() * 0.001;
      const z = -21;
      // ripples
      for (let k = 0; k < 14; k++) {
        const ph = (t * 0.35 + k / 14) % 1;
        const mp = _moatPoint(_shRand(k + 2000));
        const c = toIso(mp.x + (_shRand(k + 2100) - 0.5) * 70, mp.y + (_shRand(k + 2200) - 0.5) * 70, z);
        ctx.strokeStyle = `rgba(190, 235, 255, ${0.35 * (1 - ph)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(c.isoX, c.isoY, 6 + ph * 26, (6 + ph * 26) * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
      }
      // lily pads with lotus
      for (let k = 0; k < 16; k++) {
        const mp = _moatPoint(_shRand(k + 2300));
        const bob = Math.sin(t * 1.2 + k) * 2;
        const c = toIso(mp.x + (_shRand(k + 2400) - 0.5) * 80, mp.y + (_shRand(k + 2500) - 0.5) * 80, z);
        ctx.save();
        ctx.translate(c.isoX, c.isoY + bob * 0.3);
        ctx.scale(1, 0.5);
        const r = 10 + _shRand(k + 2600) * 8;
        const notch = _shRand(k + 2700) * 6.28;
        ctx.fillStyle = k % 2 ? '#1f7a4a' : '#2a8f55';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, notch + 0.35, notch + Math.PI * 2 - 0.1); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#0d3b24'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.strokeStyle = 'rgba(160, 230, 170, 0.5)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(notch + 2) * r * 0.8, Math.sin(notch + 2) * r * 0.8); ctx.stroke();
        ctx.restore();
        if (k % 3 === 0) {
          // lotus blossom
          ctx.save();
          ctx.translate(c.isoX + 2, c.isoY - 5 + bob * 0.3);
          for (let pt = 0; pt < 6; pt++) {
            ctx.save();
            ctx.rotate(-1.1 + pt * 0.44);
            ctx.fillStyle = pt % 2 ? '#fbcfe8' : '#f9a8d4';
            ctx.beginPath(); ctx.ellipse(0, -5, 2.6, 6, 0, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }
          ctx.fillStyle = '#fde68a';
          ctx.beginPath(); ctx.arc(0, -1, 2.2, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }
      // koi
      for (let k = 0; k < 7; k++) {
        const s = t * (0.011 + (k % 3) * 0.002) + k / 7;
        const mp = _moatPoint(s);
        const wig = Math.sin(t * 5 + k * 2);
        const side = (_shRand(k + 2800) - 0.5) * 60 + Math.sin(t * 0.7 + k) * 14;
        const px = mp.x - mp.dy * side, py = mp.y + mp.dx * side;
        const head = toIso(px + mp.dx * 14, py + mp.dy * 14, z);
        const tail = toIso(px - mp.dx * 14, py - mp.dy * 14, z);
        const ang = Math.atan2(head.isoY - tail.isoY, head.isoX - tail.isoX);
        const c = toIso(px, py, z);
        ctx.save();
        ctx.translate(c.isoX, c.isoY);
        ctx.rotate(ang);
        ctx.globalAlpha = 0.9;
        // tail fin
        ctx.fillStyle = k % 2 ? '#fb923c' : '#fff7ed';
        ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-18, -5 + wig * 2); ctx.lineTo(-16, 0); ctx.lineTo(-18, 5 + wig * 2); ctx.closePath(); ctx.fill();
        // body
        ctx.fillStyle = k % 3 === 2 ? '#f8fafc' : '#f97316';
        ctx.beginPath(); ctx.ellipse(0, wig * 0.6, 11, 4.2, 0, 0, Math.PI * 2); ctx.fill();
        // pattern patches
        ctx.fillStyle = k % 3 === 2 ? '#ef4444' : '#fff7ed';
        ctx.beginPath(); ctx.ellipse(3, wig * 0.6 - 1, 3.5, 2, 0.3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(20, 10, 30, 0.6)';
        ctx.beginPath(); ctx.arc(8.5, wig * 0.6 - 1.2, 0.9, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      // glints
      for (let k = 0; k < 24; k++) {
        const mp = _moatPoint(_shRand(k + 2900));
        const c = toIso(mp.x + (_shRand(k + 3000) - 0.5) * 90, mp.y + (_shRand(k + 3100) - 0.5) * 90, z);
        const a = Math.max(0, Math.sin(t * 2.2 + k * 2.3));
        ctx.fillStyle = `rgba(230, 245, 255, ${a * 0.7})`;
        ctx.fillRect(c.isoX - 4, c.isoY, 8, 1.4);
      }
    }

    // --------------------------------------------------------------------------
    // PILLAR EXTRAS: contact shadow, lacquer wood grain, gilded highlight, twisted rope
    // --------------------------------------------------------------------------
    function drawShrinePillarShadow(ctx, pil) {
      const b = toIso(pil.x, pil.y, 0);
      ctx.save();
      ctx.translate(b.isoX + 8, b.isoY + 4); ctx.scale(1, 0.5);
      const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 70);
      g.addColorStop(0, 'rgba(5, 2, 10, 0.55)');
      g.addColorStop(1, 'rgba(5, 2, 10, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, 70, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    function drawShrinePillarDetail(ctx, pil, baseIso, topIso) {
      ctx.save();
      // wood grain on the lacquered shaft
      ctx.strokeStyle = 'rgba(60, 8, 8, 0.35)';
      ctx.lineWidth = 1.1;
      for (const k of [-11, -4, 5, 12]) {
        ctx.beginPath();
        ctx.moveTo(baseIso.isoX + k, baseIso.isoY - 22);
        for (let s = 1; s <= 6; s++) {
          const y = baseIso.isoY - 22 + (topIso.isoY + 12 - (baseIso.isoY - 22)) * s / 6;
          ctx.lineTo(baseIso.isoX + k * (1 - s * 0.02) + Math.sin(s * 1.7 + k) * 1.2, y);
        }
        ctx.stroke();
      }
      // glossy gilded highlight streak (lit side)
      const hl = ctx.createLinearGradient(0, baseIso.isoY, 0, topIso.isoY);
      hl.addColorStop(0, 'rgba(255, 220, 200, 0)');
      hl.addColorStop(0.5, 'rgba(255, 230, 210, 0.32)');
      hl.addColorStop(1, 'rgba(255, 220, 200, 0.05)');
      ctx.fillStyle = hl;
      ctx.fillRect(baseIso.isoX + 6, topIso.isoY + 20, 4, baseIso.isoY - topIso.isoY - 42);
      // twisted shimenawa rope texture
      const ropeY = baseIso.isoY - 128;
      ctx.strokeStyle = 'rgba(120, 80, 10, 0.75)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let x = -20; x < 22; x += 5) { ctx.moveTo(baseIso.isoX + x, ropeY + 8.5); ctx.lineTo(baseIso.isoX + x + 4, ropeY + 0.5); }
      ctx.stroke();
      // gold studs on the collar rings
      ctx.fillStyle = '#fff3c4';
      for (const x of [-14, -5, 4, 13]) {
        ctx.beginPath(); ctx.arc(baseIso.isoX + x, baseIso.isoY - 15, 1.3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(topIso.isoX + x, topIso.isoY + 15, 1.3, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // --------------------------------------------------------------------------
    // STONE LANTERN (tōrō) — corner landmark
    // --------------------------------------------------------------------------
    function drawStoneLantern(ctx, obs) {
      const b = toIso(obs.x, obs.y, 0);
      const t = Date.now() * 0.001;
      const isFront = (obs.x + obs.y) > 450;
      const night = isNightNow();
      ctx.save();
      ctx.translate(b.isoX, b.isoY);
      drawShrinePillarShadowAt(ctx, 52);
      if (isFront) ctx.globalAlpha = 0.72;
      const stone = '#6b6478', stoneDark = '#45404f', stoneLight = '#9a92a8', ink = '#140d1e';
      ctx.lineJoin = 'round';
      const box = (w, y, h, top, side, front) => {
        // iso-ish block: front face + right side + top
        ctx.fillStyle = front; ctx.fillRect(-w, y - h, w * 2, h);
        ctx.fillStyle = side;
        ctx.beginPath(); ctx.moveTo(w, y - h); ctx.lineTo(w + w * 0.5, y - h - w * 0.35); ctx.lineTo(w + w * 0.5, y - w * 0.35); ctx.lineTo(w, y); ctx.closePath(); ctx.fill();
        ctx.fillStyle = top;
        ctx.beginPath(); ctx.moveTo(-w, y - h); ctx.lineTo(w, y - h); ctx.lineTo(w + w * 0.5, y - h - w * 0.35); ctx.lineTo(-w + w * 0.5, y - h - w * 0.35); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = 1.6;
        ctx.strokeRect(-w, y - h, w * 2, h);
      };
      box(22, 0, 10, stoneLight, stoneDark, stone);       // base plinth
      box(13, -10, 8, stoneLight, stoneDark, stone);      // step
      // round shaft with rings
      ctx.fillStyle = stone;
      ctx.fillRect(-7, -60, 14, 42);
      ctx.fillStyle = stoneDark; ctx.fillRect(3, -60, 4, 42);
      ctx.strokeStyle = ink; ctx.lineWidth = 1.6; ctx.strokeRect(-7, -60, 14, 42);
      ctx.strokeStyle = stoneLight; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-7, -40); ctx.lineTo(7, -40); ctx.stroke();
      box(17, -60, 7, stoneLight, stoneDark, stone);      // platform (chudai)
      // firebox (hibukuro) with glowing window
      ctx.fillStyle = stone; ctx.fillRect(-13, -91, 26, 24);
      ctx.fillStyle = stoneDark; ctx.fillRect(7, -91, 6, 24);
      const glow = night ? 1 : 0.45;
      const flick = 0.85 + Math.sin(t * 9 + obs.x) * 0.1 + Math.sin(t * 13) * 0.05;
      ctx.fillStyle = `rgba(255, 190, 90, ${0.95 * glow * flick})`;
      ctx.fillRect(-7, -86, 10, 14);
      ctx.fillStyle = `rgba(255, 240, 200, ${0.9 * glow * flick})`;
      ctx.fillRect(-4, -82, 4, 8);
      ctx.strokeStyle = ink; ctx.lineWidth = 1.6; ctx.strokeRect(-13, -91, 26, 24); ctx.strokeRect(-7, -86, 10, 14);
      if (night) {
        const g = ctx.createRadialGradient(-2, -79, 2, -2, -79, 46);
        g.addColorStop(0, 'rgba(255, 200, 110, 0.45)');
        g.addColorStop(1, 'rgba(255, 150, 60, 0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(-2, -79, 46, 0, Math.PI * 2); ctx.fill();
      }
      // curved hipped roof (kasa) with upturned corners
      ctx.fillStyle = stone;
      ctx.beginPath();
      ctx.moveTo(-30, -92); ctx.quadraticCurveTo(-20, -97, -14, -108); ctx.lineTo(18, -108);
      ctx.quadraticCurveTo(26, -97, 38, -94); ctx.quadraticCurveTo(10, -90, -30, -92);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = stoneLight;
      ctx.beginPath(); ctx.moveTo(-14, -108); ctx.lineTo(18, -108); ctx.lineTo(10, -114); ctx.lineTo(-8, -114); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = ink; ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-30, -92); ctx.quadraticCurveTo(-20, -97, -14, -108); ctx.lineTo(-8, -114); ctx.lineTo(10, -114); ctx.lineTo(18, -108);
      ctx.quadraticCurveTo(26, -97, 38, -94); ctx.quadraticCurveTo(10, -90, -30, -92);
      ctx.stroke();
      // finial (hōju)
      ctx.fillStyle = stone;
      ctx.beginPath(); ctx.arc(1, -120, 6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-3, -125); ctx.quadraticCurveTo(1, -134, 5, -125); ctx.fill();
      ctx.strokeStyle = ink; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(1, -120, 6, 0, Math.PI * 2); ctx.stroke();
      // moss & lichen
      ctx.fillStyle = 'rgba(74, 140, 90, 0.75)';
      for (const [x, y, r] of [[-26, -93, 4], [-18, -99, 3], [20, -96, 3.5], [-18, -2, 4], [14, -3, 3], [-6, -58, 3]]) {
        ctx.beginPath(); ctx.ellipse(x, y, r * 1.4, r * 0.7, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    function drawShrinePillarShadowAt(ctx, r) {
      ctx.save();
      ctx.translate(6, 3); ctx.scale(1, 0.5);
      const g = ctx.createRadialGradient(0, 0, 4, 0, 0, r);
      g.addColorStop(0, 'rgba(5, 2, 10, 0.5)');
      g.addColorStop(1, 'rgba(5, 2, 10, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // --------------------------------------------------------------------------
    // BRONZE INCENSE CENSER (jōkōro) — rear landmark with rising smoke
    // --------------------------------------------------------------------------
    function drawShrineCenser(ctx, obs) {
      const b = toIso(obs.x, obs.y, 0);
      const t = Date.now() * 0.001;
      ctx.save();
      ctx.translate(b.isoX, b.isoY);
      drawShrinePillarShadowAt(ctx, 64);
      const ink = '#140d1e';
      // two-tier stone plinth
      ctx.fillStyle = '#4b4458';
      ctx.beginPath(); ctx.ellipse(0, -4, 38, 15, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(-38, -12, 76, 8);
      ctx.fillStyle = '#6b6478';
      ctx.beginPath(); ctx.ellipse(0, -12, 38, 15, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = ink; ctx.lineWidth = 1.8; ctx.stroke();
      // three legs
      ctx.fillStyle = '#3a2a1c';
      for (const x of [-18, 0, 18]) {
        ctx.beginPath(); ctx.moveTo(x - 4, -16); ctx.lineTo(x + 4, -16); ctx.lineTo(x + 2, -30); ctx.lineTo(x - 2, -30); ctx.closePath(); ctx.fill();
        ctx.stroke();
      }
      // bronze cauldron bowl
      const bronze = ctx.createLinearGradient(-30, 0, 30, 0);
      bronze.addColorStop(0, '#3d2a16');
      bronze.addColorStop(0.45, '#8a6232');
      bronze.addColorStop(0.7, '#c99a52');
      bronze.addColorStop(1, '#5a3e20');
      ctx.fillStyle = bronze;
      ctx.beginPath();
      ctx.moveTo(-30, -56); ctx.quadraticCurveTo(-32, -28, 0, -26); ctx.quadraticCurveTo(32, -28, 30, -56);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.stroke();
      // embossed cloud band
      ctx.strokeStyle = 'rgba(245, 197, 66, 0.7)'; ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (let x = -24; x <= 20; x += 11) { ctx.moveTo(x, -42); ctx.arc(x + 4, -42, 4, Math.PI, 0); }
      ctx.stroke();
      // rim + lion-head handles
      ctx.fillStyle = '#c99a52';
      ctx.beginPath(); ctx.ellipse(0, -56, 31, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = ink; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = '#2a1a0c';
      ctx.beginPath(); ctx.ellipse(0, -56, 25, 5.5, 0, 0, Math.PI * 2); ctx.fill();
      for (const sx of [-1, 1]) {
        ctx.strokeStyle = '#8a6232'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(sx * 34, -48, 6, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = ink; ctx.lineWidth = 1.2; ctx.stroke();
      }
      // glowing ash + incense sticks
      ctx.fillStyle = 'rgba(255, 140, 60, 0.6)';
      ctx.beginPath(); ctx.ellipse(0, -56, 16, 3.5, 0, 0, Math.PI * 2); ctx.fill();
      for (const [x, lean] of [[-8, -0.12], [-2, 0.05], [5, 0.15], [10, -0.05]]) {
        const tx = x + lean * 26, ty = -84;
        ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(x, -56); ctx.lineTo(tx, ty); ctx.stroke();
        ctx.fillStyle = '#ffb347';
        ctx.beginPath(); ctx.arc(tx, ty, 1.8 + Math.sin(t * 6 + x) * 0.4, 0, Math.PI * 2); ctx.fill();
      }
      // rising smoke wisps
      ctx.lineCap = 'round';
      for (let w = 0; w < 3; w++) {
        const x0 = -4 + w * 6;
        ctx.strokeStyle = `rgba(226, 222, 240, ${0.28 - w * 0.05})`;
        ctx.lineWidth = 5 - w;
        ctx.beginPath();
        ctx.moveTo(x0, -86);
        for (let s = 1; s <= 10; s++) {
          const y = -86 - s * 13;
          const x = x0 + Math.sin(t * 1.3 + s * 0.6 + w * 2) * (3 + s * 1.6) + s * 1.2;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
