    // ============================================================================
    // 11. MAIN PHYSICS, HIT-STOP FREEZE & ARENA UPDATE LOOP
    // ============================================================================
    // Launched fighter slammed into City cover (crate / barrier / dumpster): same Wall Splat + Wall Counter window as the outer walls
    function coverWallSplat(f, nx, ny, opp) {
      f.wallTechWindow = 16;
      f.state = 'WALL_SPLAT';
      f.stateTimer = 0;
      f.stateDuration = 38;
      f.vx = nx * 6.5;
      f.vy = ny * 6.5;
      f.vz = 5.5;
      hitStopOn(14, [f, comboAttackerOf(f)]);
      camera.shake = 18;
      sfx.play('wallSplat');
      applyDamage(f, Math.round(45 * opp.dmgScale));
      spawnShockwave(f.x, f.y, f.z + 40, '#e11d48', 115, true);
      spawnHitSparks(f.x, f.y, f.z + 40, '#f5c542', 22, 10);
      spawnCallout(f.x, f.y, f.z + 35, '📦 COVER SPLAT! [SPACE = COUNTER]', '#e11d48', 1.2);
    }

    function updateGamePhysics() {
      // Drift 2D Sakura Petals across the Shrine
      for (const pet of sakuraPetals) {
        pet.x += pet.vx;
        pet.y += pet.vy;
        pet.z += pet.vz;
        pet.rot += pet.vRot;
        if (pet.z <= 0) {
          pet.z = 240 + fxRand() * 60;
          pet.x = (fxRand() - 0.5) * 1400;
          pet.y = (fxRand() - 0.5) * 1400;
        }
      }

      // Title / Match Setup: only the ambient arena particles move
      if (gameState === 'MENU') return;

      // Pre-Game Fighter Forge Turntable Update
      if (gameState === 'FORGE') {
        turntableAngle += 0.008;
        turntableDummy.animTime++;
        turntableDummy.blinkTimer--;
        if (turntableDummy.blinkTimer < -7) {
          turntableDummy.blinkTimer = 140 + Math.floor(fxRand() * 120);
        }
        if (turntableDummy.activeSlash) {
          turntableDummy.activeSlash.life--;
          if (turntableDummy.activeSlash.life <= 0) turntableDummy.activeSlash = null;
        }
        const targetSway = Math.sin(turntableDummy.animTime * 0.06) * 0.35;
        turntableDummy.hairVel += (targetSway - turntableDummy.hairSway) * 0.12;
        turntableDummy.hairVel *= 0.8;
        turntableDummy.hairSway += turntableDummy.hairVel;
        updateSmoothRigKinematics(turntableDummy, forgePose);
        return;
      }

      simFrame++;
      // Inputs for this frame: the local keyboard/mouse fill your record (or netplay / a replay supplies every
      // record for frame simFrame), then every human's presses fire
      if (simInputHook) simInputHook(simFrame); else simGatherLocalInput();
      simDispatchPresses();
      // Between rounds: the next round starts after an exact number of frames
      if (gameState === 'ROUND_OVER' && roundOverFrames > 0 && --roundOverFrames === 0) {
        roundNumber++;
        resetRoundState();
      }

      // Pre-round 3-2-1: fighters stand and breathe at their spots; input, AI and the round timer wait
      if (gameState === 'COUNTDOWN') updateCountdown();
      if (gameMode === 'PVE') pvePreFrame(); // Shapes Land: popped shapes, wave flow (13d)
      if (gameState === 'PLAYING' && gameMode !== 'TRAINING') for (const f of fighters) koIfDown(f); // nobody stands at 0 HP

      // Stagger immunity (Miko ultimate): undo any stagger that landed since the last check
      ultEnforceArmor();

      // Hit-Stop Freeze Frames. Who is frozen is decided at the start of the frame:
      //  - global freeze (Ultimate flash / KO) or every fighter frozen -> nothing moves (1v1 always works this way)
      //  - otherwise only the frozen fighters (attacker + victim of a hit) skip this frame; everyone else plays on
      const frozenNow = fighters.map(f => isFrozen(f));
      if (hitStopFrames > 0) hitStopFrames--;
      for (const f of fighters) if (f.hitStop > 0) f.hitStop--;
      // Inputs pressed during the freeze fire the moment a fighter is released
      for (let i = 0; i < fighters.length; i++) {
        const f = fighters[i];
        if (frozenNow[i] && !isFrozen(f) && f.bufferedAction) {
          const act = f.bufferedAction;
          f.bufferedAction = null;
          triggerPlayerAction(i, act);
        }
      }
      if (frozenNow.every(Boolean)) {
        updateCombatHud();
        return;
      }
      const frozenSlots = fighters.filter((f, i) => frozenNow[i]).map(f => f.slot);
      _frozenThisFrame = frozenSlots;
      const ownerFrozen = slot => frozenSlots.includes(slot);

      // Round Timer
      if (gameState === 'PLAYING') {
        if (gameMode === 'PVE') {
          // Shapes Land has no round timer (the clock slot shows coins, 13d)
        } else if (gameMode === 'TRAINING') {
          document.getElementById('hudTimer').textContent = '∞';
        } else {
          roundTimerTick++;
          if (roundTimerTick >= 60) {
            roundTimerTick = 0;
            if (roundTimer > 0) {
              roundTimer--;
              document.getElementById('hudTimer').textContent = String(roundTimer).padStart(2, '0');
              if (roundTimer === 0) {
                // Time Over: the team that dealt more damage this round wins (= what the other team took, shields included,
                // as on the stats screen); an exact tie goes to the higher % of HP left.
                const lines = roundStats ? roundStats.lines : null;
                const dealt = t => lines ? fighters.filter(f => f.team !== t).reduce((s, f) => s + lines[f.slot].taken, 0) : 0;
                const hpPct = t => { const fs = fighters.filter(f => f.team === t); const m = fs.reduce((s, f) => s + f.maxHp, 0) || 1; return fs.reduce((s, f) => s + Math.max(0, f.hp), 0) / m; };
                const teams = [...new Set(fighters.filter(f => f.state !== 'KO' && f.hp >= 1).map(f => f.team))].sort((a, b) => a - b); // teams still standing (2, or up to 4 in free-for-all)
                let best = teams[0];
                for (const t of teams.slice(1)) { const dt = dealt(t), db = dealt(best); if (dt > db || (dt === db && hpPct(t) > hpPct(best))) best = t; }
                handleRoundEnd(best);
              }
            }
          }
        }
      }

      // Who is targeting whom (you: enemy nearest your cursor; bots: nearest / peel for their ally)
      updateTargets();

      // Update every AI bot (enemies, and your ally in 2v2)
      if (gameMode === 'PVE') updatePveShapes(ownerFrozen);
      if (gameMode === 'AI') {
        for (const f of fighters) if (!isHuman(f) && !ownerFrozen(f.slot)) { _actingFighter = f; updateAiBot(f, oppOf(f)); _actingFighter = null; }
      }

      // Update all fighters
      for (let i = 0; i < fighters.length; i++) {
        const f = fighters[i];
        const opp = oppOf(f);
        if (frozenNow[i]) continue; // held in hit-stop this frame
        _actingFighter = f;

        ultEnforceArmor();
        f.animTime++;
        f.prevStateTimer = f.stateTimer;
        if (f.atkSpeed && f.atkSpeed !== 1 && ATK_CLOCK_STATES.includes(f.state)) {
          // Class attack speed: the whole basic swing (wind-up, hit window, recovery, chain timing and animation) runs on a
          // scaled clock. Whole-frame steps of 0/1/2 keep stateTimer an integer; per-frame checks use crossing tests.
          f.atkAcc = (f.atkAcc || 0) + f.atkSpeed;
          const n = Math.floor(f.atkAcc); f.atkAcc -= n; f.stateTimer += n;
        } else f.stateTimer++;
        // buffered LMB during a basic chain: fire it as soon as the next swing is allowed
        if (f.bufferedAction === 'ATTACK' && ATK_CHAIN_AT[f.state] !== undefined && f.stateTimer >= ATK_CHAIN_AT[f.state]) {
          f.bufferedAction = null; triggerPlayerAction(i, 'ATTACK');
        }
        if (f.dashCooldown > 0) f.dashCooldown--;
        if (f.iframeTimer > 0) f.iframeTimer--;
        if (f.repulseGrace > 0) f.repulseGrace--;
        if (f.comboBreakCooldown > 0) f.comboBreakCooldown--;
        if (f.specialCooldown > 0) {
          f.specialCooldown--;
          const focus = boonCount(f, 'FOCUS'); // Endless boon: Q recharges 20% faster per stack
          if (focus) { f.cdAcc = (f.cdAcc || 0) + 0.2 * focus; while (f.cdAcc >= 1) { f.cdAcc -= 1; if (f.specialCooldown > 0) f.specialCooldown--; } }
        }
        if (f.chaseWindowTimer > 0) f.chaseWindowTimer--;
        if (f.pendingSkyChase > 0) {
          f.pendingSkyChase--;
          if (f.pendingSkyChase === 0 && opp.state === 'LAUNCHED') {
            f.chaseWindowTimer = 58;
            sfx.play('ui');
            spawnShockwave(opp.x, opp.y, opp.z + 30, '#f5c542', 95, true);
            spawnCallout(opp.x, opp.y, opp.z + 45, '⚡ SKY CHASE READY! [SPACE]', '#f5c542', 1.32);
            if (f.bufferedSkyChase) {
              f.bufferedSkyChase = false;
              startChaseLeap(f, opp, false);
            }
          }
        }
        if (f.wallTechWindow > 0) f.wallTechWindow--;

        // Titan Berserker 6-Second Shield Expiration Timer
        if (f.shieldHp > 0) {
          f.shieldTimer--;
          if (f.shieldTimer <= 0) {
            f.shieldHp = 0;
            spawnCallout(f.x, f.y, f.z + 30, '🛡️ SHIELD EXPIRED', '#94a3b8', 0.9);
          }
        }

        // Onmyo Mystic Uncleansable 1.25s Stun Timer
        // A Dunk "cashes in" a stun: the dive + crater play out and the stun ends there
        if (f.stunTimer > 0 && (f.state === 'DUNK_VICTIM_DIVE' || f.state === 'DUNK_CRATER')) {
          f.stunTimer = 0;
        }
        if (f.stunTimer > 0) {
          f.stunTimer--;
          f.isStunned = true;
          f.wallTechWindow = 0;
          if (!['KO', 'LAUNCHED', 'WALL_SPLAT', 'GROUND_BOUNCE'].includes(f.state)) {
            f.state = 'HITSTUN';
            f.stateTimer = 0;
            f.stateDuration = Math.max(f.stateDuration, f.stunTimer + 1);
          }
          if (f.stunTimer <= 0) {
            f.isStunned = false;
          }
        } else {
          f.isStunned = false;
        }

        if (f.comboResetTimer > 0) {
          f.comboResetTimer--;
          if (f.comboResetTimer === 0) { f.comboCounter = 0; f.comboDamage = 0; }
        }

        // Smooth delayed damage bar
        f.displayDamageHp += (f.hp - f.displayDamageHp) * 0.08;

        // Blinking mature Donghua eyes
        f.blinkTimer--;
        if (f.blinkTimer < -7) f.blinkTimer = 140 + Math.floor(fxRand() * 120);

        // Slash decay
        if (f.activeSlash) {
          f.activeSlash.life--;
          if (f.activeSlash.life <= 0) f.activeSlash = null;
        }

        // Golden Afterimages during Chase Leap, Dash, or Kensei Special Flash Dash
        if (f.state === 'CHASE_LEAP' || f.state === 'DASH' || f.state === 'SPECIAL_DASH') {
          if (f.state === 'SPECIAL_DASH' || f.animTime % 2 === 0) {
            f.afterimages.push({
              x: f.x, y: f.y, z: f.z,
              facing: f.facing,
              state: f.state,
              life: 12
            });
          }
        }
        for (let a = f.afterimages.length - 1; a >= 0; a--) {
          f.afterimages[a].life--;
          if (f.afterimages[a].life <= 0) f.afterimages.splice(a, 1);
        }

        // Player Movement in IDLE / MOVE (Locked out while in post-Chase Dunk window)
        if (isHuman(f) && ['IDLE', 'MOVE'].includes(f.state) && !f.inChaseFollowup && gameState === 'PLAYING') {
          const mv = getMoveVector(f.slot);
          if (mv.active) {
            f.state = 'MOVE';
            f.vx = mv.x * moveSpeedOf(f);
            f.vy = mv.y * moveSpeedOf(f);
          } else {
            f.state = 'IDLE';
            f.vx *= 0.72;
            f.vy *= 0.72;
          }
          // P1 faces 360° mouse floor cursor when idle/moving
          const dx = simInputs[f.slot].ax - f.x;
          const dy = simInputs[f.slot].ay - f.y;
          if (Math.hypot(dx, dy) > 10) {
            f.facing = Math.atan2(dy, dx);
          }
        }

        // Training Dummy Auto-Return to Starting Position & Full HP Reset after 2 seconds (120 frames) of idle
        if (gameMode === 'TRAINING' && f.slot === 1 && gameState === 'PLAYING') {
          const spawnX = 240;
          const spawnY = -200;
          const distFromSpawn = Math.hypot(f.x - spawnX, f.y - spawnY);
          const isDummyIdle = f.state === 'IDLE' && f.z <= 0 && !f.isStunned && !f.heldByOrbChase && !f.boundByMageSigil && !f.heldByGunfire && Math.hypot(f.vx, f.vy) < 0.8;

          if (isDummyIdle) {
            f.facing = Math.atan2(opp.y - f.y, opp.x - f.x);
            if (distFromSpawn > 8 || f.hp < f.maxHp) {
              f.dummyResetTimer++;
              if (f.dummyResetTimer >= 120) {
                if (distFromSpawn > 8) {
                  spawnShockwave(f.x, f.y, 12, '#38bdf8', 55, false);
                  f.x = spawnX;
                  f.y = spawnY;
                  f.z = 0;
                  f.vx = 0;
                  f.vy = 0;
                  f.vz = 0;
                  sfx.play('ui');
                  spawnShockwave(f.x, f.y, 12, '#f5c542', 78, true);
                  spawnCallout(f.x, f.y, 35, '🎯 DUMMY POSITION RESET', '#f5c542', 1.15);
                }
                f.hp = f.maxHp;
                f.displayDamageHp = f.maxHp;
                f.facing = Math.atan2(opp.y - f.y, opp.x - f.x);
                f.dummyResetTimer = 0;
              }
            } else {
              f.dummyResetTimer = 0;
            }
          } else {
            f.dummyResetTimer = 0;
          }
        }

        // Homing Pursuit Leap Physics (Sonic Battle Chase Attack)
        if (f.state === 'CHASE_LEAP') {
          const toX = opp.x - f.x;
          const toY = opp.y - f.y;
          const dist = Math.hypot(toX, toY) || 1;
          f.facing = Math.atan2(toY, toX);

          if (orbLike(f.classObj.id)) {
            // Onmyo Mystic channels in place while holding the opponent suspended high in the air!
            f.vx *= 0.6;
            f.vy *= 0.6;
            f.vz = 0;
            if (opp.heldByOrbChase && opp.state !== 'KO') {
              opp.vx = 0;
              opp.vy = 0;
              opp.vz = 0;
              opp.z += (150 - opp.z) * 0.28;
              opp.stateTimer = 0;
              if (f.animTime % 3 === 0) {
                spawnHitSparks(opp.x + (fxRand() - 0.5) * 28, opp.y + (fxRand() - 0.5) * 28, opp.z + 25, f.config.glowColor, 2, 4);
              }
            }
            if (f.stateTimer >= f.stateDuration) {
              opp.heldByOrbChase = false;
              f.inChaseFollowup = false;
              f.state = 'IDLE';
            }
          } else if (f.classObj.id === 'GUNNER') {
            updateGunnerHold(f, opp, true);
          } else if (f.classObj.id === 'MAGE') {
            // Astral Archmage hovers in an Arcane Astrolabe at range while locking the opponent inside a sky Star-Gate!
            f.vx *= 0.5;
            f.vy *= 0.5;
            f.z += (46 - f.z) * 0.22;
            f.vz = 0;
            if (opp.boundByMageSigil && opp.state !== 'KO') {
              opp.vx = 0;
              opp.vy = 0;
              opp.vz = 0;
              opp.z += (158 - opp.z) * 0.28;
              opp.stateTimer = 0;
              if (f.animTime % 3 === 0) {
                spawnHitSparks(opp.x + (fxRand() - 0.5) * 34, opp.y + (fxRand() - 0.5) * 34, opp.z + 30, f.config.trimColor, 2, 4);
              }
            }
            if (f.stateTimer >= f.stateDuration) {
              opp.boundByMageSigil = false;
              f.inChaseFollowup = false;
              f.state = 'IDLE';
            }
          } else {
            const targetZ = Math.max(opp.z + 16, 110);
            const dist3D = Math.hypot(toX, toY, targetZ - f.z);
            const chaseSpd = 26.5 * f.perkObj.spdBonus;

            // Smoothly propel the chaser both horizontally and high into the air to match the launched target!
            const horizSpd = opp.skyLaunched ? Math.min(chaseSpd, dist * 0.38) : chaseSpd;
            f.vx = (toX / dist) * horizSpd;
            f.vy = (toY / dist) * horizSpd;
            f.z += (targetZ - f.z) * 0.34;
            f.vz = 0;

            if (dist3D < 62 || f.stateTimer >= f.stateDuration) {
              f.vx = opp.vx * 0.45;
              f.vy = opp.vy * 0.45;
              f.vz = 6.2; // Brief aerial hang-time right beside the airborne target so you can Dunk!
              f.state = 'IDLE';
            }
          }
        }

        // Dunk Slam Meteor Drop, Synchronized Dunk Dive & Celestial Miko Special Ground Slam Physics
        if (['AIR_ATTACK1', 'AIR_ATTACK2', 'AIR_ATTACK3'].includes(f.state)) {
          // Keep fighter stabilized during RMB Air Combos (hovering at range for Onmyo/Mage or suspended in air for melee)
          f.facing = Math.atan2(opp.y - f.y, opp.x - f.x);
          f.vx *= 0.65;
          f.vy *= 0.65;
          if (orbLike(f.classObj.id)) {
            f.vz = 0;
            if (opp.heldByOrbChase && opp.state !== 'KO') {
              opp.vx = 0;
              opp.vy = 0;
              opp.vz = 0;
              opp.z += (150 - opp.z) * 0.28;
            }
          } else if (f.classObj.id === 'GUNNER') {
            updateGunnerHold(f, opp, false);
          } else if (f.classObj.id === 'MAGE') {
            f.z += (46 - f.z) * 0.22;
            f.vz = 0;
            if (opp.boundByMageSigil && opp.state !== 'KO') {
              opp.vx = 0;
              opp.vy = 0;
              opp.vz = 0;
              opp.z += (158 - opp.z) * 0.28;
            }
          } else {
            f.vz = 0;
            const targetAirZ = Math.max(opp.z, 115);
            f.z += (targetAirZ - f.z) * 0.25;
          }
        } else if (f.state === 'DUNK_SLAM') {
          const toX = opp.x - f.x;
          const toY = opp.y - f.y;
          const dist = Math.hypot(toX, toY) || 1;
          f.facing = Math.atan2(toY, toX);
          if (orbLike(f.classObj.id) || f.classObj.id === 'MAGE' || f.classObj.id === 'GUNNER') {
            f.vx = 0;
            f.vy = 0;
          } else if (!f.hasHitCurrentSwing && dist > 32) {
            const trackSpd = Math.min(28.0, Math.max(16.0, dist * 0.52));
            f.vx = (toX / dist) * trackSpd;
            f.vy = (toY / dist) * trackSpd;
            f.z += ((opp.z + 10) - f.z) * 0.35;
            f.vz = -6.0;
          } else if (f.stateTimer > 3) {
            f.vz = -20.5;
            f.vx *= 0.35;
            f.vy *= 0.35;
          }
        } else if (f.state === 'DUNK_DIVE') {
          // Synchronized high-speed downward meteor plunge with the target
          f.vz = -26.0;
          if (opp.state === 'DUNK_VICTIM_DIVE' || opp.state === 'KO') {
            opp.x = f.x + Math.cos(f.facing) * 18;
            opp.y = f.y + Math.sin(f.facing) * 18;
            opp.z = Math.max(0, f.z - 18);
          }
          if (f.animTime % 2 === 0) {
            spawnHitSparks(f.x, f.y, f.z, f.dunkSweetSpot ? '#f5c542' : f.config.glowColor, 5, 6);
          }
        } else if (f.state === 'DUNK_VICTIM_DIVE') {
          f.vz = -26.0;
        } else if (f.state === 'DUNK_LAND' || f.state === 'DUNK_CRATER') {
          // Keep both characters planted on the ground during the landing/crater finisher animation
          f.z = 0;
          f.vz = 0;
          f.vx *= 0.72;
          f.vy *= 0.72;
        } else if (f.state === 'SPECIAL_SLAM') {
          if (f.stateTimer < 13) {
            f.vx = 0;
            f.vy = 0;
          } else if (f.stateTimer === 13) {
            f.vz = -20.0;
            spawnShockwave(f.x, f.y, 0, f.config.glowColor, 180, false);
            spawnShockwave(f.x, f.y, 0, f.config.trimColor, 135, false);
            sfx.play('wallSplat');
            camera.shake = Math.max(camera.shake, 15);
          }
        } else if (f.state === 'SPECIAL_DASH') {
          // Kensei Ronin triggers a fierce slash at the end of Flash Step (frame 9)
          if (f.stateTimer === 9) {
            f.vx *= 0.25;
            f.vy *= 0.25;
            const toX = opp.x - f.x;
            const toY = opp.y - f.y;
            if (Math.hypot(toX, toY) > 8) {
              f.facing = Math.atan2(toY, toX);
            }
            sfx.play('swing3');
            f.activeSlash = { classId: 'KENSEI', step: 4, arc: 2.9, dir: -1, radius: f.classObj.range * 1.2, life: 12, maxLife: 12, heavy: true };
          }
        } else if (f.state === 'SPECIAL_ORB') {
          // Onmyo Mystic 0.5-second (30-frame) windup before launching the Homing Stun Orb (at the closest enemy)
          if (!f.orbTarget || !isAliveF(f.orbTarget) || fighters[f.orbTarget.slot] !== f.orbTarget) f.orbTarget = nearestEnemy(f) || opp;
          const orbT = f.orbTarget;
          f.facing = Math.atan2(orbT.y - f.y, orbT.x - f.x);
          if (f.stateTimer < 30) {
            f.vx *= 0.7;
            f.vy *= 0.7;
          } else if (f.stateTimer === 30) {
            f.vx = -Math.cos(f.facing) * 3.5;
            f.vy = -Math.sin(f.facing) * 3.5;
            const orbSpeed = 15.5;
            projectiles.push({
              ownerSlot: f.slot,
              target: orbT,
              homing: true,
              speed: orbSpeed,
              x: f.x + Math.cos(f.facing) * 36,
              y: f.y + Math.sin(f.facing) * 36,
              z: f.z + 42,
              vx: Math.cos(f.facing) * orbSpeed,
              vy: Math.sin(f.facing) * orbSpeed,
              vz: 0,
              radius: 34,
              stunFrames: 75, // 1.25 seconds at 60fps
              dmg: Math.round(55 * f.dmgScale),
              color: f.config.glowColor,
              trimColor: f.config.trimColor,
              life: 75,
              maxLife: 75
            });
            sfx.play('chase');
            spawnShockwave(f.x + Math.cos(f.facing) * 30, f.y + Math.sin(f.facing) * 30, f.z + 42, f.config.glowColor, 70, true);
            spawnCallout(f.x, f.y, f.z + 35, '🔮 HOMING STUN ORB!', '#c084fc', 1.25);
          }
        } else if (f.state === 'SPECIAL_SANCTUARY') {
          // Divine Cleric 1.0-second (60-frame) windup before deploying the Point-Blank Healing Sanctuary
          f.facing = Math.atan2(opp.y - f.y, opp.x - f.x);
          if (f.stateTimer < 60) {
            f.vx *= 0.6;
            f.vy *= 0.6;
          } else if (f.stateTimer === 60) {
            // Instant 20% Max HP Heal + 4-second (240-frame) Sanctuary Field that heals 5% Max HP per second!
            healFighter(f, f.maxHp * 0.20, '20% SANCTUARY BURST');
            for (const ally of alliesOf(f)) { // 2v2: allies inside the sanctuary get the burst heal too
              if (isAliveF(ally) && Math.hypot(ally.x - f.x, ally.y - f.y) <= 165) healFighter(ally, ally.maxHp * 0.20, '20% SANCTUARY BURST', f);
            }
            healingFields.push({
              ownerSlot: f.slot,
              x: f.x,
              y: f.y,
              radius: 165,
              life: 240,    // 4.0 seconds at 60 FPS
              maxLife: 240,
              tickTimer: 0,
              color: '#34d399',
              trimColor: f.config.trimColor
            });
            sfx.play('parry');
            spawnShockwave(f.x, f.y, 6, '#34d399', 175, false);
            spawnShockwave(f.x, f.y, 28, '#ffffff', 115, true);
          }
        }

        updateClericChannel(f); // Cleric Prayer Circle (08g)

        // Apply Velocity, Gravity & Ground Landing
        const oppInOrbAirHold = !!(holderOf(f, 'ONMYO') || holderOf(f, 'FAN'));
        if (f.heldByOrbChase && (!oppInOrbAirHold || f.state !== 'LAUNCHED' || f.z <= 5)) {
          // Failsafe: immediately release telekinetic hold if Onmyo Mystic is no longer channeling Chase/Air Combo or target left LAUNCHED
          f.heldByOrbChase = false;
        }
        if (f.orbSlammed && f.state !== 'DUNK_VICTIM_DIVE' && !(f.state === 'KO' && f.z > 0)) {
          // Failsafe: clear orbSlammed if target is no longer in the downward slam dive
          f.orbSlammed = false;
        }
        const oppInMageAirHold = !!holderOf(f, 'MAGE');
        if (f.boundByMageSigil && (!oppInMageAirHold || f.state !== 'LAUNCHED' || f.z <= 5)) {
          // Failsafe: immediately release Astral Star-Bind if Mage is no longer channeling Chase/Air Combo or target left LAUNCHED
          f.boundByMageSigil = false;
        }
        if (f.mageSlammed && f.state !== 'DUNK_VICTIM_DIVE' && !(f.state === 'KO' && f.z > 0)) {
          // Failsafe: clear mageSlammed if target is no longer in the downward Extinction Comet dive
          f.mageSlammed = false;
        }
        const oppInGunHold = !!holderOf(f, 'GUNNER');
        if (f.heldByGunfire && (!oppInGunHold || f.state !== 'LAUNCHED' || f.z <= 5)) {
          // Failsafe: release the gunfire air-hold once the Gunslinger stops firing
          f.heldByGunfire = false;
        }
        if (f.gunSlammed && f.state !== 'DUNK_VICTIM_DIVE' && !(f.state === 'KO' && f.z > 0)) {
          f.gunSlammed = false;
        }
        if (f.heldByOrbChase || f.boundByMageSigil || f.heldByGunfire) {
          // Suspended in mid-air by Onmyo Mystic's Telekinetic Hold or Astral Archmage's Star-Bind!
          f.vx = 0;
          f.vy = 0;
          f.vz = 0;
          if (f.state !== 'KO') {
            f.state = 'LAUNCHED';
            f.stateTimer = 0;
            f.stateDuration = 30;
          }
        } else if (f.state === 'LAUNCHED' && f.skyLaunched) {
          // Hammer Ground Slam exception: strictly lock X and Y movement to 0 while airborne!
          f.vx = 0;
          f.vy = 0;
        }
        // Serpent Lasher Q Whip Pull: rapidly reel hooked enemy directly to the Whipper's front position!
        if (f.pulledByWhip) {
          const toPullX = f.whipPullTargetX - f.x;
          const toPullY = f.whipPullTargetY - f.y;
          const pullDist = Math.hypot(toPullX, toPullY);
          if (pullDist > 16 && f.state === 'HITSTUN') {
            f.vx = toPullX * 0.34;
            f.vy = toPullY * 0.34;
            if (f.animTime % 2 === 0) {
              spawnHitSparks(f.x, f.y, f.z + 32, opp.config.glowColor, 3, 5);
            }
          } else {
            f.pulledByWhip = false;
            f.vx *= 0.25;
            f.vy *= 0.25;
          }
        }
        f.x += f.vx;
        f.y += f.vy;
        f.z += f.vz;

        if (f.state === 'LAUNCHED') {
          f.vx *= 0.968;
          f.vy *= 0.968;
        } else if ((f.state === 'HITSTUN' && f.thrownByAttack4) || f.state === 'AIR_FINISHER') {
          f.vx *= 0.89;
          f.vy *= 0.89;
        } else if (f.state === 'DASH' || f.state === 'CHASE_LEAP' || f.state === 'SPECIAL_DASH') {
          f.vx *= 0.92;
          f.vy *= 0.92;
        } else if (f.state !== 'MOVE' && f.state !== 'DUNK_DIVE' && f.state !== 'DUNK_VICTIM_DIVE') {
          f.vx *= 0.78;
          f.vy *= 0.78;
        }

        if (f.z > 0 || f.vz !== 0) {
          const inAirComboHover = ['CHASE_LEAP', 'AIR_ATTACK1', 'AIR_ATTACK2', 'AIR_ATTACK3'].includes(f.state);
          if (!inAirComboHover && !f.heldByOrbChase && !f.boundByMageSigil && !f.heldByGunfire && !(f.reaperFloat > 0)) {
            // Reduced apex gravity when launched high into the air so every launch has noticeable hang-time for Chase & Dunk!
            if (f.state === 'LAUNCHED' && f.z > 125 && Math.abs(f.vz) < 8.5) {
              f.vz -= 0.28;
            } else {
              f.vz -= 0.68;
            }
          }
          if (f.z <= 0) {
            const wasOrbSlammed = f.orbSlammed;
            const wasFanSlammed = f.orbSlammed && f.fanSlammed;
            f.fanSlammed = false;
            const wasMageSlammed = f.mageSlammed;
            const wasGunSlammed = f.gunSlammed;
            f.z = 0;
            if (f.stunSpentOnLanding) {
              // A stun that was cashed in for a launch/air combo ends when the target lands
              f.stunSpentOnLanding = false;
              f.stunTimer = 0;
              f.isStunned = false;
              if (f.state === 'HITSTUN') f.stateDuration = Math.min(f.stateDuration, f.stateTimer + 12);
            }
            f.skyLaunched = false;
            f.heldByOrbChase = false;
            f.orbSlammed = false;
            f.boundByMageSigil = false;
            f.mageSlammed = false;
            f.heldByGunfire = false;
            f.gunSlammed = false;
            f.thrownByAttack4 = false;
            f.inChaseFollowup = false;
            f.vz = 0;
            f.jumpsLeft = 2;

            // Stage 2 of Dunk Finisher Animation: Dedicated Ground Impact for BOTH Attacker & Target!
            if (f.state === 'DUNK_DIVE') {
              const isSweet = f.dunkSweetSpot;
              const dmg = f.dunkDmg || 100;

              // Attacker enters 3-point superhero knee-drop landing animation on their feet
              f.state = 'DUNK_LAND';
              f.stateTimer = 0;
              f.stateDuration = 30;
              f.vx = -Math.cos(f.facing) * 3.0;
              f.vy = -Math.sin(f.facing) * 3.0;

              // Target is slammed flat into the shrine floor crater
              opp.z = 0;
              opp.vz = 0;
              opp.skyLaunched = false;
              opp.vx = Math.cos(f.facing) * 4.5;
              opp.vy = Math.sin(f.facing) * 4.5;
              opp.iframeTimer = 46; // Wake-up invulnerability so Dunk cannot be spammed
              if (opp.state !== 'KO') {
                opp.state = 'DUNK_CRATER';
                opp.stateTimer = 0;
                opp.stateDuration = 42;
              }

              hitStopOn(14, [f, opp]);
              camera.shake = isSweet ? 26 : 18;
              sfx.play('wallSplat');
              if (isSweet) sfx.play('justDunk');

              // Spawn visual ground crater & dual shockwaves on floor impact
              spawnGroundAoE(opp.x, opp.y, isSweet ? 145 : 110, 0, 34, isSweet ? '#f5c542' : f.config.glowColor, f.config.trimColor);
              spawnShockwave(opp.x, opp.y, 0, isSweet ? '#f5c542' : f.config.glowColor, isSweet ? 190 : 135, false);
              spawnShockwave(opp.x, opp.y, 12, '#ffffff', 95, true);
              spawnHitSparks(opp.x, opp.y, 12, isSweet ? '#f5c542' : '#ff1e56', 36, 15);

              if (isSweet) {
                spawnCallout(opp.x, opp.y, 35, '⚡ JUST DUNK SLAM! +' + dmg, '#f5c542', 1.48);
              } else {
                spawnCallout(opp.x, opp.y, 30, '☄️ GROUND SLAM FINISHER! +' + dmg, '#fb7185', 1.25);
              }
            } else if (wasGunSlammed) {
              // Explosive round crater: big ground explosion where the Gunslinger's target hits the floor
              if (f.state !== 'KO') {
                f.state = 'DUNK_CRATER';
                f.stateTimer = 0;
                f.stateDuration = 42;
              }
              f.iframeTimer = 46;
              const isSweet = f.gunSlamSweet;
              const dmg = f.gunSlamDmg || 100;
              const sCol = f.gunSlamColor || '#fb923c';
              hitStopOn(14, [f, comboAttackerOf(f)]);
              camera.shake = isSweet ? 26 : 20;
              sfx.play('wallSplat');
              sfx.play('heavyHit');
              if (isSweet) sfx.play('justDunk');
              spawnGroundAoE(f.x, f.y, isSweet ? 155 : 120, 0, 36, isSweet ? '#f5c542' : '#fb923c', f.gunSlamTrim || '#f5c542');
              spawnShockwave(f.x, f.y, 0, isSweet ? '#f5c542' : '#fb923c', isSweet ? 200 : 150, false);
              spawnShockwave(f.x, f.y, 14, '#ffffff', 110, true);
              spawnShockwave(f.x, f.y, 24, sCol, 125, false);
              spawnHitSparks(f.x, f.y, 14, '#fb923c', 30, 15);
              spawnHitSparks(f.x, f.y, 14, isSweet ? '#f5c542' : sCol, 26, 13);
              if (isSweet) {
                spawnCallout(f.x, f.y, 35, '⚡ JUST EXPLOSIVE SLAM! +' + dmg, '#f5c542', 1.48);
              } else {
                spawnCallout(f.x, f.y, 30, '💥 DETONATION SLAM! +' + dmg, '#fb923c', 1.28);
              }
            } else if (f.state === 'DUNK_VICTIM_DIVE' || wasOrbSlammed || wasMageSlammed) {
              if (f.state !== 'KO') {
                f.state = 'DUNK_CRATER';
                f.stateTimer = 0;
                f.stateDuration = 42;
              }
              f.iframeTimer = 46;

              // If slammed down remotely by Onmyo Mystic's Telekinetic Orb Crush or Mage's Extinction Starfall, spawn crater & impact VFX!
              if (wasOrbSlammed || wasMageSlammed) {
                const isSweet = wasMageSlammed ? f.mageSlamSweet : f.orbSlamSweet;
                const dmg = (wasMageSlammed ? f.mageSlamDmg : f.orbSlamDmg) || 100;
                const sCol = (wasMageSlammed ? f.mageSlamColor : f.orbSlamColor) || (wasMageSlammed ? '#38bdf8' : '#c084fc');
                const tCol = (wasMageSlammed ? f.mageSlamTrim : f.orbSlamTrim) || '#f5c542';

                hitStopOn(14, [f, comboAttackerOf(f)]);
                camera.shake = isSweet ? 26 : 18;
                sfx.play('wallSplat');
                if (isSweet) sfx.play('justDunk');

                spawnGroundAoE(f.x, f.y, isSweet ? 155 : 118, 0, 36, isSweet ? '#f5c542' : sCol, tCol, wasMageSlammed);
                spawnShockwave(f.x, f.y, 0, isSweet ? '#f5c542' : sCol, isSweet ? 195 : 140, false);
                spawnShockwave(f.x, f.y, 12, '#ffffff', 105, true);
                spawnHitSparks(f.x, f.y, 12, isSweet ? '#f5c542' : sCol, 38, 15);

                if (wasFanSlammed) {
                  // gale crater: outward gust rings + a petal burst
                  spawnShockwave(f.x, f.y, 4, tCol, 230, false);
                  for (let k = 0; k < 22; k++) {
                    const a = k / 22 * Math.PI * 2;
                    particles.push({ x: f.x, y: f.y, z: 6, vx: Math.cos(a) * 7, vy: Math.sin(a) * 7, vz: 2 + fxRand() * 3,
                      color: k % 2 ? sCol : '#fbcfe8', size: 3.2, life: 26, maxLife: 26 });
                  }
                  spawnCallout(f.x, f.y, 35, (isSweet ? '⚡ JUST GALE CRATER! +' : '🪭 GALE CRATER! +') + dmg, isSweet ? '#f5c542' : '#f9a8d4', isSweet ? 1.48 : 1.28);
                } else if (wasMageSlammed) {
                  if (isSweet) {
                    spawnCallout(f.x, f.y, 35, '⚡ JUST GRAND STARFALL! +' + dmg, '#f5c542', 1.48);
                  } else {
                    spawnCallout(f.x, f.y, 30, '☄️ EXTINCTION STARFALL! +' + dmg, '#38bdf8', 1.28);
                  }
                } else {
                  if (isSweet) {
                    spawnCallout(f.x, f.y, 35, '⚡ JUST TELEKINETIC SLAM! +' + dmg, '#f5c542', 1.48);
                  } else {
                    spawnCallout(f.x, f.y, 30, '🔮 ORB CRATER FINISHER! +' + dmg, '#c084fc', 1.25);
                  }
                }
              }
            } else if (f.state === 'DUNK_SLAM') {
              // Whiffed Dunk still plays the grounded knee-drop landing animation
              f.state = 'DUNK_LAND';
              f.stateTimer = 0;
              f.stateDuration = 22;
              spawnShockwave(f.x, f.y, 0, f.config.glowColor, 95, false);
              sfx.play('wallSplat');
            }
          }
        }

        // Arena Obstacle Collisions (Torii Pillars in Shrine OR Natural Landmarks in Forest Glade)
        for (const pil of getArenaObstacles()) {
          const push = obstaclePush(f.x, f.y, 26, pil);
          if (!push) continue;
          f.x = push.x;
          f.y = push.y;
          if (f.state === 'LAUNCHED') {
            if (pil.rect && Math.hypot(f.vx, f.vy) > 9.5) {
              // City cover: slamming a launched enemy into a crate / barrier is a full Wall Splat
              coverWallSplat(f, push.nx, push.ny, opp);
            } else {
              f.vx = push.nx * 10;
              f.vy = push.ny * 10;
              sfx.play('wallSplat');
              spawnHitSparks(f.x, f.y, f.z + 35, '#f5c542', 14, 8);
            }
          } else if (pil.rect) {
            // slide along the face instead of sticking
            const vn = f.vx * push.nx + f.vy * push.ny;
            if (vn < 0) { f.vx -= vn * push.nx; f.vy -= vn * push.ny; }
          }
        }

        // Solid Arena Perimeter Wall Collision & Wall Splats / Wall Counter Window
        const wallRect = arenaRectHalf();
        if (wallRect) {
          const maxW = wallRect.w - 38;
          const maxH = wallRect.h - 38;
          let hitWall = false;
          let nx = 0, ny = 0;
          if (f.x > maxW) { f.x = maxW; nx = 1; hitWall = true; }
          else if (f.x < -maxW) { f.x = -maxW; nx = -1; hitWall = true; }
          if (f.y > maxH) { f.y = maxH; ny = 1; hitWall = true; }
          else if (f.y < -maxH) { f.y = -maxH; ny = -1; hitWall = true; }

          if (hitWall) {
            const nLen = Math.hypot(nx, ny) || 1;
            nx /= nLen;
            ny /= nLen;
            const speedIntoWall = Math.hypot(f.vx, f.vy);
            if (f.state === 'LAUNCHED' && speedIntoWall > 9.5) {
              f.wallTechWindow = 16;
              f.state = 'WALL_SPLAT';
              f.stateTimer = 0;
              f.stateDuration = 38;
              f.vx = -nx * 6.5;
              f.vy = -ny * 6.5;
              f.vz = 5.5;

              hitStopOn(14, [f, comboAttackerOf(f)]);
              camera.shake = 18;
              sfx.play('wallSplat');
              const wallDmg = Math.round(45 * opp.dmgScale);
              applyDamage(f, wallDmg);

              spawnShockwave(f.x, f.y, f.z + 40, '#e11d48', 115, true);
              spawnHitSparks(f.x, f.y, f.z + 40, '#f5c542', 22, 10);
              spawnCallout(f.x, f.y, f.z + 35, '🧱 WALL SPLAT! [SPACE = COUNTER]', '#e11d48', 1.2);
            } else {
              if (Math.abs(nx) > 0) f.vx *= -0.5;
              if (Math.abs(ny) > 0) f.vy *= -0.5;
            }
          }
        } else {
          const rDist = Math.hypot(f.x, f.y);
          const maxArenaR = getArenaRadiusAtAngle(Math.atan2(f.y, f.x)) - 38;
          if (rDist > maxArenaR) {
            const nx = f.x / rDist;
            const ny = f.y / rDist;
            f.x = nx * maxArenaR;
            f.y = ny * maxArenaR;

            const speedIntoWall = Math.hypot(f.vx, f.vy);
            if (f.state === 'LAUNCHED' && speedIntoWall > 9.5) {
              // Open Sonic Battle Wall Counter window!
              f.wallTechWindow = 16;
              f.state = 'WALL_SPLAT';
              f.stateTimer = 0;
              f.stateDuration = 38;
              f.vx = -nx * 6.5;
              f.vy = -ny * 6.5;
              f.vz = 5.5;

              hitStopOn(14, [f, comboAttackerOf(f)]);
              camera.shake = 18;
              sfx.play('wallSplat');
              const wallDmg = Math.round(45 * opp.dmgScale);
              applyDamage(f, wallDmg);

              spawnShockwave(f.x, f.y, f.z + 40, '#e11d48', 115, true);
              spawnHitSparks(f.x, f.y, f.z + 40, '#f5c542', 22, 10);
              spawnCallout(f.x, f.y, f.z + 35, '🧱 WALL SPLAT! [SPACE = COUNTER]', '#e11d48', 1.2);
            } else {
              // Standard solid wall bounce
              f.vx *= -0.5;
              f.vy *= -0.5;
            }
          }
        }

        // Fighter-to-Fighter Body Separation (everyone, allies included; KO'd bodies don't block)
        for (const o of fighters) {
          if (o === f || (fighters.length > 2 && (o.state === 'KO' || f.state === 'KO'))) continue;
          const fdx = f.x - o.x;
          const fdy = f.y - o.y;
          const fDist = Math.hypot(fdx, fdy);
          const sepR = 48 * Math.max(f.bodyScale || 1, o.bodyScale || 1); // big PvE shapes are wider
          if (fDist < sepR && Math.abs(f.z - o.z) < 55 * Math.max(f.bodyScale || 1, o.bodyScale || 1) && fDist > 0.01 && !ultPhasesThrough(f) && !ultPhasesThrough(o)) {
            const oStill = ownerFrozen(o.slot);
            const push = (sepR - fDist) * (oStill ? 1 : 0.5);
            f.x += (fdx / fDist) * push;
            f.y += (fdy / fDist) * push;
            if (!oStill) {
              o.x -= (fdx / fDist) * push;
              o.y -= (fdy / fDist) * push;
            }
          }
        }

        // Ultimates [R]
        updateUltimate(f, opp);

        // Spirit Gunslinger: fire rounds / Repulsor wave on their exact frames
        if (f.classObj.id === 'GUNNER') updateGunnerFire(f, opp);
        updateThrow(f);
        updateReaper(f, opp);
        updateReaperFloatVictim(f);
        updateFan(f, opp);
        updateZSkill(f, opp);

        // Check active attack hitboxes against every enemy (target first; a swing connects with one enemy)
        for (const e of hitOrder(f)) checkHitDetection(f, e);

        // State Completion Transitions
        if (f.stateDuration > 0 && f.stateTimer >= f.stateDuration && f.state !== 'KO') {
          if (['DUNK_SLAM', 'DUNK_DIVE', 'DUNK_LAND', 'AIR_ATTACK1', 'AIR_ATTACK2', 'AIR_ATTACK3', 'AIR_FINISHER'].includes(f.state)) {
            f.inChaseFollowup = false;
            opp.heldByOrbChase = false;
            opp.boundByMageSigil = false;
            opp.heldByGunfire = false;
          }
          // Getting up after a Dunk crater or an Air Finisher: a short wake-up invulnerability so the
          // attacker cannot recapture immediately
          if (f.state === 'DUNK_CRATER' || (f.state === 'HITSTUN' && f.wakeUpIframes)) {
            f.iframeTimer = Math.max(f.iframeTimer, WAKEUP_IFRAMES);
          }
          f.wakeUpIframes = false;
          f.state = 'IDLE';
          f.stateTimer = 0;
          f.stateDuration = 0;
        }

        // Grounded safety check: never stay locked in post-Chase follow-up when on the floor outside of CHASE_LEAP / Air Combos
        if (f.inChaseFollowup && !['CHASE_LEAP', 'AIR_ATTACK1', 'AIR_ATTACK2', 'AIR_ATTACK3'].includes(f.state) && (f.z <= 0 || opp.state !== 'LAUNCHED')) {
          f.inChaseFollowup = false;
        }

        // Hair Wind Sway Spring Physics
        const speedMag = Math.hypot(f.vx, f.vy);
        const targetHairSway = Math.min(1.0, speedMag * 0.06) + Math.sin(f.animTime * 0.065) * 0.14;
        f.hairVel += (targetHairSway - f.hairSway) * 0.12;
        f.hairVel *= 0.78;
        f.hairSway += f.hairVel;

        // Update Smooth Multi-Jointed Rig Kinematics (ultimates map onto regular poses)
        ultRigUpdate(f);
      }
      _actingFighter = null;

      // Ultimate ground waves + armor check after both fighters acted
      updateUltWaves();
      ultEnforceArmor();

      // Update Ranged Projectiles (Onmyo Mystic's Homing Stun Orb)
      updateFanTrails(); // Gale Scar trails (08f)
      for (let i = projectiles.length - 1; i >= 0; i--) {
        const proj = projectiles[i];
        // City cover soaks up projectiles at ground level (ultimate shells / Gale Scar pass over it)
        if (proj.kind !== 'ultshell' && proj.kind !== 'fanUlt' && proj.kind !== 'fanVortex' && proj.kind !== 'pillar' && !Z_PROJ_KINDS.includes(proj.kind) && projectileInCover(proj.x, proj.y, proj.z || 0)) {
          spawnHitSparks(proj.x, proj.y, proj.z || 30, '#cbd5e1', 10, 6);
          projectiles.splice(i, 1);
          continue;
        }
        if (ownerFrozen(proj.ownerSlot)) continue; // paused while its owner is frozen
        if (proj.kind === 'tracer' || proj.kind === 'repulse' || proj.kind === 'pillar') {
          if (updateGunnerProjectile(proj)) projectiles.splice(i, 1);
          continue;
        }
        if (proj.kind === 'ultshell') {
          if (updateUltProjectile(proj)) projectiles.splice(i, 1);
          continue;
        }
        if (proj.kind === 'reaperBolt') {
          if (updateReaperBolt(proj)) projectiles.splice(i, 1);
          continue;
        }
        if (proj.kind === 'fanUlt') {
          if (updateFanUltProjectile(proj)) projectiles.splice(i, 1);
          continue;
        }
        if (proj.kind === 'fanVortex') {
          if (updateFanVortex(proj)) projectiles.splice(i, 1);
          continue;
        }
        if (Z_PROJ_KINDS.includes(proj.kind)) { // Z skills (08g)
          if (updateZProjectile(proj)) projectiles.splice(i, 1);
          continue;
        }
        const attacker = fighters[proj.ownerSlot];
        const target = proj.target && fighters[proj.target.slot] === proj.target ? proj.target : oppOf(attacker);

        // Homing steering toward opponent's current 3D center
        if (proj.homing && target.state !== 'KO') {
          const toX = target.x - proj.x;
          const toY = target.y - proj.y;
          const toZ = (target.z + 38) - proj.z;
          const dist3D = Math.hypot(toX, toY, toZ) || 1;
          const desiredVx = (toX / dist3D) * proj.speed;
          const desiredVy = (toY / dist3D) * proj.speed;
          const desiredVz = (toZ / dist3D) * proj.speed;
          const turnRate = 0.18;
          proj.vx += (desiredVx - proj.vx) * turnRate;
          proj.vy += (desiredVy - proj.vy) * turnRate;
          proj.vz = (proj.vz || 0) + (desiredVz - (proj.vz || 0)) * turnRate;
          const curSpd = Math.hypot(proj.vx, proj.vy) || 1;
          proj.vx = (proj.vx / curSpd) * proj.speed;
          proj.vy = (proj.vy / curSpd) * proj.speed;
        }

        proj.x += proj.vx;
        proj.y += proj.vy;
        proj.z += (proj.vz || 0);
        proj.life--;

        // Ambient trail spark
        if (proj.life % 2 === 0) {
          particles.push({
            x: proj.x + (fxRand() - 0.5) * 12,
            y: proj.y + (fxRand() - 0.5) * 12,
            z: proj.z + (fxRand() - 0.5) * 12,
            vx: -proj.vx * 0.15,
            vy: -proj.vy * 0.15,
            vz: (fxRand() - 0.5) * 2,
            color: proj.color,
            size: 3.5,
            life: 12,
            maxLife: 12
          });
        }

        const dx = target.x - proj.x;
        const dy = target.y - proj.y;
        const dist = Math.hypot(dx, dy);
        const zDiff = Math.abs((target.z + 38) - proj.z);

        let hitResolved = false;
        if (target.state !== 'KO' && dist <= proj.radius + 24 && zDiff <= 68) {
          if (target.iframeTimer > 0) {
            // Dodged through projectile with Dash i-frames!
            hitResolved = true;
            sfx.play('chase');
            spawnCallout(target.x, target.y, target.z + 35, '💨 ORB DODGED!', '#38bdf8', 1.15);
          } else {
            hitResolved = true;
            if (target.state === 'GUARD' && target.stateTimer <= 11) {
              // Timed Parry against the Stun Orb!
              sfx.play('parry');
              hitStopOn(14, [target, attacker]);
              target.state = 'PARRY_SUCCESS';
              target.stateTimer = 0;
              target.stateDuration = 18;
              spawnShockwave(proj.x, proj.y, proj.z, '#f5c542', 110, true);
              spawnCallout(target.x, target.y, target.z + 30, '⚡ ORB PARRIED!', '#f5c542', 1.25);
            } else {
              // 1.25-second (75-frame) Uncleansable Ranged Stun Hit!
              sfx.play('heavyHit');
              hitStopOn(12, [target, attacker]);
              camera.shake = 12;
              applyDamage(target, proj.dmg);

              target.state = 'HITSTUN';
              target.stateTimer = 0;
              target.stateDuration = proj.stunFrames; // 75 frames = 1.25 seconds!
              target.stunTimer = proj.stunFrames;     // Cannot be cleansed until timer expires!
              target.isStunned = true;
              target.vx = (proj.vx / proj.speed) * 4.5;
              target.vy = (proj.vy / proj.speed) * 4.5;

              attacker.comboCounter++;
              attacker.comboResetTimer = 95;

              spawnShockwave(target.x, target.y, target.z + 40, proj.color, 115, true);
              spawnHitSparks(target.x, target.y, target.z + 40, proj.trimColor, 24, 10);
              spawnCallout(target.x, target.y, target.z + 45, '💫 STUN LOCKED! (1.25s)', '#c084fc', 1.35);
            }
          }
        }

        // Check Arena Perimeter or Obstacle collision
        const outOfBounds = isOutOfArena(proj.x, proj.y, 25) || !!projectileInCover(proj.x, proj.y, proj.z);
        if (outOfBounds) {
          hitResolved = true;
          spawnShockwave(proj.x, proj.y, proj.z, proj.color, 65, true);
        }

        if (hitResolved || proj.life <= 0) {
          projectiles.splice(i, 1);
        }
      }

      ultEnforceArmor();

      // Update Particles, Shockwaves & Callouts
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.z += p.vz;
        if (p.floatVz !== undefined) { p.vz += (p.floatVz - p.vz) * 0.08; p.vx *= 0.97; p.vy *= 0.97; } // floaty (gacha feathers / motes)
        else p.vz -= 0.38;
        if (p.z < 0) { p.z = 0; p.vz *= -0.4; }
        p.life--;
        if (p.life <= 0) particles.splice(i, 1);
      }

      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const s = shockwaves[i];
        s.radius += (s.maxRadius - s.radius) * 0.22;
        s.life--;
        if (s.life <= 0) shockwaves.splice(i, 1);
      }

      for (let i = callouts.length - 1; i >= 0; i--) {
        const c = callouts[i];
        c.z += 0.9;
        c.life--;
        if (c.life <= 0) callouts.splice(i, 1);
      }

      for (let i = groundAoEs.length - 1; i >= 0; i--) {
        if (ownerFrozen(groundAoEs[i].ownerSlot)) continue; // stays in sync with its frozen caster
        groundAoEs[i].age++;
        if (groundAoEs[i].age >= groundAoEs[i].maxLife) {
          groundAoEs.splice(i, 1);
        }
      }

      // Update Divine Cleric Healing Sanctuary Fields (5% Max HP per second = 1% every 12 frames for 4 seconds)
      for (let i = healingFields.length - 1; i >= 0; i--) {
        const hf = healingFields[i];
        if (ownerFrozen(hf.ownerSlot)) continue;
        hf.life--;
        hf.tickTimer++;
        // The Cleric's field heals the Cleric and (2v2) any ally standing in it
        const fieldOwner = fighters[hf.ownerSlot];
        // the ultimate sanctuary travels with its caster (ends early if the caster goes down)
        if (hf.follow && fieldOwner) {
          if (fieldOwner.state === 'KO') hf.life = Math.min(hf.life, 1);
          hf.x = fieldOwner.x; hf.y = fieldOwner.y;
        }
        for (const owner of (fieldOwner ? [fieldOwner].concat(alliesOf(fieldOwner)) : [])) {
          if (owner.state === 'KO') continue;
          const distToCenter = Math.hypot(owner.x - hf.x, owner.y - hf.y);
          // Q field: 1% every 12 frames (5%/s). Ultimate zone (hf.ult): hf.tickPct every hf.tickEvery frames (7.5%/s)
          const every = hf.tickEvery || 12, pct = hf.tickPct || 0.01;
          if (distToCenter <= hf.radius && hf.tickTimer % every === 0 && canBeHealed(owner)) {
            const tickHeal = Math.max(1, Math.round(owner.maxHp * pct));
            const hpBefore = owner.hp;
            owner.hp = Math.min(owner.maxHp, owner.hp + tickHeal);
            statsHeal(fieldOwner, owner.hp - hpBefore);
            owner.displayDamageHp = Math.max(owner.displayDamageHp, owner.hp);
            if (hf.tickTimer % 60 === 0) {
              spawnHitSparks(owner.x, owner.y, owner.z + 30, hf.ult ? '#fde68a' : '#34d399', hf.ult ? 14 : 8, 5);
              spawnCallout(owner.x, owner.y, owner.z + 30, `💚 +${Math.round(owner.maxHp * pct * 60 / every)} HP/s`, hf.ult ? '#fde68a' : '#34d399', 0.95);
            }
          }
        }
        if (hf.life <= 0) {
          healingFields.splice(i, 1);
        }
      }

      updateComboTrials();
      statsTick();
      updateCombatHud();
    }
