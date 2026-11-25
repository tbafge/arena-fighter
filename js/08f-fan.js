    // ============================================================================
    // 8F. TESSEN DANCER (Fan class)
    //   LMB x4 / LMB x3: mid-range boomerang fan throws (Onmyo-style mid range; plumbing shared through orbLike()).
    //   LMB x3 -> RMB and E: spinning fan launcher -> RANGED Chase (air hold, like the Orb).
    //   Q  WHIRLWIND: spin with the fan circling around you, knocking nearby enemies back (5s CD).
    //   R  GALE SCAR: throw the fan in a long, moderately wide line; hits deal damage + knockback, and it leaves a trail
    //      for 1s that chips + nudges enemies passing through. Recast within 2s: GALE VORTEX, a whirlwind in front of you
    //      that pulls in everyone the throw hit (plus anyone standing in it), deals 25% damage and briefly staggers them.
    // ============================================================================
    const FAN_Q_COOLDOWN = 300;          // 5 s
    const FAN_Q_RADIUS = 225;           // drawn circle size (150 -> 225, +50%)
    const FAN_Q_REACH = 225;            // actual hit reach (245 -> 225, -8%)
    const FAN_ULT_RANGE = 560;
    const FAN_ULT_WIDTH = 124;           // half-width of the throw's hit corridor (doubled from 62)
    const FAN_ULT_SPEED = 26;
    const FAN_ULT_DMG = 120;
    const FAN_TRAIL_FRAMES = 60;         // 1 s
    const FAN_TRAIL_TICK = 20;
    const FAN_RECAST_WINDOW = 120;       // 2 s
    const FAN_VORTEX_DIST = 120;         // whirlwind centre, in front of the caster
    const FAN_VORTEX_RADIUS = 150;       // anyone inside it is caught too
    const FAN_VORTEX_REACH = 900;        // marked targets further than this are out of its pull
    const FAN_VORTEX_PULL = 20;          // frames of pulling
    const FAN_VORTEX_STAGGER = 14;       // then a very short stagger (~0.23 s)
    var fanTrails = [];                  // { x0, y0, x1, y1, life, maxLife, mult, ownerSlot, ticks: Map, color }

    function isFan(f) { return f && f.classObj && f.classObj.id === 'FAN'; }

    // ---------- Q: Whirlwind ----------
    function startFanWhirl(f) {
      f.specialCooldown = FAN_Q_COOLDOWN;
      f.state = 'SPECIAL_FANSPIN';
      f.stateTimer = 0;
      f.stateDuration = 26;
      f.hasHitCurrentSwing = true;
      f.fanWhirlHit = [];
      f.vx *= 0.3; f.vy *= 0.3;
      sfx.play('swing3');
      spawnCallout(f.x, f.y, f.z + 35, '🌀 WHIRLWIND!', '#fbcfe8', 1.15);
    }
    function updateFanWhirl(f) {
      f.vx *= 0.7; f.vy *= 0.7;
      f.facing += 0.55;                                   // spin
      if (f.stateTimer === 4) spawnShockwave(f.x, f.y, 6, f.config.glowColor, FAN_Q_RADIUS + 20, false);
      if (f.stateTimer >= 5 && f.stateTimer <= 18) {
        for (const e of enemiesOf(f)) {
          if (!isAliveF(e) || f.fanWhirlHit.includes(e)) continue;
          const d = Math.hypot(e.x - f.x, e.y - f.y);
          if (d > FAN_Q_REACH || Math.abs(e.z - f.z) > 130) continue;
          f.fanWhirlHit.push(e);
          if (!ultConnect(f, e)) continue;
          applyDamage(e, Math.round(42 * f.dmgScale));
          if (e.state === 'KO') continue;
          const ang = d > 4 ? Math.atan2(e.y - f.y, e.x - f.x) : f.facing;
          // same throw strength as the Gunner's Repulsor: a long slide well out of reach
          ultClearHolds(e);
          e.state = 'HITSTUN'; e.stateTimer = 0; e.stateDuration = Math.max(34, e.stunTimer);
          e.thrownByAttack4 = true;
          e.facing = ang + Math.PI;
          e.vx = Math.cos(ang) * 44; e.vy = Math.sin(ang) * 44; e.vz = 4.5;
          e.z = Math.max(e.z, 6);
          hitStopOn(8, [f, e], true);
          camera.shake = Math.max(camera.shake, 10);
          sfx.play('heavyHit');
          spawnHitSparks(e.x, e.y, e.z + 40, f.config.glowColor, 16, 9);
          spawnCallout(e.x, e.y, e.z + 45, '🌀 BLOWN AWAY!', '#fbcfe8', 1.1);
        }
      }
    }

    // ---------- R: Gale Scar ----------
    function startFanUlt(f, opp, recast) {
      f.fanUltRecast = recast;
      if (!recast) f.fanUltMarks = [];                    // slots the throw lands on (the recast's whirlwind pulls them)
      ultSetState(f, 'ULT_FAN', 22);
      f.facing = ultAim(f, opp);
      f.vx *= 0.2; f.vy *= 0.2;
      if (recast) {
        f.ultRecastTimer = 0;
        spawnCallout(f.x, f.y, f.z + 40, '🪭 GALE SCAR · RECAST', '#fbcfe8', 1.1);
      }
    }
    function updateFanUlt(f, opp) {
      f.vx *= 0.6; f.vy *= 0.6;
      if (f.stateTimer < 8) f.facing = ultAim(f, opp);    // aim can be adjusted during the wind-up
      if (f.stateTimer === 8 && f.fanUltRecast) { startFanVortex(f); }
      else if (f.stateTimer === 8) {
        const a = f.facing;
        projectiles.push({
          kind: 'fanUlt', ownerSlot: f.slot, ang: a, mult: 1,
          x: f.x + Math.cos(a) * 30, y: f.y + Math.sin(a) * 30, z: f.z + 46,
          ox: f.x + Math.cos(a) * 30, oy: f.y + Math.sin(a) * 30,
          vx: Math.cos(a) * FAN_ULT_SPEED, vy: Math.sin(a) * FAN_ULT_SPEED,
          life: Math.ceil(FAN_ULT_RANGE / FAN_ULT_SPEED), maxLife: Math.ceil(FAN_ULT_RANGE / FAN_ULT_SPEED),
          hit: [], color: f.config.glowColor, trim: f.config.trimColor, spin: 0
        });
        sfx.play('swing3'); sfx.play('chase');
        camera.shake = Math.max(camera.shake, 6);
        f.ultRecastTimer = FAN_RECAST_WINDOW; // HUD shows RECAST [R] like the Orb
      }
      if (f.stateTimer >= f.stateDuration) ultEnd(f);
    }

    // returns true when finished; leaves a trail when done
    function updateFanUltProjectile(p) {
      const f = fighters[p.ownerSlot];
      const px = p.x, py = p.y;
      p.x += p.vx; p.y += p.vy; p.life--; p.spin += 0.6;
      // corridor hit along the segment just travelled
      if (f) for (const e of enemiesOf(f)) {
        if (!isAliveF(e) || p.hit.includes(e)) continue;
        if (_segDist(e.x, e.y, px, py, p.x, p.y) > FAN_ULT_WIDTH || Math.abs(e.z + 40 - p.z) > 120) continue;
        p.hit.push(e);
        if (!ultConnect(f, e)) continue;
        f.ultHit = true;
        if (f.fanUltMarks && !f.fanUltMarks.includes(e.slot)) f.fanUltMarks.push(e.slot);
        applyDamage(e, Math.round(FAN_ULT_DMG * p.mult * f.dmgScale));
        if (e.state !== 'KO') {
          ultKnockback(f, e, p.ang, p.mult < 1 ? 12 : 24, p.mult < 1 ? 4 : 7.5, 40);
        }
        hitStopOn(p.mult < 1 ? 6 : 10, [f, e], true);
        camera.shake = Math.max(camera.shake, p.mult < 1 ? 6 : 14);
        sfx.play('heavyHit');
        spawnHitSparks(e.x, e.y, e.z + 40, p.color, 22, 11);
        spawnCallout(e.x, e.y, e.z + 50, p.mult < 1 ? '🪭 GALE ECHO!' : '🪭 GALE SCAR!', '#fbcfe8', 1.2);
      }
      if (p.life % 2 === 0) particles.push({ x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0.6, color: p.color, size: 3, life: 12, maxLife: 12 });
      if (p.life <= 0) {
        fanTrails.push({ x0: p.ox, y0: p.oy, x1: p.x, y1: p.y, life: FAN_TRAIL_FRAMES, maxLife: FAN_TRAIL_FRAMES, mult: p.mult,
          ownerSlot: p.ownerSlot, ticks: new Map(), color: p.color, trim: p.trim, ang: p.ang });
        return true;
      }
      return false;
    }
    // ---------- R recast: Gale Vortex ----------
    // A whirlwind in front of the caster. Everyone the throw hit (and anyone standing in it) is dragged into its centre
    // over FAN_VORTEX_PULL frames, takes 25% damage, then staggers very briefly. Lives in `projectiles` (kind 'fanVortex')
    // so rollback snapshots it with everything else.
    function startFanVortex(f) {
      const a = f.facing, cx = f.x + Math.cos(a) * FAN_VORTEX_DIST, cy = f.y + Math.sin(a) * FAN_VORTEX_DIST;
      const p = { kind: 'fanVortex', ownerSlot: f.slot, x: cx, y: cy, z: f.z, life: FAN_VORTEX_PULL + 16, maxLife: FAN_VORTEX_PULL + 16,
        pull: [], color: f.config.glowColor, trim: f.config.trimColor, spin: 0 };
      const marks = f.fanUltMarks || [];
      for (const e of enemiesOf(f)) {
        if (!isAliveF(e)) continue;
        const d = Math.hypot(e.x - cx, e.y - cy);
        if (!(marks.includes(e.slot) && d <= FAN_VORTEX_REACH) && !(d <= FAN_VORTEX_RADIUS && Math.abs(e.z - f.z) < 140)) continue;
        if (!ultConnect(f, e)) continue;
        f.ultHit = true;
        applyDamage(e, Math.round(FAN_ULT_DMG * 0.25 * f.dmgScale));
        if (e.state === 'KO') continue;
        ultClearHolds(e);
        e.stunTimer = 0; e.isStunned = false; e.thrownByAttack4 = false;
        e.state = 'HITSTUN'; e.stateTimer = 0; e.stateDuration = FAN_VORTEX_PULL + FAN_VORTEX_STAGGER;
        e.vz = Math.min(e.vz, 0);
        p.pull.push(e.slot);
        spawnHitSparks(e.x, e.y, e.z + 40, p.color, 12, 8);
        spawnCallout(e.x, e.y, e.z + 50, '🌀 GALE VORTEX!', '#fbcfe8', 1.15);
      }
      f.fanUltMarks = [];
      projectiles.push(p);
      spawnShockwave(cx, cy, 6, p.color, FAN_VORTEX_RADIUS, false);
      sfx.play('swing3'); sfx.play('chase');
      camera.shake = Math.max(camera.shake, 8);
      if (p.pull.length) hitStopOn(5, [f, ...p.pull.map(s => fighters[s]).filter(Boolean)], true);
    }
    function updateFanVortex(p) {
      p.life--; p.spin += 0.45;
      const age = p.maxLife - p.life;
      if (age <= FAN_VORTEX_PULL) for (const s of p.pull) {
        const e = fighters[s];
        if (!e || !isAliveF(e) || e.state !== 'HITSTUN') continue;
        const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy);
        if (d < 6) { e.vx = 0; e.vy = 0; continue; }
        const sp = Math.min(d, Math.max(10, d * 0.22));    // fast from far, eases in near the centre
        e.vx = dx / d * sp; e.vy = dy / d * sp;
        e.facing = Math.atan2(dy, dx);
        if (age === FAN_VORTEX_PULL) { e.vx *= 0.2; e.vy *= 0.2; }
      }
      if (p.life % 3 === 0) {
        const a = p.spin * 2, r = 30 + (p.life % 5) * 18;
        particles.push({ x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r, z: p.z + 10 + (p.life % 7) * 10, vx: -Math.sin(a) * 4, vy: Math.cos(a) * 4, vz: 1.2, color: p.color, size: 3, life: 14, maxLife: 14 });
      }
      return p.life <= 0;
    }

    function _segDist(x, y, x0, y0, x1, y1) {
      const dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / L));
      return Math.hypot(x - (x0 + dx * t), y - (y0 + dy * t));
    }

    // Trails: enemies inside take a small chip + a little shove out of the line
    function updateFanTrails() {
      for (let i = fanTrails.length - 1; i >= 0; i--) {
        const t = fanTrails[i];
        t.life--;
        const f = fighters[t.ownerSlot];
        if (f) for (const e of enemiesOf(f)) {
          if (!isAliveF(e) || e.z > 140) continue;
          if (_segDist(e.x, e.y, t.x0, t.y0, t.x1, t.y1) > FAN_ULT_WIDTH * 0.8) continue;
          const last = t.ticks.get(e) ?? -999;
          if (t.life > last - FAN_TRAIL_TICK && last !== -999) continue;
          t.ticks.set(e, t.life);
          if (e.iframeTimer > 0) continue;
          applyDamage(e, Math.max(1, Math.round(10 * t.mult * f.dmgScale)));
          // push sideways out of the trail
          const nx = -Math.sin(t.ang), ny = Math.cos(t.ang);
          const side = ((e.x - t.x0) * nx + (e.y - t.y0) * ny) >= 0 ? 1 : -1;
          e.vx += nx * side * 5; e.vy += ny * side * 5;
          spawnHitSparks(e.x, e.y, e.z + 30, t.color, 6, 5);
        }
        if (t.life <= 0) fanTrails.splice(i, 1);
      }
    }

    // ---------- per-frame (attacker) ----------
    function updateFan(f, opp) {
      if (!isFan(f)) return;
      if (f.state === 'SPECIAL_FANSPIN') updateFanWhirl(f);
      if (f.activeSlash && f.activeSlash.classId === 'FAN') f.activeSlash.fanStyle = f.config.weaponSkin || 0;
    }

    // ---------- drawing ----------
    // Folding war fan around a pivot at (0,0), opening across `spread` radians, radius r. Three distinct builds:
    //   0 Sakura Tessen: lacquered guard sticks + folded crimson paper with a painted sakura branch
    //   1 Iron War Fan: separate overlapping steel plates with sharpened tips (a saw-edged silhouette)
    //   2 Phoenix Plume: a spread of long fire feathers with eye-spots and ember tips
    function drawFanShape(ctx, r, spread, trim, glow, ink, style = 0) {
      if (typeof _poseWeapon !== 'undefined' && _poseWeapon && _poseWeapon.fanClosed) spread = 0.14; // idle pose: folded shut
      ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      const a0 = -spread / 2, a1 = spread / 2;
      const P = (a, d) => [Math.cos(a) * d, Math.sin(a) * d];
      if (style === 1) {
        // ---- IRON WAR FAN ----
        const N = 9;
        for (let k = 0; k < N; k++) {
          const a = a0 + (a1 - a0) * k / (N - 1), w = (a1 - a0) / (N - 1) * 0.62;
          const [tx, ty] = P(a, r * 1.08), [lx, ly] = P(a - w, r * 0.86), [rx, ry] = P(a + w, r * 0.86), [bx, by] = P(a - w * 0.35, r * 0.18), [cx, cy] = P(a + w * 0.35, r * 0.18);
          const g = ctx.createLinearGradient(lx, ly, rx, ry);
          const lite = k % 2 ? '#e2e8f0' : '#b8c2d0';
          g.addColorStop(0, '#475569'); g.addColorStop(0.45, lite); g.addColorStop(1, '#334155');
          ctx.fillStyle = g; ctx.strokeStyle = ink; ctx.lineWidth = 0.9;
          ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(lx, ly); ctx.lineTo(tx, ty); ctx.lineTo(rx, ry); ctx.lineTo(cx, cy); ctx.closePath(); ctx.fill(); ctx.stroke();
          // engraved center line + honed edge
          const [m1x, m1y] = P(a, r * 0.3), [m2x, m2y] = P(a, r * 0.86);
          ctx.strokeStyle = 'rgba(30, 41, 59, 0.6)'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(m1x, m1y); ctx.lineTo(m2x, m2y); ctx.stroke();
          ctx.strokeStyle = glow; ctx.globalAlpha = 0.85; ctx.lineWidth = 0.7;
          ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(tx, ty); ctx.lineTo(rx, ry); ctx.stroke(); ctx.globalAlpha = 1;
          // rivet
          const [vx, vy] = P(a, r * 0.42); ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.arc(vx, vy, r * 0.035, 0, Math.PI * 2); ctx.fill();
        }
        // heavy guard plates on both sides
        for (const a of [a0 - 0.04, a1 + 0.04]) {
          const [tx, ty] = P(a, r * 1.0), nx = -Math.sin(a) * r * 0.05, ny = Math.cos(a) * r * 0.05;
          ctx.fillStyle = '#1f2937'; ctx.strokeStyle = ink; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(nx, ny); ctx.lineTo(tx + nx, ty + ny); ctx.lineTo(tx - nx, ty - ny); ctx.lineTo(-nx, -ny); ctx.closePath(); ctx.fill(); ctx.stroke();
        }
        ctx.fillStyle = trim; ctx.strokeStyle = ink; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(0, 0, r * 0.11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(0, 0, r * 0.045, 0, Math.PI * 2); ctx.fill();
      } else if (style === 2) {
        // ---- PHOENIX PLUME ----
        const N = 9, now = Date.now() * 0.001;
        for (let k = 0; k < N; k++) {
          const a = a0 + (a1 - a0) * k / (N - 1);
          const len = r * (0.98 + 0.14 * Math.sin(k * 1.7 + 0.5)) * (k === (N - 1) / 2 ? 1.12 : 1);
          const w = Math.min(0.3, (a1 - a0) / (N - 1) * 0.75) * r * 0.55;
          ctx.save(); ctx.rotate(a);
          // feather vane
          const g = ctx.createLinearGradient(r * 0.2, 0, len, 0);
          g.addColorStop(0, '#9a3412'); g.addColorStop(0.45, '#ea580c'); g.addColorStop(0.8, '#fb923c'); g.addColorStop(1, '#fde047');
          ctx.fillStyle = g; ctx.strokeStyle = ink; ctx.lineWidth = 0.8;
          ctx.beginPath(); ctx.moveTo(r * 0.16, 0);
          ctx.bezierCurveTo(r * 0.4, -w, len * 0.8, -w * 1.1, len, -w * 0.15);
          ctx.quadraticCurveTo(len * 1.03, w * 0.2, len * 0.92, w * 0.5);
          ctx.bezierCurveTo(len * 0.7, w * 1.1, r * 0.4, w, r * 0.16, 0);
          ctx.fill(); ctx.stroke();
          // barbs + quill
          ctx.strokeStyle = 'rgba(124, 45, 18, 0.5)'; ctx.lineWidth = 0.45; ctx.beginPath();
          for (let x = r * 0.35; x < len * 0.9; x += r * 0.09) { ctx.moveTo(x, 0); ctx.lineTo(x + r * 0.06, -w * 0.8); ctx.moveTo(x, 0); ctx.lineTo(x + r * 0.06, w * 0.8); }
          ctx.stroke();
          ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(r * 0.12, 0); ctx.lineTo(len * 0.96, 0); ctx.stroke();
          // eye spot near the tip
          ctx.fillStyle = '#7c2d12'; ctx.beginPath(); ctx.ellipse(len * 0.78, 0, w * 0.42, w * 0.34, 0, 0, Math.PI * 2); ctx.fill();
          ctx.save(); ctx.shadowColor = glow; ctx.shadowBlur = 4; ctx.fillStyle = glow;
          ctx.beginPath(); ctx.ellipse(len * 0.78, 0, w * 0.22, w * 0.18, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
          // ember at the tip
          const fl = 0.5 + 0.5 * Math.sin(now * 7 + k * 1.9);
          ctx.globalAlpha = 0.5 + 0.5 * fl; ctx.fillStyle = '#fef08a';
          ctx.beginPath(); ctx.arc(len + r * 0.04 * fl, -w * 0.1, r * 0.03 + r * 0.015 * fl, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
          ctx.restore();
        }
        // gold clasp
        ctx.fillStyle = _metalGrad(ctx, -r * 0.2, -r * 0.2, r * 0.2, r * 0.2, trim); ctx.strokeStyle = ink; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(0, 0, r * 0.17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.arc(0, 0, r * 0.07, 0, Math.PI * 2); ctx.fill();
      } else {
        // ---- SAKURA TESSEN ----
        const inner = r * 0.36, N = 12;
        // folded paper: alternating light / shaded pleats
        for (let k = 0; k < N; k++) {
          const b0 = a0 + (a1 - a0) * k / N, b1 = a0 + (a1 - a0) * (k + 1) / N;
          const g = ctx.createRadialGradient(0, 0, inner, 0, 0, r);
          if (k % 2) { g.addColorStop(0, '#9f1239'); g.addColorStop(1, '#f9a8c4'); } else { g.addColorStop(0, '#be123c'); g.addColorStop(1, '#fecdd3'); }
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(0, 0, r, b0, b1); ctx.arc(0, 0, inner, b1, b0, true); ctx.closePath(); ctx.fill();
        }
        // painted sakura branch across the paper
        ctx.save();
        ctx.beginPath(); ctx.arc(0, 0, r, a0, a1); ctx.arc(0, 0, inner, a1, a0, true); ctx.closePath(); ctx.clip();
        const [s0x, s0y] = P(a0 + spread * 0.08, r * 0.95), [c1x, c1y] = P(a0 + spread * 0.4, r * 0.55), [e0x, e0y] = P(a0 + spread * 0.82, r * 0.88);
        ctx.strokeStyle = '#3b0d1a'; ctx.lineWidth = r * 0.05;
        ctx.beginPath(); ctx.moveTo(s0x, s0y); ctx.quadraticCurveTo(c1x, c1y, e0x, e0y); ctx.stroke();
        const [t0x, t0y] = P(a0 + spread * 0.45, r * 0.62), [t1x, t1y] = P(a0 + spread * 0.55, r * 0.95);
        ctx.lineWidth = r * 0.03; ctx.beginPath(); ctx.moveTo(t0x, t0y); ctx.lineTo(t1x, t1y); ctx.stroke();
        for (const [fa, fd, sc] of [[0.2, 0.8, 1], [0.38, 0.62, 0.8], [0.55, 0.9, 1.1], [0.7, 0.72, 0.85], [0.86, 0.86, 0.9]]) {
          const [bx, by] = P(a0 + spread * fa, r * fd), pr = r * 0.075 * sc;
          ctx.fillStyle = '#fff1f5';
          for (let q = 0; q < 5; q++) { const qa = q * 1.2566; ctx.beginPath(); ctx.arc(bx + Math.cos(qa) * pr * 0.75, by + Math.sin(qa) * pr * 0.75, pr * 0.6, 0, Math.PI * 2); ctx.fill(); }
          ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.arc(bx, by, pr * 0.3, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        // gold rim along the outer edge
        ctx.strokeStyle = trim; ctx.lineWidth = r * 0.045; ctx.beginPath(); ctx.arc(0, 0, r * 0.965, a0 + 0.02, a1 - 0.02); ctx.stroke();
        // inner ribs (black lacquer)
        ctx.strokeStyle = '#1a0f14'; ctx.lineWidth = r * 0.035; ctx.beginPath();
        for (let k = 0; k <= N; k += 2) { const a = a0 + (a1 - a0) * k / N; ctx.moveTo(0, 0); const [x, y] = P(a, inner); ctx.lineTo(x, y); }
        ctx.stroke();
        // outline
        ctx.strokeStyle = ink; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.arc(0, 0, r, a0, a1); ctx.stroke();
        // thick guard sticks (oyabone) with gold tips
        for (const a of [a0, a1]) {
          const [x, y] = P(a, r * 1.04);
          ctx.strokeStyle = ink; ctx.lineWidth = r * 0.11; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(x, y); ctx.stroke();
          ctx.strokeStyle = '#2a1520'; ctx.lineWidth = r * 0.07; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(x, y); ctx.stroke();
          ctx.fillStyle = trim; ctx.beginPath(); ctx.arc(x, y, r * 0.05, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = trim; ctx.strokeStyle = ink; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(0, 0, r * 0.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, r * 0.045, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // held fan (12d calls this); hidden while it's out on a boomerang throw
    function drawHeldFan(ctx, trim, glow, t, ink, slash, style) {
      if (slash && slash.classId === 'FAN') {
        const prog = 1 - slash.life / slash.maxLife;
        if (prog > 0.08 && prog < 0.92) return;   // it's flying
      }
      ctx.save();
      ctx.translate(4, 0);
      ctx.fillStyle = ['#1f1219', '#334155', '#7c2d12'][style] || '#1f1219';
      ctx.beginPath(); ctx.roundRect(-8, -1.8, 12, 3.6, 1.2); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 1; ctx.stroke();
      ctx.translate(3, 0);
      ctx.rotate(typeof _poseWeapon !== 'undefined' && _poseWeapon && _poseWeapon.fanClosed ? 0 : -0.15 + Math.sin(t * 0.05) * 0.05);
      drawFanShape(ctx, 26, 2.0, trim, glow, ink, style);
      // tassel
      ctx.strokeStyle = trim; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(-10, 1); ctx.quadraticCurveTo(-13, 5, -12 + Math.sin(t * 0.09) * 1.5, 9); ctx.stroke();
      ctx.restore();
    }

    // boomerang throw smear (character space; called from 12g)
    function drawFanThrowSmear(ctx, slash, glowColor, trimColor) {
      const prog = 1 - slash.life / slash.maxLife;
      const heavy = slash.step === 5 || slash.heavy;
      const D = slash.radius * 0.8, W = (heavy ? 8 : 20) * (slash.dir || 1);
      // boomerang loop: out along one side, back along the other (a sideways "U")
      const P = s => [14 + D * Math.sin(Math.PI * s), -6 - W * Math.sin(2 * Math.PI * s)];
      ctx.translate(10, -40);
      // trail: the path traced over the last part of the flight, tapering toward the tail
      const s0 = Math.max(0, prog - 0.55), N = 16;
      ctx.lineCap = 'round';
      for (const [w, col, al] of [[heavy ? 11 : 7, glowColor, 0.45], [heavy ? 3.5 : 2.2, '#ffffff', 0.85]]) {
        for (let i = 0; i < N; i++) {
          const a = s0 + (prog - s0) * i / N, b = s0 + (prog - s0) * (i + 1) / N;
          const k = (i + 1) / N;
          const [ax, ay] = P(a), [bx, by] = P(b);
          ctx.strokeStyle = col; ctx.globalAlpha = al * k; ctx.lineWidth = w * (0.35 + 0.65 * k);
          ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      const [x, y] = P(prog);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(prog * (heavy ? 30 : 18));
      if (heavy) { ctx.strokeStyle = glowColor; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 1.6); ctx.stroke(); }
      drawFanShape(ctx, heavy ? 20 : 15, Math.PI * 1.15, trimColor, glowColor, '#1b1424', slash.fanStyle || 0);
      ctx.restore();
    }

    // ---------- Air combo (Fan + Orb): the throw travels from the hand to the target and back, in world space ----------
    function drawAirThrowFx(ctx, f, fIso) {
      const slash = f.activeSlash;
      if (!slash || !slash.airTarget || !orbLike(f.classObj.id)) return;
      const t = slash.airTarget;
      const prog = 1 - slash.life / slash.maxLife;
      if (prog <= 0 || prog >= 1) return;
      const glow = f.config.glowColor, trim = f.config.trimColor;
      const flip = f.renderFlip || 1;
      const hx = fIso.isoX + flip * 16, hy = fIso.isoY - 58;            // throwing hand
      const ti = toIso(t.x, t.y, t.z + 42);                              // target's chest
      const dx = ti.isoX - hx, dy = ti.isoY - hy, len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len;                               // sideways, for the curve
      const heavy = slash.heavy || slash.step === 5;
      const isFan = f.classObj.id === 'FAN';
      const bow = (heavy ? 0.12 : 0.22) * Math.min(len, 260) * (slash.dir || 1);
      // out along one side, back along the other (a sideways U); reaches the target at the midpoint
      const P = (s) => [hx + dx * Math.sin(Math.PI * s) + nx * bow * Math.sin(2 * Math.PI * s), hy + dy * Math.sin(Math.PI * s) + ny * bow * Math.sin(2 * Math.PI * s)];
      ctx.save();
      ctx.lineCap = 'round';
      const s0 = Math.max(0, prog - 0.45), N = 18;
      for (const [w, col, al] of [[heavy ? 14 : (isFan ? 8 : 11), glow, 0.45], [heavy ? 4 : 2.6, '#ffffff', 0.85]]) {
        for (let i = 0; i < N; i++) {
          const a = s0 + (prog - s0) * i / N, b = s0 + (prog - s0) * (i + 1) / N, k = (i + 1) / N;
          const [ax, ay] = P(a), [bx, by] = P(b);
          ctx.strokeStyle = col; ctx.globalAlpha = al * k; ctx.lineWidth = w * (0.35 + 0.65 * k);
          ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      // impact flash when it reaches the target
      if (Math.abs(prog - 0.5) < 0.12) {
        const k = 1 - Math.abs(prog - 0.5) / 0.12;
        ctx.globalAlpha = 0.7 * k; ctx.strokeStyle = trim; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(ti.isoX, ti.isoY, (heavy ? 34 : 22) * (1.4 - k * 0.4), (heavy ? 20 : 13) * (1.4 - k * 0.4), 0, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 1;
      }
      const [x, y] = P(prog);
      ctx.translate(x, y);
      if (isFan) {
        ctx.rotate(prog * (heavy ? 30 : 18));
        if (heavy) { ctx.strokeStyle = glow; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(0, 0, 28, 0, Math.PI * 1.6); ctx.stroke(); }
        drawFanShape(ctx, heavy ? 22 : 17, Math.PI * 1.15, trim, glow, '#1b1424', f.config.weaponSkin || 0);
      } else {
        const r = heavy ? 18 : 12;
        const g = ctx.createRadialGradient(0, 0, 1, 0, 0, r * 1.6);
        g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, glow); g.addColorStop(0.85, trim); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 1.6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#090612'; ctx.lineWidth = 2; ctx.stroke();
        ctx.rotate(prog * 12); ctx.strokeStyle = trim; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(0, 0, r * 1.15, r * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    }

    // ---------- Fan ranged Chase + Dunk ("Tempest Downdraft") visuals; called from 12g instead of the Orb's ----------
    function drawFanHoldFx(ctx, f, opp, fIso, oppIso) {
      const slam = f.orbSlammed && (f.state === 'DUNK_VICTIM_DIVE' || f.state === 'KO');
      const glow = opp.config.glowColor, trim = opp.config.trimColor;
      const t = f.animTime;
      const inSweetWindow = !slam && opp.stateTimer >= 8 && opp.stateTimer <= 28;
      ctx.save();
      if (!slam) {
        // a big spinning fan floating under the victim, halfway between them and the floor, holding them up
        const mid = toIso(f.x, f.y, f.z * 0.5);
        const floor = toIso(f.x, f.y, 0);
        ctx.save();
        ctx.translate(floor.isoX, floor.isoY); ctx.scale(1, 0.5);
        ctx.fillStyle = 'rgba(9,6,18,0.3)'; ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        ctx.save();
        ctx.translate(mid.isoX, mid.isoY);
        // updraft streaks from the fan up to the victim
        ctx.strokeStyle = inSweetWindow ? '#f5c542' : glow; ctx.lineWidth = 2; ctx.globalAlpha = 0.6;
        ctx.beginPath();
        for (let k = -2; k <= 2; k++) { const x = k * 9, off = (t * 4 + k * 11) % 26; ctx.moveTo(x, -6 - off); ctx.lineTo(x * 1.1, -20 - off); }
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.scale(1, 0.6);                  // nearly flat, tilted toward the camera so it reads as floating
        ctx.rotate(t * 0.35);               // spinning
        if (inSweetWindow) { ctx.strokeStyle = '#f5c542'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 40, 0, Math.PI * 2); ctx.stroke(); }
        drawFanShape(ctx, 34, Math.PI * 1.9, trim, glow, '#1b1424', opp.config.weaponSkin || 0);
        ctx.restore();
      } else {
        // TEMPEST DOWNDRAFT: a giant fan above the victim swatting them down + falling wind streaks
        ctx.translate(fIso.isoX, fIso.isoY - 40);
        ctx.save();
        ctx.translate(0, -58);
        const swing = Math.min(1, (f.stateTimer || 0) / 6);
        ctx.rotate(Math.PI / 2 + (1 - swing) * -0.9);
        ctx.globalAlpha = 0.95;
        drawFanShape(ctx, 46, Math.PI * 0.95, f.orbSlamTrim || trim, f.orbSlamColor || glow, '#1b1424', opp.config.weaponSkin || 0);
        ctx.restore();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.globalAlpha = 0.7;
        ctx.beginPath();
        for (let k = -2; k <= 2; k++) { const x = k * 12, off = (t * 9 + k * 17) % 40; ctx.moveTo(x, -70 + off); ctx.lineTo(x * 0.8, -30 + off); }
        ctx.stroke();
        ctx.fillStyle = glow;
        for (let k = 0; k < 6; k++) { const a = t * 0.3 + k; ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.ellipse(Math.cos(a) * 26, -40 + ((t * 6 + k * 13) % 60), 3, 1.6, a, 0, Math.PI * 2); ctx.fill(); }
      }
      ctx.restore();
    }

    // Q whirl + R throw + trails (world space; called from the projectile/effects pass in 12g)
    function drawFanWorldFx(ctx) {
      for (const t of fanTrails) {
        const a = t.life / t.maxLife;
        const p0 = toIso(t.x0, t.y0, 6), p1 = toIso(t.x1, t.y1, 6);
        ctx.save();
        ctx.lineCap = 'round';
        ctx.globalAlpha = 0.35 * a; ctx.strokeStyle = t.color; ctx.lineWidth = 68;
        ctx.beginPath(); ctx.moveTo(p0.isoX, p0.isoY); ctx.lineTo(p1.isoX, p1.isoY); ctx.stroke();
        ctx.globalAlpha = 0.7 * a; ctx.strokeStyle = '#fff1f2'; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.moveTo(p0.isoX, p0.isoY); ctx.lineTo(p1.isoX, p1.isoY); ctx.stroke();
        // drifting petals along the trail
        ctx.fillStyle = t.trim;
        for (let k = 0; k < 8; k++) {
          const s = (k / 8 + (1 - a) * 0.3) % 1;
          const px = p0.isoX + (p1.isoX - p0.isoX) * s, py = p0.isoY + (p1.isoY - p0.isoY) * s - (1 - a) * 18 - (k % 3) * 4;
          ctx.globalAlpha = a; ctx.beginPath(); ctx.ellipse(px, py, 3, 1.6, k, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
      for (const f of fighters) {
        if (!(f.state === 'SPECIAL_FANSPIN')) continue;
        const prog = f.stateTimer / f.stateDuration;
        const c = toIso(f.x, f.y, f.z + 40);
        ctx.save();
        ctx.globalAlpha = Math.sin(prog * Math.PI);
        // circular gust ring
        ctx.save(); ctx.translate(c.isoX, c.isoY); ctx.scale(1, 0.5);
        ctx.strokeStyle = f.config.glowColor; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.arc(0, 0, FAN_Q_RADIUS * 0.75, prog * 12, prog * 12 + Math.PI * 1.4); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, FAN_Q_RADIUS * 0.75, prog * 12 + 0.4, prog * 12 + Math.PI * 1.2); ctx.stroke();
        ctx.restore();
        // the fan orbiting around you
        const a = prog * Math.PI * 4;
        const fp = toIso(f.x + Math.cos(a) * FAN_Q_RADIUS * 0.75, f.y + Math.sin(a) * FAN_Q_RADIUS * 0.75, f.z + 40);
        ctx.translate(fp.isoX, fp.isoY); ctx.rotate(a * 2.5);
        drawFanShape(ctx, 20, Math.PI * 1.15, f.config.trimColor, f.config.glowColor, '#1b1424', f.config.weaponSkin || 0);
        ctx.restore();
      }
    }
    function drawFanUltProjectile(ctx, p) {
      const c = toIso(p.x, p.y, p.z), o = toIso(p.ox, p.oy, p.z);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.globalAlpha = 0.5; ctx.strokeStyle = p.color; ctx.lineWidth = 44;
      ctx.beginPath(); ctx.moveTo(o.isoX, o.isoY); ctx.lineTo(c.isoX, c.isoY); ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.translate(c.isoX, c.isoY); ctx.rotate(p.spin);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 1.5); ctx.stroke();
      const owner = fighters[p.ownerSlot];
      drawFanShape(ctx, p.mult < 1 ? 20 : 28, Math.PI * 1.2, p.trim, p.color, '#1b1424', owner ? (owner.config.weaponSkin || 0) : 0);
      ctx.restore();
    }

    function drawFanVortex(ctx, p) {
      const k = p.life / p.maxLife, grow = Math.min(1, (p.maxLife - p.life) / 6), fade = Math.min(1, p.life / 10);
      const c = toIso(p.x, p.y, 0);
      ctx.save(); ctx.translate(c.isoX, c.isoY); ctx.lineCap = 'round';
      ctx.globalAlpha = 0.28 * fade; ctx.fillStyle = p.color;                     // ground swirl
      ctx.beginPath(); ctx.ellipse(0, 0, FAN_VORTEX_RADIUS * grow, FAN_VORTEX_RADIUS * 0.5 * grow, 0, 0, Math.PI * 2); ctx.fill();
      for (let j = 0; j < 5; j++) {                                               // rising funnel of wind arcs
        const h = j * 22, r = (FAN_VORTEX_RADIUS * (0.95 - j * 0.12)) * grow, rot = p.spin * (1.4 + j * 0.25) + j;
        ctx.globalAlpha = (0.75 - j * 0.1) * fade; ctx.strokeStyle = j % 2 ? '#ffffff' : p.color; ctx.lineWidth = 3.2 - j * 0.4;
        ctx.beginPath(); ctx.ellipse(0, -h, r, r * 0.42, 0, rot, rot + Math.PI * 1.15); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(0, -h, r, r * 0.42, 0, rot + Math.PI, rot + Math.PI * 1.7); ctx.stroke();
      }
      ctx.restore();
    }

    // ---------- AI ----------
    function aiFan(bot, target, dist) {
      if (!isFan(bot) || !['IDLE', 'MOVE'].includes(bot.state)) return false;
      const aggro = aiDifficulty === 'NOVICE' ? 0.02 : (aiDifficulty === 'ADEPT' ? 0.05 : 0.1);
      // recast the Gale Scar while the window is open
      if (bot.ultRecastTimer > 0 && bot.ultRecastTimer < 100 && (bot.fanUltMarks || []).length && dist < FAN_VORTEX_REACH && simRand() < 0.15) { triggerPlayerAction(bot.slot, 'ULTIMATE'); return true; }
      // Whirlwind when crowded or being pressured
      if (bot.specialCooldown <= 0 && dist < FAN_Q_REACH - 20 && (['ATTACK1', 'ATTACK2', 'ATTACK3'].includes(target.state) || simRand() < aggro)) {
        triggerPlayerAction(bot.slot, 'SPECIAL'); return true;
      }
      return false;
    }
