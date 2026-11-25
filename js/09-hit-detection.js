    // ============================================================================
    // 9. HIT DETECTION, PARRY STUN, LAUNCH PHYSICS & SWEET-SPOT JUST DUNK!
    // ============================================================================
    function checkHitDetection(attacker, defender) {
      const isClericAttacker = attacker.classObj.id === 'CLERIC';
      const activeWindow =
        (attacker.state === 'ATTACK1' && attacker.stateTimer >= 4 && attacker.stateTimer <= 12) ||
        (attacker.state === 'ATTACK2' && attacker.stateTimer >= 4 && attacker.stateTimer <= 13) ||
        (attacker.state === 'ATTACK3' && attacker.stateTimer >= 5 && attacker.stateTimer <= 14) ||
        (attacker.state === 'ATTACK4' && attacker.stateTimer >= 5 && attacker.stateTimer <= 16) ||
        (attacker.state === 'AIR_ATTACK1' && attacker.stateTimer >= 3 && attacker.stateTimer <= 14) ||
        (attacker.state === 'AIR_ATTACK2' && attacker.stateTimer >= 3 && attacker.stateTimer <= 14) ||
        (attacker.state === 'AIR_ATTACK3' && attacker.stateTimer >= 3 && attacker.stateTimer <= 16) ||
        (attacker.state === 'AIR_FINISHER' && attacker.stateTimer >= 4 && attacker.stateTimer <= 18) ||
        (attacker.state === 'HEAVY_LAUNCH' && (isClericAttacker ? (attacker.stateTimer >= 15 && attacker.stateTimer <= 25) : (attacker.stateTimer >= 6 && attacker.stateTimer <= 18))) ||
        (attacker.state === 'DUNK_SLAM' && attacker.stateTimer >= 2 && attacker.stateTimer <= 28) ||
        (attacker.state === 'SPECIAL_SLAM' && attacker.stateTimer >= 13 && attacker.stateTimer <= 24) ||
        (attacker.state === 'SPECIAL_DASH' && attacker.stateTimer >= 9 && attacker.stateTimer <= 17) ||
        (attacker.state === 'SPECIAL_WHIP_PULL' && attacker.stateTimer >= 5 && attacker.stateTimer <= 16) ||
        (attacker.state === 'SPECIAL_REPULSE' && attacker.stateTimer >= REPULSE_FIRE_FRAME && attacker.stateTimer <= REPULSE_FIRE_FRAME + 12);

      if (!activeWindow) return;
      if (typeof reaperSwingIsRanged === 'function' && reaperSwingIsRanged(attacker)) return; // Harvest Moon: those swings fire scythe waves (08e)

      // Divine Cleric Ground-Erupting AoE Self/Ally Heal Check (2% Max HP when AoE hits self; Basic 3 & 4 do NOT heal)
      const isClericGroundAoE = isClericAttacker && ['ATTACK1', 'ATTACK2', 'ATTACK3', 'ATTACK4', 'HEAVY_LAUNCH'].includes(attacker.state);
      const canClericSwingHeal = isClericAttacker && ['ATTACK1', 'ATTACK2', 'HEAVY_LAUNCH'].includes(attacker.state);
      if (canClericSwingHeal && !attacker.hasHealedCurrentSwing) {
        const selfDist = Math.hypot(attacker.x - (attacker.clericAoEX ?? attacker.x), attacker.y - (attacker.clericAoEY ?? attacker.y));
        const healRad = (attacker.clericAoERadius || 72) + 22;
        if (selfDist <= healRad && attacker.z < 95) {
          attacker.hasHealedCurrentSwing = true;
          healFighter(attacker, attacker.maxHp * 0.02, '2% HOLY AOE');
        }
      }
      // 2v2: Cleric LMB 1 & 2 also heal allies standing in the holy AoE (2% of their Max HP, once per swing)
      if (isClericAttacker && ['ATTACK1', 'ATTACK2'].includes(attacker.state)) {
        attacker.healedAllies = attacker.healedAllies || [];
        const healRad = (attacker.clericAoERadius || 72) + 22;
        for (const ally of alliesOf(attacker)) {
          if (!isAliveF(ally) || attacker.healedAllies.includes(ally) || ally.z >= 95) continue;
          if (Math.hypot(ally.x - (attacker.clericAoEX ?? attacker.x), ally.y - (attacker.clericAoEY ?? attacker.y)) <= healRad) {
            attacker.healedAllies.push(ally);
            healFighter(ally, ally.maxHp * 0.02, '2% HOLY AOE', attacker);
          }
        }
      }

      if (attacker.hasHitCurrentSwing || defender.state === 'KO') return;

      const dx = defender.x - attacker.x;
      const dy = defender.y - attacker.y;
      const dist = Math.hypot(dx, dy);
      const zDiff = Math.abs((defender.z || 0) - (attacker.z || 0));

      const isAirComboMove = ['AIR_ATTACK1', 'AIR_ATTACK2', 'AIR_ATTACK3', 'AIR_FINISHER'].includes(attacker.state);
      const isMageBasicAoE = attacker.classObj.id === 'MAGE' && ['ATTACK1', 'ATTACK2', 'ATTACK3', 'ATTACK4'].includes(attacker.state);
      const isMageLinearHeavy = attacker.classObj.id === 'MAGE' && attacker.state === 'HEAVY_LAUNCH';
      const isWhipPullSpecial = attacker.classObj.id === 'WHIPPER' && attacker.state === 'SPECIAL_WHIP_PULL';
      const isGunShot = attacker.classObj.id === 'GUNNER' && ['ATTACK1', 'ATTACK2', 'ATTACK3', 'ATTACK4', 'HEAVY_LAUNCH', 'SPECIAL_REPULSE'].includes(attacker.state);
      const isRepulse = isGunShot && attacker.state === 'SPECIAL_REPULSE';

      if (isAirComboMove) {
        const isRangedAir = orbLike(attacker.classObj.id) || attacker.classObj.id === 'MAGE' || attacker.classObj.id === 'GUNNER';
        const airReach = isRangedAir ? 9999 : (attacker.classObj.id === 'CLERIC' ? 126 * 1.45 : attacker.classObj.range * 1.45);
        const maxAirZ = isRangedAir ? 9999 : 165;
        if (dist > airReach || zDiff > maxAirZ) return;
      } else if (isGunShot) {
        // Spirit Gunslinger shots: a round travels along the aim line; it can only connect once it has reached the target
        const ff = gunFireFrame(attacker.state);
        if (attacker.stateTimer < ff) return;
        const heavyShot = attacker.state === 'HEAVY_LAUNCH';
        const aim = attacker.gunAim !== undefined ? attacker.gunAim : attacker.facing;
        const cosF = Math.cos(aim);
        const sinF = Math.sin(aim);
        const forwardDist = dx * cosF + dy * sinF;
        const lateralDist = Math.abs(-dx * sinF + dy * cosF);
        const range = isRepulse ? REPULSE_RANGE : (heavyShot ? GUN_HEAVY_RANGE : GUN_SHOT_RANGE);
        const speed = isRepulse ? REPULSE_SPEED : (heavyShot ? GUN_HEAVY_SPEED : GUN_SHOT_SPEED);
        const halfWidth = isRepulse ? REPULSE_WIDTH : (heavyShot ? 42 : 30);
        const travel = Math.min(range, (attacker.stateTimer - ff + 1) * speed);
        if (forwardDist < -10 || forwardDist > travel || lateralDist > halfWidth || zDiff > (isRepulse ? 130 : 110)) return;
      } else if (isWhipPullSpecial) {
        // Serpent Lasher Q Special: Long 390-range linear whip throw with generous soft aim-assist corridor
        const cosF = Math.cos(attacker.facing);
        const sinF = Math.sin(attacker.facing);
        const forwardDist = dx * cosF + dy * sinF;
        const lateralDist = Math.abs(-dx * sinF + dy * cosF);
        if (forwardDist < -5 || forwardDist > 395 || lateralDist > 68 || zDiff > 135) return;
      } else if (isClericGroundAoE) {
        // Cleric LMB Basic 1-4 & RMB Heavy Launch: Ground-erupting AoE hit check at clamped target point
        const aoeDist = Math.hypot(defender.x - (attacker.clericAoEX ?? attacker.x), defender.y - (attacker.clericAoEY ?? attacker.y));
        const aoeRad = (attacker.clericAoERadius || 72) + 18;
        if (aoeDist > aoeRad || zDiff > 135) return;
      } else if (isMageBasicAoE) {
        // Mage LMB Basic 1-4: Subtle sky-falling meteor AoE hit check at clamped target point
        const aoeDist = Math.hypot(defender.x - (attacker.mageAoEX ?? attacker.x), defender.y - (attacker.mageAoEY ?? attacker.y));
        const aoeRad = (attacker.mageAoERadius || 68) + 18;
        if (aoeDist > aoeRad || zDiff > 125) return;
      } else if (isMageLinearHeavy) {
        // Mage RMB / Heavy Launch: Long-Range Linear Arcane Beam attack along attacker.facing
        const cosF = Math.cos(attacker.facing);
        const sinF = Math.sin(attacker.facing);
        const forwardDist = dx * cosF + dy * sinF;
        const lateralDist = Math.abs(-dx * sinF + dy * cosF);
        if (forwardDist < -10 || forwardDist > 345 || lateralDist > 54 || zDiff > 125) return;
      } else {
        const isRangedSpecialDunk = attacker.state === 'DUNK_SLAM' && (orbLike(attacker.classObj.id) || attacker.classObj.id === 'MAGE' || attacker.classObj.id === 'GUNNER');
        const baseRange = (attacker.classObj.id === 'MAGE' || attacker.classObj.id === 'CLERIC') ? 128 : attacker.classObj.range;
        const reach = isRangedSpecialDunk
          ? 9999
          : (attacker.state === 'SPECIAL_SLAM'
            ? 180
            : (attacker.state === 'SPECIAL_DASH'
              ? 148
              : baseRange * (attacker.state === 'DUNK_SLAM' ? 1.45 : ((attacker.state === 'HEAVY_LAUNCH' || attacker.state === 'ATTACK4') ? 1.15 : 1.0))));
        const maxZDiff = isRangedSpecialDunk ? 9999 : (attacker.state === 'DUNK_SLAM' ? 165 : 115);
        if (dist > reach || zDiff > maxZDiff) return;

        // Angle cone check (DUNK_SLAM, SPECIAL_SLAM, and SPECIAL_DASH do not require manual aiming!)
        if (attacker.state !== 'SPECIAL_SLAM' && attacker.state !== 'SPECIAL_DASH' && attacker.state !== 'DUNK_SLAM') {
          const angleToDef = Math.atan2(dy, dx);
          let angleDiff = Math.atan2(Math.sin(angleToDef - attacker.facing), Math.cos(angleToDef - attacker.facing));
          const maxCone = orbLike(attacker.classObj.id) ? 1.15 : 1.45;
          if (dist > 48 && Math.abs(angleDiff) > maxCone) return;
        }
      }

      // City cover: crates / barriers block ground-level line of sight (sky-falling AoEs, dunks, slams and air combos go over it)
      const losExempt = isAirComboMove || isClericGroundAoE || isMageBasicAoE || ['DUNK_SLAM', 'SPECIAL_SLAM'].includes(attacker.state);
      if (!losExempt && currentArena === 'CITY') {
        const cov = coverBetween(attacker, defender);
        if (cov) {
          attacker.hasHitCurrentSwing = true;
          if (attacker.lastTracer) attacker.lastTracer.life = Math.min(attacker.lastTracer.life, 1);
          const sx = Math.max(cov.x - cov.w / 2, Math.min(cov.x + cov.w / 2, attacker.x));
          const sy = Math.max(cov.y - cov.d / 2, Math.min(cov.y + cov.d / 2, attacker.y));
          spawnHitSparks(sx, sy, Math.min(cov.ht - 6, 45), '#cbd5e1', 12, 7);
          return;
        }
      }

      // Repulsed enemies are briefly out of the Gunslinger's reach (Q is purely defensive: no E -> Chase follow-up)
      if (defender.repulseGrace > 0 && attacker.classObj.id === 'GUNNER') {
        attacker.hasHitCurrentSwing = true;
        if (attacker.lastTracer) attacker.lastTracer.life = Math.min(attacker.lastTracer.life, 1);
        spawnCallout(defender.x, defender.y, defender.z + 35, '⛨ OUT OF REACH', '#e2e8f0', 0.95);
        return;
      }

      // Blinded by Smite (08g): this swing misses
      if (attacker.blindTimer > 0) {
        attacker.hasHitCurrentSwing = true;
        spawnCallout(defender.x, defender.y, defender.z + 35, '🌫️ MISS (BLINDED)', '#fef08a', 0.95);
        return;
      }
      // Check Defender Dash/Dodge i-frames (0.3s invulnerability)
      if (defender.iframeTimer > 0) {
        if (defender.state === 'ZSK_IAIDO' && zIaidoCounter(defender, attacker)) { attacker.hasHitCurrentSwing = true; return; } // Kensei Iaido (08g)
        attacker.hasHitCurrentSwing = true;
        sfx.play('chase');
        spawnCallout(defender.x, defender.y, defender.z + 35, '💨 DODGED! (I-FRAME)', '#38bdf8', 1.1);
        return;
      }

      attacker.hasHitCurrentSwing = true;
      attacker.target = defender; // whoever you connect with becomes your target (Chase / Dunk follow them)
      if (isGunShot && attacker.lastTracer) attacker.lastTracer.life = Math.min(attacker.lastTracer.life, 1);

      // Check Defender TIMED PARRY (First 11 frames of GUARD)
      if (defender.state === 'GUARD' && defender.stateTimer <= 11) {
        sfx.play('parry');
        hitStopOn(18, [attacker, defender]);
        camera.shake = 14;
        defender.state = 'PARRY_SUCCESS';
        defender.stateTimer = 0;
        defender.stateDuration = 18;
        gainSpirit(defender, 28);

        attacker.state = 'HITSTUN';
        attacker.stateTimer = 0;
        attacker.stateDuration = 38; // Stunned!
        attacker.vx = -Math.cos(attacker.facing) * 8;
        attacker.vy = -Math.sin(attacker.facing) * 8;

        spawnShockwave((attacker.x + defender.x) * 0.5, (attacker.y + defender.y) * 0.5, defender.z + 40, '#f5c542', 135, false);
        spawnHitSparks((attacker.x + defender.x) * 0.5, (attacker.y + defender.y) * 0.5, defender.z + 40, '#f5c542', 24, 11);
        spawnCallout(defender.x, defender.y, defender.z + 30, '⚡ PERFECT PARRY!', '#f5c542', 1.35);
        return;
      }

      // Standard Guard Block (after frame 11)
      if (defender.state === 'GUARD' && isRepulse) {
        applyRepulseHit(attacker, defender, true);
        return;
      }
      if (defender.state === 'GUARD' && attacker.state !== 'DUNK_SLAM') {
        sfx.play('hit');
        hitStopOn(10, [attacker, defender]);
        const chipDmg = Math.round(12 * attacker.dmgScale);
        defender.hp = Math.max(1, defender.hp - chipDmg);
        defender.vx = Math.cos(attacker.facing) * 7.5;
        defender.vy = Math.sin(attacker.facing) * 7.5;
        spawnHitSparks(defender.x, defender.y, defender.z + 35, '#38bdf8', 10, 6);
        spawnCallout(defender.x, defender.y, defender.z + 15, 'GUARDED', '#38bdf8', 0.95);
        return;
      }

      // DIRECT HIT CONFIRMED!
      attacker.comboCounter++;
      attacker.comboResetTimer = 95;
      gainSpirit(attacker, 12);

      const isOrb = orbLike(attacker.classObj.id);
      const isMage = attacker.classObj.id === 'MAGE';
      const isCleric = attacker.classObj.id === 'CLERIC';
      const isGun = attacker.classObj.id === 'GUNNER';
      const hitX = (isOrb || isMage || isCleric || isGun) ? defender.x : (attacker.x + defender.x) * 0.5;
      const hitY = (isOrb || isMage || isCleric || isGun) ? defender.y : (attacker.y + defender.y) * 0.5;

      if (attacker.state === 'AIR_ATTACK1' || attacker.state === 'AIR_ATTACK2' || attacker.state === 'AIR_ATTACK3') {
        // 3-Hit RMB Air Basic Combo: keeps both fighters suspended in mid-air (or ranged hold for Onmyo/Mage)
        const airStep = attacker.state === 'AIR_ATTACK1' ? 1 : (attacker.state === 'AIR_ATTACK2' ? 2 : 3);
        const baseDmg = airStep === 1 ? 34 : (airStep === 2 ? 42 : 52);
        const dmg = Math.round(baseDmg * attacker.dmgScale);
        applyDamage(defender, dmg);
        sfx.play('hit');

        hitStopOn(11, [attacker, defender]);
        camera.shake = 6 + airStep * 1.5;

        defender.state = 'LAUNCHED';
        defender.stateTimer = 0;
        defender.stateDuration = 54;
        defender.facing = Math.atan2(-dy, -dx);

        if (isOrb) {
          defender.heldByOrbChase = true;
          defender.vx = 0;
          defender.vy = 0;
          defender.vz = 0;
          defender.z = Math.max(defender.z, 150);
          spawnShockwave(defender.x, defender.y, defender.z + 35, attacker.config.glowColor, 75 + airStep * 12, true);
        } else if (isMage) {
          defender.boundByMageSigil = true;
          defender.vx = 0;
          defender.vy = 0;
          defender.vz = 0;
          defender.z = Math.max(defender.z, 158);
          spawnShockwave(defender.x, defender.y, defender.z + 35, attacker.config.glowColor, 80 + airStep * 12, false);
        } else if (isGun) {
          defender.heldByGunfire = true;
          defender.vx = 0;
          defender.vy = 0;
          defender.vz = 0;
          defender.z = Math.max(defender.z, 145);
        } else {
          const sharedAirZ = Math.max(attacker.z, defender.z, 120);
          attacker.z = sharedAirZ;
          defender.z = sharedAirZ;
          attacker.vz = 3.2;
          defender.vz = 3.2;
          defender.vx = Math.cos(attacker.facing) * 2.5;
          defender.vy = Math.sin(attacker.facing) * 2.5;
        }

        spawnHitSparks(hitX, hitY, defender.z + 40, attacker.config.glowColor, 18, 9);
        if (airStep === 3) {
          spawnCallout(defender.x, defender.y, defender.z + 45, '🌪️ AIR COMBO ×3! [LMB = FINISHER]', '#38bdf8', 1.2);
        } else {
          spawnCallout(defender.x, defender.y, defender.z + 40, `✈️ AIR HIT ×${airStep}!`, '#38bdf8', 1.05);
        }
      } else if (attacker.state === 'AIR_FINISHER') {
        // LMB after 3 RMB Air Attacks: Dual-Knockback Air Finisher that blows BOTH player and enemy back and ends the combo!
        hitStopOn(16, [attacker, defender]);
        camera.shake = 18;
        sfx.play('heavyHit');

        const dmg = Math.round(96 * attacker.dmgScale);
        applyDamage(defender, dmg);

        // The combo is over: a stun used for this combo ends here
        defender.stunTimer = 0;
        defender.isStunned = false;
        defender.stunSpentOnLanding = false;

        // Release any ranged air holds and clear chase follow-up states
        defender.heldByOrbChase = false;
        defender.boundByMageSigil = false;
        defender.heldByGunfire = false;
        defender.skyLaunched = false;
        defender.thrownByAttack4 = true;
        defender.wakeUpIframes = true; // i-frames when they get back up (see physics loop)
        attacker.inChaseFollowup = false;
        attacker.chaseWindowTimer = 0;
        attacker.pendingSkyChase = 0;
        attacker.bufferedSkyChase = false;
        attacker.bufferedAction = null;

        const outAng = Math.atan2(dy, dx);
        // Knock Enemy Back Away from Attacker
        defender.facing = Math.atan2(-dy, -dx);
        defender.vx = Math.cos(outAng) * 24.5;
        defender.vy = Math.sin(outAng) * 24.5;
        defender.vz = 7.5;
        if (defender.state !== 'KO') {
          defender.state = 'HITSTUN';
          defender.stateTimer = 0;
          defender.stateDuration = 42;
        }

        // Knock Player (Attacker) Back in the Opposite Direction!
        attacker.vx = -Math.cos(outAng) * 16.5;
        attacker.vy = -Math.sin(outAng) * 16.5;
        attacker.vz = Math.max(attacker.vz, 6.5);
        attacker.z = Math.max(attacker.z, 18);

        spawnShockwave(hitX, hitY, defender.z + 35, '#ffffff', 145, true);
        spawnShockwave(hitX, hitY, defender.z + 35, attacker.config.trimColor, 115, false);
        spawnHitSparks(hitX, hitY, defender.z + 35, attacker.config.glowColor, 28, 12);
        spawnCallout(defender.x, defender.y, defender.z + 45, '💥 AIR FINISHER! +' + dmg, '#f5c542', 1.35);
      } else if (isRepulse) {
        applyRepulseHit(attacker, defender, false);
      } else if (attacker.state === 'ATTACK1' || attacker.state === 'ATTACK2' || attacker.state === 'ATTACK3') {
        const mageAscended = isMage && attacker.ultMageTimer > 0; // Astral Ascension: only LMB 1 skips stagger
        const isLightPokeNoStagger = (isMage || isCleric || isGun) && (attacker.state === 'ATTACK1' || (attacker.state === 'ATTACK2' && !mageAscended));

        const baseDmg = attacker.state === 'ATTACK1' ? 38 : (attacker.state === 'ATTACK2' ? 46 : 58);
        const dmg = Math.round(baseDmg * attacker.dmgScale);
        applyDamage(defender, dmg);
        sfx.play('hit');

        if (!isLightPokeNoStagger) {
          // 0.25-second (15-frame) hit-stop freeze, hitstun & stagger on standard hits (and Mage/Cleric 3rd LMB)
          hitStopOn(15, [attacker, defender]);
          camera.shake = 7;

          defender.state = 'HITSTUN';
          defender.stateTimer = 0;
          // Preserve remaining Stun duration if defender is currently Stun Locked!
          defender.stateDuration = Math.max(24, defender.stunTimer);
          defender.facing = Math.atan2(-dy, -dx);
          defender.vx = Math.cos(attacker.facing) * 6.2;
          defender.vy = Math.sin(attacker.facing) * 6.2;
        } else {
          camera.shake = 3;
        }

        spawnHitSparks(hitX, hitY, defender.z + 40, attacker.config.glowColor, 16, 8);
      } else if (attacker.state === 'ATTACK4') {
        // 4th LMB Basic Attack Finisher: Throws enemy 20% further away across the floor, ending the combo (no Chase window)
        hitStopOn(16, [attacker, defender]);
        camera.shake = 14;
        sfx.play('heavyHit');

        const dmg = Math.round(82 * attacker.dmgScale);
        applyDamage(defender, dmg);

        defender.state = 'HITSTUN';
        defender.skyLaunched = false;
        defender.thrownByAttack4 = true;
        defender.stateTimer = 0;
        defender.stateDuration = Math.max(40, defender.stunTimer);
        defender.facing = Math.atan2(-dy, -dx);
        // 20% further horizontal knockback throw away from attacker so LMB cannot follow up
        defender.vx = Math.cos(attacker.facing) * 28.2;
        defender.vy = Math.sin(attacker.facing) * 28.2;
        defender.vz = 8.6;
        defender.z = Math.max(defender.z, 10);

        // End combo cleanly — no Chase window
        attacker.chaseWindowTimer = 0;
        attacker.pendingSkyChase = 0;
        attacker.bufferedSkyChase = false;
        attacker.bufferedAction = null;

        spawnShockwave(hitX, hitY, defender.z + 35, attacker.config.trimColor, 115, true);
        spawnHitSparks(hitX, hitY, defender.z + 35, attacker.config.glowColor, 22, 11);
        spawnCallout(defender.x, defender.y, defender.z + 30, '💥 4TH BASIC THROW!', '#38bdf8', 1.2);
      } else if (attacker.state === 'SPECIAL_DASH') {
        // Kensei Ronin Q Special: Flash Step End-Slash that propels target HIGH in the air + in a direction & opens CHASE READY!
        hitStopOn(16, [attacker, defender]);
        camera.shake = 14;
        sfx.play('heavyHit');

        const dmg = Math.round(78 * attacker.dmgScale);
        applyDamage(defender, dmg);

        defender.state = 'LAUNCHED';
        defender.skyLaunched = false;
        defender.stateTimer = 0;
        defender.stateDuration = Math.max(76, defender.stunTimer);
        defender.facing = Math.atan2(-dy, -dx);
        // Propel high up into the sky (vz = 20.5) AND forward in the slash direction!
        defender.vx = Math.cos(attacker.facing) * 16.5;
        defender.vy = Math.sin(attacker.facing) * 16.5;
        defender.vz = 20.5;
        defender.z = Math.max(defender.z, 22);

        if (defender.stunTimer > 0) defender.stunSpentOnLanding = true; // stun lasts through the air combo, ends on landing
        // Open CHASE READY target-lock window on Kensei Ronin!
        attacker.chaseWindowTimer = 58;

        spawnShockwave(hitX, hitY, defender.z + 35, '#38bdf8', 125, true);
        spawnHitSparks(hitX, hitY, defender.z + 35, '#f5c542', 24, 12);
        spawnCallout(defender.x, defender.y, defender.z + 30, '⚡ FLASH LAUNCH! [SPACE: CHASE]', '#38bdf8', 1.3);
      } else if (attacker.state === 'SPECIAL_WHIP_PULL') {
        // Serpent Lasher Q Special: Long Whip Snare that hooks the enemy and pulls them right to your position!
        hitStopOn(12, [attacker, defender]);
        camera.shake = 13;
        sfx.play('heavyHit');
        sfx.play('chase');

        const dmg = Math.round(58 * attacker.dmgScale);
        applyDamage(defender, dmg);

        attacker.whipHookedOpp = true;
        const pullDestX = attacker.x + Math.cos(attacker.facing) * 56;
        const pullDestY = attacker.y + Math.sin(attacker.facing) * 56;
        defender.pulledByWhip = true;
        defender.whipPullTargetX = pullDestX;
        defender.whipPullTargetY = pullDestY;
        defender.facing = Math.atan2(-dy, -dx);
        defender.vz = Math.max(defender.vz, 5.5);
        if (defender.state !== 'KO') {
          defender.state = 'HITSTUN';
          defender.stateTimer = 0;
          defender.stateDuration = Math.max(38, defender.stunTimer);
        }

        spawnShockwave(defender.x, defender.y, defender.z + 35, attacker.config.glowColor, 105, true);
        spawnHitSparks(defender.x, defender.y, defender.z + 35, attacker.config.trimColor, 24, 11);
        spawnCallout(defender.x, defender.y, defender.z + 40, '🐍 HOOKED & PULLED!', '#f472b6', 1.32);
      } else if (attacker.state === 'HEAVY_LAUNCH') {
        // 18-frame hit-stop on Heavy Launch Attack: propels target HIGH in the air + in a direction!
        hitStopOn(18, [attacker, defender]);
        camera.shake = 16;
        sfx.play('heavyHit');

        const dmg = Math.round(92 * attacker.dmgScale);
        applyDamage(defender, dmg);

        defender.state = 'LAUNCHED';
        defender.skyLaunched = false;
        defender.stateTimer = 0;
        defender.stateDuration = 78;
        defender.facing = Math.atan2(-dy, -dx);
        // High-altitude directional launch (Whipper's Upwards Whip hit launches slightly more vertically!)
        const isWhipUp = attacker.classObj.id === 'WHIPPER';
        defender.vx = Math.cos(attacker.facing) * (isWhipUp ? 16.5 : 21.5);
        defender.vy = Math.sin(attacker.facing) * (isWhipUp ? 16.5 : 21.5);
        defender.vz = isWhipUp ? 23.0 : 21.2;
        defender.z = Math.max(defender.z, 22);

        if (defender.stunTimer > 0) defender.stunSpentOnLanding = true; // stun lasts through the air combo, ends on landing
        // Open CHASE READY target-lock window on Attacker!
        attacker.chaseWindowTimer = 58;
        if (isGun) gunLaunchBurst(attacker, defender);
        if (reaperEmpowered(attacker)) { reaperFloat(attacker, defender); return; } // Harvest Moon: E floats instead of Chase

        spawnShockwave(hitX, hitY, defender.z + 40, attacker.config.glowColor, 130, true);
        spawnHitSparks(hitX, hitY, defender.z + 40, '#f5c542', 26, 12);
        spawnCallout(defender.x, defender.y, defender.z + 25, isWhipUp ? '🐍 UPWARDS WHIP LAUNCH! [SPACE: CHASE]' : '💥 SKY LAUNCH! [SPACE: CHASE]', '#f5c542', 1.25);
      } else if (attacker.state === 'SPECIAL_SLAM') {
        // Celestial Miko Q Special: Point-Blank Ground Slam that propels strictly UP (zero X/Y movement), THEN Procs Chase!
        hitStopOn(10, [attacker, defender]);
        camera.shake = 22;
        sfx.play('heavyHit');

        const dmg = Math.round(88 * attacker.dmgScale);
        applyDamage(defender, dmg);

        defender.state = 'LAUNCHED';
        defender.stateTimer = 0;
        defender.stateDuration = 88;
        defender.skyLaunched = true;
        defender.facing = Math.atan2(-dy, -dx);
        // Strictly vertical sky-lift: ZERO movement in X or Y axis!
        defender.vx = 0;
        defender.vy = 0;
        defender.vz = 23.5;
        defender.z = Math.max(defender.z, 24);

        if (defender.stunTimer > 0) defender.stunSpentOnLanding = true; // stun lasts through the air combo, ends on landing
        // Wait 12 frames while enemy rockets vertically into the air, THEN proc CHASE READY!
        attacker.pendingSkyChase = 12;
        attacker.bufferedSkyChase = false;

        spawnShockwave(attacker.x, attacker.y, 0, '#f5c542', 180, false);
        spawnShockwave(defender.x, defender.y, defender.z + 30, attacker.config.glowColor, 125, false);
        spawnHitSparks(defender.x, defender.y, defender.z + 30, '#f5c542', 30, 14);
        spawnCallout(defender.x, defender.y, defender.z + 45, '🌋 VERTICAL SKY-LIFT!', '#fb7185', 1.32);
      } else if (attacker.state === 'DUNK_SLAM') {
        // Check Sweet-Spot for ⚡ JUST DUNK ATTACK! (For Onmyo & Mage, sweet-spot is timing the slam while the hold seal locks in)
        const isRangedDunk = isOrb || isMage || isGun;
        const sweetDist = 85;
        const isSweetSpot = isRangedDunk
          ? (attacker.orbHoldTimerAtDunk >= 8 && attacker.orbHoldTimerAtDunk <= 28)
          : (dist <= sweetDist && zDiff <= 95);
        hitStopOn(16, [attacker, defender]);
        camera.shake = isSweetSpot ? 20 : 14;
        sfx.play(isSweetSpot ? 'justDunk' : 'heavyHit');

        const baseDmg = isSweetSpot ? 145 : 98;
        const dmg = Math.round(baseDmg * attacker.dmgScale);
        applyDamage(defender, dmg);

        // ASTRAL ARCHMAGE RANGED DUNK: Call down a Colossal Extinction Comet from the sky portal to drive the target into a crater!
        if (isMage) {
          const sharedZ = Math.max(defender.z, 150);
          defender.boundByMageSigil = false;
          defender.skyLaunched = false;
          defender.mageSlammed = true;
          defender.mageSlamSweet = isSweetSpot;
          defender.mageSlamDmg = dmg;
          defender.mageSlamColor = attacker.config.glowColor;
          defender.mageSlamTrim = attacker.config.trimColor;
          defender.z = sharedZ;
          defender.vx = 0;
          defender.vy = 0;
          defender.vz = -29.0; // Driven straight down into the shrine floor by the giant Extinction Comet!
          if (defender.state !== 'KO') {
            defender.state = 'DUNK_VICTIM_DIVE';
            defender.stateTimer = 0;
            defender.stateDuration = 45;
          }

          // Archmage lands on their feet at their ranged casting position
          attacker.z = 0;
          attacker.vx = 0;
          attacker.vy = 0;
          attacker.vz = 0;
          attacker.inChaseFollowup = false;
          attacker.state = 'DUNK_LAND';
          attacker.stateTimer = 0;
          attacker.stateDuration = 30;
          attacker.chaseWindowTimer = 0;
          attacker.pendingSkyChase = 0;
          attacker.bufferedSkyChase = false;
          attacker.bufferedAction = null;

          spawnShockwave(defender.x, defender.y, sharedZ + 95, isSweetSpot ? '#f5c542' : attacker.config.glowColor, 165, false);
          spawnHitSparks(defender.x, defender.y, sharedZ + 30, isSweetSpot ? '#f5c542' : attacker.config.glowColor, 34, 14);
          if (isSweetSpot) {
            spawnCallout(defender.x, defender.y, sharedZ + 45, '⚡ JUST GRAND STARFALL!', '#f5c542', 1.45);
          } else {
            spawnCallout(defender.x, defender.y, sharedZ + 35, '☄️ EXTINCTION COMET SLAM!', '#38bdf8', 1.28);
          }
          return;
        }

        // SPIRIT GUNSLINGER EXPLOSIVE SLAM: an explosive round blasts the pinned target straight down into the floor
        if (isGun) {
          const sharedZ = Math.max(defender.z, 140);
          defender.heldByGunfire = false;
          defender.skyLaunched = false;
          defender.gunSlammed = true;
          defender.gunSlamSweet = isSweetSpot;
          defender.gunSlamDmg = dmg;
          defender.gunSlamColor = attacker.config.glowColor;
          defender.gunSlamTrim = attacker.config.trimColor;
          defender.z = sharedZ;
          defender.vx = 0;
          defender.vy = 0;
          defender.vz = -28.0;
          if (defender.state !== 'KO') {
            defender.state = 'DUNK_VICTIM_DIVE';
            defender.stateTimer = 0;
            defender.stateDuration = 45;
          }
          attacker.z = 0;
          attacker.vx = -Math.cos(attacker.facing) * 3.5; // recoil from the big round
          attacker.vy = -Math.sin(attacker.facing) * 3.5;
          attacker.vz = 0;
          attacker.inChaseFollowup = false;
          attacker.state = 'DUNK_LAND';
          attacker.stateTimer = 0;
          attacker.stateDuration = 30;
          attacker.chaseWindowTimer = 0;
          attacker.pendingSkyChase = 0;
          attacker.bufferedSkyChase = false;
          attacker.bufferedAction = null;

          spawnShockwave(defender.x, defender.y, sharedZ + 38, isSweetSpot ? '#f5c542' : '#fb923c', 140, true);
          spawnHitSparks(defender.x, defender.y, sharedZ + 38, isSweetSpot ? '#f5c542' : '#fb923c', 30, 13);
          if (isSweetSpot) {
            spawnCallout(defender.x, defender.y, sharedZ + 45, '⚡ JUST EXPLOSIVE SLAM!', '#f5c542', 1.42);
          } else {
            spawnCallout(defender.x, defender.y, sharedZ + 35, '💥 EXPLOSIVE ROUND!', '#fb923c', 1.25);
          }
          return;
        }

        // ONMYO MYSTIC TELEKINETIC SLAM: Crush the held target straight down from afar while Onmyo lands on their feet!
        if (isOrb) {
          const sharedZ = Math.max(defender.z, 145);
          defender.heldByOrbChase = false;
          defender.skyLaunched = false;
          defender.orbSlammed = true;
          defender.fanSlammed = attacker.classObj.id === 'FAN'; // Fan: Tempest Downdraft visuals/texts
          defender.orbSlamSweet = isSweetSpot;
          defender.orbSlamDmg = dmg;
          defender.orbSlamColor = attacker.config.glowColor;
          defender.orbSlamTrim = attacker.config.trimColor;
          defender.z = sharedZ;
          defender.vx = 0;
          defender.vy = 0;
          defender.vz = -28.0; // Crushed straight down into the floor by the Spirit Orb!
          if (defender.state !== 'KO') {
            defender.state = 'DUNK_VICTIM_DIVE';
            defender.stateTimer = 0;
            defender.stateDuration = 45;
          }

          // Mystic stays at their own position and performs a grounded telekinetic downward slam pose
          attacker.z = 0;
          attacker.vx = 0;
          attacker.vy = 0;
          attacker.vz = 0;
          attacker.inChaseFollowup = false;
          attacker.state = 'DUNK_LAND';
          attacker.stateTimer = 0;
          attacker.stateDuration = 30;
          attacker.chaseWindowTimer = 0;
          attacker.pendingSkyChase = 0;
          attacker.bufferedSkyChase = false;
          attacker.bufferedAction = null;

          spawnShockwave(defender.x, defender.y, sharedZ, isSweetSpot ? '#f5c542' : attacker.config.glowColor, 140, true);
          spawnHitSparks(defender.x, defender.y, sharedZ, isSweetSpot ? '#f5c542' : (defender.fanSlammed ? attacker.config.glowColor : '#c084fc'), 30, 13);
          if (defender.fanSlammed) {
            spawnCallout(defender.x, defender.y, sharedZ + 35, isSweetSpot ? '⚡ JUST TEMPEST DOWNDRAFT!' : '🪭 TEMPEST DOWNDRAFT!', isSweetSpot ? '#f5c542' : '#f9a8d4', isSweetSpot ? 1.42 : 1.25);
          } else if (isSweetSpot) {
            spawnCallout(defender.x, defender.y, sharedZ + 35, '⚡ JUST TELEKINETIC SLAM!', '#f5c542', 1.42);
          } else {
            spawnCallout(defender.x, defender.y, sharedZ + 30, '🔮 TELEKINETIC ORB CRUSH!', '#c084fc', 1.25);
          }
          return;
        }

        // Stage 1 of Melee Dunk Finisher Animation: Lock both fighters high in the air and rocket them down together!
        const sharedZ = Math.max(attacker.z, defender.z, 135);
        const WasVerticalLift = defender.skyLaunched;
        const diveVx = WasVerticalLift ? 0 : Math.cos(attacker.facing) * 7.5;
        const diveVy = WasVerticalLift ? 0 : Math.sin(attacker.facing) * 7.5;

        defender.skyLaunched = false;
        defender.heldByOrbChase = false;
        defender.boundByMageSigil = false;
        defender.heldByGunfire = false;
        defender.z = sharedZ;
        defender.vx = diveVx;
        defender.vy = diveVy;
        defender.vz = -25.0; // High-speed meteor plunge to the floor
        if (defender.state !== 'KO') {
          defender.state = 'DUNK_VICTIM_DIVE';
          defender.stateTimer = 0;
          defender.stateDuration = 45;
        }

        // Attacker rides right above the target, driving them into the ground
        attacker.x = defender.x - Math.cos(attacker.facing) * 18;
        attacker.y = defender.y - Math.sin(attacker.facing) * 18;
        attacker.z = sharedZ + 22;
        attacker.vx = diveVx;
        attacker.vy = diveVy;
        attacker.vz = -25.0;
        attacker.state = 'DUNK_DIVE';
        attacker.stateTimer = 0;
        attacker.stateDuration = 45;
        attacker.dunkSweetSpot = isSweetSpot;
        attacker.dunkDmg = dmg;
        attacker.chaseWindowTimer = 0;
        attacker.pendingSkyChase = 0;
        attacker.bufferedSkyChase = false;
        attacker.bufferedAction = null;

        spawnShockwave(defender.x, defender.y, sharedZ, isSweetSpot ? '#f5c542' : attacker.config.glowColor, 130, true);
        spawnHitSparks(defender.x, defender.y, sharedZ, isSweetSpot ? '#f5c542' : '#ff1e56', 28, 13);

        if (isSweetSpot) {
          spawnCallout(defender.x, defender.y, sharedZ + 35, '⚡ JUST DUNK LOCKED!', '#f5c542', 1.38);
        } else {
          spawnCallout(defender.x, defender.y, sharedZ + 30, '☄️ METEOR DUNK DIVE!', '#fb7185', 1.2);
        }
      }
    }

    function applyDamage(victim, amount) {
      let remaining = amount;
      const iron = boonCount(victim, 'IRON'); // Endless boon: take 8% less damage per stack
      if (iron && remaining > 0) remaining = Math.max(1, Math.round(remaining * (1 - 0.08 * iron)));
      // Combo damage tally for the HUD (shown next to the hit counter); shield-absorbed damage counts too
      const dealer = comboAttackerOf(victim);
      statsDamage(victim, dealer, amount);
      if (dealer && dealer !== victim && amount > 0 && dealer.comboCounter > 0) dealer.comboDamage = (dealer.comboDamage || 0) + amount;
      // Absorb incoming damage with Titan Berserker's shield first!
      if (victim.shieldHp > 0) {
        const absorbed = Math.min(victim.shieldHp, remaining);
        victim.shieldHp -= absorbed;
        remaining -= absorbed;
        spawnHitSparks(victim.x, victim.y, victim.z + 40, '#f5c542', 10, 6);
        if (victim.shieldHp <= 0) {
          victim.shieldTimer = 0;
          spawnShockwave(victim.x, victim.y, victim.z + 35, '#f5c542', 85, true);
          spawnCallout(victim.x, victim.y, victim.z + 30, '🛡️ SHIELD BROKEN!', '#fb923c', 1.05);
        }
      }

      // Training Dummy Mode: Infinite HP (never dies, refills if depleted or when combo resets)
      if (gameMode === 'TRAINING' && victim.slot === 1) {
        victim.hp = victim.hp - remaining <= 1 ? victim.maxHp : victim.hp - remaining;
        gainSpirit(victim, 8);
        victim.dummyResetTimer = 0;
        return;
      }

      const hpBefore = victim.hp;
      victim.hp = Math.max(0, victim.hp - remaining);
      const leech = boonCount(dealer, 'LEECH'); // Endless boon: heal 4% of the damage you deal per stack
      if (leech && dealer !== victim && dealer.state !== 'KO' && dealer.hp > 0) dealer.hp = Math.min(dealer.maxHp, dealer.hp + (hpBefore - victim.hp) * 0.04 * leech);
      gainSpirit(victim, 8);
      koIfDown(victim);
    }

    // Put a fighter at 0 HP into KO (called by applyDamage, and every frame as a safety net: a hit reaction
    // running after the killing blow could otherwise leave someone standing at 0 HP)
    function koIfDown(victim) {
      if (victim.hp < 1 && victim.state !== 'KO') { // under 1 HP shows as "0" on the HUD: that is down
        victim.hp = 0;
        victim.state = 'KO';
        victim.stateTimer = 0;
        victim.stateDuration = 0;
        // A defeated fighter is out of the fight: nothing can hold, pull, stun or move it any more
        victim.stunTimer = 0;
        victim.isStunned = false;
        victim.heldByOrbChase = victim.boundByMageSigil = victim.heldByGunfire = false;
        victim.pulledByWhip = victim.skyLaunched = false;
        victim.shieldHp = 0;
        victim.activeSlash = null;
        victim.inChaseFollowup = false;
        victim.chaseWindowTimer = victim.pendingSkyChase = 0;
        victim.bufferedAction = null;
        victim.ultArmor = false;
        if (victim.isShape) { pveOnShapeKO(victim); return; } // Shapes Land: pop + coins (13d)
        victim.vx = -Math.cos(victim.facing) * 12;
        victim.vy = -Math.sin(victim.facing) * 12;
        victim.vz = 10;
        hitStopFrames = 24;
        camera.shake = 24;
        sfx.play('gong');
        spawnCallout(victim.x, victim.y, victim.z + 40, '💀 SOVEREIGN DEFEATED!', '#e11d48', 1.5);
        if (isFFA) { // free-for-all: the round ends when one fighter is left standing
          const alive = fighters.filter(f => f.state !== 'KO' && f.hp >= 1);
          if (alive.length <= 1) handleRoundEnd(alive.length ? alive[0].team : victim.team);
        } else if (teamEliminated(victim.team)) handleRoundEnd(1 - victim.team); // round ends when a whole team is down
      }
    }
