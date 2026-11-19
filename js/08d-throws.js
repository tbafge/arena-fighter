    // ============================================================================
    // 8D. UNIVERSAL THROW [C] — breaks Guard / Parry
    //   Every class can throw. The grab only connects with an enemy who is GUARDING (RMB, including the parry
    //   window) or in PARRY_SUCCESS: they are hoisted into the air (LAUNCHED) and the thrower gets CHASE READY.
    //   Against anyone who is not guarding the throw simply whiffs (no damage, no stagger) and leaves the thrower
    //   open for a moment, so it is a read on defense, not a free combo starter.
    // ============================================================================
    const THROW_STARTUP = 7;     // frames before the grab checks
    const THROW_DURATION = 34;   // whole move (whiff recovery included)
    const THROW_RANGE = 95;      // grab reach in front of the thrower (after the dash)
    const THROW_DASH_SPEED = 10.8; // forward dash during the startup: ~76 units (80% longer than the first ~42)
    const THROW_DASH_STOP = 58;  // the dash stops once an enemy in front is this close
    const THROW_DAMAGE = 70;
    const THROW_STATES_FROM = ['IDLE', 'MOVE', 'DASH'];

    function isGuardingTarget(t) {
      return t && (t.state === 'GUARD' || t.state === 'PARRY_SUCCESS');
    }

    function startThrow(f, opp) {
      if (!THROW_STATES_FROM.includes(f.state)) return false;
      // Face the current target when close, otherwise the aim (cursor for you, target for bots)
      if (opp && Math.hypot(opp.x - f.x, opp.y - f.y) < 220) {
        f.facing = Math.atan2(opp.y - f.y, opp.x - f.x);
      } else if (isHuman(f)) {
        const dx = simInputs[f.slot].ax - f.x, dy = simInputs[f.slot].ay - f.y;
        if (Math.hypot(dx, dy) > 12) f.facing = Math.atan2(dy, dx);
      }
      f.state = 'THROW';
      f.stateTimer = 0;
      f.stateDuration = THROW_DURATION;
      f.throwResolved = false;
      f.activeSlash = null;
      f.vx = Math.cos(f.facing) * THROW_DASH_SPEED; // quick dash into the grab (continued in updateThrow)
      f.vy = Math.sin(f.facing) * THROW_DASH_SPEED;
      sfx.play('swing3');
      return true;
    }

    // Called every frame for each fighter (physics loop)
    function updateThrow(f) {
      if (f.state !== 'THROW' || f.throwResolved) return;
      const cosF = Math.cos(f.facing), sinF = Math.sin(f.facing);
      if (f.stateTimer < THROW_STARTUP) {
        // Dash forward until the grab comes out (or until we're right up against an enemy in front)
        const close = enemiesOf(f).some(e => isAliveF(e) && Math.hypot(e.x - f.x, e.y - f.y) < THROW_DASH_STOP &&
          ((e.x - f.x) * cosF + (e.y - f.y) * sinF) > 0);
        const v = close ? 0 : THROW_DASH_SPEED;
        f.vx = cosF * v; f.vy = sinF * v;
        return;
      }
      f.throwResolved = true;
      f.vx *= 0.3; f.vy *= 0.3;
      let best = null, bestD = Infinity;
      for (const e of enemiesOf(f)) {
        if (!isAliveF(e) || e.z > 40) continue;
        const dx = e.x - f.x, dy = e.y - f.y, d = Math.hypot(dx, dy);
        if (d > THROW_RANGE || (dx * cosF + dy * sinF) / (d || 1) < 0.2) continue;
        if (d < bestD) { best = e; bestD = d; }
      }
      if (!best) {
        spawnCallout(f.x + cosF * 50, f.y + sinF * 50, f.z + 40, '✋ WHIFF', '#94a3b8', 0.9);
        return;
      }
      if (!isGuardingTarget(best) || best.iframeTimer > 0) {
        // Not guarding: the throw does nothing to them
        spawnCallout(best.x, best.y, best.z + 40, '✋ NO GUARD TO BREAK', '#94a3b8', 0.95);
        return;
      }
      landThrow(f, best);
    }

    function landThrow(f, t) {
      f.target = t;
      f.comboCounter++;
      f.comboResetTimer = 95;
      gainSpirit(f, 14);
      hitStopOn(16, [f, t]);
      camera.shake = 16;
      sfx.play('heavyHit');
      sfx.play('parry');

      applyDamage(t, Math.round(THROW_DAMAGE * f.dmgScale));
      if (t.state === 'KO') return;
      // Guard broken: hoisted up and staggered in the air -> Chase
      t.bufferedAction = null;
      t.activeSlash = null;
      t.state = 'LAUNCHED';
      t.skyLaunched = false;
      t.stateTimer = 0;
      t.stateDuration = 78;
      t.facing = Math.atan2(f.y - t.y, f.x - t.x);
      t.vx = Math.cos(f.facing) * 9;
      t.vy = Math.sin(f.facing) * 9;
      t.vz = 20.5;
      t.z = Math.max(t.z, 22);
      if (t.stunTimer > 0) t.stunSpentOnLanding = true;
      f.chaseWindowTimer = 58;
      f.vx = 0; f.vy = 0;
      if (f.classObj.id === 'GUNNER') gunLaunchBurst(f, t);

      spawnShockwave(t.x, t.y, t.z + 35, '#ffffff', 130, true);
      spawnShockwave(t.x, t.y, t.z + 35, f.config.trimColor, 105, false);
      spawnHitSparks(t.x, t.y, t.z + 35, f.config.glowColor, 26, 12);
      spawnCallout(t.x, t.y, t.z + 45, '🤜 GUARD BREAK THROW! [SPACE: CHASE]', '#f5c542', 1.3);
    }

    // Pose while throwing: lunge in, then heave upward
    function throwPose(f) {
      return f.stateTimer < THROW_STARTUP + 2 ? 'DASH' : 'HEAVY_LAUNCH';
    }
