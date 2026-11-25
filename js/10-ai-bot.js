    // ============================================================================
    // 10. AI BOT CONTROLLER (NOVICE / ADEPT / MASTER)
    // ============================================================================
    function updateAiBot(bot, target) {
      if (gameState !== 'PLAYING' || bot.state === 'KO' || target.state === 'KO') return;

      const dx = target.x - bot.x;
      const dy = target.y - bot.y;
      const dist = Math.hypot(dx, dy);
      const angToTarget = Math.atan2(dy, dx);

      const aggroChance = aiDifficulty === 'NOVICE' ? 0.025 : (aiDifficulty === 'ADEPT' ? 0.065 : 0.13);
      const chaseChance = aiDifficulty === 'NOVICE' ? 0.03 : (aiDifficulty === 'ADEPT' ? 0.12 : 0.28);
      const parryChance = aiDifficulty === 'NOVICE' ? 0.01 : (aiDifficulty === 'ADEPT' ? 0.05 : 0.14);

      // Stunned or telekinetically/astrally suspended bots cannot act
      if (bot.stunTimer > 0 || bot.heldByOrbChase || bot.boundByMageSigil || bot.heldByGunfire) return;

      // Cleric praying (Q held): keep still and let the channel run (08g ends it)
      if (bot.clericChannelOn) { bot.vx *= 0.5; bot.vy *= 0.5; return; }

      // Ultimate [R]: fire it when it makes sense / keep it going (whip flurry)
      if (aiUltimate(bot, target, dist)) return;

      // 0. AI Combo Break when caught in a multi-hit combo or launch (cannot break if Stunned)
      if (bot.comboBreakCooldown <= 0 && !bot.isStunned && ['HITSTUN', 'LAUNCHED', 'WALL_SPLAT', 'GROUND_BOUNCE'].includes(bot.state) && target.comboCounter >= 2) {
        const breakChance = aiDifficulty === 'NOVICE' ? 0.015 : (aiDifficulty === 'ADEPT' ? 0.05 : 0.12);
        if (simRand() < breakChance) {
          executeComboBreak(bot, comboAttackerOf(bot));
          return;
        }
      }

      // 1. Wall Counter Tech
      if (bot.wallTechWindow > 0 && simRand() < chaseChance * 1.4) {
        triggerWallCounter(bot, target);
        return;
      }

      // 2. Pursuit Chase Leap when target is launched
      if (bot.chaseWindowTimer > 0 && simRand() < chaseChance) {
        startChaseLeap(bot, target, false);
        return;
      }

      // 3. Post-Chase AI Mixup: Continue RMB Air Combo (AIR_ATTACK1 -> 2 -> 3 -> LMB Air Finisher) OR initiate Dunk / Air Combo
      if (['AIR_ATTACK1', 'AIR_ATTACK2', 'AIR_ATTACK3'].includes(bot.state) && bot.stateTimer >= 6) {
        if (bot.state === 'AIR_ATTACK3') {
          triggerPlayerAction(bot.slot, 'ATTACK'); // LMB Air Finisher after 3rd RMB!
        } else {
          triggerPlayerAction(bot.slot, 'GUARD');  // Next RMB Air Basic
        }
        return;
      }
      if ((bot.state === 'CHASE_LEAP' || bot.inChaseFollowup) && (dist < 130 || orbLike(bot.classObj.id) || bot.classObj.id === 'MAGE' || bot.classObj.id === 'GUNNER') && simRand() < (aiDifficulty === 'MASTER' ? 0.35 : 0.15)) {
        if (simRand() < 0.5) {
          triggerPlayerAction(bot.slot, 'GUARD'); // Start RMB Air Combo
        } else {
          startDunkAttack(bot, target);    // Direct LMB Dunk Attack
        }
        return;
      }
      if (bot.inChaseFollowup) return;

      // 3b. Throw [C] a guarding / parrying opponent (throws break Guard and Parry)
      // Human-like reaction delay: the bot only "notices" a guard after it has been up for a while, so a quick,
      // well-timed parry beats a reacting bot and only held guards get thrown.
      const throwReact = aiDifficulty === 'NOVICE' ? 22 : (aiDifficulty === 'ADEPT' ? 16 : 12);
      if (dist < THROW_RANGE + 65 && ['IDLE', 'MOVE'].includes(bot.state) && isGuardingTarget(target) && target.stateTimer >= throwReact) {
        const throwChance = aiDifficulty === 'NOVICE' ? 0.04 : (aiDifficulty === 'ADEPT' ? 0.14 : 0.32);
        if (simRand() < throwChance) {
          triggerPlayerAction(bot.slot, 'THROW');
          return;
        }
      }

      // 4. Defensive Guard/Parry if target is swinging nearby
      if (dist < 145 && ['ATTACK1', 'ATTACK2', 'ATTACK3', 'ATTACK4', 'HEAVY_LAUNCH'].includes(target.state) && simRand() < parryChance) {
        triggerPlayerAction(bot.slot, 'GUARD');
        return;
      }

      // 5. Continue active combo chains (On 3rd hit, AI mixes up 4th Basic LMB Throw vs RMB Heavy Launch)
      if (['ATTACK1', 'ATTACK2', 'ATTACK3'].includes(bot.state) && bot.stateTimer >= 7) {
        if (simRand() < aggroChance * 3.2) {
          if (bot.state === 'ATTACK3') {
            triggerPlayerAction(bot.slot, simRand() < 0.55 ? 'GUARD' : 'ATTACK');
          } else {
            triggerPlayerAction(bot.slot, 'ATTACK');
          }
        }
        return;
      }

      // 5a. City: no line of sight through cover -> reposition around it instead of wasting attacks / skills
      if (currentArena === 'CITY' && ['IDLE', 'MOVE'].includes(bot.state) && coverBetween(bot, target)) {
        const d = coverDetour(bot.x, bot.y, target.x, target.y);
        if (d) {
          const a = Math.atan2(d.y - bot.y, d.x - bot.x);
          bot.state = 'MOVE';
          bot.facing = a;
          bot.vx = Math.cos(a) * moveSpeedOf(bot) * 0.92;
          bot.vy = Math.sin(a) * moveSpeedOf(bot) * 0.92;
          return;
        }
      }

      // 5b. Z skill (08g), Soul Reaper: Reaper's Step / empowered ranged chain (08e)
      if (aiZSkill(bot, target, dist)) return;
      if (aiReaper(bot, target, dist)) return;
      if (aiFan(bot, target, dist)) return;

      // 6. Use Class Special Ability [Q/K] when off cooldown
      if (bot.specialCooldown <= 0 && ['IDLE', 'MOVE'].includes(bot.state)) {
        const cls = bot.classObj.id;
        if (cls === 'ONMYO' && dist > 150 && dist < 460 && simRand() < aggroChance * 0.65) {
          triggerPlayerAction(bot.slot, 'SPECIAL');
          return;
        } else if (cls === 'TITAN' && bot.shieldHp <= 0 && dist < 240 && simRand() < aggroChance * 0.7) {
          triggerPlayerAction(bot.slot, 'SPECIAL');
          return;
        } else if (cls === 'MIKO' && dist < 155 && simRand() < aggroChance * 0.75) {
          triggerPlayerAction(bot.slot, 'SPECIAL');
          return;
        } else if (cls === 'KENSEI' && dist > 130 && dist < 340 && simRand() < aggroChance * 0.7) {
          triggerPlayerAction(bot.slot, 'SPECIAL');
          return;
        } else if (cls === 'MAGE' && (dist > 250 || dist < 85) && simRand() < aggroChance * 0.65) {
          triggerPlayerAction(bot.slot, 'SPECIAL');
          return;
        } else if (cls === 'CLERIC' && (bot.hp < bot.maxHp * 0.80 || alliesOf(bot).some(a => isAliveF(a) && a.hp < a.maxHp * 0.7 && Math.hypot(a.x - bot.x, a.y - bot.y) < 110)) && dist > 120 && simRand() < aggroChance * (bot.hp < bot.maxHp * 0.6 ? 2.2 : 1.1)) {
          triggerPlayerAction(bot.slot, 'SPECIAL');
          return;
        } else if (cls === 'WHIPPER' && dist > 155 && dist < 385 && simRand() < aggroChance * 0.75) {
          triggerPlayerAction(bot.slot, 'SPECIAL');
          return;
        } else if (cls === 'GUNNER' && dist < 170 && (['ATTACK1', 'ATTACK2', 'ATTACK3', 'DASH', 'SPECIAL_DASH'].includes(target.state) || simRand() < aggroChance * 0.5)) {
          triggerPlayerAction(bot.slot, 'SPECIAL');
          return;
        }
      }

      // 7. Close gap or initiate melee swing in range
      if (['IDLE', 'MOVE'].includes(bot.state)) {
        bot.facing = angToTarget;
        // City cover in the way: walk around it via the best corner
        const detour = currentArena === 'CITY' ? coverDetour(bot.x, bot.y, target.x, target.y) : null;
        if (detour) {
          const a = Math.atan2(detour.y - bot.y, detour.x - bot.x);
          bot.state = 'MOVE';
          bot.facing = a;
          bot.vx = Math.cos(a) * moveSpeedOf(bot) * 0.92;
          bot.vy = Math.sin(a) * moveSpeedOf(bot) * 0.92;
        } else if (dist <= bot.classObj.range * 0.92) {
          bot.vx *= 0.6;
          bot.vy *= 0.6;
          if (simRand() < aggroChance * 1.6) {
            triggerPlayerAction(bot.slot, 'ATTACK');
          }
        } else {
          bot.state = 'MOVE';
          bot.vx = Math.cos(angToTarget) * moveSpeedOf(bot) * 0.92;
          bot.vy = Math.sin(angToTarget) * moveSpeedOf(bot) * 0.92;
          if (dist > 280 && bot.dashCooldown <= 0 && simRand() < aggroChance * 0.35) {
            triggerPlayerAction(bot.slot, 'DASH');
          }
        }
      }
    }
