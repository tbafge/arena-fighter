    // ============================================================================
    // 8B. SPIRIT GUNSLINGER (GUNNER): SHOTS, TRACERS, GUNFIRE AIR-HOLD & REPULSOR SHOT
    // ============================================================================
    const GUN_SHOT_SPEED = 44;     // world units per frame for basic shots
    const GUN_SHOT_RANGE = 330;    // basic shots fade out after this distance
    const GUN_HEAVY_SPEED = 38;    // glowing launch shot
    const GUN_HEAVY_RANGE = 380;
    const GUN_AIM_ASSIST_ARC = 0.17; // ~10 degrees: very slight magnetism toward the enemy
    const GUN_HEAVY_CHARGE = 6;    // launch shot gathers energy for 6 frames before firing
    const REPULSE_FIRE_FRAME = 9;  // Q: 9-frame visible charge (the tell) before the wave fires
    const REPULSE_SPEED = 26;
    const REPULSE_RANGE = 270;
    const REPULSE_WIDTH = 52;      // half-width of the wave front
    const REPULSE_COOLDOWN = 180;  // 3 seconds
    const REPULSE_GRACE = 48;      // frames the repulsed enemy can't be hit by the Gunner (no E -> Chase follow-up)

    // Frame (stateTimer) on which each Gunner attack state fires its round
    function gunFireFrame(state) {
      switch (state) {
        case 'ATTACK1': case 'ATTACK2': return 4;
        case 'ATTACK3': case 'ATTACK4': return 5;
        case 'HEAVY_LAUNCH': return 6;
        case 'AIR_ATTACK1': case 'AIR_ATTACK2': case 'AIR_ATTACK3': return 3;
        case 'AIR_FINISHER': return 4;
        case 'SPECIAL_REPULSE': return REPULSE_FIRE_FRAME;
        default: return undefined;
      }
    }

    // 0..1 recoil kick used by the aiming pose right after a round leaves the barrel
    function gunRecoil(f) {
      if (f.state === 'CHASE_LEAP') {
        const d = (f.stateTimer - 2) % 6;
        return d >= 0 && d < 4 ? 1 - d / 4 : 0;
      }
      const ff = gunFireFrame(f.state);
      if (ff === undefined) return 0;
      const d = f.stateTimer - ff;
      const len = f.state === 'SPECIAL_REPULSE' ? 9 : 6;
      return d >= 0 && d < len ? 1 - d / len : 0;
    }

    // Very slight aim assist: bend the aim toward the enemy only when already almost on target
    function gunAimAssist(f, opp, rawAim) {
      const toOpp = Math.atan2(opp.y - f.y, opp.x - f.x);
      const diff = Math.atan2(Math.sin(toOpp - rawAim), Math.cos(toOpp - rawAim));
      const dist = Math.hypot(opp.x - f.x, opp.y - f.y);
      if (Math.abs(diff) <= GUN_AIM_ASSIST_ARC && dist <= GUN_HEAVY_RANGE + 40 && opp.state !== 'KO') {
        return rawAim + diff * 0.6;
      }
      return rawAim;
    }

    // Where the pistol's muzzle really is, as a world point at the fighter's depth that projects exactly onto the
    // drawn muzzle (recorded by the renderer each frame). Falls back to the old point in front of the chest.
    const FIGHTER_DRAW_SCALE = 1.35;
    function gunMuzzleWorld(f, ang, dist = 30) {
      const m = f.muzzleOff;
      if (!m || !f.classObj || f.classObj.id !== 'GUNNER') return { x: f.x + Math.cos(ang) * dist, y: f.y + Math.sin(ang) * dist, z: f.z + 50 };
      const ix = m.dx * FIGHTER_DRAW_SCALE, iy = m.dy * FIGHTER_DRAW_SCALE;
      const d = ix / (2 * COS30);
      return { x: f.x + d, y: f.y - d, z: f.z - iy / Z_SCALE };
    }
    // Shots keep their gameplay path (from in front of the chest) but are drawn starting at the muzzle:
    // the drawing offset shrinks to nothing over the first few frames of flight.
    const GUN_VIS_FRAMES = 6;
    function setMuzzleVisual(proj, muzzle) {
      const a = toIso(muzzle.x, muzzle.y, muzzle.z), b = toIso(proj.x, proj.y, proj.z);
      proj.visIso = { dx: a.isoX - b.isoX, dy: a.isoY - b.isoY };
    }
    function muzzleVisualShift(proj) {
      if (!proj.visIso) return null;
      const age = (proj.maxLife || 0) - (proj.life || 0);
      const k = Math.max(0, 1 - age / GUN_VIS_FRAMES);
      return k > 0 ? { x: proj.visIso.dx * k, y: proj.visIso.dy * k } : null;
    }

    function gunMuzzleFlash(f, x, y, z, heavy) {
      const col = heavy ? f.config.glowColor : '#fff7d6';
      for (let k = 0; k < (heavy ? 10 : 5); k++) {
        particles.push({
          x, y, z,
          vx: (fxRand() - 0.5) * 5, vy: (fxRand() - 0.5) * 5, vz: fxRand() * 3,
          color: k % 2 ? col : f.config.trimColor,
          size: heavy ? 3.4 : 2.4, life: 7, maxLife: 7
        });
      }
      if (heavy) spawnShockwave(x, y, z, f.config.glowColor, 60, true);
      if (f.activeSlash && f.activeSlash.classId === 'GUNNER') f.activeSlash.flash = 4;
      else f.activeSlash = { classId: 'GUNNER', step: 1, arc: 0, dir: 1, radius: 0, life: 6, maxLife: 6, heavy: false, flash: 4 };
      sfx.play(heavy ? 'gunHeavy' : 'gunshot');
    }

    // Straight shot along a floor angle (basic chain & heavy launch)
    function spawnGunShot(f, ang, heavy) {
      const speed = heavy ? GUN_HEAVY_SPEED : GUN_SHOT_SPEED;
      const range = heavy ? GUN_HEAVY_RANGE : GUN_SHOT_RANGE;
      // Tracers are cosmetic (hits resolve in checkHitDetection): fly from the drawn muzzle to the same end point
      // the round always reached (straight along the aim at chest height).
      const life = Math.ceil(range / speed);
      const ex = f.x + Math.cos(ang) * (30 + range), ey = f.y + Math.sin(ang) * (30 + range), ez = f.z + 50;
      const { x: mx, y: my, z: mz } = gunMuzzleWorld(f, ang);
      const tracer = {
        kind: 'tracer', ownerSlot: f.slot, heavy, launcher: heavy, phase: simRand() * 6.28,
        x: mx, y: my, z: mz, ox: mx, oy: my, oz: mz,
        vx: (ex - mx) / life, vy: (ey - my) / life, vz: (ez - mz) / life,
        speed, life, maxLife: life,
        color: f.config.glowColor, trimColor: f.config.trimColor
      };
      projectiles.push(tracer);
      f.lastTracer = tracer;
      gunMuzzleFlash(f, mx, my, mz, heavy);
    }

    // Shot aimed in 3D at the enemy's body (gunfire air-hold, air combo, explosive dunk)
    function spawnGunShotAt(f, opp, heavy, explosive) {
      const ang = Math.atan2(opp.y - f.y, opp.x - f.x);
      // Aimed straight at the target and resolved on arrival, so these really start at the muzzle
      const { x: mx, y: my, z: mz } = gunMuzzleWorld(f, ang);
      const tx = opp.x, ty = opp.y, tz = opp.z + 38;
      const dist = Math.hypot(tx - mx, ty - my, tz - mz) || 1;
      const speed = heavy ? 40 : 46;
      // Rounds aimed at an airborne target resolve instantly, so the tracer crosses the gap in ~2 frames
      const life = Math.max(1, Math.min(2, Math.ceil(dist / speed)));
      const tracer = {
        kind: 'tracer', ownerSlot: f.slot, heavy, explosive: !!explosive,
        x: mx, y: my, z: mz, ox: mx, oy: my, oz: mz,
        vx: (tx - mx) / life, vy: (ty - my) / life, vz: (tz - mz) / life,
        speed, life, maxLife: life,
        color: f.config.glowColor, trimColor: f.config.trimColor
      };
      projectiles.push(tracer);
      f.lastTracer = tracer;
      gunMuzzleFlash(f, mx, my, mz, heavy);
    }

    // Called every frame for Gunner fighters (before hit detection)
    function updateGunnerFire(f, opp) {
      if (f.activeSlash && f.activeSlash.classId === 'GUNNER' && f.activeSlash.flash > 0) f.activeSlash.flash--;

      const ff = gunFireFrame(f.state);
      // fires once when the swing clock reaches its frame (attack speed can step over or repeat a frame)
      if (ff !== undefined && f.stateTimer >= ff && (f.prevStateTimer ?? ff - 1) < ff) {
        if (f.state.startsWith('AIR_')) {
          spawnGunShotAt(f, opp, f.state === 'AIR_FINISHER', false);
        } else {
          const heavy = f.state === 'HEAVY_LAUNCH';
          spawnGunShot(f, f.gunAim !== undefined ? f.gunAim : f.facing, heavy);
        }
      }

      // Gunfire air-hold: a steady stream of rounds keeps the launched enemy pinned in the air
      if (f.state === 'CHASE_LEAP' && f.stateTimer % 6 === 2 && opp.heldByGunfire && opp.state !== 'KO') {
        spawnGunShotAt(f, opp, false, false);
        spawnHitSparks(opp.x, opp.y, opp.z + 38, f.config.glowColor, 5, 5);
        opp.z += 4; // each round bumps the target slightly upward
      }

      // Launch shot charge-up: energy spirals into the muzzle (clear tell that the lifting shot is coming)
      if (f.state === 'HEAVY_LAUNCH' && f.stateTimer < GUN_HEAVY_CHARGE) {
        if (f.activeSlash && f.activeSlash.classId === 'GUNNER') f.activeSlash.charge = (f.stateTimer + 1) / GUN_HEAVY_CHARGE;
        const a = f.gunAim !== undefined ? f.gunAim : f.facing;
        const { x: mx, y: my, z: mz } = gunMuzzleWorld(f, a);
        for (let k = 0; k < 3; k++) {
          const ra = fxRand() * Math.PI * 2, rr = 26 + fxRand() * 10;
          const px = mx + Math.cos(ra) * rr, py = my + Math.sin(ra) * rr, pz = mz + (fxRand() - 0.5) * 30;
          particles.push({ x: px, y: py, z: pz, vx: (mx - px) / 6, vy: (my - py) / 6, vz: (mz - pz) / 6 + 0.38 * 3,
            color: k % 2 ? f.config.glowColor : f.config.trimColor, size: 2.6, life: 6, maxLife: 6 });
        }
      } else if (f.state === 'HEAVY_LAUNCH' && f.activeSlash && f.activeSlash.classId === 'GUNNER') {
        f.activeSlash.charge = 0;
      }

      // Q Repulsor: visible charge, then a wide concussive wave
      if (f.state === 'SPECIAL_REPULSE') {
        if (f.stateTimer < REPULSE_FIRE_FRAME) {
          if (f.activeSlash && f.activeSlash.classId === 'GUNNER') f.activeSlash.repulseCharge = (f.stateTimer + 1) / REPULSE_FIRE_FRAME;
        } else if (f.stateTimer === REPULSE_FIRE_FRAME) {
          if (f.activeSlash && f.activeSlash.classId === 'GUNNER') f.activeSlash.repulseCharge = 0;
          fireGunnerRepulse(f);
        }
      }
    }

    // Q: Repulsor Shot (3s cooldown) — purely defensive knockback
    function startGunnerRepulse(f, opp) {
      let aim = f.facing;
      if (isHuman(f)) {
        const dx = simInputs[f.slot].ax - f.x, dy = simInputs[f.slot].ay - f.y;
        if (Math.hypot(dx, dy) > 12) aim = Math.atan2(dy, dx);
      } else {
        aim = Math.atan2(opp.y - f.y, opp.x - f.x);
      }
      aim = gunAimAssist(f, opp, aim);
      f.facing = aim;
      f.gunAim = aim;
      f.specialCooldown = REPULSE_COOLDOWN;
      f.state = 'SPECIAL_REPULSE';
      f.stateTimer = 0;
      f.stateDuration = 26;
      f.hasHitCurrentSwing = false;
      f.vx *= 0.2;
      f.vy *= 0.2;
      f.activeSlash = { classId: 'GUNNER', step: 6, arc: 0, dir: 1, radius: 0, life: 26, maxLife: 26, heavy: true, repulseCharge: 0.01, flash: 0 };
      sfx.play('ui');
      spawnShockwave(f.x, f.y, f.z + 50, '#ffffff', 60, true);
      spawnCallout(f.x, f.y, f.z + 45, '⛨ REPULSOR!', '#ffffff', 1.25);
    }

    function fireGunnerRepulse(f) {
      const ang = f.gunAim !== undefined ? f.gunAim : f.facing;
      const mx = f.x + Math.cos(ang) * 30, my = f.y + Math.sin(ang) * 30, mz = f.z + 50;
      const life = Math.ceil(REPULSE_RANGE / REPULSE_SPEED);
      const wave = {
        kind: 'repulse', ownerSlot: f.slot,
        x: mx, y: my, z: mz, ox: mx, oy: my, oz: mz, ang,
        vx: Math.cos(ang) * REPULSE_SPEED, vy: Math.sin(ang) * REPULSE_SPEED, vz: 0,
        life, maxLife: life,
        color: f.config.glowColor, trimColor: f.config.trimColor
      };
      const muzzle = gunMuzzleWorld(f, ang);
      setMuzzleVisual(wave, muzzle);
      projectiles.push(wave);
      f.lastTracer = wave;
      f.vx = -Math.cos(ang) * 6; // heavy recoil pushes the Gunner back a little too
      f.vy = -Math.sin(ang) * 6;
      camera.shake = Math.max(camera.shake, 8);
      sfx.play('gunHeavy');
      sfx.play('parry');
      spawnShockwave(muzzle.x, muzzle.y, muzzle.z, '#ffffff', 85, true);
      spawnShockwave(muzzle.x, muzzle.y, muzzle.z, f.config.trimColor, 60, true);
      if (f.activeSlash && f.activeSlash.classId === 'GUNNER') f.activeSlash.flash = 4;
    }

    // Applied by hit detection when the Repulsor wave connects
    function applyRepulseHit(attacker, defender, guarded) {
      const ang = attacker.gunAim !== undefined ? attacker.gunAim : attacker.facing;
      defender.repulseGrace = REPULSE_GRACE;
      defender.skyLaunched = false;
      defender.heldByGunfire = false;
      attacker.chaseWindowTimer = 0;
      attacker.pendingSkyChase = 0;
      attacker.bufferedSkyChase = false;
      if (guarded) {
        defender.vx = Math.cos(ang) * 18;
        defender.vy = Math.sin(ang) * 18;
        spawnCallout(defender.x, defender.y, defender.z + 20, 'GUARDED — PUSHED BACK', '#e2e8f0', 1.0);
      } else {
        applyDamage(defender, Math.round(28 * attacker.dmgScale));
        if (defender.state !== 'KO') {
          defender.state = 'HITSTUN';
          defender.stateTimer = 0;
          defender.stateDuration = Math.max(34, defender.stunTimer);
          defender.thrownByAttack4 = true; // long slide
          defender.facing = ang + Math.PI;
        }
        defender.vx = Math.cos(ang) * 44; // throws the enemy well beyond the launch shot's 380 range
        defender.vy = Math.sin(ang) * 44;
        defender.vz = 4.5;
        defender.z = Math.max(defender.z, 6);
        spawnCallout(defender.x, defender.y, defender.z + 40, '⛨ REPULSED!', '#ffffff', 1.3);
      }
      hitStopOn(8, [attacker, defender], true);
      camera.shake = Math.max(camera.shake, 12);
      sfx.play('heavyHit');
      spawnShockwave(defender.x, defender.y, defender.z + 38, '#ffffff', 120, true);
      spawnShockwave(defender.x, defender.y, defender.z + 38, attacker.config.trimColor, 90, false);
      spawnHitSparks(defender.x, defender.y, defender.z + 38, '#ffffff', 22, 12);
    }

    // Lifting shot impact: vertical pillar of light + upward spark geyser so the launch reads instantly
    function gunLaunchBurst(attacker, defender) {
      const c = attacker.config.glowColor, t = attacker.config.trimColor;
      spawnShockwave(defender.x, defender.y, 0, c, 120, false);
      spawnShockwave(defender.x, defender.y, defender.z + 30, t, 100, true);
      for (let k = 0; k < 26; k++) {
        const a = fxRand() * Math.PI * 2, r = fxRand() * 18;
        particles.push({ x: defender.x + Math.cos(a) * r, y: defender.y + Math.sin(a) * r, z: defender.z + fxRand() * 20,
          vx: Math.cos(a) * 0.8, vy: Math.sin(a) * 0.8, vz: 9 + fxRand() * 8,
          color: k % 3 ? c : t, size: 3.2, life: 22, maxLife: 22 });
      }
      projectiles.push({ kind: 'pillar', ownerSlot: attacker.slot, x: defender.x, y: defender.y, z: 0, vx: 0, vy: 0, vz: 0,
        life: 24, maxLife: 24, color: c, trimColor: t });
    }

    // Per-frame update for Gunner projectiles (cosmetic: hits are resolved in checkHitDetection).
    // Returns true when the projectile should be removed.
    function updateGunnerProjectile(proj) {
      const outOfBounds = isOutOfArena(proj.x, proj.y, 20);
      proj.x += proj.vx; proj.y += proj.vy; proj.z += proj.vz;
      proj.life--;
      if (proj.kind === 'tracer' && proj.life <= 0 && proj.explosive) {
        spawnShockwave(proj.x, proj.y, proj.z, proj.color, 120, true);
        spawnHitSparks(proj.x, proj.y, proj.z, '#fb923c', 22, 12);
      }
      if (proj.kind === 'repulse' && proj.life % 2 === 0) {
        particles.push({ x: proj.x, y: proj.y, z: proj.z, vx: proj.vx * 0.1, vy: proj.vy * 0.1, vz: 1,
          color: '#ffffff', size: 2.4, life: 8, maxLife: 8 });
      }
      return proj.life <= 0 || outOfBounds;
    }

    // CHASE: rounds keep the launched enemy pinned in the air while the Gunner stays grounded
    function startGunnerChase(f, opp, isWallCounter) {
      f.stateDuration = 48;
      f.vx *= 0.15;
      f.vy *= 0.15;
      f.vz = 0;
      opp.heldByGunfire = true;
      opp.skyLaunched = true;
      opp.vx = 0;
      opp.vy = 0;
      opp.vz = 0;
      opp.z = Math.max(opp.z, 140);
      if (opp.state !== 'KO') {
        opp.state = 'LAUNCHED';
        opp.stateTimer = 0;
        opp.stateDuration = 58;
      }
      sfx.play('chase');
      spawnShockwave(f.x, f.y, f.z + 40, f.config.glowColor, 70, true);
      spawnHitSparks(opp.x, opp.y, opp.z + 30, f.config.glowColor, 18, 9);
      if (isWallCounter) {
        spawnCallout(f.x, f.y, f.z + 35, '⚡ GUNFIRE WALL COUNTER!', '#fb923c', 1.35);
      } else {
        spawnCallout(opp.x, opp.y, opp.z + 50, '🔫 SUPPRESSING FIRE! [LMB = EXPLOSIVE SLAM]', '#fb923c', 1.3);
      }
    }

    // Physics while the Gunner is chasing / air-comboing: stay on the ground, keep the target pinned
    function updateGunnerHold(f, opp, isChase) {
      f.vx *= isChase ? 0.5 : 0.65;
      f.vy *= isChase ? 0.5 : 0.65;
      f.vz = 0;
      f.z += (0 - f.z) * 0.2;
      if (f.z < 0.5) f.z = 0;
      if (opp.heldByGunfire && opp.state !== 'KO') {
        opp.vx = 0;
        opp.vy = 0;
        opp.vz = 0;
        opp.z += (145 - opp.z) * 0.22;
        if (isChase) opp.stateTimer = 0;
      }
      if (isChase && f.stateTimer >= f.stateDuration) {
        opp.heldByGunfire = false;
        f.inChaseFollowup = false;
        f.state = 'IDLE';
      }
    }
