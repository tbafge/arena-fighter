    // ============================================================================
    // 8E. SOUL REAPER (Scythe class)
    //   Basics / LMB x3 -> RMB / E: default melee.
    //   Q  REAPER'S STEP: teleport behind the enemy nearest your aim; 0.2s later a strike that launches + Chase (10s CD).
    //   R  HARVEST MOON: 7s empowered. LMB x3 -> RMB becomes ranged, auto-aimed scythe waves; the launcher no longer
    //      gives Chase but leaves the enemy FLOATING for another sequence (up to 3 floats, then they fall).
    //      Q and E also float the enemy instead of Chase while empowered.
    // ============================================================================
    const REAPER_Q_COOLDOWN = 600;      // 10 s
    const REAPER_Q_WINDUP = 12;         // 0.2 s windup before the teleport
    const REAPER_Q_DELAY = 24;          // 0.4 s between the teleport and the strike
    const REAPER_Q_RANGE = 650;         // how far the teleport can reach
    const REAPER_EMPOWER_FRAMES = 420;  // 7 s
    const REAPER_FLOAT_FRAMES = 150;    // 2.5 s of float per launch (time for another sequence)
    const REAPER_FLOAT_HEIGHT = 95;
    const REAPER_MAX_FLOATS = 3;
    const REAPER_BOLT_SPEED = 21;       // RMB (launch) scythe wave
    const REAPER_LMB_BOLT_SPEED = 14;   // LMB scythe waves (slower, same ~420 reach: life scales with speed)
    const REAPER_BOLT_RANGE = 420;
    function reaperBoltSpeed(kind) { return kind === 'launch' ? REAPER_BOLT_SPEED : REAPER_LMB_BOLT_SPEED; }

    function isReaper(f) { return f && f.classObj && f.classObj.id === 'REAPER'; }
    function reaperEmpowered(f) { return isReaper(f) && f.reaperEmpowered > 0; }

    // ---------- Q: Reaper's Step ----------
    // target: the enemy nearest your aim (cursor for you, current target for bots), within reach
    function _reapPickTarget(f, opp) {
      const ax = f.slot === 0 ? mouse.worldX : opp.x, ay = f.slot === 0 ? mouse.worldY : opp.y;
      let target = null, best = Infinity;
      for (const e of enemiesOf(f)) {
        if (!isAliveF(e)) continue;
        if (Math.hypot(e.x - f.x, e.y - f.y) > REAPER_Q_RANGE) continue;
        const d = Math.hypot(e.x - ax, e.y - ay);
        if (d < best) { best = d; target = e; }
      }
      return target;
    }

    // Press Q: 0.5s windup in place, then the teleport (target re-picked at that moment), then the strike 0.75s later
    function startReaperStep(f, opp) {
      if (!_reapPickTarget(f, opp)) {
        spawnCallout(f.x, f.y, f.z + 30, '☾ NO TARGET IN REACH', '#94a3b8', 0.95);
        return;
      }
      f.specialCooldown = REAPER_Q_COOLDOWN;
      f.state = 'SPECIAL_REAP';
      f.stateTimer = 0;
      f.stateDuration = REAPER_Q_WINDUP + REAPER_Q_DELAY + 18;
      f.hasHitCurrentSwing = true;          // the strike is resolved here, not by the melee hitbox
      f.reapTeleported = false;
      f.reapTarget = null;
      f.vx *= 0.2; f.vy *= 0.2;
      sfx.play('ui');
      spawnShockwave(f.x, f.y, 6, f.config.glowColor, 70, false);
      spawnCallout(f.x, f.y, f.z + 35, "☾ REAPER'S STEP…", '#c4b5fd', 1.0);
    }

    function reaperStepTeleport(f) {
      const target = _reapPickTarget(f, oppOf(f));
      if (!target) {
        spawnCallout(f.x, f.y, f.z + 30, '☾ TARGET LOST', '#94a3b8', 0.95);
        f.state = 'IDLE'; f.stateTimer = 0; f.stateDuration = 0;
        return;
      }
      const fromX = f.x, fromY = f.y;
      // "behind" = opposite the side the enemy is facing
      const back = (target.facing ?? Math.atan2(f.y - target.y, f.x - target.x)) + Math.PI;
      f.x = target.x + Math.cos(back) * 58;
      f.y = target.y + Math.sin(back) * 58;
      f.z = Math.max(0, target.z);
      f.vx = 0; f.vy = 0; f.vz = 0;
      f.facing = Math.atan2(target.y - f.y, target.x - f.x);
      f.target = target;
      f.reapTarget = target;
      f.reapTeleported = true;
      f.iframeTimer = Math.max(f.iframeTimer, 12);   // brief untouchable flash on arrival
      sfx.play('chase');
      for (const [x, y] of [[fromX, fromY], [f.x, f.y]]) {
        spawnShockwave(x, y, 30, '#1e1b2e', 80, true);
        spawnShockwave(x, y, 30, f.config.glowColor, 60, true);
        for (let k = 0; k < 10; k++) {
          const a = Math.random() * Math.PI * 2;
          particles.push({ x: x + Math.cos(a) * 14, y: y + Math.sin(a) * 14, z: 10 + Math.random() * 60, vx: Math.cos(a) * 1.5, vy: Math.sin(a) * 1.5, vz: 1.5,
            color: k % 2 ? '#1e1b2e' : f.config.glowColor, size: 3, life: 18, maxLife: 18 });
        }
      }
      spawnCallout(f.x, f.y, f.z + 35, "☾ REAPER'S STEP", '#c4b5fd', 1.2);
    }

    function reaperStepStrike(f) {
      const t = f.reapTarget;
      f.reapTarget = null;
      if (!t || !isAliveF(t) || Math.hypot(t.x - f.x, t.y - f.y) > 140 || Math.abs(t.z - f.z) > 120) {
        spawnCallout(f.x, f.y, f.z + 30, '✋ MISSED', '#94a3b8', 0.9);
        return;
      }
      if (t.iframeTimer > 0) {
        spawnCallout(t.x, t.y, t.z + 35, '💨 DODGED! (I-FRAME)', '#38bdf8', 1.1);
        return;
      }
      f.facing = Math.atan2(t.y - f.y, t.x - f.x);
      f.target = t;
      f.comboCounter++;
      f.comboResetTimer = 95;
      gainSpirit(f, 12);
      hitStopOn(14, [f, t]);
      camera.shake = 14;
      sfx.play('heavyHit');
      applyDamage(t, Math.round(78 * f.dmgScale));
      spawnShockwave(t.x, t.y, t.z + 40, f.config.glowColor, 120, true);
      spawnHitSparks(t.x, t.y, t.z + 40, '#e9d5ff', 24, 11);
      if (t.state === 'KO') return;
      reaperLaunch(f, t, "☾ REAPED!");
    }

    // A Reaper launch: normal = launched + Chase; empowered = float instead
    function reaperLaunch(f, t, label) {
      t.bufferedAction = null;
      t.activeSlash = null;
      t.state = 'LAUNCHED';
      t.skyLaunched = false;
      t.stateTimer = 0;
      t.stateDuration = 78;
      t.facing = Math.atan2(f.y - t.y, f.x - t.x);
      if (reaperEmpowered(f)) { reaperFloat(f, t); return; }
      t.vx = Math.cos(f.facing) * 7;
      t.vy = Math.sin(f.facing) * 7;
      t.vz = 21;
      t.z = Math.max(t.z, 22);
      if (t.stunTimer > 0) t.stunSpentOnLanding = true;
      f.chaseWindowTimer = 58;
      spawnCallout(t.x, t.y, t.z + 45, label + ' [SPACE: CHASE]', '#c4b5fd', 1.25);
    }

    // ---------- Floating ----------
    function reaperFloat(f, t) {
      f.chaseWindowTimer = 0;
      f.pendingSkyChase = 0;
      f.bufferedSkyChase = false;
      if ((t.reaperFloatCount || 0) >= REAPER_MAX_FLOATS - 1) {
        // already floated twice: the 3rd chain is LMB x3 finishers (see reaperFinisherStrike); a launch here just drops them
        t.reaperFloat = 0;
        t.vz = -6;
        return;
      }
      t.reaperFloatCount = (t.reaperFloatCount || 0) + 1;
      t.reaperFloat = REAPER_FLOAT_FRAMES;
      t.reaperFloatOwner = f;
      t.reaperFloatAge = 0;
      t.reaperFloatTotal = t.reaperFloatTotal || 0;
      t.state = 'LAUNCHED';
      t.stateTimer = 0;
      t.stateDuration = 78;
      t.vx *= 0.2; t.vy *= 0.2; t.vz = 0;
      t.z = Math.max(t.z, 30);
      ultClearHoldsExceptFloat(t);
      f.reaperFloatsGiven = (f.reaperFloatsGiven || 0) + 1;
      spawnShockwave(t.x, t.y, REAPER_FLOAT_HEIGHT + 30, f.config.glowColor, 90, false);
      spawnCallout(t.x, t.y, REAPER_FLOAT_HEIGHT + 60, `🌙 FLOATING ${t.reaperFloatCount}/${REAPER_MAX_FLOATS - 1}`, '#c4b5fd', 1.2);
    }
    // Harvest Finisher: a giant crescent cuts down onto the enemy and slams them into the ground
    // Chain 3 (after 2 floats): each LMB wave becomes a crashing crescent finisher; the 3rd knocks them away
    const REAPER_FINISHER_DMG = [40, 40, 70];
    function reaperFinisherStrike(f, t, idx) {
      const last = idx >= 2;
      applyDamage(t, Math.round(REAPER_FINISHER_DMG[idx] * f.dmgScale));
      projectiles.push({ kind: 'reaperBolt', boltKind: 'slashfx', ownerSlot: f.slot, x: t.x, y: t.y, z: t.z + 40,
        vx: 0, vy: 0, vz: 0, ang: f.facing, life: 16, maxLife: 16, color: f.config.glowColor, trim: f.config.trimColor, mirror: idx === 1 });
      spawnHitSparks(t.x, t.y, t.z + 40, '#e9d5ff', last ? 30 : 18, last ? 14 : 9);
      if (t.state === 'KO') return;
      if (!last) {
        t.reaperFloat = Math.min(REAPER_FLOAT_FRAMES, Math.max(t.reaperFloat, 70)); // stays up for the next finisher
        hitStopOn(10, [f, t]);
        camera.shake = Math.max(camera.shake, 12);
        sfx.play('heavyHit');
        spawnCallout(t.x, t.y, t.z + 60, `☾ HARVEST ${idx + 1}/3`, '#e9d5ff', 1.2);
        return;
      }
      f.reaperFloatsGiven = (f.reaperFloatsGiven || 0) + 1;
      t.reaperFloat = 0;
      t.reaperFloatCount = 0;
      const ang = Math.atan2(t.y - f.y, t.x - f.x);
      ultKnockback(f, t, ang, 30, 9, 50);
      hitStopOn(18, [f, t]);
      camera.shake = Math.max(camera.shake, 20);
      sfx.play('heavyHit'); sfx.play('justDunk');
      spawnShockwave(t.x, t.y, t.z + 40, '#ffffff', 160, true);
      spawnCallout(t.x, t.y, t.z + 60, '☾ HARVEST FINISHER!', '#e9d5ff', 1.45);
    }
    function reaperFinisherImpact(t) {
      t.reaperSlammed = false;
      const owner = comboAttackerOf(t);
      const col = owner ? owner.config.glowColor : '#a78bfa';
      if (t.state !== 'KO') { t.state = 'DUNK_CRATER'; t.stateTimer = 0; t.stateDuration = 42; }
      t.iframeTimer = Math.max(t.iframeTimer, WAKEUP_IFRAMES + 42);
      hitStopOn(10, [t]);
      camera.shake = Math.max(camera.shake, 18);
      sfx.play('wallSplat');
      spawnGroundAoE(t.x, t.y, 140, 0, 34, col, owner ? owner.config.trimColor : '#e9d5ff');
      spawnShockwave(t.x, t.y, 0, col, 190, false);
      spawnShockwave(t.x, t.y, 10, '#ffffff', 110, true);
      spawnHitSparks(t.x, t.y, 10, '#e9d5ff', 30, 14);
    }

    function ultClearHoldsExceptFloat(t) {
      t.heldByOrbChase = false; t.boundByMageSigil = false; t.heldByGunfire = false; t.pulledByWhip = false; t.skyLaunched = false;
    }

    // Every fighter, every frame: keep floating enemies suspended; reset the float count once they're back down
    // End a float right now: the enemy falls immediately
    function reaperDropFloat(f) {
      f.reaperFloat = 0;
      f.reaperFloatCount = 0;
      f.reaperFloatOwner = null;
      f.reaperFloatAge = 0;
      if (f.state !== 'KO' && f.z > 0) { f.state = 'LAUNCHED'; f.stateTimer = 0; f.stateDuration = 60; }
      f.vz = Math.min(f.vz, -12);
    }
    // A float is only valid while: the Reaper who floated them is alive, in this match and still empowered; the victim
    // is alive, still LAUNCHED and not held by anything else; and it hasn't run past its limits.
    const REAPER_FLOAT_MAX_AGE = REAPER_FLOAT_FRAMES + 30;          // one float can never last longer than this
    const REAPER_FLOAT_MAX_TOTAL = REAPER_EMPOWER_FRAMES;           // all floats of one juggle together
    function reaperFloatValid(f) {
      const o = f.reaperFloatOwner;
      if (!o || !fighters.includes(o) || o.state === 'KO' || !(o.reaperEmpowered > 0)) return false;
      if (f.state === 'KO' || !['LAUNCHED', 'HITSTUN'].includes(f.state)) return false;
      if (f.heldByOrbChase || f.boundByMageSigil || f.heldByGunfire || f.pulledByWhip || f.reaperSlammed) return false;
      if (f.reaperFloatAge > REAPER_FLOAT_MAX_AGE || f.reaperFloatTotal > REAPER_FLOAT_MAX_TOTAL) return false;
      if (gameState !== 'PLAYING' && gameState !== 'COUNTDOWN') return false;
      return true;
    }

    function updateReaperFloatVictim(f) {
      if (f.reaperFloat > 0) {
        if (f.state === 'KO') { f.reaperFloat = 0; f.reaperFloatOwner = null; return; }
        f.reaperFloatAge = (f.reaperFloatAge || 0) + 1;
        f.reaperFloatTotal = (f.reaperFloatTotal || 0) + 1;
        if (!reaperFloatValid(f)) { reaperDropFloat(f); return; }
        f.reaperFloat--;
        f.state = 'LAUNCHED';
        f.stateTimer = 0;
        f.z += (REAPER_FLOAT_HEIGHT - f.z) * 0.14;
        f.vz = 0;
        f.vx *= 0.8; f.vy *= 0.8;
        if (f.animTime % 5 === 0) {
          const a = Math.random() * Math.PI * 2;
          particles.push({ x: f.x + Math.cos(a) * 20, y: f.y + Math.sin(a) * 20, z: f.z + 10, vx: 0, vy: 0, vz: -1.2,
            color: '#a78bfa', size: 2.4, life: 16, maxLife: 16 });
        }
        if (f.reaperFloat === 0) f.vz = f.reaperFloatCount >= REAPER_MAX_FLOATS ? -6 : -1; // float ends: drop
      } else if ((f.reaperFloatCount || f.reaperFloatTotal) && f.z <= 0) {
        f.reaperFloatCount = 0;     // back on the ground: the juggle is over
        f.reaperFloatTotal = 0;
        f.reaperFloatOwner = null;
      }
      if (f.reaperSlammed) {
        if (f.state === 'KO' && f.z <= 0) f.reaperSlammed = false;
        else if (f.z <= 0) reaperFinisherImpact(f);
        else { f.vz = Math.min(f.vz, -24); f.vx = 0; f.vy = 0; }
      }
    }

    // ---------- R: Harvest Moon ----------
    function startReaperUlt(f) {
      ultSetState(f, 'ULT_REAPER', 26);
      f.vx *= 0.2; f.vy *= 0.2;
    }
    function updateReaperUlt(f) {
      f.vx *= 0.6; f.vy *= 0.6;
      if (f.stateTimer === 10) {
        f.reaperEmpowered = REAPER_EMPOWER_FRAMES;
        sfx.play('parry');
        spawnShockwave(f.x, f.y, f.z + 40, '#ffffff', 120, true);
        spawnShockwave(f.x, f.y, 4, f.config.glowColor, 170, false);
        spawnCallout(f.x, f.y, f.z + 45, '🌙 HARVEST MOON: RANGED CHAIN · LAUNCHES FLOAT (7s)', '#c4b5fd', 1.15);
      }
      if (f.stateTimer >= f.stateDuration) ultEnd(f);
    }

    // ---------- Per-frame Reaper update (attacker side) ----------
    const _REAPER_FIRE = { ATTACK1: 5, ATTACK2: 5, ATTACK3: 6, ATTACK4: 7, HEAVY_LAUNCH: 8 };
    function updateReaper(f, opp) {
      if (!isReaper(f)) return;
      // Q timeline
      if (f.state === 'SPECIAL_REAP') {
        f.vx = 0; f.vy = 0;
        if (f.stateTimer < REAPER_Q_WINDUP && f.animTime % 3 === 0) {   // windup: dark energy gathering
          const ang = Math.random() * Math.PI * 2;
          particles.push({ x: f.x + Math.cos(ang) * 40, y: f.y + Math.sin(ang) * 40, z: f.z + 20 + Math.random() * 50,
            vx: -Math.cos(ang) * 2.6, vy: -Math.sin(ang) * 2.6, vz: 0, color: Math.random() < 0.5 ? '#1e1b2e' : f.config.glowColor, size: 3, life: 14, maxLife: 14 });
        }
        if (f.stateTimer === REAPER_Q_WINDUP) reaperStepTeleport(f);
        if (f.state === 'SPECIAL_REAP' && f.stateTimer === REAPER_Q_WINDUP + REAPER_Q_DELAY) reaperStepStrike(f);
      }
      // empowered timer + aura
      if (f.reaperEmpowered > 0) {
        f.reaperEmpowered--;
        if (f.animTime % 4 === 0) {
          const a = Math.random() * Math.PI * 2;
          particles.push({ x: f.x + Math.cos(a) * 24, y: f.y + Math.sin(a) * 24, z: f.z + 8 + Math.random() * 60,
            vx: 0, vy: 0, vz: 1.8, color: Math.random() < 0.5 ? f.config.glowColor : '#e9d5ff', size: 2.6, life: 18, maxLife: 18 });
        }
        if (f.reaperEmpowered === 0) {
          spawnCallout(f.x, f.y, f.z + 30, '🌙 HARVEST MOON FADED', '#94a3b8', 0.9);
          for (const e of fighters) if (e.reaperFloatOwner === f && e.reaperFloat > 0) reaperDropFloat(e); // Harvest ends: drop instantly
        }
      }
      // the launcher that follows LMB x3 is the ranged one; E (or a launcher from LMB 1-2) stays melee
      if (f.state !== f._reaperPrevState) {
        if (f.state === 'HEAVY_LAUNCH') f.reaperHeavyRanged = reaperEmpowered(f) && f._reaperPrevState === 'ATTACK3';
        f._reaperFired = false;
      }
      f._reaperPrevState = f.state;
      // empowered ranged chain: fire an auto-aimed scythe wave at the swing's release frame
      if (reaperEmpowered(f) && !f._reaperFired && _REAPER_FIRE[f.state] !== undefined && f.stateTimer >= _REAPER_FIRE[f.state]) {
        if (f.state !== 'HEAVY_LAUNCH' || f.reaperHeavyRanged) {
          f._reaperFired = true;
          spawnReaperBolt(f, f.state);
        }
      }
    }

    // melee hitboxes are skipped for the swings that became ranged
    function reaperSwingIsRanged(f) {
      if (!reaperEmpowered(f)) return false;
      if (['ATTACK1', 'ATTACK2', 'ATTACK3', 'ATTACK4'].includes(f.state)) return true;
      return f.state === 'HEAVY_LAUNCH' && f.reaperHeavyRanged;
    }

    // ---------- Scythe-wave projectiles ----------
    function _reaperAimTarget(f) {
      // auto-aim: your current target if alive, otherwise the nearest enemy
      let t = oppOf(f);
      if (!isAliveF(t)) {
        let best = Infinity;
        for (const e of enemiesOf(f)) { if (!isAliveF(e)) continue; const d = Math.hypot(e.x - f.x, e.y - f.y); if (d < best) { best = d; t = e; } }
      }
      return isAliveF(t) ? t : null;
    }
    function spawnReaperBolt(f, fromState) {
      const t = _reaperAimTarget(f);
      const kind = fromState === 'HEAVY_LAUNCH' ? 'launch' : (fromState === 'ATTACK4' ? 'knock' : 'light');
      const ang = t ? Math.atan2(t.y - f.y, t.x - f.x) : f.facing;
      f.facing = ang;
      const sx = f.x + Math.cos(ang) * 34, sy = f.y + Math.sin(ang) * 34, sz = f.z + 45;
      projectiles.push({
        kind: 'reaperBolt', ownerSlot: f.slot, target: t, boltKind: kind, step: fromState,
        x: sx, y: sy, z: sz, vx: Math.cos(ang) * reaperBoltSpeed(kind), vy: Math.sin(ang) * reaperBoltSpeed(kind), vz: 0,
        ang, life: Math.ceil(REAPER_BOLT_RANGE / reaperBoltSpeed(kind)), maxLife: Math.ceil(REAPER_BOLT_RANGE / reaperBoltSpeed(kind)), color: f.config.glowColor, trim: f.config.trimColor
      });
      sfx.play(kind === 'light' ? 'swing2' : 'swing3');
      spawnShockwave(sx, sy, sz, f.config.glowColor, kind === 'light' ? 40 : 65, true);
    }

    // returns true when the bolt is finished
    function updateReaperBolt(p) {
      if (p.boltKind === 'slashfx') { p.life--; return p.life <= 0; }
      const owner = fighters[p.ownerSlot];
      const t = p.target && isAliveF(p.target) ? p.target : null;
      if (t) {
        // homing toward the target's body
        const dx = t.x - p.x, dy = t.y - p.y, dz = (t.z + 40) - p.z;
        const d = Math.hypot(dx, dy, dz) || 1;
        const sp = reaperBoltSpeed(p.boltKind);
        p.vx += (dx / d * sp - p.vx) * 0.35;
        p.vy += (dy / d * sp - p.vy) * 0.35;
        p.vz += (dz / d * sp - p.vz) * 0.35;
        p.ang = Math.atan2(p.vy, p.vx);
      }
      p.x += p.vx; p.y += p.vy; p.z += p.vz;
      p.life--;
      if (p.life % 2 === 0) particles.push({ x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0.4, color: p.color, size: 2.6, life: 8, maxLife: 8 });
      if (t && owner && Math.hypot(t.x - p.x, t.y - p.y) < 42 && Math.abs((t.z + 40) - p.z) < 70) {
        reaperBoltHit(owner, t, p);
        return true;
      }
      return p.life <= 0;
    }

    function reaperBoltHit(f, t, p) {
      if (t.iframeTimer > 0) {
        spawnCallout(t.x, t.y, t.z + 35, '💨 DODGED! (I-FRAME)', '#38bdf8', 1.1);
        return;
      }
      if ((t.state === 'GUARD' || t.state === 'PARRY_SUCCESS') && t.reaperFloat <= 0) {
        sfx.play('hit');
        t.hp = Math.max(1, t.hp - Math.round(8 * f.dmgScale));
        spawnHitSparks(t.x, t.y, t.z + 35, '#38bdf8', 10, 6);
        spawnCallout(t.x, t.y, t.z + 15, 'GUARDED', '#38bdf8', 0.95);
        return;
      }
      f.target = t;
      f.comboCounter++;
      f.comboResetTimer = 95;
      gainSpirit(f, 10);
      const floating = t.reaperFloat > 0;
      if (floating && p.boltKind === 'light' && (t.reaperFloatCount || 0) >= REAPER_MAX_FLOATS - 1) {
        reaperFinisherStrike(f, t, p.step === 'ATTACK1' ? 0 : (p.step === 'ATTACK2' ? 1 : 2));
        return;
      }
      // empowered basics (LMB waves) deal 40% less than their melee versions; the launcher keeps full damage
      const base = p.boltKind === 'launch' ? 82 : Math.round(0.6 * (p.boltKind === 'knock' ? 70 : (p.step === 'ATTACK1' ? 36 : (p.step === 'ATTACK2' ? 44 : 54))));
      applyDamage(t, Math.round(base * f.dmgScale));
      spawnHitSparks(t.x, t.y, t.z + 40, p.color, 16, 8);
      if (t.state === 'KO') return;
      if (p.boltKind === 'launch') {
        hitStopOn(12, [f, t]);
        camera.shake = 12;
        sfx.play('heavyHit');
        reaperLaunch(f, t, '☾ HARVEST');
      } else if (p.boltKind === 'knock') {
        hitStopOn(10, [f, t]);
        camera.shake = 10;
        sfx.play('heavyHit');
        if (floating) { t.reaperFloat = 0; t.vz = -8; spawnCallout(t.x, t.y, t.z + 45, '☾ CUT DOWN!', '#c4b5fd', 1.1); }
        else {
          t.state = 'HITSTUN'; t.stateTimer = 0; t.stateDuration = 40; t.thrownByAttack4 = true;
          t.vx = Math.cos(p.ang) * 22; t.vy = Math.sin(p.ang) * 22; t.vz = 7; t.z = Math.max(t.z, 8);
        }
      } else {
        hitStopOn(6, [f, t]);
        sfx.play('hit');
        if (floating) {
          t.reaperFloat = Math.min(REAPER_FLOAT_FRAMES, Math.max(t.reaperFloat, 60)); // light hits keep them up (never past a full float)
        } else {
          t.state = 'HITSTUN'; t.stateTimer = 0; t.stateDuration = Math.max(24, t.stunTimer);
          t.vx = Math.cos(p.ang) * 4; t.vy = Math.sin(p.ang) * 4;
        }
      }
    }

    function drawReaperBolt(ctx, p) {
      if (p.boltKind === 'slashfx') { drawReaperFinisherFx(ctx, p); return; }
      const c = toIso(p.x, p.y, p.z);
      const sh = toIso(p.x, p.y, 0);
      ctx.save();
      ctx.translate(sh.isoX, sh.isoY); ctx.scale(1, 0.5);
      ctx.fillStyle = 'rgba(9,6,18,0.35)'; ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      // screen-space direction of travel
      const ahead = toIso(p.x + Math.cos(p.ang) * 10, p.y + Math.sin(p.ang) * 10, p.z);
      const sa = Math.atan2(ahead.isoY - c.isoY, ahead.isoX - c.isoX);
      const big = p.boltKind === 'launch' ? 1.5 : (p.boltKind === 'knock' ? 1.25 : 1);
      ctx.save();
      ctx.translate(c.isoX, c.isoY);
      ctx.rotate(sa);
      ctx.scale(big, big);
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
      g.addColorStop(0, 'rgba(255,255,255,0.8)'); g.addColorStop(0.4, p.color + 'aa'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      // crescent scythe wave (concave side trailing)
      ctx.fillStyle = '#f5f3ff';
      ctx.beginPath();
      ctx.moveTo(-4, -18); ctx.quadraticCurveTo(16, -10, 14, 0); ctx.quadraticCurveTo(16, 10, -4, 18);
      ctx.quadraticCurveTo(8, 8, 7, 0); ctx.quadraticCurveTo(8, -8, -4, -18); ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = p.color; ctx.lineWidth = 2.2; ctx.stroke();
      ctx.globalAlpha = 0.45; ctx.strokeStyle = p.trim; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(-14, -14); ctx.quadraticCurveTo(-2, 0, -14, 14); ctx.stroke();
      ctx.restore();
    }

    function drawReaperFinisherFx(ctx, p) {
      // a huge crescent sweeping down through the target
      const k = 1 - p.life / p.maxLife;
      const c = toIso(p.x, p.y, p.z);
      ctx.save();
      ctx.translate(c.isoX, c.isoY);
      ctx.globalAlpha = Math.max(0, 1 - k * 0.9);
      if (p.mirror) ctx.scale(-1, 1);
      ctx.rotate(-1.2 + k * 2.4);
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 90);
      g.addColorStop(0, 'rgba(255,255,255,0.5)'); g.addColorStop(0.5, p.color + '66'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 90, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#f5f3ff';
      ctx.beginPath();
      ctx.arc(0, 0, 78, -1.3, 1.3); ctx.arc(-18, 0, 64, 1.15, -1.15, true); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = p.color; ctx.lineWidth = 4; ctx.stroke();
      ctx.restore();
    }

    // ---------- AI ----------
    function aiReaper(bot, target, dist) {
      if (!isReaper(bot) || !['IDLE', 'MOVE'].includes(bot.state)) return false;
      const aggro = aiDifficulty === 'NOVICE' ? 0.02 : (aiDifficulty === 'ADEPT' ? 0.05 : 0.1);
      // empowered: open the ranged chain from distance
      if (reaperEmpowered(bot) && dist < 380 && Math.random() < aggro * 3) { triggerPlayerAction(bot.slot, 'ATTACK'); return true; }
      if (bot.specialCooldown <= 0 && dist > 150 && dist < REAPER_Q_RANGE - 50 && target.state !== 'KO' && Math.random() < aggro * 1.3) {
        triggerPlayerAction(bot.slot, 'SPECIAL'); return true;
      }
      return false;
    }
