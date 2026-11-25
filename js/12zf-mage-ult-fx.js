    // ============================================================================
    // 12ZF. MAGE ULTIMATE "Astral Ascension" — readable visuals (drawing only).
    //   Cast (ULT_MAGE): an astral sigil opens under the mage, a pillar of light rises.
    //   Burst (frame of the push): a bright floor shockwave races out to the push radius with a dome edge and
    //   radial light rays, so you SEE who it reaches; every enemy it hits shows an impact flare and wind/astral
    //   streaks while flying back (opp.mageBlastFrame, set by 08c).
    //   Buff (8 s): rotating sigil ring under the feet that empties as the buff runs out, astral wings of light
    //   behind the shoulders, glowing staff-hand trail of stars, and speed streaks while moving.
    //   Everything is derived from sim state (stateTimer, ultMageTimer, mageBlastFrame): nothing here changes it.
    // ============================================================================
    const _MU_TAU = Math.PI * 2;
    function _muRgba(hex, a) {
      const h = (hex || '#38bdf8').replace('#', '');
      const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h.slice(0, 6), 16);
      return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
    }
    // iso ellipse for a floor circle of world radius R around (x, y)
    function _muFloorRing(ctx, x, y, R) {
      const c = toIso(x, y, 0);
      ctx.beginPath(); ctx.ellipse(c.isoX, c.isoY, R * COS30 * 1.414, R * SIN30 * 1.414, 0, 0, _MU_TAU);
    }
    function _muSigil(ctx, x, y, R, rot, col, alpha, fill) {
      const c = toIso(x, y, 0);
      ctx.save(); ctx.translate(c.isoX, c.isoY); ctx.scale(COS30 * 1.414, SIN30 * 1.414);
      ctx.globalAlpha = alpha; ctx.strokeStyle = col; ctx.lineCap = 'round';
      if (fill) {
        const g = ctx.createRadialGradient(0, 0, R * 0.1, 0, 0, R);
        g.addColorStop(0, _muRgba(col, 0.35 * fill)); g.addColorStop(1, _muRgba(col, 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, _MU_TAU); ctx.fill();
      }
      ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(0, 0, R, 0, _MU_TAU); ctx.stroke();
      ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0, 0, R * 0.78, 0, _MU_TAU); ctx.stroke();
      ctx.rotate(rot);
      ctx.lineWidth = 1.4; ctx.beginPath();                                  // 8-point astral star
      for (let k = 0; k <= 16; k++) { const a = k * _MU_TAU / 16, r = k % 2 ? R * 0.34 : R * 0.76; ctx[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
      ctx.stroke();
      for (let k = 0; k < 8; k++) {                                          // rune ticks between the rings
        const a = k * _MU_TAU / 8 + 0.2;
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * R * 0.82, Math.sin(a) * R * 0.82); ctx.lineTo(Math.cos(a) * R * 0.95, Math.sin(a) * R * 0.95); ctx.stroke();
        ctx.beginPath(); ctx.arc(Math.cos(a + 0.39) * R * 0.88, Math.sin(a + 0.39) * R * 0.88, R * 0.025, 0, _MU_TAU); ctx.stroke();
      }
      ctx.restore();
    }

    // floor layer (under every fighter): sigils + shockwave
    function drawMageUltFloor(ctx) {
      if (typeof fighters === 'undefined') return;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (const f of fighters) {
        if (!f || !f.config) continue;
        const col = f.config.glowColor || '#38bdf8', t = f.animTime || 0;
        if (f.state === 'ULT_MAGE') {                                        // casting: sigil opens up
          const k = Math.min(1, f.stateTimer / 8);
          _muSigil(ctx, f.x, f.y, 34 + 46 * k, t * 0.06, col, 0.9, 1);
          _muSigil(ctx, f.x, f.y, (34 + 46 * k) * 0.55, -t * 0.09, '#ffffff', 0.7, 0);
        }
        if (f.ultMageTimer > 0) {
          const e = 480 - f.ultMageTimer;                                    // frames since the burst
          if (e < 26) {                                                      // the burst shockwave
            const u = e / 26, R = 30 + (MAGE_ULT_PUSH_RADIUS + 20) * (1 - Math.pow(1 - u, 3));
            const a = 1 - u;
            ctx.lineWidth = 10 * a + 2; ctx.strokeStyle = _muRgba(col, 0.75 * a); _muFloorRing(ctx, f.x, f.y, R); ctx.stroke();
            ctx.lineWidth = 3; ctx.strokeStyle = `rgba(255,255,255,${0.9 * a})`; _muFloorRing(ctx, f.x, f.y, R); ctx.stroke();
            ctx.lineWidth = 2; ctx.strokeStyle = _muRgba(col, 0.5 * a); _muFloorRing(ctx, f.x, f.y, R * 0.72); ctx.stroke();
            const c = toIso(f.x, f.y, 0);                                      // radial light rays along the floor
            ctx.lineWidth = 2.4;
            for (let k = 0; k < 16; k++) {
              const ang = k * _MU_TAU / 16 + 0.1;
              const p0 = toIso(f.x + Math.cos(ang) * R * 0.35, f.y + Math.sin(ang) * R * 0.35, 0), p1 = toIso(f.x + Math.cos(ang) * R, f.y + Math.sin(ang) * R, 0);
              const g = ctx.createLinearGradient(p0.isoX, p0.isoY, p1.isoX, p1.isoY);
              g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, `rgba(255,255,255,${0.8 * a})`);
              ctx.strokeStyle = g; ctx.beginPath(); ctx.moveTo(p0.isoX, p0.isoY); ctx.lineTo(p1.isoX, p1.isoY); ctx.stroke();
            }
            // the dome's front edge, standing up (reads as a wall of force)
            const top = 70 * a + 10;
            ctx.strokeStyle = _muRgba(col, 0.55 * a); ctx.lineWidth = 3;
            ctx.beginPath(); ctx.ellipse(c.isoX, c.isoY - top * 0.5, R * COS30 * 1.414, R * SIN30 * 1.414 + top * 0.5, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
          }
          // the buff: sigil under the feet, its outer ring empties as the 8 s run out
          const left = f.ultMageTimer / 480, fade = Math.min(1, f.ultMageTimer / 30, e / 12);
          _muSigil(ctx, f.x, f.y, 44, t * 0.04, col, 0.55 * fade, 0.6);
          const c = toIso(f.x, f.y, 0);
          ctx.save(); ctx.translate(c.isoX, c.isoY); ctx.scale(COS30 * 1.414, SIN30 * 1.414);
          ctx.strokeStyle = `rgba(255,255,255,${0.85 * fade})`; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.arc(0, 0, 50, -Math.PI / 2, -Math.PI / 2 + _MU_TAU * left); ctx.stroke();
          ctx.restore();
        }
      }
      ctx.restore();
    }

    // fighter layer (after the fighter is drawn): cast pillar, buff wings / aura / speed streaks, blasted enemies
    function drawMageUltFighter(ctx, f, fIso) {
      const col = (f.config && f.config.glowColor) || '#38bdf8', t = f.animTime || 0;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      if (f.state === 'ULT_MAGE') {                                          // pillar of light while casting
        const k = Math.min(1, f.stateTimer / 8), out = f.stateTimer > 8 ? Math.max(0, 1 - (f.stateTimer - 8) / 12) : 1;
        const w = 22 + 18 * k, h = 260;
        const g = ctx.createLinearGradient(0, fIso.isoY - h, 0, fIso.isoY);
        g.addColorStop(0, _muRgba(col, 0)); g.addColorStop(0.6, _muRgba(col, 0.35 * out)); g.addColorStop(1, `rgba(255,255,255,${0.7 * out})`);
        ctx.fillStyle = g; ctx.fillRect(fIso.isoX - w / 2, fIso.isoY - h, w, h);
        ctx.fillStyle = `rgba(255,255,255,${0.5 * out})`; ctx.fillRect(fIso.isoX - w * 0.15, fIso.isoY - h, w * 0.3, h);
      }
      if (f.ultMageTimer > 0) {
        const e = 480 - f.ultMageTimer, fade = Math.min(1, f.ultMageTimer / 30, e / 10);
        const pulse = 0.75 + 0.25 * Math.sin(t * 0.18);
        const cx = fIso.isoX, cy = fIso.isoY - 62;
        // body aura
        const g = ctx.createRadialGradient(cx, cy, 8, cx, cy, 95);
        g.addColorStop(0, _muRgba(col, 0.32 * fade * pulse)); g.addColorStop(1, _muRgba(col, 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy, 70, 100, 0, 0, _MU_TAU); ctx.fill();
        // astral wings of light behind the shoulders (gently flapping)
        const flap = Math.sin(t * 0.08) * 0.12;
        for (const s of [-1, 1]) {
          for (let k = 0; k < 4; k++) {
            const ang = -Math.PI / 2 + s * (0.55 + k * 0.32 + flap), L = 62 - k * 9;
            const bx = cx + s * 6, by = cy - 20;
            const tx = bx + Math.cos(ang) * L, ty = by + Math.sin(ang) * L * 0.9;
            const lg = ctx.createLinearGradient(bx, by, tx, ty);
            lg.addColorStop(0, _muRgba(col, 0.05)); lg.addColorStop(1, `rgba(255,255,255,${0.55 * fade})`);
            ctx.strokeStyle = lg; ctx.lineWidth = 5 - k; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo((bx + tx) / 2 + s * 10, (by + ty) / 2 + 12, tx, ty); ctx.stroke();
          }
        }
        // three star shards orbiting (front half drawn bigger = depth)
        for (let k = 0; k < 3; k++) {
          const a = t * 0.07 + k * _MU_TAU / 3, front = Math.sin(a) > 0;
          const sx = cx + Math.cos(a) * 42, sy = cy + 10 + Math.sin(a) * 14, r = front ? 4.2 : 2.8;
          ctx.fillStyle = `rgba(255,255,255,${0.95 * fade})`;
          ctx.beginPath(); for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * 0.35 : r * 1.6, aa = i * Math.PI / 4 + t * 0.1; ctx.lineTo(sx + Math.cos(aa) * rr, sy + Math.sin(aa) * rr); } ctx.closePath(); ctx.fill();
          for (let q = 1; q <= 4; q++) {                                      // little trail behind each shard
            const aq = a - q * 0.12;
            ctx.fillStyle = _muRgba(col, (0.5 - q * 0.1) * fade);
            ctx.beginPath(); ctx.arc(cx + Math.cos(aq) * 42, cy + 10 + Math.sin(aq) * 14, r * (1 - q * 0.18), 0, _MU_TAU); ctx.fill();
          }
        }
        // +40% speed: light streaks trailing behind while moving
        const sp = Math.hypot(f.vx || 0, f.vy || 0);
        if (sp > 1.2) {
          const d = toIso(f.x - f.vx, f.y - f.vy, f.z), dx = fIso.isoX - d.isoX, dy = fIso.isoY - d.isoY, m = Math.hypot(dx, dy) || 1;
          const ux = dx / m, uy = dy / m;
          for (let k = 0; k < 5; k++) {
            const oy = -20 - k * 18, len = 30 + sp * 6 + (k % 2) * 14;
            const x0 = fIso.isoX - ux * 12, y0 = fIso.isoY + oy;
            const lg = ctx.createLinearGradient(x0, y0, x0 - ux * len, y0 - uy * len);
            lg.addColorStop(0, `rgba(255,255,255,${0.55 * fade})`); lg.addColorStop(1, _muRgba(col, 0));
            ctx.strokeStyle = lg; ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 - ux * len, y0 - uy * len); ctx.stroke();
          }
        }
      }
      // an enemy blasted by Astral Ascension: impact flare, then wind + star streaks while flying back
      if (f.mageBlastFrame !== undefined && typeof simFrame !== 'undefined') {
        const e = simFrame - f.mageBlastFrame;
        if (e >= 0 && e < 34) {
          const a = 1 - e / 34, bc = f.mageBlastCol || '#38bdf8';
          const cx = fIso.isoX, cy = fIso.isoY - 45;
          if (e < 10) {                                                       // impact flare
            const r = 20 + e * 6;
            const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, r);
            g.addColorStop(0, `rgba(255,255,255,${0.9 * (1 - e / 10)})`); g.addColorStop(0.5, _muRgba(bc, 0.6 * (1 - e / 10))); g.addColorStop(1, _muRgba(bc, 0));
            ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, _MU_TAU); ctx.fill();
          }
          const sp = Math.hypot(f.vx || 0, f.vy || 0);
          if (sp > 0.5) {                                                     // streaks pointing back toward the mage
            const d = toIso(f.x - f.vx, f.y - f.vy, f.z - (f.vz || 0)), dx = fIso.isoX - d.isoX, dy = fIso.isoY - d.isoY, m = Math.hypot(dx, dy) || 1;
            const ux = dx / m, uy = dy / m, nx = -uy, ny = ux;
            for (let k = -3; k <= 3; k++) {
              const len = 40 + sp * 5 - Math.abs(k) * 6;
              const x0 = cx + nx * k * 9 - ux * 10, y0 = cy + ny * k * 9 - uy * 10;
              const lg = ctx.createLinearGradient(x0, y0, x0 - ux * len, y0 - uy * len);
              lg.addColorStop(0, `rgba(255,255,255,${0.7 * a})`); lg.addColorStop(1, _muRgba(bc, 0));
              ctx.strokeStyle = lg; ctx.lineWidth = k === 0 ? 3 : 1.8;
              ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 - ux * len, y0 - uy * len); ctx.stroke();
            }
          }
        }
      }
      ctx.restore();
    }
