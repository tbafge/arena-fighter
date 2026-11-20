    // ============================================================================
    // 8C. ULTIMATES [R]: one per class, paid for with a full Spirit meter (100)
    //   Meter: +3.4 per hit you land, about +2.3 per hit you take, about +7.9 per perfect parry (base values × ULT_GAIN_RATE). Starts each round at 0.
    //   Training: your meter is always full, so ultimates can be used back to back.
    //   Every ultimate runs in its own ULT_* state; the rig/renderer see an ordinary pose via ultPoseInfo().
    // ============================================================================
    const ULT_COST = 100;
    // Meter gain rate: 1/3 = an Ultimate takes three times as many hits/parries to earn as the base values
    const ULT_GAIN_RATE = (1 / 3) * 0.85; // −15% overall gain
    const ULT_PASSIVE_FRAMES = 120;  // passive ultimate meter gain every 2 s
    const ULT_PASSIVE_AMOUNT = 0.85;  // +0.85% per tick (−15%)
    function gainSpirit(f, amount) {
      f.spirit = Math.min(100, f.spirit + amount * ULT_GAIN_RATE);
    }
    var ultWaves = [];        // expanding ground waves (Onmyo stun wave, Cleric repel wave)
    var ultCutIn = null;      // screen cut-in banner { name, color, slot, start }

    const ULT_INFO = {
      KENSEI:  { name: 'Phantom Crossing',  icon: '⚔️', color: '#38bdf8', desc: 'Immune dash; on hit: stun, dash back through them, launch + Chase' },
      ONMYO:   { name: 'Spirit Vortex',     icon: '🌀', color: '#c084fc', desc: 'Spin out a wave that stuns 3s; recast once within 3s' },
      TITAN:   { name: "Titan's Rebirth",   icon: '🛡️', color: '#f5c542', desc: 'Heal 35% HP, then +25% over 10s; 64% HP shield for 4s' },
      MIKO:    { name: 'Triple Quake',      icon: '🔨', color: '#fb7185', desc: '3 slams, unstaggerable; the last one lifts + Chase' },
      MAGE:    { name: 'Astral Ascension',  icon: '✨', color: '#38bdf8', desc: 'Knocks nearby enemies away, then 8s: +40% speed, +20% damage, auto-aimed LMB with double range; LMB 2 staggers too' },
      GUNNER:  { name: 'Cataclysm Round',   icon: '💥', color: '#fb923c', desc: 'Huge explosive shot: heavy damage + big knockback' },
      WHIPPER: { name: "Serpent's Embrace", icon: '🐍', color: '#f472b6', desc: 'Homing pull, then LMB for a whip flurry (no Combo Break)' },
      CLERIC:  { name: 'Divine Judgment',   icon: '☀️', color: '#34d399', desc: 'Knockback wave + an 8s sanctuary healing you and allies 7.5%/s; revives a fallen ally in range (10% HP)' },
      FAN:     { name: 'Gale Scar',         icon: '🪭', color: '#f472b6', desc: 'Long fan throw: damage + knockback, leaves a 1s trail; recast within 2s for a 25% echo' },
      REAPER:  { name: 'Harvest Moon',      icon: '🌙', color: '#a78bfa', desc: '7s: LMB x3 -> RMB fires auto-aimed scythe waves; launches float the enemy (up to 3 times)' }
    };

    const ULT_VICTIM_STATES = ['HITSTUN', 'LAUNCHED', 'WALL_SPLAT', 'GROUND_BOUNCE', 'DUNK_VICTIM_DIVE', 'DUNK_CRATER'];
    const ULT_STARTABLE = ['IDLE', 'MOVE', 'DASH', 'ATTACK1', 'ATTACK2', 'ATTACK3', 'GUARD'];
    const ULT_RECAST_WINDOW = 180; // Onmyo: 3 seconds

    function isUltState(s) { return typeof s === 'string' && s.startsWith('ULT_'); }

    function ultSetState(f, st, dur) {
      f.state = st;
      f.stateTimer = 0;
      f.stateDuration = dur;
    }

    function ultEnd(f) {
      f.state = 'IDLE';
      f.stateTimer = 0;
      f.stateDuration = 0;
      f.ultArmor = false;
    }

    function ultBaseStats(f) {
      f.moveSpeed = 5.4 * f.classObj.speedMult * f.perkObj.spdBonus;
      f.dmgScale = f.classObj.dmgMult * f.perkObj.dmgBonus;
    }

    function ultAim(f, opp) {
      if (isHuman(f)) {
        const dx = simInputs[f.slot].ax - f.x, dy = simInputs[f.slot].ay - f.y;
        if (Math.hypot(dx, dy) > 12) return Math.atan2(dy, dx);
        return f.facing;
      }
      return Math.atan2(opp.y - f.y, opp.x - f.x);
    }

    // true = hit lands, false = no hit (dodged / KO)
    function ultConnect(attacker, defender) {
      if (defender.state === 'KO') return false;
      if (defender.iframeTimer > 0) {
        sfx.play('chase');
        spawnCallout(defender.x, defender.y, defender.z + 35, '💨 DODGED! (I-FRAME)', '#38bdf8', 1.1);
        return false;
      }
      attacker.comboCounter++;
      attacker.comboResetTimer = 95;
      return true;
    }

    // Release every hold/grab flag on a fighter that is about to be thrown by an ultimate
    function ultClearHolds(f) {
      f.reaperFloat = 0;
      f.heldByOrbChase = false;
      f.boundByMageSigil = false;
      f.heldByGunfire = false;
      f.pulledByWhip = false;
      f.skyLaunched = false;
    }

    function ultKnockback(attacker, defender, ang, speed, vz, dur) {
      ultClearHolds(defender);
      defender.stunTimer = 0;
      defender.isStunned = false;
      defender.facing = ang + Math.PI;
      defender.vx = Math.cos(ang) * speed;
      defender.vy = Math.sin(ang) * speed;
      defender.vz = vz;
      defender.z = Math.max(defender.z, 8);
      defender.thrownByAttack4 = true;
      if (defender.state !== 'KO') {
        defender.state = 'LAUNCHED';
        defender.stateTimer = 0;
        defender.stateDuration = dur;
      }
    }

    function ultStun(defender, frames) {
      ultClearHolds(defender);
      defender.stunTimer = Math.max(defender.stunTimer, frames);
      defender.isStunned = true;
      defender.stunSpentOnLanding = false;
      defender.vx = 0;
      defender.vy = 0;
      if (defender.state !== 'KO' && defender.state !== 'LAUNCHED') {
        defender.state = 'HITSTUN';
        defender.stateTimer = 0;
        defender.stateDuration = defender.stunTimer;
      }
    }

    // ---------------------------------------------------------------------------
    // INPUT: called first thing from triggerPlayerAction. Returns true when the input was consumed.
    // ---------------------------------------------------------------------------
    function handleUltimateInput(f, opp, action) {
      if (action === 'ULTIMATE') {
        if (gameState !== 'PLAYING' || f.state === 'KO') return true;
        tryActivateUltimate(f, opp);
        return true;
      }
      if (!isUltState(f.state)) return false;
      // Whip ultimate: LMB while the enemy is hooked starts the flurry
      if (action === 'ATTACK' && (f.state === 'ULT_WHIP_HOOK' || (f.state === 'ULT_WHIP_THROW' && f.whipHookedOpp))) {
        f.ultFlurryQueued = true;
        return true;
      }
      // Ultimates that end in a launch let Chase inputs through as soon as Chase is ready
      if ((f.chaseWindowTimer > 0 || f.pendingSkyChase > 0) && action === 'JUMP') return false; // Space = Chase
      return true; // everything else is locked out during an ultimate
    }

    function tryActivateUltimate(f, opp) {
      const cls = f.classObj.id;
      if (f.stunTimer > 0 || f.heldByOrbChase || f.boundByMageSigil || f.heldByGunfire || f.inChaseFollowup) return;
      if (isFrozen(f) && !isUltState(f.state)) { f.bufferedAction = 'ULTIMATE'; return; }
      if (!ULT_STARTABLE.includes(f.state)) return;

      // Onmyo: free recast of the wave within 3 seconds of the original cast
      if (cls === 'ONMYO' && f.ultRecastTimer > 0) {
        f.ultRecastTimer = 0;
        startOnmyoUlt(f, opp, true);
        return;
      }
      // Fan: free recast of Gale Scar within 2 seconds
      if (cls === 'FAN' && f.ultRecastTimer > 0) {
        startFanUlt(f, opp, true);
        return;
      }
      if (f.spirit < ULT_COST) {
        if (f.slot === localSlot) spawnCallout(f.x, f.y, f.z + 25, `⏳ ULTIMATE: ${Math.floor(f.spirit)}%`, '#94a3b8', 0.9);
        return;
      }
      f.spirit = 0;
      f.bufferedAction = null;
      f.activeSlash = null;
      f.hasHitCurrentSwing = true;
      f.ultActive = true;
      f.ultHit = false;
      announceUltimate(f);

      if (cls === 'KENSEI') startKenseiUlt(f, opp);
      else if (cls === 'ONMYO') startOnmyoUlt(f, opp, false);
      else if (cls === 'TITAN') { ultSetState(f, 'ULT_TITAN', 30); f.vx *= 0.2; f.vy *= 0.2; }
      else if (cls === 'MIKO') startMikoSlam(f, 1);
      else if (cls === 'MAGE') { ultSetState(f, 'ULT_MAGE', 20); f.vx *= 0.2; f.vy *= 0.2; }
      else if (cls === 'GUNNER') startGunnerUlt(f, opp);
      else if (cls === 'WHIPPER') startWhipUlt(f, opp);
      else if (cls === 'CLERIC') { ultSetState(f, 'ULT_CLERIC', 42); f.vx *= 0.2; f.vy *= 0.2; }
      else if (cls === 'REAPER') startReaperUlt(f);
      else if (cls === 'FAN') startFanUlt(f, opp, false);
    }

    function announceUltimate(f) {
      const info = ULT_INFO[f.classObj.id];
      ultCutIn = { name: info.name, icon: info.icon, color: info.color, glow: f.config.glowColor, slot: f.slot, team: f.team, start: performance.now() };
      hitStopFrames = Math.max(hitStopFrames, 10); // brief "super flash" freeze
      camera.shake = Math.max(camera.shake, 10);
      sfx.play('justDunk');
      sfx.play('chase');
      spawnShockwave(f.x, f.y, f.z + 30, '#ffffff', 120, true);
      spawnShockwave(f.x, f.y, 4, info.color, 150, false);
      spawnHitSparks(f.x, f.y, f.z + 40, info.color, 26, 10);
      spawnCallout(f.x, f.y, f.z + 55, `${info.icon} ${info.name.toUpperCase()}!`, info.color, 1.5);
    }

    // ---------------------------------------------------------------------------
    // 1. KENSEI: Phantom Crossing
    // ---------------------------------------------------------------------------
    const KENSEI_DASH_FRAMES = 16;
    function startKenseiUlt(f, opp) {
      // auto-aimed at the closest enemy IF it is within the dash's reach; otherwise aimed as before (mouse / bot target)
      const near = nearestEnemy(f), reach = KENSEI_DASH_FRAMES * 30 * f.perkObj.spdBonus + 74;
      if (near && isAliveF(near) && Math.hypot(near.x - f.x, near.y - f.y) <= reach) { f.target = near; f.facing = Math.atan2(near.y - f.y, near.x - f.x); }
      else f.facing = ultAim(f, opp);
      f.ultDashAng = f.facing;
      ultSetState(f, 'ULT_KENSEI_DASH', KENSEI_DASH_FRAMES);
      f.iframeTimer = KENSEI_DASH_FRAMES + 10; // immune for the dash only (the freeze frames are added on top)
      sfx.play('swing2');
    }

    function updateKenseiUlt(f, opp) {
      if (f.state === 'ULT_KENSEI_DASH' && !f.ultHit) {
        const e = hitOrder(f).find(e => isAliveF(e) && Math.hypot(e.x - f.x, e.y - f.y) < 74 && Math.abs(e.z - f.z) < 120);
        if (e) { f.target = e; opp = e; }
      }
      const dist = Math.hypot(opp.x - f.x, opp.y - f.y);
      if (f.state === 'ULT_KENSEI_DASH') {
        const spd = 30 * f.perkObj.spdBonus;
        f.vx = Math.cos(f.ultDashAng) * spd;
        f.vy = Math.sin(f.ultDashAng) * spd;
        f.facing = f.ultDashAng;
        f.iframeTimer = Math.max(f.iframeTimer, f.stateDuration - f.stateTimer + 1);
        f.afterimages.push({ x: f.x, y: f.y, z: f.z, facing: f.facing, state: 'SPECIAL_DASH', life: 14 });
        if (!f.ultHit && dist < 74 && Math.abs(opp.z - f.z) < 120) {
          f.ultHit = ultConnect(f, opp) ? 'HIT' : 'MISS';
          if (f.ultHit === 'HIT') {
            applyDamage(opp, Math.round(90 * f.dmgScale));
            ultStun(opp, 70);
            opp.vz = Math.min(opp.vz, 0);
            hitStopOn(8, [f, opp]);
            camera.shake = 12;
            sfx.play('heavyHit');
            spawnHitSparks(opp.x, opp.y, opp.z + 40, '#ffffff', 22, 12);
            spawnShockwave(opp.x, opp.y, opp.z + 40, '#38bdf8', 105, true);
            spawnCallout(opp.x, opp.y, opp.z + 45, '⚔️ PHANTOM CUT! STUNNED', '#38bdf8', 1.25);
          }
        }
        if (f.stateTimer >= f.stateDuration) {
          f.iframeTimer = 0; // immunity ends with the dash
          if (f.ultHit === 'HIT' && opp.state !== 'KO') {
            ultSetState(f, 'ULT_KENSEI_TURN', 9);
            f.vx *= 0.15;
            f.vy *= 0.15;
          } else {
            f.vx *= 0.3;
            f.vy *= 0.3;
            ultEnd(f);
          }
        }
      } else if (f.state === 'ULT_KENSEI_TURN') {
        f.facing = Math.atan2(opp.y - f.y, opp.x - f.x);
        if (opp.state !== 'KO') ultStun(opp, 24);
        if (f.stateTimer >= f.stateDuration) {
          ultSetState(f, 'ULT_KENSEI_BACK', 16);
          f.ultHit2 = false;
          sfx.play('chase');
          sfx.play('swing3');
        }
      } else if (f.state === 'ULT_KENSEI_BACK') {
        const ang = Math.atan2(opp.y - f.y, opp.x - f.x);
        f.facing = ang;
        const spd = 34 * f.perkObj.spdBonus;
        f.vx = Math.cos(ang) * Math.min(spd, Math.max(6, dist - 30));
        f.vy = Math.sin(ang) * Math.min(spd, Math.max(6, dist - 30));
        f.afterimages.push({ x: f.x, y: f.y, z: f.z, facing: f.facing, state: 'SPECIAL_DASH', life: 14 });
        if (!f.ultHit2 && dist < 80 && opp.state !== 'KO') {
          f.ultHit2 = true;
          applyDamage(opp, Math.round(110 * f.dmgScale));
          opp.stunTimer = 0;
          opp.isStunned = false;
          ultClearHolds(opp);
          if (opp.state !== 'KO') {
            opp.state = 'LAUNCHED';
            opp.stateTimer = 0;
            opp.stateDuration = 78;
          }
          opp.facing = ang + Math.PI;
          opp.vx = Math.cos(ang) * 15;
          opp.vy = Math.sin(ang) * 15;
          opp.vz = 21.5;
          opp.z = Math.max(opp.z, 22);
          f.chaseWindowTimer = 58;
          f.comboCounter++;
          f.comboResetTimer = 95;
          hitStopOn(16, [f, opp]);
          camera.shake = 18;
          sfx.play('heavyHit');
          sfx.play('justDunk');
          f.activeSlash = { classId: 'KENSEI', step: 4, arc: 3.0, dir: -1, radius: f.classObj.range * 1.3, life: 14, maxLife: 14, heavy: true };
          spawnShockwave(opp.x, opp.y, opp.z + 40, '#ffffff', 140, true);
          spawnShockwave(opp.x, opp.y, opp.z + 30, '#38bdf8', 120, false);
          spawnHitSparks(opp.x, opp.y, opp.z + 40, '#f5c542', 30, 13);
          spawnCallout(opp.x, opp.y, opp.z + 45, '⚔️ PHANTOM CROSSING! [SPACE: CHASE]', '#f5c542', 1.35);
          ultSetState(f, 'ULT_KENSEI_FINISH', 14);
          f.vx *= 0.25;
          f.vy *= 0.25;
        } else if (f.stateTimer >= f.stateDuration) {
          ultEnd(f);
        }
      } else if (f.state === 'ULT_KENSEI_FINISH') {
        if (f.stateTimer >= f.stateDuration) ultEnd(f);
      }
    }

    // ---------------------------------------------------------------------------
    // 2. ONMYO: Spirit Vortex (stun wave, one free recast within 3s)
    // ---------------------------------------------------------------------------
    const ONMYO_RELEASE = 20;
    function startOnmyoUlt(f, opp, isRecast) {
      ultSetState(f, 'ULT_ONMYO', 38);
      f.ultActive = true;
      f.ultIsRecast = isRecast;
      f.vx *= 0.2;
      f.vy *= 0.2;
      if (isRecast) {
        sfx.play('chase');
        spawnShockwave(f.x, f.y, f.z + 30, '#c084fc', 90, true);
        spawnCallout(f.x, f.y, f.z + 50, '🌀 VORTEX RECAST!', '#c084fc', 1.3);
      } else {
        f.ultRecastTimer = ULT_RECAST_WINDOW;
      }
    }

    function updateOnmyoUlt(f, opp) {
      if (f.stateTimer < ONMYO_RELEASE) {
        f.facing += 0.32 + f.stateTimer * 0.02; // accelerating spin
        f.vx *= 0.6;
        f.vy *= 0.6;
        if (f.stateTimer % 2 === 0) {
          const a = fxRand() * Math.PI * 2;
          particles.push({ x: f.x + Math.cos(a) * 70, y: f.y + Math.sin(a) * 70, z: f.z + 20 + fxRand() * 40,
            vx: -Math.cos(a) * 4, vy: -Math.sin(a) * 4, vz: 1, color: f.config.glowColor, size: 3.5, life: 14, maxLife: 14 });
        }
      } else if (f.stateTimer === ONMYO_RELEASE) {
        f.facing = Math.atan2(opp.y - f.y, opp.x - f.x);
        ultWaves.push({ ownerSlot: f.slot, kind: 'STUN', x: f.x, y: f.y, r: 24, maxR: 330, speed: 17, hit: false,
          color: f.config.glowColor, trim: f.config.trimColor, age: 0 });
        sfx.play('heavyHit');
        camera.shake = Math.max(camera.shake, 12);
        spawnShockwave(f.x, f.y, f.z + 30, '#ffffff', 110, true);
      }
      if (f.stateTimer >= f.stateDuration) ultEnd(f);
    }

    // ---------------------------------------------------------------------------
    // 3. TITAN: Titan's Rebirth (heal 35% + 64% shield for 4s + regen)
    // ---------------------------------------------------------------------------
    const TITAN_REGEN_FRAMES = 600;   // 10 s
    // Titan's Rebirth regeneration: +2.5% max HP every second for 10 s (runs after the ultimate itself)
    function updateTitanRegen(f) {
      if (!(f.titanRegen > 0)) return;
      if (f.state === 'KO') { f.titanRegen = 0; return; }
      f.titanRegen--;
      if (++f.titanRegenTick >= 60) {
        f.titanRegenTick = 0; // (the only heal that still works while shielded: Titan's own Rebirth regen)
        const hpB = f.hp;
        f.hp = Math.min(f.maxHp, f.hp + Math.round(f.maxHp * 0.025));
        statsHeal(f, f.hp - hpB);
        f.displayDamageHp = Math.max(f.displayDamageHp, f.hp);
        spawnHitSparks(f.x, f.y, f.z + 40, '#f5c542', 6, 4);
      }
    }
    function updateTitanUlt(f) {
      f.vx *= 0.6;
      f.vy *= 0.6;
      if (f.stateTimer === 6) {
        healFighter(f, f.maxHp * 0.35, '35% REBIRTH');
        f.titanRegen = TITAN_REGEN_FRAMES;   // then another 25% over 10 s (2.5% per second)
        f.titanRegenTick = 0;
        f.maxShieldHp = Math.round(f.maxHp * 0.64);
        f.shieldHp = f.maxShieldHp;
        f.shieldTimer = 240;                  // 4 s
        camera.shake = Math.max(camera.shake, 14);
        sfx.play('parry');
        spawnShockwave(f.x, f.y, 4, '#f5c542', 200, false);
        spawnShockwave(f.x, f.y, f.z + 40, '#ffffff', 140, true);
        spawnHitSparks(f.x, f.y, f.z + 40, '#f5c542', 34, 11);
        spawnCallout(f.x, f.y, f.z + 40, `🛡️ +${f.maxShieldHp} REBIRTH SHIELD (4s) · +2.5%/s (10s)`, '#f5c542', 1.25);
      }
      if (f.stateTimer >= f.stateDuration) ultEnd(f);
    }

    // ---------------------------------------------------------------------------
    // 4. MIKO: Triple Quake (3 slams, stagger immune; the 3rd lifts like Q and procs Chase)
    // ---------------------------------------------------------------------------
    const MIKO_SLAM_RADIUS = 210;
    const MIKO_FINAL_RADIUS = Math.round(MIKO_SLAM_RADIUS * 1.25); // 3rd slam: ~25% bigger AoE
    // Rhythm 1 > 2 >>> 3: slams 1 and 2 come quickly, then a long, high wind-up for the big 3rd slam
    const MIKO_SLAMS = {
      1: { rise: 9, dur: 14, vz: 8.6, fall: -21 },
      2: { rise: 7, dur: 13, vz: 7.4, fall: -22 },
      3: { rise: 26, dur: 40, vz: 13.5, fall: -26 }
    };
    function mikoRadius(n) { return n === 3 ? MIKO_FINAL_RADIUS : MIKO_SLAM_RADIUS; }
    function startMikoSlam(f, n) {
      const S = MIKO_SLAMS[n];
      ultSetState(f, 'ULT_MIKO', S.dur);
      f.ultSlamPoseDur = Math.round((S.rise + 3) / 0.38); // keeps the hammer swing lined up with the impact
      f.ultSlam = n;
      f.ultSlamFalling = false;
      f.ultSlamDone = false;
      f.ultArmor = true;
      f.vx = 0;
      f.vy = 0;
      f.vz = S.vz;
      f.z = Math.max(f.z, 6);
      sfx.play('swing3');
      spawnGroundAoE(f.x, f.y, mikoRadius(n), S.rise + 2, 16, n === 3 ? '#f5c542' : f.config.glowColor, f.config.trimColor);
    }

    function updateMikoUlt(f, opp) {
      f.vx = 0;
      f.vy = 0;
      const S = MIKO_SLAMS[f.ultSlam];
      if (!f.ultSlamFalling && f.stateTimer >= S.rise) {
        f.ultSlamFalling = true;
        f.vz = S.fall;
      }
      if (f.ultSlamFalling && !f.ultSlamDone && (f.z <= 0.5 || f.stateTimer >= S.rise + 9)) {
        f.ultSlamDone = true;
        f.z = 0;
        f.vz = 0;
        mikoQuakeImpact(f, opp, f.ultSlam);
      }
      if (f.stateTimer >= f.stateDuration) {
        if (f.ultSlam < 3) startMikoSlam(f, f.ultSlam + 1);
        else ultEnd(f);
      }
    }

    function mikoQuakeImpact(f, opp, n) {
      const last = n === 3;
      camera.shake = Math.max(camera.shake, last ? 24 : 15);
      sfx.play('wallSplat');
      sfx.play('heavyHit');
      const R = mikoRadius(n);
      spawnShockwave(f.x, f.y, 0, last ? '#f5c542' : f.config.glowColor, R, false);
      spawnShockwave(f.x, f.y, 0, f.config.trimColor, R * 0.7, false);
      spawnHitSparks(f.x, f.y, 8, last ? '#f5c542' : f.config.glowColor, 22, 10);
      for (let k = 0; k < 10; k++) { // flying rubble
        const a = fxRand() * Math.PI * 2;
        particles.push({ x: f.x + Math.cos(a) * 40, y: f.y + Math.sin(a) * 40, z: 4, vx: Math.cos(a) * 5, vy: Math.sin(a) * 5,
          vz: 6 + fxRand() * 6, color: '#78716c', size: 4, life: 26, maxLife: 26 });
      }
      let first = true;
      for (const e of hitOrder(f)) {
        if (mikoQuakeHit(f, e, n, R, last, first)) first = false;
      }
    }

    // One enemy caught by a quake slam. Returns true if it connected.
    function mikoQuakeHit(f, opp, n, R, last, first) {
      if (!isAliveF(opp)) return false;
      const dist = Math.hypot(opp.x - f.x, opp.y - f.y);
      if (dist > R + 24 || opp.z > (last ? 240 : 175) || !ultConnect(f, opp)) return false;
      ultClearHolds(opp);
      opp.stunTimer = 0;
      opp.isStunned = false;
      opp.facing = Math.atan2(f.y - opp.y, f.x - opp.x);
      // Pull the target in a little so the next slam still reaches them
      const ang = Math.atan2(opp.y - f.y, opp.x - f.x);
      opp.x += (f.x + Math.cos(ang) * 80 - opp.x) * 0.4;
      opp.y += (f.y + Math.sin(ang) * 80 - opp.y) * 0.4;
      opp.vx = 0;
      opp.vy = 0;
      opp.skyLaunched = true; // vertical only
      if (!last) {
        applyDamage(opp, Math.round(45 * f.dmgScale));
        opp.vz = opp.z > 30 ? 4.5 : 9.5; // small hop; a target already in the air is only re-popped a little
        opp.z = Math.max(opp.z, 12);
        if (opp.state !== 'KO') { opp.state = 'LAUNCHED'; opp.stateTimer = 0; opp.stateDuration = 70; } // held until the big 3rd slam
        hitStopOn(6, [f, opp]);
        spawnCallout(opp.x, opp.y, opp.z + 40, `🔨 QUAKE ×${n}!`, '#fb7185', 1.1);
      } else {
        applyDamage(opp, Math.round(95 * f.dmgScale));
        opp.vz = 23.5;
        opp.z = Math.max(opp.z, 24);
        if (opp.state !== 'KO') { opp.state = 'LAUNCHED'; opp.stateTimer = 0; opp.stateDuration = 88; }
        if (first) { // Chase follows the first enemy lifted
          f.target = opp;
          f.pendingSkyChase = 12;
          f.bufferedSkyChase = false;
        }
        hitStopOn(10, [f, opp]);
        // End the ultimate right away so Chase is available the moment it procs
        f.stateDuration = Math.min(f.stateDuration, f.stateTimer + 6);
        spawnShockwave(opp.x, opp.y, opp.z + 30, f.config.glowColor, 125, false);
        spawnCallout(opp.x, opp.y, opp.z + 45, '🌋 TRIPLE QUAKE! SKY-LIFT', '#f5c542', 1.35);
      }
      return true;
    }

    // ---------------------------------------------------------------------------
    // 5. MAGE: Astral Ascension (8s buff)
    // ---------------------------------------------------------------------------
    const MAGE_ULT_PUSH_RADIUS = 190; // enemies this close get blasted away when Astral Ascension is cast
    function updateMageUlt(f, opp) {
      f.vx *= 0.6;
      f.vy *= 0.6;
      if (f.stateTimer === 8) {
        f.ultMageTimer = 480; // 8 seconds
        ultBaseStats(f);
        f.moveSpeed *= 1.4;
        f.dmgScale *= 1.2;
        sfx.play('parry');
        spawnShockwave(f.x, f.y, f.z + 40, '#ffffff', 130, true);
        spawnShockwave(f.x, f.y, 4, f.config.glowColor, 170, false);
        spawnCallout(f.x, f.y, f.z + 40, '✨ +40% SPEED · +20% DMG · AUTO-AIM · 2× LMB RANGE (8s)', '#38bdf8', 1.15);
        // Ascension burst: knock nearby enemies away
        spawnShockwave(f.x, f.y, 4, '#ffffff', MAGE_ULT_PUSH_RADIUS, false);
        for (const opp of enemiesOf(f)) {
        if (!isAliveF(opp)) continue;
        const d = Math.hypot(opp.x - f.x, opp.y - f.y);
        if (d <= MAGE_ULT_PUSH_RADIUS + 24 && Math.abs(opp.z - f.z) < 150 && ultConnect(f, opp)) {
          applyDamage(opp, Math.round(30 * f.dmgScale));
          const ang = d > 4 ? Math.atan2(opp.y - f.y, opp.x - f.x) : f.facing;
          ultKnockback(f, opp, ang, 24, 7.5, 40);
          if (opp.state !== 'KO') { opp.state = 'HITSTUN'; opp.stateDuration = 34; } // firm push, not a full launch
          hitStopOn(8, [f, opp], true);
          camera.shake = Math.max(camera.shake, 12);
          sfx.play('heavyHit');
          spawnHitSparks(opp.x, opp.y, opp.z + 40, f.config.glowColor, 20, 10);
          spawnCallout(opp.x, opp.y, opp.z + 50, '✨ ASCENSION BURST!', '#38bdf8', 1.2);
        }
        }
      }
      if (f.stateTimer >= f.stateDuration) ultEnd(f);
    }

    function updateMageBuff(f) {
      if (!(f.ultMageTimer > 0)) return;
      f.ultMageTimer--;
      if (f.animTime % 4 === 0) {
        const a = fxRand() * Math.PI * 2;
        particles.push({ x: f.x + Math.cos(a) * 26, y: f.y + Math.sin(a) * 26, z: f.z + 10 + fxRand() * 60,
          vx: 0, vy: 0, vz: 2.2, color: fxRand() < 0.5 ? f.config.glowColor : '#ffffff', size: 2.6, life: 18, maxLife: 18 });
      }
      if (f.ultMageTimer <= 0) {
        ultBaseStats(f);
        spawnCallout(f.x, f.y, f.z + 30, '✨ ASCENSION FADED', '#94a3b8', 0.9);
      }
    }

    // ---------------------------------------------------------------------------
    // 6. GUNNER: Cataclysm Round (charged huge explosive shot)
    // ---------------------------------------------------------------------------
    const CATA_FIRE = 24, CATA_SPEED = 30, CATA_LIFE = 24;
    function startGunnerUlt(f, opp) {
      f.facing = gunAimAssist(f, opp, ultAim(f, opp));
      f.gunAim = f.facing;
      ultSetState(f, 'ULT_GUNNER', 42);
      f.vx *= 0.2;
      f.vy *= 0.2;
      sfx.play('ui');
    }

    function updateGunnerUlt(f, opp) {
      f.vx *= 0.5;
      f.vy *= 0.5;
      if (f.stateTimer < CATA_FIRE) {
        // Aim can still be adjusted while charging
        f.facing = gunAimAssist(f, opp, ultAim(f, opp));
        f.gunAim = f.facing;
        const { x: mx, y: my, z: mz } = gunMuzzleWorld(f, f.facing, 46);
        if (f.stateTimer % 2 === 0) {
          const a = fxRand() * Math.PI * 2;
          particles.push({ x: mx + Math.cos(a) * 40, y: my + Math.sin(a) * 40, z: mz + Math.sin(a) * 20,
            vx: -Math.cos(a) * 4.5, vy: -Math.sin(a) * 4.5, vz: 0, color: fxRand() < 0.5 ? '#fb923c' : '#fde68a', size: 3.4, life: 9, maxLife: 9 });
        }
      } else if (f.stateTimer === CATA_FIRE) {
        const a = f.gunAim;
        const muzzle = gunMuzzleWorld(f, a, 50);
        const shell = {
          kind: 'ultshell', ownerSlot: f.slot,
          x: f.x + Math.cos(a) * 50, y: f.y + Math.sin(a) * 50, z: f.z + 48,
          vx: Math.cos(a) * CATA_SPEED, vy: Math.sin(a) * CATA_SPEED, ang: a,
          life: CATA_LIFE, maxLife: CATA_LIFE,
          color: f.config.glowColor, trim: f.config.trimColor
        };
        setMuzzleVisual(shell, muzzle);
        projectiles.push(shell);
        f.vx = -Math.cos(a) * 9;
        f.vy = -Math.sin(a) * 9;
        camera.shake = Math.max(camera.shake, 14);
        sfx.play('gunHeavy');
        sfx.play('heavyHit');
        spawnShockwave(muzzle.x, muzzle.y, muzzle.z, '#fb923c', 90, true);
        spawnHitSparks(muzzle.x, muzzle.y, muzzle.z, '#fde68a', 16, 9);
      }
      if (f.stateTimer >= f.stateDuration) ultEnd(f);
    }

    // returns true when the projectile is finished
    function updateUltProjectile(p) {
      const owner = fighters[p.ownerSlot];
      p.x += p.vx;
      p.y += p.vy;
      p.life--;
      if (p.life % 1 === 0) {
        particles.push({ x: p.x - p.vx * 0.5, y: p.y - p.vy * 0.5, z: p.z + (fxRand() - 0.5) * 16,
          vx: (fxRand() - 0.5) * 2, vy: (fxRand() - 0.5) * 2, vz: fxRand() * 2,
          color: fxRand() < 0.5 ? '#fb923c' : '#78716c', size: 4.5, life: 16, maxLife: 16 });
      }
      let explode = false, direct = null;
      for (const e of enemiesOf(owner)) {
        if (isAliveF(e) && Math.hypot(e.x - p.x, e.y - p.y) < 62 && Math.abs(e.z + 38 - p.z) < 90) {
          explode = true;
          direct = e;
          break;
        }
      }
      if (!explode) {
        for (const pil of getArenaObstacles()) {
          if (pointInObstacle(p.x, p.y, 12, pil) && (!pil.rect || p.z < pil.ht)) { explode = true; break; }
        }
      }
      if (!explode) {
        const out = isOutOfArena(p.x, p.y, 20);
        if (out || p.life <= 0) explode = true;
      }
      if (!explode) return false;
      cataclysmExplosion(owner, p, direct);
      return true;
    }

    function cataclysmExplosion(owner, p, directHit) {
      const R = 150;
      camera.shake = Math.max(camera.shake, 28);
      sfx.play('wallSplat');
      sfx.play('heavyHit');
      sfx.play('gunHeavy');
      spawnGroundAoE(p.x, p.y, R, 0, 34, '#fb923c', '#f5c542');
      spawnShockwave(p.x, p.y, 0, '#fb923c', R + 60, false);
      spawnShockwave(p.x, p.y, p.z, '#ffffff', 150, true);
      spawnShockwave(p.x, p.y, p.z, '#f5c542', 120, false);
      spawnHitSparks(p.x, p.y, p.z, '#fb923c', 40, 16);
      spawnHitSparks(p.x, p.y, p.z, '#fde68a', 26, 12);
      for (let k = 0; k < 14; k++) { // smoke
        const a = fxRand() * Math.PI * 2;
        particles.push({ x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * 4, vy: Math.sin(a) * 4, vz: 3 + fxRand() * 4,
          color: '#57534e', size: 7, life: 30, maxLife: 30 });
      }
      let anyHit = false;
      for (const target of enemiesOf(owner)) {
        const direct = target === directHit;
        const d = Math.hypot(target.x - p.x, target.y - p.y);
        if (!isAliveF(target) || (!direct && (d > R + 24 || target.z > 190))) continue;
        if (!ultConnect(owner, target)) continue;
        anyHit = true;
        hitStopOn(12, [owner, target], true);
        const dmg = Math.round((direct ? 250 : 170) * owner.dmgScale);
        applyDamage(target, dmg);
        const ang = d > 20 ? Math.atan2(target.y - p.y, target.x - p.x) : p.ang;
        ultKnockback(owner, target, ang, 31, 9.5, 52);
        spawnCallout(target.x, target.y, target.z + 50, `💥 CATACLYSM ROUND! +${dmg}`, '#fb923c', 1.45);
      }
      if (!anyHit) spawnCallout(p.x, p.y, 40, '💥 CATACLYSM!', '#fb923c', 1.2);
    }

    // ---------------------------------------------------------------------------
    // 7. WHIPPER: Serpent's Embrace (homing pull -> LMB flurry, no Combo Break)
    // ---------------------------------------------------------------------------
    const WHIP_ULT_RANGE = 430;
    const WHIP_ULT_DMG = 1.25; // Serpent's Embrace deals 25% more damage
    const WHIP_FLURRY_SLAPS = 8, WHIP_FLURRY_GAP = 7;
    const WHIP_FLURRY_OFFSETS = [-1.1, 1.2, -0.5, 0.7, -1.5, 1.5, -0.2, 0.35];

    function startWhipUlt(f, opp) {
      f.facing = Math.atan2(opp.y - f.y, opp.x - f.x); // homing: always aims at the enemy
      ultSetState(f, 'ULT_WHIP_THROW', 26);
      f.whipHookedOpp = false;
      f.ultFlurryQueued = false;
      f.vx *= 0.2;
      f.vy *= 0.2;
      sfx.play('swing3');
      f.activeSlash = { classId: 'WHIPPER', step: 6, arc: 1.2, dir: 1, radius: WHIP_ULT_RANGE, whipPull: true, facing: f.facing, life: 24, maxLife: 24, heavy: true };
    }

    function updateWhipUlt(f, opp) {
      const ang = Math.atan2(opp.y - f.y, opp.x - f.x);
      const dist = Math.hypot(opp.x - f.x, opp.y - f.y);
      if (f.state === 'ULT_WHIP_THROW') {
        if (!f.whipHookedOpp) {
          f.facing = ang;
          if (f.activeSlash && f.activeSlash.whipPull) f.activeSlash.facing = ang;
        }
        if (!f.ultHit && f.stateTimer >= 5 && f.stateTimer <= 16 && dist <= WHIP_ULT_RANGE && Math.abs(opp.z - f.z) < 170) {
          // the tip has to travel out to the enemy first
          const reach = WHIP_ULT_RANGE * Math.min(1, (f.stateTimer - 4) / 7);
          if (dist <= reach) {
            f.ultHit = true;
            if (ultConnect(f, opp)) {
              f.whipHookedOpp = true;
              applyDamage(opp, Math.round(50 * WHIP_ULT_DMG * f.dmgScale));
              ultStun(opp, 100);
              opp.pulledByWhip = true;
              opp.whipPullTargetX = f.x + Math.cos(ang) * 58;
              opp.whipPullTargetY = f.y + Math.sin(ang) * 58;
              opp.vz = Math.max(opp.vz, 4);
              hitStopOn(8, [f, opp]);
              camera.shake = 12;
              sfx.play('heavyHit');
              sfx.play('chase');
              spawnShockwave(opp.x, opp.y, opp.z + 35, f.config.glowColor, 105, true);
              spawnCallout(opp.x, opp.y, opp.z + 45, '🐍 EMBRACED! [LMB = FLURRY]', '#f472b6', 1.3);
            } else {
              f.ultHit = 'MISS';
            }
          }
        }
        if (f.stateTimer >= f.stateDuration || (f.whipHookedOpp && !opp.pulledByWhip && f.stateTimer > 12)) {
          if (f.whipHookedOpp && opp.state !== 'KO') {
            ultSetState(f, 'ULT_WHIP_HOOK', 70);
            if (f.slot === localSlot) spawnCallout(f.x, f.y, f.z + 40, '▶ PRESS LMB!', '#f5c542', 1.1);
          } else {
            f.whipHookedOpp = false;
            ultEnd(f);
          }
        }
      } else if (f.state === 'ULT_WHIP_HOOK') {
        f.facing = ang;
        f.vx *= 0.5;
        f.vy *= 0.5;
        if (opp.state !== 'KO') {
          opp.stunTimer = Math.max(opp.stunTimer, f.stateDuration - f.stateTimer + 12);
          opp.isStunned = true;
        }
        if (f.ultFlurryQueued && !isFrozen(f)) {
          f.ultFlurryQueued = false;
          ultSetState(f, 'ULT_WHIP_FLURRY', WHIP_FLURRY_SLAPS * WHIP_FLURRY_GAP + 18);
          f.ultSlapIdx = 0;
          f.ultBaseAng = ang;
        } else if (f.stateTimer >= f.stateDuration) {
          // never pressed LMB: let them go
          opp.stunTimer = Math.min(opp.stunTimer, 6);
          f.whipHookedOpp = false;
          ultEnd(f);
        }
      } else if (f.state === 'ULT_WHIP_FLURRY') {
        f.vx *= 0.5;
        f.vy *= 0.5;
        const remaining = f.stateDuration - f.stateTimer;
        if (opp.state !== 'KO' && f.ultSlapIdx <= WHIP_FLURRY_SLAPS) {
          ultStun(opp, remaining + 4);
          opp.vx = 0;
          opp.vy = 0;
          opp.vz = Math.max(opp.vz, 0);
        }
        const t = f.stateTimer - 2;
        if (t >= 0 && t % WHIP_FLURRY_GAP === 0 && f.ultSlapIdx < WHIP_FLURRY_SLAPS) {
          const k = f.ultSlapIdx++;
          f.facing = ang + WHIP_FLURRY_OFFSETS[k];
          f.activeSlash = { classId: 'WHIPPER', step: (k % 3) + 1, arc: 2.5, dir: k % 2 ? 1 : -1, radius: 160, life: 8, maxLife: 8, heavy: false };
          sfx.play(k % 2 ? 'swing1' : 'swing2');
          if (opp.state !== 'KO') {
            applyDamage(opp, Math.round(22 * WHIP_ULT_DMG * f.dmgScale));
            f.comboCounter++;
            f.comboResetTimer = 95;
            sfx.play('hit');
            hitStopOn(3, [f, opp]);
            camera.shake = Math.max(camera.shake, 5);
            spawnHitSparks(opp.x, opp.y, opp.z + 40, k % 2 ? f.config.glowColor : f.config.trimColor, 10, 8);
            spawnCallout(opp.x, opp.y, opp.z + 30, `🐍 ×${k + 1}`, '#f472b6', 0.95);
          }
        } else if (f.ultSlapIdx === WHIP_FLURRY_SLAPS && t >= WHIP_FLURRY_SLAPS * WHIP_FLURRY_GAP + 2) {
          // Final full-circle lash throws the enemy away
          f.ultSlapIdx++;
          f.facing = ang;
          f.activeSlash = { classId: 'WHIPPER', step: 4, arc: 6.2, dir: -1, radius: 175, life: 14, maxLife: 14, heavy: true };
          sfx.play('swing3');
          if (opp.state !== 'KO') {
            const dmg = Math.round(70 * WHIP_ULT_DMG * f.dmgScale);
            applyDamage(opp, dmg);
            f.comboCounter++;
            ultKnockback(f, opp, ang, 22, 7.5, 40);
            opp.state = opp.state === 'KO' ? 'KO' : 'HITSTUN';
            hitStopOn(14, [f, opp]);
            camera.shake = 16;
            sfx.play('heavyHit');
            spawnShockwave(opp.x, opp.y, opp.z + 35, f.config.glowColor, 130, true);
            spawnHitSparks(opp.x, opp.y, opp.z + 35, '#f5c542', 26, 12);
            spawnCallout(opp.x, opp.y, opp.z + 45, "🐍 SERPENT'S EMBRACE! ×9", '#f472b6', 1.38);
          }
          f.whipHookedOpp = false;
        }
        if (f.stateTimer >= f.stateDuration) {
          f.whipHookedOpp = false;
          ultEnd(f);
        }
      }
    }

    // ---------------------------------------------------------------------------
    // 8. CLERIC: Divine Judgment (knock-back wave + full heal)
    // ---------------------------------------------------------------------------
    const CLERIC_RELEASE = 20;
    const CLERIC_ULT_RADIUS = 300;   // same reach as the repel wave
    const CLERIC_ULT_FRAMES = 480;   // 8 s
    function clericRevive(f, ally) {
      ally.state = 'IDLE'; ally.stateTimer = 0; ally.stateDuration = 0;
      ally.hp = Math.max(1, Math.round(ally.maxHp * 0.10));
      ally.displayDamageHp = ally.hp;
      ally.z = 0; ally.vx = 0; ally.vy = 0; ally.vz = 0;
      ally.iframeTimer = Math.max(ally.iframeTimer, 60);
      ally.stunTimer = 0; ally.isStunned = false;
      ally.comboCounter = 0; ally.activeSlash = null; ally.bufferedAction = null;
      ally.spirit = 0;                 // comes back with an empty Ultimate meter
      ally.clericRevived = true;       // only one revive per ally per round
      spawnShockwave(ally.x, ally.y, 10, '#fde68a', 140, false);
      spawnHitSparks(ally.x, ally.y, ally.z + 40, '#fef3c7', 30, 12);
      for (let k = 0; k < 18; k++) particles.push({ x: ally.x + (fxRand() - 0.5) * 30, y: ally.y + (fxRand() - 0.5) * 30, z: fxRand() * 20,
        vx: 0, vy: 0, vz: 3 + fxRand() * 3, color: k % 2 ? '#fde68a' : '#34d399', size: 3, life: 30, maxLife: 30 });
      spawnCallout(ally.x, ally.y, ally.z + 55, '✨ REVIVED! (10% HP)', '#fde68a', 1.35);
      sfx.play('justDunk');
    }
    function updateClericUlt(f, opp) {
      f.vx *= 0.5;
      f.vy *= 0.5;
      f.facing = Math.atan2(opp.y - f.y, opp.x - f.x);
      if (f.stateTimer < CLERIC_RELEASE && f.stateTimer % 2 === 0) {
        const a = fxRand() * Math.PI * 2;
        particles.push({ x: f.x + Math.cos(a) * 80, y: f.y + Math.sin(a) * 80, z: f.z + 4,
          vx: -Math.cos(a) * 4, vy: -Math.sin(a) * 4, vz: 3, color: fxRand() < 0.5 ? '#34d399' : '#fef3c7', size: 3.4, life: 16, maxLife: 16 });
      } else if (f.stateTimer === CLERIC_RELEASE) {
        // 8s sanctuary: heals the Cleric + allies inside by 12.5% max HP every second
        healingFields.push({ ownerSlot: f.slot, x: f.x, y: f.y, radius: CLERIC_ULT_RADIUS, life: CLERIC_ULT_FRAMES, maxLife: CLERIC_ULT_FRAMES,
          tickTimer: 0, tickEvery: 60, tickPct: 0.075, ult: true, follow: true, color: '#fde68a', trimColor: '#f5c542' });
        // 2v2: a fallen ally within range gets back up with 10% HP
        for (const ally of alliesOf(f)) {
          if (ally.state === 'KO' && !ally.clericRevived && Math.hypot(ally.x - f.x, ally.y - f.y) <= CLERIC_ULT_RADIUS) clericRevive(f, ally);
        }
        spawnCallout(f.x, f.y, f.z + 45, '☀️ DIVINE SANCTUARY · 7.5%/s (8s)', '#fde68a', 1.15);
        ultWaves.push({ ownerSlot: f.slot, kind: 'REPEL', x: f.x, y: f.y, r: 24, maxR: 300, speed: 19, hit: false,
          color: '#34d399', trim: '#fef3c7', age: 0 });
        sfx.play('parry');
        sfx.play('heavyHit');
        camera.shake = Math.max(camera.shake, 14);
        spawnShockwave(f.x, f.y, f.z + 40, '#ffffff', 150, true);
        spawnHitSparks(f.x, f.y, f.z + 40, '#34d399', 30, 10);
      }
      if (f.stateTimer >= f.stateDuration) ultEnd(f);
    }

    // ---------------------------------------------------------------------------
    // WAVES (Onmyo stun / Cleric repel)
    // ---------------------------------------------------------------------------
    function updateUltWaves() {
      for (let i = ultWaves.length - 1; i >= 0; i--) {
        const w = ultWaves[i];
        if (_frozenThisFrame.includes(w.ownerSlot)) continue; // paused while its caster is frozen
        w.age++;
        w.r = Math.min(w.maxR, w.r + w.speed);
        const owner = fighters[w.ownerSlot];
        w.hitList = w.hitList || [];
        for (const target of enemiesOf(owner)) {
        const d = Math.hypot(target.x - w.x, target.y - w.y);
        if (!w.hitList.includes(target) && target.state !== 'KO' && d <= w.r + 24 && target.z < 180) {
          w.hitList.push(target);
          if (ultConnect(owner, target)) {
            if (w.kind === 'STUN') {
              applyDamage(target, Math.round(70 * owner.dmgScale));
              ultStun(target, 180);
              hitStopOn(10, [owner, target], true);
              camera.shake = Math.max(camera.shake, 12);
              sfx.play('heavyHit');
              spawnShockwave(target.x, target.y, target.z + 40, w.color, 110, true);
              spawnHitSparks(target.x, target.y, target.z + 40, w.trim, 22, 10);
              spawnCallout(target.x, target.y, target.z + 50, '🌀 VORTEX STUN! (3s)', '#c084fc', 1.35);
            } else {
              applyDamage(target, Math.round(20 * owner.dmgScale)); // repel wave: light damage, it's mostly a push
              ultKnockback(owner, target, Math.atan2(target.y - w.y, target.x - w.x), 27, 8, 40);
              target.state = target.state === 'KO' ? 'KO' : 'HITSTUN';
              target.stateDuration = 36;
              hitStopOn(12, [owner, target], true);
              camera.shake = Math.max(camera.shake, 14);
              sfx.play('heavyHit');
              spawnShockwave(target.x, target.y, target.z + 40, '#fef3c7', 120, true);
              spawnCallout(target.x, target.y, target.z + 50, '☀️ JUDGMENT! REPELLED', '#34d399', 1.35);
            }
          }
        }
        }
        if (w.r >= w.maxR && w.age > 4) {
          w.fade = (w.fade || 0) + 1;
          if (w.fade > 10) ultWaves.splice(i, 1);
        }
      }
    }

    // ---------------------------------------------------------------------------
    // PER-FIGHTER UPDATE (called from the physics loop before hit detection)
    // ---------------------------------------------------------------------------
    function updateUltimate(f, opp) {
      if (f.ultRecastTimer > 0 && !isUltState(f.state)) f.ultRecastTimer--;
      updateMageBuff(f);
      updateTitanRegen(f);

      // Passive meter gain: +0.85% every 2 seconds while the fight is on (on top of hits taken / dealt / parries)
      if (gameState === 'PLAYING' && f.state !== 'KO' && !isUltState(f.state)) {
        f.ultPassiveTick = (f.ultPassiveTick || 0) + 1;
        if (f.ultPassiveTick >= ULT_PASSIVE_FRAMES) { f.ultPassiveTick = 0; f.spirit = Math.min(100, f.spirit + ULT_PASSIVE_AMOUNT); }
      }
      // Training: your meter is always full (infinite ultimates for practice)
      if (gameMode === 'TRAINING' && f.slot === 0) f.spirit = 100;

      if (!isUltState(f.state)) {
        if (f.ultActive) { // ultimate finished or was interrupted: tidy up
          f.ultActive = false;
          f.ultArmor = false;
          if (f.whipHookedOpp || ['ULT_WHIP_HOOK', 'ULT_WHIP_FLURRY'].includes(f.ultLastState)) {
            if (opp.stunTimer > 6) opp.stunTimer = 6;
            opp.pulledByWhip = false;
          }
          f.whipHookedOpp = false;
        }
        f.ultLastState = null;
        return;
      }
      f.ultActive = true;
      f.ultLastState = f.state;
      const cls = f.classObj.id;
      if (cls === 'KENSEI') updateKenseiUlt(f, opp);
      else if (cls === 'ONMYO') updateOnmyoUlt(f, opp);
      else if (cls === 'TITAN') updateTitanUlt(f);
      else if (cls === 'MIKO') updateMikoUlt(f, opp);
      else if (cls === 'MAGE') updateMageUlt(f, opp);
      else if (cls === 'GUNNER') updateGunnerUlt(f, opp);
      else if (cls === 'WHIPPER') updateWhipUlt(f, opp);
      else if (cls === 'CLERIC') updateClericUlt(f, opp);
      else if (cls === 'REAPER') updateReaperUlt(f);
      else if (cls === 'FAN') updateFanUlt(f, opp);
      ultArmorSnapshot(f);
    }

    // ---------------------------------------------------------------------------
    // STAGGER IMMUNITY (Miko Triple Quake): damage still lands, but no hitstun/launch/grab
    // ---------------------------------------------------------------------------
    function ultArmorSnapshot(f) {
      if (!f.ultArmor || !isUltState(f.state)) { f.ultArmorSnap = null; return; }
      f.ultArmorSnap = { state: f.state, stateTimer: f.stateTimer, stateDuration: f.stateDuration,
        x: f.x, y: f.y, z: f.z, vx: f.vx, vy: f.vy, vz: f.vz };
    }

    function ultEnforceArmor() {
      for (let i = 0; i < fighters.length; i++) {
        const f = fighters[i];
        const s = f.ultArmorSnap;
        if (!s || !f.ultArmor || f.hp <= 0 || f.state === 'KO') continue;
        const staggered = f.state !== s.state && (ULT_VICTIM_STATES.includes(f.state) || f.stunTimer > 0);
        const grabbed = f.pulledByWhip || f.heldByOrbChase || f.boundByMageSigil || f.heldByGunfire;
        if (!staggered && !grabbed) continue;
        Object.assign(f, { state: s.state, stateTimer: s.stateTimer, stateDuration: s.stateDuration,
          x: s.x, y: s.y, z: s.z, vx: s.vx, vy: s.vy, vz: s.vz });
        ultClearHolds(f);
        f.stunTimer = 0;
        f.isStunned = false;
        f.thrownByAttack4 = false;
        f.orbSlammed = f.mageSlammed = f.gunSlammed = false;
        f.wallTechWindow = 0;
        for (const opp of enemiesOf(f)) {
          if (oppOf(opp) !== f) continue;
          opp.chaseWindowTimer = 0;
          opp.pendingSkyChase = 0;
          opp.bufferedSkyChase = false;
          opp.whipHookedOpp = false;
        }
        if (!f.ultArmorCalloutCd || f.animTime - f.ultArmorCalloutCd > 30) {
          f.ultArmorCalloutCd = f.animTime;
          spawnCallout(f.x, f.y, f.z + 40, '💪 UNSTOPPABLE!', '#fb7185', 1.05);
        }
      }
    }

    // Fighters pass through each other during the Kensei dashes
    function ultPhasesThrough(f) {
      return f.state === 'ULT_KENSEI_DASH' || f.state === 'ULT_KENSEI_BACK';
    }

    // ---------------------------------------------------------------------------
    // POSES: map ULT_* states onto existing rig poses (with per-phase timing)
    // ---------------------------------------------------------------------------
    function ultPoseInfo(f) {
      const st = f.state;
      if (st === 'THROW') return { pose: throwPose(f) }; // universal throw (08d) borrows existing poses
      if (st === 'SPECIAL_FANSPIN') return { pose: 'DASH' };
      if (st === 'ULT_FAN') return f.stateTimer < 8 ? { pose: 'ATTACK3', t: f.stateTimer + 2, dur: 14 } : { pose: 'ATTACK4', t: f.stateTimer - 6, dur: 16 };
      if (st === 'SPECIAL_REAP') {
        const strikeAt = REAPER_Q_WINDUP + REAPER_Q_DELAY;
        if (f.stateTimer < REAPER_Q_WINDUP) return { pose: 'ULTIMATE' };                         // gathering power
        if (f.stateTimer < strikeAt - 8) return { pose: 'GUARD' };                              // poised behind them
        return { pose: 'HEAVY_LAUNCH', t: Math.max(0, f.stateTimer - strikeAt + 6), dur: 18 };   // the strike
      }
      if (!isUltState(st)) return null;
      switch (st) {
        case 'ULT_KENSEI_DASH': case 'ULT_KENSEI_BACK': return { pose: 'SPECIAL_DASH' };
        case 'ULT_KENSEI_TURN': return { pose: 'DASH' };
        case 'ULT_KENSEI_FINISH': return { pose: 'ATTACK4' };
        case 'ULT_ONMYO': return f.stateTimer < ONMYO_RELEASE ? { pose: 'ULTIMATE' } : { pose: 'ATTACK3', t: f.stateTimer - ONMYO_RELEASE, dur: 18 };
        case 'ULT_TITAN': case 'ULT_MAGE': case 'ULT_REAPER': return { pose: 'ULTIMATE' };
        case 'ULT_MIKO': return { pose: 'SPECIAL_SLAM', t: f.stateTimer, dur: f.ultSlamPoseDur || 24 };
        case 'ULT_GUNNER': return { pose: 'HEAVY_LAUNCH', t: Math.max(0, f.stateTimer - CATA_FIRE + 6), dur: 30 };
        case 'ULT_WHIP_THROW': return { pose: 'SPECIAL_WHIP_PULL' };
        case 'ULT_WHIP_HOOK': return { pose: 'ULTIMATE' };
        case 'ULT_WHIP_FLURRY': {
          const t = Math.max(0, f.stateTimer - 2);
          if (f.ultSlapIdx > WHIP_FLURRY_SLAPS) return { pose: 'ATTACK4', t: t - WHIP_FLURRY_SLAPS * WHIP_FLURRY_GAP, dur: 16 };
          const k = Math.min(WHIP_FLURRY_SLAPS - 1, Math.floor(t / WHIP_FLURRY_GAP));
          return { pose: ['ATTACK1', 'ATTACK2', 'ATTACK3'][k % 3], t: t % WHIP_FLURRY_GAP + 2, dur: WHIP_FLURRY_GAP + 2 };
        }
        case 'ULT_CLERIC': return f.stateTimer < CLERIC_RELEASE ? { pose: 'ULTIMATE' } : { pose: 'HEAVY_LAUNCH', t: f.stateTimer - CLERIC_RELEASE + 8, dur: 22 };
      }
      return { pose: 'ULTIMATE' };
    }

    function ultPoseState(f) {
      if (f.state === 'KO') return 'HITSTUN'; // limp body while it topples (death animation)
      const p = ultPoseInfo(f);
      return p ? p.pose : f.state;
    }

    // Wraps updateSmoothRigKinematics so ultimate phases animate with their own timing
    function ultRigUpdate(f) {
      const p = ultPoseInfo(f);
      if (!p) { updateSmoothRigKinematics(f, f.state === 'KO' ? 'HITSTUN' : f.state); return; }
      const st = f.stateTimer, sd = f.stateDuration;
      if (p.t !== undefined) { f.stateTimer = Math.max(0, p.t); f.stateDuration = p.dur; }
      updateSmoothRigKinematics(f, p.pose);
      f.stateTimer = st;
      f.stateDuration = sd;
    }

    // ---------------------------------------------------------------------------
    // AI
    // ---------------------------------------------------------------------------
    function aiUltimate(bot, target, dist) {
      // keep the whip flurry going
      if (bot.state === 'ULT_WHIP_HOOK') {
        if (bot.stateTimer > (aiDifficulty === 'NOVICE' ? 30 : 8)) triggerPlayerAction(bot.slot, 'ATTACK');
        return true;
      }
      if (isUltState(bot.state)) return true;
      const cls = bot.classObj.id;
      // Onmyo recast while the enemy is still in reach
      if (cls === 'ONMYO' && bot.ultRecastTimer > 0 && bot.ultRecastTimer < 120 && ['IDLE', 'MOVE'].includes(bot.state) && dist < 300 && target.stunTimer < 30) {
        triggerPlayerAction(bot.slot, 'ULTIMATE');
        return true;
      }
      if (bot.spirit < ULT_COST || !['IDLE', 'MOVE'].includes(bot.state)) return false;
      const chance = aiDifficulty === 'NOVICE' ? 0.01 : (aiDifficulty === 'ADEPT' ? 0.03 : 0.07);
      if (simRand() > chance) return false;
      const tVuln = !['KO'].includes(target.state) && target.iframeTimer <= 0;
      let go = false;
      if (cls === 'KENSEI') go = tVuln && dist > 90 && dist < 380;
      else if (cls === 'ONMYO') go = tVuln && dist < 280;
      else if (cls === 'TITAN') go = bot.hp < bot.maxHp * 0.6;
      else if (cls === 'MIKO') go = tVuln && dist < 190;
      else if (cls === 'MAGE') go = dist < 420;
      else if (cls === 'GUNNER') go = tVuln && dist > 120 && dist < 620;
      else if (cls === 'WHIPPER') go = tVuln && dist > 120 && dist < WHIP_ULT_RANGE - 20;
      else if (cls === 'CLERIC') go = bot.hp < bot.maxHp * 0.55 || (dist < 160 && bot.hp < bot.maxHp * 0.8)
        || alliesOf(bot).some(a => a.state === 'KO' && Math.hypot(a.x - bot.x, a.y - bot.y) < CLERIC_ULT_RADIUS - 20);
      else if (cls === 'REAPER') go = tVuln && dist < 480;
      else if (cls === 'FAN') go = tVuln && dist > 100 && dist < FAN_ULT_RANGE - 40;
      if (!go) return false;
      bot.facing = Math.atan2(target.y - bot.y, target.x - bot.x);
      triggerPlayerAction(bot.slot, 'ULTIMATE');
      return true;
    }

    // ---------------------------------------------------------------------------
    // RENDERING
    // ---------------------------------------------------------------------------
    function _ultRing(ctx, x, y, r, color, width, alpha) {
      const c = toIso(x, y, 0);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(c.isoX, c.isoY);
      ctx.scale(1, 0.5);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.arc(0, 0, r * COS30 * 1.15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Floor-level effects: drawn before fighters
    function drawUltimateFloorFx(ctx) {
      for (const w of ultWaves) {
        const fade = 1 - (w.fade || 0) / 10;
        const c = toIso(w.x, w.y, 0);
        const R = w.r * COS30 * 1.15;
        ctx.save();
        ctx.translate(c.isoX, c.isoY);
        ctx.scale(1, 0.5);
        ctx.globalCompositeOperation = 'lighter';
        // soft filled disc trailing the front
        const g = ctx.createRadialGradient(0, 0, Math.max(1, R * 0.55), 0, 0, R);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(0.8, w.color + '30');
        g.addColorStop(1, w.color + 'aa');
        ctx.globalAlpha = fade;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, R, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, R, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = w.trim;
        ctx.lineWidth = 2;
        ctx.setLineDash(w.kind === 'STUN' ? [18, 12] : [4, 8]);
        ctx.lineDashOffset = -w.age * 3;
        ctx.beginPath();
        ctx.arc(0, 0, R * 0.86, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        // spokes: spiral glyphs for the vortex, sun rays for judgment
        ctx.strokeStyle = w.color;
        ctx.lineWidth = 3;
        for (let k = 0; k < 12; k++) {
          const a = k / 12 * Math.PI * 2 + (w.kind === 'STUN' ? w.age * 0.08 : 0);
          ctx.beginPath();
          if (w.kind === 'STUN') {
            ctx.arc(0, 0, R * 0.93, a, a + 0.25);
          } else {
            ctx.moveTo(Math.cos(a) * R * 0.9, Math.sin(a) * R * 0.9);
            ctx.lineTo(Math.cos(a) * R * 1.06, Math.sin(a) * R * 1.06);
          }
          ctx.stroke();
        }
        ctx.restore();
        // vertical light curtain at the wave front
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.35 * fade;
        for (let k = 0; k < 24; k++) {
          const a = k / 24 * Math.PI * 2;
          const p0 = toIso(w.x + Math.cos(a) * w.r, w.y + Math.sin(a) * w.r, 0);
          const p1 = toIso(w.x + Math.cos(a) * w.r, w.y + Math.sin(a) * w.r, 46);
          const lg = ctx.createLinearGradient(p0.isoX, p0.isoY, p1.isoX, p1.isoY);
          lg.addColorStop(0, w.color);
          lg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.strokeStyle = lg;
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(p0.isoX, p0.isoY);
          ctx.lineTo(p1.isoX, p1.isoY);
          ctx.stroke();
        }
        ctx.restore();
      }

      for (const f of fighters) {
        // Miko slam warning circle is drawn by groundAoEs; Mage buff + Titan rebirth get a floor sigil
        if (f.ultMageTimer > 0) {
          const pulse = 0.5 + 0.5 * Math.sin(f.animTime * 0.2);
          _ultRing(ctx, f.x, f.y, 46 + pulse * 6, f.config.glowColor, 3, 0.75);
          _ultRing(ctx, f.x, f.y, 58, '#ffffff', 1.2, 0.5 * Math.min(1, f.ultMageTimer / 60));
        }
        if (f.state === 'ULT_ONMYO' && f.stateTimer < ONMYO_RELEASE) {
          const pr = f.stateTimer / ONMYO_RELEASE;
          _ultRing(ctx, f.x, f.y, 90 - pr * 50, f.config.glowColor, 3, 0.4 + pr * 0.5);
        }
        if (f.state === 'ULT_CLERIC' && f.stateTimer < CLERIC_RELEASE) {
          const pr = f.stateTimer / CLERIC_RELEASE;
          _ultRing(ctx, f.x, f.y, 120 - pr * 70, '#34d399', 3, 0.4 + pr * 0.5);
          _ultRing(ctx, f.x, f.y, 140 - pr * 70, '#fef3c7', 1.5, 0.3 + pr * 0.4);
        }
      }
    }

    // Effects around a fighter: drawn right after that fighter
    function drawUltimateFighterFx(ctx, f, fIso) {
      const opp = oppOf(f);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      if (f.ultMageTimer > 0) {
        const a = Math.min(1, f.ultMageTimer / 40) * (0.55 + 0.2 * Math.sin(f.animTime * 0.3));
        const g = ctx.createRadialGradient(fIso.isoX, fIso.isoY - 60, 6, fIso.isoX, fIso.isoY - 60, 85);
        g.addColorStop(0, f.config.glowColor + '55');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = a;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(fIso.isoX, fIso.isoY - 60, 60, 90, 0, 0, Math.PI * 2);
        ctx.fill();
        // orbiting star motes
        for (let k = 0; k < 3; k++) {
          const ang = f.animTime * 0.09 + k * 2.09;
          const sx = fIso.isoX + Math.cos(ang) * 38, sy = fIso.isoY - 60 + Math.sin(ang) * 14 + Math.sin(ang) * 30;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(sx, sy, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (f.state === 'ULT_TITAN' || (f.shieldHp > 0 && f.maxShieldHp > f.maxHp * 0.5 && f.shieldTimer > 0)) {
        // golden rebirth dome while the 64% Rebirth shield holds
        const hold = f.state === 'ULT_TITAN' ? Math.min(1, f.stateTimer / 6) : Math.min(1, f.shieldTimer / 30);
        ctx.globalAlpha = 0.35 * hold;
        ctx.strokeStyle = '#f5c542';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(fIso.isoX, fIso.isoY - 52, 52, 78, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 0.18 * hold;
        ctx.fillStyle = '#fde68a';
        ctx.fill();
      }
      if (f.state === 'ULT_GUNNER' && f.stateTimer < CATA_FIRE) {
        // charge orb at the muzzle that grows until it fires
        const a = f.gunAim !== undefined ? f.gunAim : f.facing;
        const mw = gunMuzzleWorld(f, a, 46);
        const m = toIso(mw.x, mw.y, mw.z);
        const pr = f.stateTimer / CATA_FIRE;
        const r = 6 + pr * 22;
        const g = ctx.createRadialGradient(m.isoX, m.isoY, 1, m.isoX, m.isoY, r * 2);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.35, '#fde68a');
        g.addColorStop(0.7, '#fb923caa');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 1;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(m.isoX, m.isoY, r * 2, 0, Math.PI * 2);
        ctx.fill();
        // aim line so the target can read it
        const e = toIso(f.x + Math.cos(a) * (CATA_SPEED * CATA_LIFE), f.y + Math.sin(a) * (CATA_SPEED * CATA_LIFE), 0);
        const s = toIso(f.x, f.y, 0);
        ctx.globalAlpha = 0.25 + pr * 0.35;
        ctx.strokeStyle = '#fb923c';
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 8]);
        ctx.beginPath();
        ctx.moveTo(s.isoX, s.isoY);
        ctx.lineTo(e.isoX, e.isoY);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      // Whip ultimate: taut glowing whip linking the Lasher to the embraced enemy
      if ((f.state === 'ULT_WHIP_HOOK' || f.state === 'ULT_WHIP_FLURRY') && opp.state !== 'KO') {
        const hand = toIso(f.x + Math.cos(f.facing) * 18, f.y + Math.sin(f.facing) * 18, f.z + 42);
        const tgt = toIso(opp.x, opp.y, opp.z + 40);
        ctx.globalAlpha = 0.85;
        ctx.strokeStyle = f.config.glowColor;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(hand.isoX, hand.isoY);
        ctx.quadraticCurveTo((hand.isoX + tgt.isoX) / 2, (hand.isoY + tgt.isoY) / 2 + 10 * Math.sin(f.animTime * 0.4), tgt.isoX, tgt.isoY);
        ctx.stroke();
        // binding coils around the victim
        ctx.lineWidth = 2;
        ctx.strokeStyle = f.config.trimColor;
        for (let k = 0; k < 3; k++) {
          ctx.beginPath();
          ctx.ellipse(tgt.isoX, tgt.isoY + 8 - k * 18, 22, 7, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    function drawUltProjectile(ctx, p) {
      const shift = muzzleVisualShift(p); // the shell leaves the pistol muzzle, then settles onto its path
      if (shift) { ctx.save(); ctx.translate(shift.x, shift.y); _drawUltProjectile(ctx, p); ctx.restore(); return; }
      _drawUltProjectile(ctx, p);
    }
    function _drawUltProjectile(ctx, p) {
      const c = toIso(p.x, p.y, p.z);
      const sh = toIso(p.x, p.y, 0);
      ctx.save();
      ctx.translate(sh.isoX, sh.isoY);
      ctx.scale(1, 0.5);
      ctx.fillStyle = 'rgba(9,6,18,0.45)';
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      // long fiery trail
      const tail = toIso(p.x - Math.cos(p.ang) * 150, p.y - Math.sin(p.ang) * 150, p.z);
      const lg = ctx.createLinearGradient(c.isoX, c.isoY, tail.isoX, tail.isoY);
      lg.addColorStop(0, '#fde68a');
      lg.addColorStop(0.4, '#fb923caa');
      lg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.strokeStyle = lg;
      ctx.lineCap = 'round';
      ctx.lineWidth = 26;
      ctx.beginPath();
      ctx.moveTo(c.isoX, c.isoY);
      ctx.lineTo(tail.isoX, tail.isoY);
      ctx.stroke();
      const g = ctx.createRadialGradient(c.isoX, c.isoY, 2, c.isoX, c.isoY, 46);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.3, '#fde68a');
      g.addColorStop(0.6, '#fb923c');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(c.isoX, c.isoY, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      // spinning rune ring around the shell
      ctx.save();
      ctx.translate(c.isoX, c.isoY);
      ctx.rotate(p.life * 0.5);
      ctx.strokeStyle = p.trim || '#f5c542';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 26, 10, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.ellipse(0, 0, 26, 10, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Screen-space cut-in banner when an ultimate is activated
    function drawUltimateCutIn(ctx, W, H) {
      if (!ultCutIn) return;
      const t = (performance.now() - ultCutIn.start) / 1000;
      const D = 1.05;
      if (t > D) { ultCutIn = null; return; }
      const inA = Math.min(1, t / 0.12), outA = Math.min(1, (D - t) / 0.25);
      const a = Math.min(inA, outA);
      const left = ultCutIn.team === localSlot % 2;
      const y = H * 0.36;
      const bandH = Math.min(110, H * 0.15);
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = a;
      // slanted band sweeping in from the user's side
      const slide = (1 - inA) * W * (left ? -1 : 1);
      ctx.translate(slide, 0);
      const g = ctx.createLinearGradient(0, y - bandH / 2, 0, y + bandH / 2);
      g.addColorStop(0, 'rgba(9,6,18,0)');
      g.addColorStop(0.2, 'rgba(9,6,18,0.82)');
      g.addColorStop(0.8, 'rgba(9,6,18,0.82)');
      g.addColorStop(1, 'rgba(9,6,18,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, y - bandH / 2 + 18);
      ctx.lineTo(W, y - bandH / 2 - 18);
      ctx.lineTo(W, y + bandH / 2 - 18);
      ctx.lineTo(0, y + bandH / 2 + 18);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = ultCutIn.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, y - bandH / 2 + 22); ctx.lineTo(W, y - bandH / 2 - 14);
      ctx.moveTo(0, y + bandH / 2 + 14); ctx.lineTo(W, y + bandH / 2 - 22);
      ctx.stroke();
      // speed lines
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 1.5;
      for (let k = 0; k < 14; k++) {
        const ly = y - bandH / 2 + 10 + ((k * 37) % (bandH - 20));
        const off = ((t * 2400 + k * 173) % (W + 300)) - 150;
        const lx = left ? off : W - off;
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx + (left ? -120 : 120), ly);
        ctx.stroke();
      }
      const fontPx = Math.round(Math.min(64, W * 0.05));
      ctx.font = `900 ${fontPx}px "Cinzel", "Rajdhani", serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const label = `${ultCutIn.icon} ${ultCutIn.name.toUpperCase()}`;
      ctx.shadowColor = ultCutIn.color;
      ctx.shadowBlur = 24;
      ctx.strokeStyle = '#090612';
      ctx.lineWidth = 7;
      ctx.strokeText(label, W / 2, y);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(label, W / 2, y);
      ctx.shadowBlur = 0;
      ctx.font = `800 ${Math.round(fontPx * 0.3)}px "Rajdhani", sans-serif`;
      ctx.fillStyle = ultCutIn.color;
      ctx.fillText(ultCutIn.slot === localSlot ? 'ULTIMATE' : (ultCutIn.team === localSlot % 2 ? 'ALLY ULTIMATE' : 'ENEMY ULTIMATE'), W / 2, y - fontPx * 0.78);
      ctx.restore();
    }
