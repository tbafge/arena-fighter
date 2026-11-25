    // ============================================================================
    // 8. COMBAT KIT ACTIONS, INPUT BUFFERING & SONIC BATTLE MECHANICS
    // ============================================================================
    // Chase and Wall Counter used to also trigger by moving toward the opponent; both are now Space only,
    // so movement no longer does anything here (kept as a hook for the input code).
    function checkDirectionalChaseOrWallTech(slot) { }

    function triggerPlayerAction(slot, action) {
      if (gameState === 'COUNTDOWN') return; // nobody acts before FIGHT!
      const f = fighters[slot];
      const opp = oppOf(f);

      if (f.state === 'KO') return;

      // Ultimates [R] and input lock-out while an ultimate is playing
      if (handleUltimateInput(f, opp, action)) return;

      // Combo Break [X] (12s CD)
      if (action === 'COMBO_BREAK') {
        if (f.comboBreakCooldown <= 0 && !f.isStunned && ['HITSTUN', 'LAUNCHED', 'WALL_SPLAT', 'GROUND_BOUNCE'].includes(f.state)) {
          executeComboBreak(f, comboAttackerOf(f)); // push away whoever is comboing you (2v2: not necessarily your target)
        } else if (f.comboBreakCooldown <= 0 && !f.isStunned) {
          spawnCallout(f.x, f.y, f.z + 30, '⚡ NO NEED TO BREAK!', '#94a3b8', 0.9);
        }
        return;
      }

      // Lock out all inputs while Stunned or in any stage of a Dunk Attack / Air Finisher
      if (f.stunTimer > 0 || f.heldByOrbChase || f.boundByMageSigil || f.heldByGunfire || ['DUNK_SLAM', 'DUNK_DIVE', 'DUNK_LAND', 'DUNK_VICTIM_DIVE', 'DUNK_CRATER', 'AIR_FINISHER'].includes(f.state)) {
        f.bufferedAction = null;
        return;
      }

      // While in a Chase Attack (CHASE_LEAP) or post-Chase follow-up (including RMB Air Combos):
      // - Before RMB Air Combo starts: LMB = Dunk Attack, RMB = Air Basic 1
      // - During RMB Air Combo (AIR_ATTACK1 -> AIR_ATTACK2 -> AIR_ATTACK3): RMB chains 1->2->3, and LMB after 3rd RMB triggers AIR_FINISHER!
      const isAirComboState = ['AIR_ATTACK1', 'AIR_ATTACK2', 'AIR_ATTACK3'].includes(f.state);
      if (f.state === 'CHASE_LEAP' || f.inChaseFollowup || isAirComboState) {
        if (isFrozen(f) && (action === 'ATTACK' || action === 'GUARD')) {
          f.bufferedAction = action;
          return;
        }
        if (action === 'GUARD') {
          // RMB triggers / chains the 3-Hit Air Combo!
          if (f.state === 'CHASE_LEAP' || (f.inChaseFollowup && !isAirComboState)) {
            startAirComboSwing(f, opp, 1);
          } else if (f.state === 'AIR_ATTACK1' && f.stateTimer >= 4) {
            startAirComboSwing(f, opp, 2);
          } else if (f.state === 'AIR_ATTACK2' && f.stateTimer >= 4) {
            startAirComboSwing(f, opp, 3);
          } else if (f.state === 'AIR_ATTACK1' || f.state === 'AIR_ATTACK2') {
            f.bufferedAction = 'GUARD';
          }
        } else if (action === 'ATTACK') {
          // LMB triggers Dunk Attack ONLY if RMB Air Combo hasn't started; after 3rd RMB Air Attack, LMB triggers Air Finisher!
          if (f.state === 'AIR_ATTACK3') {
            if (f.stateTimer >= 4) {
              startAirComboSwing(f, opp, 4); // LMB Air Finisher!
            } else {
              f.bufferedAction = 'ATTACK';
            }
          } else if (!isAirComboState) {
            startDunkAttack(f, opp);
          }
        }
        return;
      }

      // Buffer inputs seamlessly while this fighter is frozen by hit-stop
      if (isFrozen(f)) {
        f.bufferedAction = action;
        return;
      }

      // 1. Sonic Battle WALL COUNTER window: Space (JUMP) only
      if (f.wallTechWindow > 0 && action === 'JUMP') {
        triggerWallCounter(f, opp);
        return;
      }

      // 2. CHASE READY: Space (JUMP) is the only Chase input
      if (f.chaseWindowTimer > 0 && action === 'JUMP') {
        startChaseLeap(f, opp, false);
        return;
      }
      if (f.pendingSkyChase > 0 && action === 'JUMP') {
        f.bufferedSkyChase = true;
        return;
      }

      // Guard / Parry interrupt OR 4th-Hit RMB Heavy Launch Finisher (LMB x3 -> RMB)
      if (action === 'GUARD') {
        if (f.state === 'ATTACK3') {
          if (f.stateTimer >= 6) {
            startAttackSwing(f, 5); // LMB x3 -> RMB triggers Heavy Launch into Chase!
          } else {
            f.bufferedAction = 'HEAVY_LAUNCH';
          }
          return;
        }
        if (['IDLE', 'MOVE', 'ATTACK1', 'ATTACK2'].includes(f.state)) {
          f.state = 'GUARD';
          f.stateTimer = 0;
          f.stateDuration = 28;
          sfx.play('ui');
        }
        return;
      }
      // Dash / Dodge (0.3s i-frames = 18 frames, 0.8s cooldown = 48 frames)
      if (action === 'DASH') {
        if (f.dashCooldown <= 0 && ['IDLE', 'MOVE', 'ATTACK1', 'ATTACK2', 'ATTACK3'].includes(f.state)) {
          const mv = getMoveVector(slot);
          const ang = mv.active ? Math.atan2(mv.y, mv.x) : f.facing;
          f.facing = ang;
          f.state = 'DASH';
          f.stateTimer = 0;
          f.stateDuration = 18;
          f.iframeTimer = 18;  // 0.3 seconds of invincibility frames at 60 FPS
          f.dashCooldown = 48; // 0.8 seconds cooldown at 60 FPS
          f.vx = Math.cos(ang) * 16.5 * f.perkObj.spdBonus;
          f.vy = Math.sin(ang) * 16.5 * f.perkObj.spdBonus;
          sfx.play('chase');
          spawnShockwave(f.x, f.y, f.z + 25, f.config.glowColor, 55, true);
        }
        return;
      }

      // Jump / Double Jump
      if (action === 'JUMP') {
        if (f.jumpsLeft > 0 && !['HITSTUN', 'LAUNCHED', 'WALL_SPLAT', 'DUNK_CRATER', 'GROUND_BOUNCE'].includes(f.state)) {
          f.vz = f.jumpsLeft === 2 ? 12.5 : 11.0;
          f.z = Math.max(f.z, 3);
          f.jumpsLeft--;
          sfx.play('swing1');
          spawnShockwave(f.x, f.y, f.z, '#e2e8f0', 48, false);
        }
        return;
      }

      // Class Special Ability (Q Key for the player; triggered by the AI for the opponent)
      if (action === 'THROW') {
        startThrow(f, opp);
        return;
      }

      // Second class skill (Z, js/08g)
      if (action === 'SKILL2') {
        if (['IDLE', 'MOVE', 'DASH', 'ATTACK1', 'ATTACK2', 'ATTACK3'].includes(f.state)) startZSkill(f, opp);
        else f.bufferedAction = 'SKILL2';
        return;
      }

      if (action === 'SPECIAL') {
        if (['IDLE', 'MOVE', 'DASH', 'ATTACK1', 'ATTACK2', 'ATTACK3'].includes(f.state)) {
          executeSpecialAbility(f, opp);
        } else {
          f.bufferedAction = 'SPECIAL';
        }
        return;
      }

      // Direct Heavy Launch Attack (E, or buffered LMB x3 -> RMB)
      if (action === 'HEAVY_LAUNCH') {
        if (['IDLE', 'MOVE', 'DASH', 'ATTACK1', 'ATTACK2', 'ATTACK3'].includes(f.state)) {
          startAttackSwing(f, 5);
        } else {
          f.bufferedAction = 'HEAVY_LAUNCH';
        }
        return;
      }

      // Standardized 4-Hit LMB Basic Chain (Basic 1 -> Basic 2 -> Basic 3 -> 4th Basic Knockback Throw)
      if (action === 'ATTACK') {
        if (['IDLE', 'MOVE', 'DASH'].includes(f.state)) {
          startAttackSwing(f, 1);
        } else if (f.state === 'ATTACK1' && f.stateTimer >= ATK_CHAIN_AT.ATTACK1) {
          startAttackSwing(f, 2);
        } else if (f.state === 'ATTACK2' && f.stateTimer >= ATK_CHAIN_AT.ATTACK2) {
          startAttackSwing(f, 3);
        } else if (f.state === 'ATTACK3' && f.stateTimer >= ATK_CHAIN_AT.ATTACK3) {
          startAttackSwing(f, 4); // 4th LMB executes 4th Basic Throw Finisher (ends combo, no Chase)
        } else if (['ATTACK1', 'ATTACK2', 'ATTACK3'].includes(f.state)) {
          f.bufferedAction = 'ATTACK';
        }
      }
    }

    function executeComboBreak(f, opp) {
      // 12-second cooldown (720 frames at 60 FPS)
      f.comboBreakCooldown = 720;
      f.iframeTimer = Math.max(f.iframeTimer, COMBO_BREAK_IFRAMES); // can't be recaptured right away
      f.reaperFloat = 0;

      // Instantly break free from combo / launch / wall-splat / ground-bounce
      f.state = 'IDLE';
      f.stateTimer = 0;
      f.stateDuration = 0;
      f.bufferedAction = null;
      f.inChaseFollowup = false;
      f.heldByOrbChase = false;
      f.orbSlammed = false;
      f.boundByMageSigil = false;
      f.mageSlammed = false;
      f.heldByGunfire = false;
      f.gunSlammed = false;
      f.wallTechWindow = 0;
      f.vx = 0;
      f.vy = 0;
      f.vz = Math.max(4.5, f.vz * 0.25); // Gentle recovery hop

      // Cancel opponent's active chase lock, combo chain & slash
      opp.chaseWindowTimer = 0;
      opp.pendingSkyChase = 0;
      opp.bufferedSkyChase = false;
      opp.inChaseFollowup = false;
      opp.heldByOrbChase = false;
      opp.boundByMageSigil = false;
      opp.heldByGunfire = false;
      f.skyLaunched = false;
      opp.comboCounter = 0;
      opp.comboDamage = 0;
      opp.comboResetTimer = 0;
      opp.activeSlash = null;
      opp.bufferedAction = null;

      // Push enemy back slightly along the vector from breaker to attacker
      const dx = opp.x - f.x;
      const dy = opp.y - f.y;
      const dist = Math.hypot(dx, dy) || 1;
      const nx = dx / dist;
      const ny = dy / dist;

      if (dist < 360) {
        const pushForce = dist < 160 ? 15.5 : 11.5;
        opp.vx = nx * pushForce;
        opp.vy = ny * pushForce;
        opp.vz = Math.max(opp.vz, 4.0);
        if (opp.state !== 'KO') {
          opp.state = 'HITSTUN';
          opp.stateTimer = 0;
          opp.stateDuration = 16;
        }
      }

      // Crisp shockwave VFX, audio & callout
      hitStopOn(8, [f, opp]);
      camera.shake = 14;
      sfx.play('comboBreak');
      spawnShockwave(f.x, f.y, f.z + 35, '#2dd4bf', 155, false);
      spawnShockwave(f.x, f.y, f.z + 35, '#ffffff', 110, true);
      spawnHitSparks(f.x, f.y, f.z + 35, '#2dd4bf', 26, 11);
      spawnCallout(f.x, f.y, f.z + 35, '⚡ COMBO BREAK!', '#2dd4bf', 1.38);
    }

    function executeSpecialAbility(f, opp) {
      if (f.specialCooldown > 0) {
        const remSec = (f.specialCooldown / 60).toFixed(1);
        spawnCallout(f.x, f.y, f.z + 25, `⏳ SKILL CD: ${remSec}s`, '#94a3b8', 0.9);
        return;
      }

      const cls = f.classObj.id;

      if (cls === 'REAPER') { startReaperStep(f, opp); return; } // 08e
      if (cls === 'FAN') { startFanWhirl(f); return; }           // 08f

      if (cls === 'KENSEI') {
        // 1. KENSEI RONIN: Super Quick Dash that triggers a Slash Attack at the end with Chase timing (5s CD)
        if (isHuman(f)) {
          const mv = getMoveVector(f.slot);
          const dx = simInputs[f.slot].ax - f.x;
          const dy = simInputs[f.slot].ay - f.y;
          if (mv.active) {
            f.facing = Math.atan2(mv.y, mv.x);
          } else if (Math.hypot(dx, dy) > 12) {
            f.facing = Math.atan2(dy, dx);
          }
        } else {
          f.facing = Math.atan2(opp.y - f.y, opp.x - f.x);
        }

        f.specialCooldown = 300;
        f.state = 'SPECIAL_DASH';
        f.stateTimer = 0;
        f.stateDuration = 18;
        f.hasHitCurrentSwing = false;
        const flashSpeed = 34.0 * f.perkObj.spdBonus;
        f.vx = Math.cos(f.facing) * flashSpeed;
        f.vy = Math.sin(f.facing) * flashSpeed;
        sfx.play('chase');
        sfx.play('swing2');
        spawnShockwave(f.x, f.y, f.z + 28, '#38bdf8', 95, true);
        spawnHitSparks(f.x, f.y, f.z + 28, f.config.glowColor, 18, 10);
        spawnCallout(f.x, f.y, f.z + 35, '⚡ FLASH STEP!', '#38bdf8', 1.25);

      } else if (cls === 'ONMYO') {
        // 2. ONMYO MYSTIC: Homing Ranged Stun Orb with 0.5s (30-frame) Windup (1.25s Uncleansable Stun, 12s CD)
        // auto-aimed at the CLOSEST enemy when cast (re-picked if that one goes down during the windup)
        f.orbTarget = nearestEnemy(f) || opp;
        f.facing = Math.atan2(f.orbTarget.y - f.y, f.orbTarget.x - f.x);
        f.specialCooldown = 720;
        f.state = 'SPECIAL_ORB';
        f.stateTimer = 0;
        f.stateDuration = 42; // 30-frame (0.5s) windup + 12-frame release follow-through
        f.vx *= 0.25;
        f.vy *= 0.25;

        sfx.play('ui');
        spawnShockwave(f.x, f.y, f.z + 40, f.config.glowColor, 55, true);
        spawnCallout(f.x, f.y, f.z + 35, '🔮 CHARGING STUN ORB (0.5s)...', '#c084fc', 1.15);

      } else if (cls === 'TITAN') {
        // 3. TITAN BERSERKER: 30% HP Shield for 8 Seconds (16s CD)
        f.specialCooldown = 960;
        f.maxShieldHp = Math.round(f.maxHp * 0.30);
        f.shieldHp = f.maxShieldHp;
        f.shieldTimer = 480; // 8.0 seconds at 60fps
        f.state = 'GUARD';
        f.stateTimer = 0;
        f.stateDuration = 14;
        camera.shake = 10;
        sfx.play('parry');
        spawnShockwave(f.x, f.y, f.z + 35, '#f5c542', 135, false);
        spawnShockwave(f.x, f.y, f.z + 35, f.config.glowColor, 95, true);
        spawnHitSparks(f.x, f.y, f.z + 35, '#f5c542', 22, 9);
        spawnCallout(f.x, f.y, f.z + 40, `🛡️ +${f.shieldHp} TITAN SHIELD (8s)!`, '#f5c542', 1.3);

      } else if (cls === 'MIKO') {
        // 4. CELESTIAL MIKO: Point-Blank Ground Slam that Lifts Vertically & Then Procs Chase (10s CD)
        const slamRadius = 180;
        f.specialCooldown = 600;
        f.state = 'SPECIAL_SLAM';
        f.stateTimer = 0;
        f.stateDuration = 34;
        f.hasHitCurrentSwing = false;
        // Point-blank execution right on current position (not aimed/lunging)
        f.vx = 0;
        f.vy = 0;
        f.vz = 9.2;
        f.z = Math.max(f.z, 6);
        sfx.play('swing3');
        // Spawn delimiting ground range indicator animation upon cast (14f windup, 22f impact hold)
        spawnGroundAoE(f.x, f.y, slamRadius, 14, 22, f.config.glowColor, f.config.trimColor);
        f.activeSlash = { classId: 'MIKO', step: 5, arc: 3.14, dir: 1, radius: slamRadius, life: 22, maxLife: 22, heavy: true };
        spawnCallout(f.x, f.y, f.z + 35, '🔨 SKY-LIFT SLAM!', '#fb7185', 1.25);

      } else if (cls === 'MAGE') {
        // 5. ASTRAL ARCHMAGE: Instant Teleport to Mouse Cursor (6s CD)
        f.specialCooldown = 360;
        let destX = isHuman(f) ? simInputs[f.slot].ax : (opp.x - Math.cos(f.facing) * 140);
        let destY = isHuman(f) ? simInputs[f.slot].ay : (opp.y - Math.sin(f.facing) * 140);

        // Clamp teleport destination inside arena perimeter & outside obstacles
        const tpRect = arenaRectHalf();
        if (tpRect) {
          const maxW = tpRect.w - 42;
          const maxH = tpRect.h - 42;
          destX = Math.max(-maxW, Math.min(maxW, destX));
          destY = Math.max(-maxH, Math.min(maxH, destY));
        } else {
          const rDist = Math.hypot(destX, destY);
          const destAng = Math.atan2(destY, destX);
          const maxR = getArenaRadiusAtAngle(destAng) - 42;
          if (rDist > maxR && rDist > 0.001) {
            destX = (destX / rDist) * maxR;
            destY = (destY / rDist) * maxR;
          }
        }
        for (const pil of getArenaObstacles()) {
          const pdx = destX - pil.x;
          const pdy = destY - pil.y;
          const pDist = Math.hypot(pdx, pdy);
          const minDist = pil.radius + 30;
          if (pDist < minDist) {
            const nx = pDist > 0.001 ? pdx / pDist : 1;
            const ny = pDist > 0.001 ? pdy / pDist : 0;
            destX = pil.x + nx * minDist;
            destY = pil.y + ny * minDist;
          }
        }

        // Departure astral burst & afterimage
        spawnShockwave(f.x, f.y, f.z + 30, f.config.glowColor, 85, true);
        spawnHitSparks(f.x, f.y, f.z + 30, f.config.trimColor, 16, 8);
        f.afterimages.push({ x: f.x, y: f.y, z: f.z, facing: f.facing, state: f.state, life: 14 });

        // Warp to cursor coordinates
        f.x = destX;
        f.y = destY;
        f.vx = 0;
        f.vy = 0;
        if (f.z > 0) f.vz = Math.max(0, f.vz * 0.3);
        f.facing = Math.atan2(opp.y - f.y, opp.x - f.x);
        f.iframeTimer = Math.max(f.iframeTimer, 12);

        sfx.play('chase');
        spawnShockwave(f.x, f.y, f.z + 30, '#ffffff', 95, false);
        spawnShockwave(f.x, f.y, f.z + 30, f.config.glowColor, 75, true);
        spawnHitSparks(f.x, f.y, f.z + 30, f.config.glowColor, 20, 9);
        spawnCallout(f.x, f.y, f.z + 40, '✨ ASTRAL TELEPORT!', '#38bdf8', 1.25);

      } else if (cls === 'CLERIC') {
        // 6. DIVINE CLERIC: Prayer Circle. Hold Q to channel a spinning heal ring around you (12s / 08c-style code in 08g)
        startClericChannel(f, opp);

      } else if (cls === 'WHIPPER') {
        // 7. SERPENT LASHER: Throw out a long whip (390 range) with Soft Aim Assist that pulls the enemy to your position! (8s CD)
        const toOppAng = Math.atan2(opp.y - f.y, opp.x - f.x);
        let rawAim = toOppAng;
        if (isHuman(f)) {
          const dx = simInputs[f.slot].ax - f.x;
          const dy = simInputs[f.slot].ay - f.y;
          if (Math.hypot(dx, dy) > 10) {
            rawAim = Math.atan2(dy, dx);
          }
        }
        // Soft Aim Assist: if cursor aim is within ~26 degrees (0.46 rad) of the enemy, magnetism bends the whip toward them!
        const angDiff = Math.atan2(Math.sin(toOppAng - rawAim), Math.cos(toOppAng - rawAim));
        if (Math.abs(angDiff) <= 0.46) {
          f.facing = rawAim + angDiff * 0.78;
        } else {
          f.facing = rawAim;
        }

        f.specialCooldown = 480; // 8.0s CD
        f.state = 'SPECIAL_WHIP_PULL';
        f.stateTimer = 0;
        f.stateDuration = 28;
        f.hasHitCurrentSwing = false;
        f.whipHookedOpp = false;
        f.vx *= 0.2;
        f.vy *= 0.2;

        sfx.play('swing3');
        f.activeSlash = {
          classId: 'WHIPPER',
          step: 6,
          arc: 1.2,
          dir: 1,
          radius: 390,
          whipPull: true,
          facing: f.facing,
          life: 24,
          maxLife: 24,
          heavy: true
        };
        spawnShockwave(f.x, f.y, f.z + 35, f.config.glowColor, 68, true);
        spawnCallout(f.x, f.y, f.z + 38, '🐍 SERPENT LASH PULL!', '#f472b6', 1.22);
      } else if (cls === 'GUNNER') {
        // 8. SPIRIT GUNSLINGER: Repulsor Shot — charged concussive wave that knocks the enemy far away (3s CD, purely defensive)
        startGunnerRepulse(f, opp);
      }
    }

    // Class attack speed (03 CLASSES.atkSpeed): basic swings run on a scaled clock (see the stateTimer step in 11).
    const ATK_CLOCK_STATES = ['ATTACK1', 'ATTACK2', 'ATTACK3', 'ATTACK4', 'HEAVY_LAUNCH'];
    // Earliest swing-clock frame the next LMB may start; a click before it is buffered and fires right then (11), so a
    // player clicking fast chains at the class's own swing speed.
    const ATK_CHAIN_AT = { ATTACK1: 8, ATTACK2: 8, ATTACK3: 9 };
    function startAttackSwing(f, step) {
      const opp = oppOf(f);
      // Aim toward mouse cursor for P1 (or toward opponent if close)
      if (isHuman(f)) {
        const dx = simInputs[f.slot].ax - f.x;
        const dy = simInputs[f.slot].ay - f.y;
        if (Math.hypot(dx, dy) > 12) f.facing = Math.atan2(dy, dx);
      } else {
        f.facing = Math.atan2(opp.y - f.y, opp.x - f.x);
      }

      f.comboStep = step;
      f.hasHitCurrentSwing = false;
      f.hasHealedCurrentSwing = false;
      f.healedAllies = [];
      f.bufferedAction = null;
      f.stateTimer = 0;
      f.atkAcc = 0;

      const isOrb = orbLike(f.classObj.id);
      const isMage = f.classObj.id === 'MAGE';
      const isCleric = f.classObj.id === 'CLERIC';
      const isWhipper = f.classObj.id === 'WHIPPER';
      const isGunner = f.classObj.id === 'GUNNER';
      const reaperRanged = typeof reaperEmpowered === 'function' && reaperEmpowered(f) && (step <= 4 || (step === 5 && f.state === 'ATTACK3'));
      const lungeMult = (isMage || isCleric || isGunner || reaperRanged) ? 0.0 : (isOrb ? 0.45 : (isWhipper ? 0.65 : 1.0));
      if (isGunner) {
        // Shots travel along the aim direction, bent very slightly toward the enemy
        f.facing = gunAimAssist(f, opp, f.facing);
        f.gunAim = f.facing;
      }

      // Astral Archmage Basic 1-4: Clamp sky-falling meteor AoE target within limited aiming range (280)
      if (isMage && step >= 1 && step <= 4) {
        const autoAim = f.ultMageTimer > 0; // Astral Ascension ultimate: basics lock onto the enemy
        const maxMeteorRange = autoAim ? 560 : 280; // Astral Ascension: LMB reach doubled
        const rawTx = (isHuman(f) && !autoAim) ? simInputs[f.slot].ax : opp.x;
        const rawTy = (isHuman(f) && !autoAim) ? simInputs[f.slot].ay : opp.y;
        const tdx = rawTx - f.x;
        const tdy = rawTy - f.y;
        const tDist = Math.hypot(tdx, tdy);
        const clampedDist = Math.min(maxMeteorRange, tDist);
        const aimAng = tDist > 4 ? Math.atan2(tdy, tdx) : f.facing;
        f.facing = aimAng;
        f.mageAoEX = f.x + Math.cos(aimAng) * clampedDist;
        f.mageAoEY = f.y + Math.sin(aimAng) * clampedDist;
        f.mageAoERadius = step === 4 ? 82 : 68;
        const impactFrame = step <= 2 ? 5 : 6;
        spawnGroundAoE(f.mageAoEX, f.mageAoEY, f.mageAoERadius, impactFrame, 14, f.config.glowColor, f.config.trimColor, true);
      }
      // Divine Cleric Basic 1-4 & Heavy (step 5): Limited-Range Ground-Coming Holy AoE (heals self for 2% Max HP on Basic 1 & 2 / Heavy!)
      if (isCleric && step >= 1 && step <= 5) {
        const maxClericRange = 260;
        let rawTx = isHuman(f) ? simInputs[f.slot].ax : opp.x;
        let rawTy = isHuman(f) ? simInputs[f.slot].ay : opp.y;
        // AI Bot occasionally aims Basic 1-2 at its own feet when hurt to self-heal 2% HP
        if (!isHuman(f) && step <= 2 && f.hp < f.maxHp * 0.65 && simRand() < 0.35) {
          rawTx = f.x;
          rawTy = f.y;
        }
        const tdx = rawTx - f.x;
        const tdy = rawTy - f.y;
        const tDist = Math.hypot(tdx, tdy);
        const clampedDist = Math.min(maxClericRange, tDist);
        const aimAng = tDist > 4 ? Math.atan2(tdy, tdx) : f.facing;
        f.facing = aimAng;
        f.clericAoEX = f.x + Math.cos(aimAng) * clampedDist;
        f.clericAoEY = f.y + Math.sin(aimAng) * clampedDist;
        f.clericAoERadius = step === 5 ? 112 : (step === 4 ? 88 : 72);
        // 0.25s (15 frames at 60fps) cast windup on Heavy Launch (step === 5)
        const impactFrame = step === 5 ? 15 : (step <= 2 ? 4 : 5);
        spawnGroundAoE(f.clericAoEX, f.clericAoEY, f.clericAoERadius, impactFrame, 16, f.config.glowColor, f.config.trimColor, false, true);
      }

      if (step === 1) {
        f.state = 'ATTACK1';
        f.stateDuration = 20;
        f.vx = Math.cos(f.facing) * 6.5 * lungeMult;
        f.vy = Math.sin(f.facing) * 6.5 * lungeMult;
        sfx.play('swing1');
        f.activeSlash = { classId: f.classObj.id, step: 1, arc: 1.7, dir: 1, radius: f.classObj.range * 0.92, life: 11, maxLife: 11, heavy: false };
      } else if (step === 2) {
        f.state = 'ATTACK2';
        f.stateDuration = 21;
        f.vx = Math.cos(f.facing) * 8.0 * lungeMult;
        f.vy = Math.sin(f.facing) * 8.0 * lungeMult;
        sfx.play('swing2');
        f.activeSlash = { classId: f.classObj.id, step: 2, arc: 2.1, dir: -1, radius: f.classObj.range * 0.98, life: 12, maxLife: 12, heavy: false };
      } else if (step === 3) {
        f.state = 'ATTACK3';
        f.stateDuration = 23;
        f.vx = Math.cos(f.facing) * 9.5 * lungeMult;
        f.vy = Math.sin(f.facing) * 9.5 * lungeMult;
        sfx.play('swing3');
        f.activeSlash = { classId: f.classObj.id, step: 3, arc: 2.7, dir: 1, radius: f.classObj.range * 1.05, life: 13, maxLife: 13, heavy: false };
      } else if (step === 4) {
        // 4th LMB Basic Attack: Throws enemy away horizontally and ends the combo (no Chase)
        f.state = 'ATTACK4';
        f.stateDuration = 34;
        f.vx = Math.cos(f.facing) * 9.5 * lungeMult;
        f.vy = Math.sin(f.facing) * 9.5 * lungeMult;
        sfx.play('swing3');
        f.activeSlash = { classId: f.classObj.id, step: 4, arc: 2.9, dir: -1, radius: f.classObj.range * 1.12, life: 15, maxLife: 15, heavy: true };
      } else if (step === 5) {
        // LMB x3 -> RMB (or E) Heavy Launch Attack: Launches enemy high into the air and triggers Chase!
        // For MAGE, this is a piercing 340-range Linear Arcane Attack along f.facing!
        // For CLERIC, this has a 0.25s (15-frame) cast time before erupting from the ground!
        // For WHIPPER, this is an Upwards Rising Whip Crack that launches the enemy skyward!
        f.state = 'HEAVY_LAUNCH';
        f.stateDuration = isCleric ? 36 : 30;
        f.vx = Math.cos(f.facing) * 12.5 * lungeMult;
        f.vy = Math.sin(f.facing) * 12.5 * lungeMult;
        sfx.play('swing3');
        f.activeSlash = {
          classId: f.classObj.id,
          step: 5,
          arc: 3.1,
          dir: -1,
          radius: isMage ? 340 : f.classObj.range * 1.15,
          linear: isMage,
          upwardsWhip: isWhipper,
          facing: f.facing,
          life: isCleric ? 24 : 16,
          maxLife: isCleric ? 24 : 16,
          heavy: true
        };
      }
    }

    function startChaseLeap(f, opp, isWallCounter = false) {
      f.chaseWindowTimer = 0;
      f.pendingSkyChase = 0;
      f.bufferedSkyChase = false;
      f.inChaseFollowup = true;
      f.bufferedAction = null;
      f.activeSlash = null;
      f.state = 'CHASE_LEAP';
      f.stateTimer = 0;
      f.facing = Math.atan2(opp.y - f.y, opp.x - f.x);

      // ONMYO MYSTIC UNIQUE CHASE: Telekinetically hold the launched enemy suspended in mid-air instead of flying to them!
      if (orbLike(f.classObj.id)) {
        f.stateDuration = 46;
        f.vx *= 0.2;
        f.vy *= 0.2;
        f.vz = 0;

        opp.heldByOrbChase = true;
        opp.skyLaunched = true;
        opp.vx = 0;
        opp.vy = 0;
        opp.vz = 0;
        opp.z = Math.max(opp.z, 145);
        if (opp.state !== 'KO') {
          opp.state = 'LAUNCHED';
          opp.stateTimer = 0;
          opp.stateDuration = 56;
        }

        sfx.play('chase');
        sfx.play('parry');
        spawnShockwave(f.x, f.y, f.z + 40, f.config.glowColor, 75, true);
        spawnShockwave(opp.x, opp.y, opp.z + 30, f.config.glowColor, 115, true);
        spawnHitSparks(opp.x, opp.y, opp.z + 30, f.config.trimColor, 20, 9);
        const isFanHold = f.classObj.id === 'FAN';
        if (isWallCounter) {
          spawnCallout(f.x, f.y, f.z + 30, isFanHold ? '⚡ GALE WALL COUNTER!' : '⚡ TELEKINETIC WALL COUNTER!', isFanHold ? '#f9a8d4' : '#a855f7', 1.35);
        } else {
          spawnCallout(opp.x, opp.y, opp.z + 45, isFanHold ? '🪭 WHIRLWIND HOLD! [LMB = SLAM]' : '🔮 TELEKINETIC AIR HOLD! [LMB = SLAM]', isFanHold ? '#f9a8d4' : '#c084fc', 1.3);
        }
        return;
      }

      // SPIRIT GUNSLINGER UNIQUE CHASE: Pin the launched enemy in the air with a stream of rounds
      if (f.classObj.id === 'GUNNER') {
        startGunnerChase(f, opp, isWallCounter);
        return;
      }

      // ASTRAL ARCHMAGE UNIQUE CHASE: Levitate in an Arcane Astrolabe & open a Celestial Star-Gate above the enemy!
      if (f.classObj.id === 'MAGE') {
        f.stateDuration = 48;
        f.vx *= 0.15;
        f.vy *= 0.15;
        f.z = Math.max(f.z, 26);
        f.vz = 4.2;

        opp.boundByMageSigil = true;
        opp.skyLaunched = true;
        opp.vx = 0;
        opp.vy = 0;
        opp.vz = 0;
        opp.z = Math.max(opp.z, 155);
        if (opp.state !== 'KO') {
          opp.state = 'LAUNCHED';
          opp.stateTimer = 0;
          opp.stateDuration = 58;
        }

        sfx.play('chase');
        sfx.play('parry');
        spawnShockwave(f.x, f.y, f.z + 20, f.config.glowColor, 85, false);
        spawnShockwave(opp.x, opp.y, opp.z + 90, f.config.trimColor, 130, false);
        spawnHitSparks(opp.x, opp.y, opp.z + 40, f.config.glowColor, 22, 9);
        if (isWallCounter) {
          spawnCallout(f.x, f.y, f.z + 35, '⚡ ASTRAL WALL COUNTER!', '#38bdf8', 1.35);
        } else {
          spawnCallout(opp.x, opp.y, opp.z + 50, '✨ ASTRAL STAR-BIND! [LMB = STARFALL]', '#38bdf8', 1.3);
        }
        return;
      }

      f.stateDuration = 24;
      const toX = opp.x - f.x;
      const toY = opp.y - f.y;
      const dist = Math.hypot(toX, toY) || 1;
      const chaseSpeed = 24.5 * f.perkObj.spdBonus;
      f.vx = (toX / dist) * chaseSpeed;
      f.vy = (toY / dist) * chaseSpeed;
      f.vz = Math.max(8.5, (opp.z - f.z) * 0.25);

      sfx.play('chase');
      spawnShockwave(f.x, f.y, f.z + 25, '#f5c542', 85, true);
      if (isWallCounter) {
        spawnCallout(f.x, f.y, f.z + 30, '⚡ WALL COUNTER CHASE!', '#a855f7', 1.35);
      } else {
        spawnCallout(f.x, f.y, f.z + 25, '💨 PURSUIT CHASE!', '#10b981', 1.2);
      }
    }

    function triggerWallCounter(f, opp) {
      f.wallTechWindow = 0;
      gainSpirit(f, 20);
      sfx.play('parry');
      spawnShockwave(f.x, f.y, f.z + 30, '#a855f7', 110, true);
      startChaseLeap(f, opp, true);
    }

    function startAirComboSwing(f, opp, step) {
      f.chaseWindowTimer = 0;
      f.pendingSkyChase = 0;
      f.bufferedSkyChase = false;
      f.bufferedAction = null;
      f.hasHitCurrentSwing = false;
      f.stateTimer = 0;
      f.inChaseFollowup = step < 4;

      const toX = opp.x - f.x;
      const toY = opp.y - f.y;
      const dist = Math.hypot(toX, toY) || 1;
      f.facing = Math.atan2(toY, toX);

      const isOrb = orbLike(f.classObj.id);
      const isMage = f.classObj.id === 'MAGE';
      const isRanged = isOrb || isMage || f.classObj.id === 'GUNNER';

      if (isRanged) {
        // Onmyo Mystic & Astral Archmage stay at range while bombarding the suspended target in mid-air!
        f.vx *= 0.2;
        f.vy *= 0.2;
        f.vz = 0;
        if (isMage) {
          f.z = Math.max(f.z, 38);
          f.mageAoEX = opp.x;
          f.mageAoEY = opp.y;
          f.mageAoERadius = step === 4 ? 115 : 75;
          spawnGroundAoE(opp.x, opp.y, f.mageAoERadius, 4, 12, f.config.glowColor, f.config.trimColor, true);
        }
      } else {
        // Melee classes lock onto the airborne opponent in mid-air
        const airZ = Math.max(opp.z, f.z, 115);
        f.z = airZ;
        if (step < 4) {
          const pull = Math.min(14.0, Math.max(3.5, (dist - 46) * 0.45));
          f.vx = (toX / dist) * pull;
          f.vy = (toY / dist) * pull;
          f.vz = 1.5;
        } else {
          f.vx = (toX / dist) * 6.0;
          f.vy = (toY / dist) * 6.0;
          f.vz = 2.0;
        }
      }

      if (step === 1) {
        f.state = 'AIR_ATTACK1';
        f.stateDuration = 22;
        sfx.play('swing1');
        f.activeSlash = { classId: f.classObj.id, step: 1, arc: 1.9, dir: 1, radius: f.classObj.range * 1.05, life: 11, maxLife: 11, heavy: false };
      } else if (step === 2) {
        f.state = 'AIR_ATTACK2';
        f.stateDuration = 22;
        sfx.play('swing2');
        f.activeSlash = { classId: f.classObj.id, step: 2, arc: 2.3, dir: -1, radius: f.classObj.range * 1.1, life: 12, maxLife: 12, heavy: false };
      } else if (step === 3) {
        f.state = 'AIR_ATTACK3';
        f.stateDuration = 25;
        sfx.play('swing3');
        f.activeSlash = { classId: f.classObj.id, step: 3, arc: 2.8, dir: 1, radius: f.classObj.range * 1.15, life: 13, maxLife: 13, heavy: false };
      } else if (step === 4) {
        // LMB after 3 RMB Air Attacks: Air Finisher that knocks BOTH player and enemy back!
        f.state = 'AIR_FINISHER';
        f.stateDuration = 34;
        sfx.play('swing3');
        f.activeSlash = {
          classId: f.classObj.id,
          step: 5,
          arc: 3.14,
          dir: -1,
          radius: isMage ? 360 : f.classObj.range * 1.28,
          linear: isMage,
          facing: f.facing,
          life: 16,
          maxLife: 16,
          heavy: true
        };
      }
      // Fan / Orb air combo: the thrown fan or orb visibly flies to wherever the target is (cosmetic, drawn in world space)
      // (Mage: the air finisher beam aims at the target too, see 12g 4A)
      if ((orbLike(f.classObj.id) || (isMage && step === 4)) && f.activeSlash) f.activeSlash.airTarget = oppOf(f);
    }

    function startDunkAttack(f, opp) {
      const prevTimer = f.stateTimer;
      f.state = 'DUNK_SLAM';
      f.stateTimer = 0;
      f.stateDuration = 34;
      f.hasHitCurrentSwing = false;
      f.inChaseFollowup = false;
      f.chaseWindowTimer = 0;
      f.pendingSkyChase = 0;
      f.bufferedSkyChase = false;
      f.bufferedAction = null;

      const toX = opp.x - f.x;
      const toY = opp.y - f.y;
      const dist = Math.hypot(toX, toY) || 1;
      f.facing = Math.atan2(toY, toX);

      // ONMYO MYSTIC & ASTRAL ARCHMAGE UNIQUE RANGED DUNK ATTACK: Stay at range & slam the airborne enemy into a crater!
      if (orbLike(f.classObj.id) || f.classObj.id === 'MAGE' || f.classObj.id === 'GUNNER') {
        f.orbHoldTimerAtDunk = prevTimer;
        if (f.classObj.id === 'GUNNER') spawnGunShotAt(f, opp, true, true); // explosive round
        f.z = 0;
        f.vx = 0;
        f.vy = 0;
        f.vz = 0;
        sfx.play('swing3');
        f.activeSlash = { classId: f.classObj.id, step: 5, arc: 3.14, dir: 1, radius: f.classObj.range * 1.35, life: 20, maxLife: 20, heavy: true };
        if (orbLike(f.classObj.id)) f.activeSlash.airTarget = opp; // the dunk throw flies to the target (cosmetic, 08f drawAirThrowFx)
        // Immediately resolve the ranged slam so ground-landing never cancels it early
        f.stateTimer = 2;
        checkHitDetection(f, opp);
        if (f.state === 'DUNK_SLAM') {
          f.state = 'DUNK_LAND';
          f.stateTimer = 0;
          f.stateDuration = 22;
        }
        return;
      }

      // Auto-target opponent in 3D so Dunk connects reliably at any point during or after Chase
      f.vx = (toX / dist) * Math.min(26.0, Math.max(14.0, dist * 0.45));
      f.vy = (toY / dist) * Math.min(26.0, Math.max(14.0, dist * 0.45));
      f.vz = opp.z > f.z ? (opp.z - f.z) * 0.25 : -16.0;
      sfx.play('swing3');
      f.activeSlash = { classId: f.classObj.id, step: 5, arc: 3.14, dir: 1, radius: f.classObj.range * 1.25, life: 20, maxLife: 20, heavy: true };
    }
