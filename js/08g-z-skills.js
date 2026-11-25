    // ============================================================================
    // 8G. Z SKILLS (second class skill, key Z)
    //   One per class, on its own cooldown (f.zCooldown, frames). Summons / pillars / tethers / bullets live in the
    //   `projectiles` array (kinds in Z_PROJ_KINDS) so rollback snapshots them with everything else.
    //   KENSEI  Iaido Stance       sheathe: the first attack that would hit you is countered with a launching slash
    //   ONMYO   Shikigami Familiar a paper fox for 8 s that echoes your basic attacks at half damage
    //   TITAN   Earthbreaker Charge invulnerable charge that carries the first enemy and hurls them (wall splat by a wall)
    //   MIKO    Hammer Toss        boomerang hammer (hits out and back); shield = damage dealt, 5 s
    //   MAGE    Gravity            enemy nearest your cursor: damage + 50% slow 0.8 s; one recast within 2 s
    //   CLERIC  Smite              light pillar on your cursor after 0.5 s: damage + blind 1 s (their hits miss)
    //   WHIPPER Thorn Lash Swing   whip onto a spot and swing there, hitting everyone on the way
    //   GUNNER  Ricochet Shot      bounces off walls / cover up to 3 times, +20% damage per bounce
    //   REAPER  Soul Siphon        2 s tether draining HP to you; breaks when they get too far
    //   FAN     Mirror Dance       hop back, leave a mirror image for 4 s that repeats your basic attacks at half damage
    // ============================================================================
    const Z_INFO = {
      KENSEI:  { name: 'Iaido Stance',        icon: '🗡️', cd: 8,  desc: 'Sheathe for 0.8s: the first attack that would hit you is countered with a launching slash (Chase ready)' },
      ONMYO:   { name: 'Shikigami Familiar',  icon: '🦊', cd: 15, desc: 'A paper fox fights beside you for 8s, echoing your basic attacks at half damage' },
      TITAN:   { name: 'Earthbreaker Charge', icon: '🐂', cd: 9,  desc: 'Invulnerable shoulder charge that carries the first enemy and hurls them (wall splat near a wall)' },
      MIKO:    { name: 'Hammer Toss',         icon: '🔨', cd: 10, desc: 'Throw your hammer like a boomerang: it hits going out and coming back; gain a shield equal to the damage dealt for 5s' },
      MAGE:    { name: 'Gravity',             icon: '🌌', cd: 16, desc: 'The enemy nearest your cursor is crushed: damage + 50% slow for 0.8s. Recast once within 2s' },
      CLERIC:  { name: 'Smite',               icon: '⚡', cd: 9,  desc: 'A pillar of light falls on your cursor after 0.5s: damage + blind (their attacks miss) for 1s' },
      WHIPPER: { name: 'Thorn Lash Swing',    icon: '🪝', cd: 7,  desc: 'Whip onto a spot and swing there, hitting everyone on the way' },
      GUNNER:  { name: 'Ricochet Shot',       icon: '🎯', cd: 8,  desc: 'A big shot that bounces off walls, cover and enemies up to 6 times, homing on the nearest enemy after each wall bounce; +20% damage per wall bounce, up to 3 hits' },
      REAPER:  { name: 'Soul Siphon',         icon: '🩸', cd: 12, desc: 'Tether your target for 2s, draining HP to yourself; breaks if they get too far' },
      FAN:     { name: 'Mirror Dance',        icon: '🪞', cd: 11, desc: 'Hop back and leave a mirror image for 4s that mirrors everything you do: all your damage hits again for 33%' }
    };
    const Z_PROJ_KINDS = ['shiki', 'mirror', 'hammer', 'smite', 'gravity', 'siphon', 'ricochet'];
    const Z_ECHO_DMG = [0, 38, 46, 58, 70, 80];          // basic attack step -> damage an echo copies (x0.5)
    const Z_GRAVITY_RECAST = 120;

    // hits landed by Z skills (Training trials read these counters)
    function zHit(f, bounced) { f.zHits = (f.zHits || 0) + 1; if (bounced) f.zBounceHits = (f.zBounceHits || 0) + 1; }
    let _zDrawing = null; // fighter being drawn right now (Hammer Toss hides the held hammer)
    function zWeaponOut(f) { return !!f && projectiles.some(p => p.kind === 'hammer' && p.ownerSlot === f.slot); }
    function zInfo(f) { return f && f.classObj && Z_INFO[f.classObj.id]; }
    function isZState(s) { return typeof s === 'string' && s.startsWith('ZSK_'); }
    function moveSpeedOf(f) { return f.moveSpeed * (f.slowTimer > 0 ? 0.5 : 1); }
    // where the skill is aimed: your cursor (humans) or your target (bots)
    function zAimPoint(f, opp) {
      if (isHuman(f)) return { x: simInputs[f.slot].ax, y: simInputs[f.slot].ay };
      return opp ? { x: opp.x, y: opp.y } : { x: f.x + Math.cos(f.facing) * 200, y: f.y + Math.sin(f.facing) * 200 };
    }
    function zClampPoint(f, p, max) {
      const dx = p.x - f.x, dy = p.y - f.y, d = Math.hypot(dx, dy);
      if (d <= max) return { x: p.x, y: p.y, d };
      return { x: f.x + dx / d * max, y: f.y + dy / d * max, d: max };
    }
    function zState(f, st, dur) {
      f.state = st; f.stateTimer = 0; f.stateDuration = dur;
      f.bufferedAction = null; f.activeSlash = null; f.hasHitCurrentSwing = true;
    }
    // a light hit reaction (flinch) without taking the target out of a combo they are already in
    function zFlinch(e, frames, pushX, pushY) {
      if (e.state === 'KO' || e.ultArmor) return;
      if (['IDLE', 'MOVE', 'DASH', 'GUARD', 'ATTACK1', 'ATTACK2', 'ATTACK3', 'ATTACK4', 'HITSTUN'].includes(e.state) || isZState(e.state)) {
        ultClearHolds(e);
        e.state = 'HITSTUN'; e.stateTimer = 0; e.stateDuration = Math.max(frames, e.stunTimer || 0);
        e.activeSlash = null; e.bufferedAction = null;
      }
      e.vx = (pushX || 0); e.vy = (pushY || 0);
    }

    // ---------- input ----------
    function startZSkill(f, opp) {
      const info = zInfo(f);
      if (!info) return;
      const cls = f.classObj.id;
      if (cls === 'MAGE' && f.zRecast > 0) { zMageGravity(f, opp, true); return; }   // free recast
      if (f.zCooldown > 0) {
        if (f.slot === localSlot) spawnCallout(f.x, f.y, f.z + 30, `⏳ ${info.name.toUpperCase()}: ${(f.zCooldown / 60).toFixed(1)}s`, '#94a3b8', 0.9);
        return;
      }
      let ok = true;
      if (cls === 'KENSEI') zKenseiIaido(f);
      else if (cls === 'ONMYO') zOnmyoShiki(f);
      else if (cls === 'TITAN') zTitanCharge(f, opp);
      else if (cls === 'MIKO') zMikoHammer(f, opp);
      else if (cls === 'MAGE') ok = zMageGravity(f, opp, false);
      else if (cls === 'CLERIC') zClericSmite(f, opp);
      else if (cls === 'WHIPPER') zWhipSwing(f, opp);
      else if (cls === 'GUNNER') zGunRicochet(f, opp);
      else if (cls === 'REAPER') ok = zReaperSiphon(f, opp);
      else if (cls === 'FAN') zFanMirror(f, opp);
      if (ok) f.zCooldown = info.cd * 60;
    }

    // ---------- KENSEI: Iaido Stance ----------
    function zKenseiIaido(f) {
      zState(f, 'ZSK_IAIDO', 48);
      f.iframeTimer = Math.max(f.iframeTimer, 48);
      f.iaidoUsed = false;
      f.vx *= 0.2; f.vy *= 0.2;
      sfx.play('parry');
      spawnCallout(f.x, f.y, f.z + 40, '🗡️ IAIDO', '#bae6fd', 1.0);
    }
    // called when an attack is dodged by the stance's i-frames: counter-slash and launch the attacker
    function zIaidoCounter(k, attacker) {
      if (!k || k.state !== 'ZSK_IAIDO' || k.iaidoUsed || !attacker || attacker === k || attacker.team === k.team) return false;
      if (Math.hypot(attacker.x - k.x, attacker.y - k.y) > 260) return false; // out of sword reach: it's just a dodge
      k.iaidoUsed = true;
      const ang = Math.atan2(attacker.y - k.y, attacker.x - k.x);
      k.facing = ang;
      zState(k, 'ZSK_IAIDO_CUT', 24);
      k.iframeTimer = 14;
      k.target = attacker;
      k.activeSlash = { classId: 'KENSEI', step: 4, arc: 3.0, dir: -1, radius: k.classObj.range * 1.3, life: 14, maxLife: 14, heavy: true };
      applyDamage(attacker, Math.round(95 * k.dmgScale)); zHit(k);
      if (attacker.state !== 'KO' && !attacker.ultArmor) {
        ultClearHolds(attacker);
        attacker.stunTimer = 0; attacker.isStunned = false;
        attacker.state = 'LAUNCHED'; attacker.skyLaunched = false; attacker.stateTimer = 0; attacker.stateDuration = 78;
        attacker.facing = ang + Math.PI;
        attacker.vx = Math.cos(ang) * 6; attacker.vy = Math.sin(ang) * 6; attacker.vz = 21.2; attacker.z = Math.max(attacker.z, 22);
        attacker.thrownByAttack4 = false; attacker.activeSlash = null; attacker.bufferedAction = null;
        k.chaseWindowTimer = 58;
      }
      hitStopOn(16, [k, attacker], true);
      camera.shake = Math.max(camera.shake, 16);
      sfx.play('heavyHit');
      spawnHitSparks(attacker.x, attacker.y, attacker.z + 40, '#e0f2fe', 26, 12);
      spawnShockwave(k.x, k.y, k.z + 35, k.config.glowColor, 120, true);
      spawnCallout(attacker.x, attacker.y, attacker.z + 50, '🗡️ IAIDO COUNTER! [SPACE: CHASE]', '#bae6fd', 1.25);
      return true;
    }

    // ---------- ONMYO: Shikigami Familiar ----------
    function zOnmyoShiki(f) {
      for (let i = projectiles.length - 1; i >= 0; i--) if (projectiles[i].kind === 'shiki' && projectiles[i].ownerSlot === f.slot) projectiles.splice(i, 1);
      zState(f, 'ZSK_CAST', 14);
      f.vx *= 0.3; f.vy *= 0.3;
      projectiles.push({ kind: 'shiki', ownerSlot: f.slot, x: f.x - Math.cos(f.facing) * 40, y: f.y - Math.sin(f.facing) * 40, z: 40,
        life: 480, maxLife: 480, queue: [], dart: 0, dx: 0, dy: 0, dz: 0, color: f.config.glowColor });
      sfx.play('chase');
      spawnHitSparks(f.x, f.y, f.z + 40, '#fff7ed', 18, 8);
      spawnCallout(f.x, f.y, f.z + 45, '🦊 SHIKIGAMI!', '#fde68a', 1.1);
    }

    // ---------- TITAN: Earthbreaker Charge ----------
    function zTitanCharge(f, opp) {
      const p = zAimPoint(f, opp);
      if (Math.hypot(p.x - f.x, p.y - f.y) > 8) f.facing = Math.atan2(p.y - f.y, p.x - f.x);
      zState(f, 'ZSK_CHARGE', 26);
      f.iframeTimer = Math.max(f.iframeTimer, 26);
      f.zCarry = -1; f.zCaught = false; f.zPrevX = f.x; f.zPrevY = f.y;
      sfx.play('swing3');
      spawnCallout(f.x, f.y, f.z + 45, '🐂 EARTHBREAKER!', '#fcd34d', 1.15);
    }
    function zTitanRelease(f) {
      const e = f.zCarry >= 0 ? fighters[f.zCarry] : null;
      f.zCarry = -1;
      if (!e || e.state === 'KO') return;
      const a = f.facing;
      applyDamage(e, Math.round(90 * f.dmgScale)); zHit(f);
      if (e.state !== 'KO') {
        e.state = 'LAUNCHED'; e.stateTimer = 0; e.stateDuration = 40; e.skyLaunched = false;
        e.vx = Math.cos(a) * 19; e.vy = Math.sin(a) * 19; e.vz = 5; e.z = Math.max(e.z, 10);
        e.thrownByAttack4 = true; e.facing = a + Math.PI;
      }
      hitStopOn(10, [f, e], true);
      camera.shake = Math.max(camera.shake, 16);
      sfx.play('heavyHit');
      spawnShockwave(e.x, e.y, 0, '#fcd34d', 120, false);
      spawnHitSparks(e.x, e.y, e.z + 35, '#fde68a', 22, 11);
    }

    // ---------- MIKO: Hammer Toss ----------
    function zMikoHammer(f, opp) {
      const p = zAimPoint(f, opp);
      const a = Math.hypot(p.x - f.x, p.y - f.y) > 8 ? Math.atan2(p.y - f.y, p.x - f.x) : f.facing;
      f.facing = a;
      zState(f, 'ZSK_THROW', 16);
      f.vx *= 0.3; f.vy *= 0.3;
      projectiles.push({ kind: 'hammer', ownerSlot: f.slot, x: f.x + Math.cos(a) * 30, y: f.y + Math.sin(a) * 30, z: f.z + 45,
        vx: Math.cos(a) * 19, vy: Math.sin(a) * 19, out: 20, life: 110, spin: 0, hitOut: [], hitBack: [], color: f.config.glowColor, trim: f.config.trimColor });
      sfx.play('swing3');
    }

    // ---------- MAGE: Gravity ----------
    function zMageGravity(f, opp, recast) {
      const p = zAimPoint(f, opp);
      let best = null, bd = Infinity;
      for (const e of enemiesOf(f)) {
        if (!isAliveF(e) || Math.hypot(e.x - f.x, e.y - f.y) > 700) continue;
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d < bd) { bd = d; best = e; }
      }
      if (!best) { if (f.slot === localSlot) spawnCallout(f.x, f.y, f.z + 30, '🌌 NO TARGET IN RANGE', '#94a3b8', 0.9); return false; }
      zState(f, 'ZSK_CAST', 12);
      f.vx *= 0.3; f.vy *= 0.3;
      f.zRecast = recast ? 0 : Z_GRAVITY_RECAST;
      projectiles.push({ kind: 'gravity', ownerSlot: f.slot, tgt: best.slot, x: best.x, y: best.y, z: 0, life: 66, maxLife: 66, color: f.config.glowColor });
      spawnShockwave(best.x, best.y, 0, '#7c3aed', 150, false);
      spawnShockwave(best.x, best.y, best.z + 40, '#c4b5fd', 95, true);
      spawnHitSparks(best.x, best.y, best.z + 60, '#8b5cf6', 26, 12);
      if (ultConnect(f, best)) {
        applyDamage(best, Math.round(90 * f.dmgScale)); zHit(f);
        best.slowTimer = Math.max(best.slowTimer || 0, 48);
        spawnHitSparks(best.x, best.y, best.z + 30, '#a78bfa', 16, 8);
        spawnCallout(best.x, best.y, best.z + 50, recast ? '🌌 GRAVITY ×2!' : '🌌 GRAVITY!', '#c4b5fd', 1.1);
      }
      sfx.play('chase');
      camera.shake = Math.max(camera.shake, 6);
      return true;
    }

    // ---------- CLERIC: Smite ----------
    function zClericSmite(f, opp) {
      const p = zClampPoint(f, zAimPoint(f, opp), 340);
      zState(f, 'ZSK_CAST', 16);
      f.vx *= 0.3; f.vy *= 0.3;
      f.facing = Math.atan2(p.y - f.y, p.x - f.x) || f.facing;
      projectiles.push({ kind: 'smite', ownerSlot: f.slot, x: p.x, y: p.y, z: 0, delay: 30, life: 48, maxLife: 48, r: 78, done: false, color: f.config.glowColor });
      sfx.play('chase');
    }

    // ---------- WHIPPER: Thorn Lash Swing ----------
    function zWhipSwing(f, opp) {
      let p = zClampPoint(f, zAimPoint(f, opp), 330);
      // don't land inside cover: walk the landing point back toward you
      for (let k = 0; k < 10 && getArenaObstacles().some(o => pointInObstacle(p.x, p.y, 34, o)); k++) p = { x: f.x + (p.x - f.x) * 0.85, y: f.y + (p.y - f.y) * 0.85 };
      f.facing = Math.atan2(p.y - f.y, p.x - f.x) || f.facing;
      zState(f, 'ZSK_SWING', 16);
      f.zFromX = f.x; f.zFromY = f.y; f.zToX = p.x; f.zToY = p.y; f.zHit = [];
      f.iframeTimer = Math.max(f.iframeTimer, 10);
      sfx.play('swing2');
    }

    // ---------- GUNNER: Ricochet Shot ----------
    function zGunRicochet(f, opp) {
      const p = zAimPoint(f, opp);
      const a = Math.hypot(p.x - f.x, p.y - f.y) > 8 ? Math.atan2(p.y - f.y, p.x - f.x) : f.facing;
      f.facing = a; f.gunAim = a;
      zState(f, 'ZSK_SHOT', 16);
      f.vx = -Math.cos(a) * 3; f.vy = -Math.sin(a) * 3;
      projectiles.push({ kind: 'ricochet', ownerSlot: f.slot, x: f.x + Math.cos(a) * 34, y: f.y + Math.sin(a) * 34, z: f.z + 46,
        vx: Math.cos(a) * 22, vy: Math.sin(a) * 22, life: 200, bounces: 0, wallBounces: 0, hits: 0, lock: {}, trail: [], color: f.config.glowColor });
      sfx.play('heavyHit');
      camera.shake = Math.max(camera.shake, 5);
    }

    // ---------- REAPER: Soul Siphon ----------
    function zReaperSiphon(f, opp) {
      const t = opp && isAliveF(opp) && Math.hypot(opp.x - f.x, opp.y - f.y) < 380 ? opp : null;
      if (!t) { if (f.slot === localSlot) spawnCallout(f.x, f.y, f.z + 30, '🩸 TOO FAR', '#94a3b8', 0.9); return false; }
      for (let i = projectiles.length - 1; i >= 0; i--) if (projectiles[i].kind === 'siphon' && projectiles[i].ownerSlot === f.slot) projectiles.splice(i, 1);
      zState(f, 'ZSK_CAST', 10);
      projectiles.push({ kind: 'siphon', ownerSlot: f.slot, tgt: t.slot, x: t.x, y: t.y, z: 0, life: 120, maxLife: 120, drained: 0, color: f.config.glowColor });
      sfx.play('chase');
      spawnCallout(t.x, t.y, t.z + 50, '🩸 SOUL SIPHON!', '#fda4af', 1.1);
      return true;
    }

    // ---------- FAN: Mirror Dance ----------
    function zFanMirror(f, opp) {
      for (let i = projectiles.length - 1; i >= 0; i--) if (projectiles[i].kind === 'mirror' && projectiles[i].ownerSlot === f.slot) projectiles.splice(i, 1);
      const p = zAimPoint(f, opp);
      const a = Math.hypot(p.x - f.x, p.y - f.y) > 8 ? Math.atan2(p.y - f.y, p.x - f.x) : f.facing;
      projectiles.push({ kind: 'mirror', ownerSlot: f.slot, x: f.x, y: f.y, z: 0, life: 240, maxLife: 240, queue: [], flash: 0, color: f.config.glowColor });
      f.facing = a;
      zState(f, 'ZSK_HOP', 14);
      f.vx = -Math.cos(a) * 12; f.vy = -Math.sin(a) * 12; f.vz = 7;
      f.iframeTimer = Math.max(f.iframeTimer, 12);
      sfx.play('swing1');
      spawnHitSparks(f.x, f.y, f.z + 40, '#fbcfe8', 20, 8);
      spawnCallout(f.x, f.y, f.z + 45, '🪞 MIRROR DANCE!', '#fbcfe8', 1.1);
    }

    // a basic swing started: summons that copy you queue an echo
    function zOnSwing(f, step) {
      for (const p of projectiles) {
        if (p.kind !== 'shiki' || p.ownerSlot !== f.slot) continue;
        p.queue.push({ t: p.kind === 'shiki' ? 10 : 6, dmg: Math.round((Z_ECHO_DMG[step] || 40) * 0.5 * f.dmgScale), face: f.facing });
      }
    }

    // ---------- per frame (every fighter) ----------
    function updateZSkill(f, opp) {
      if (f.zCooldown > 0) {
        f.zCooldown--;
        const focus = boonCount(f, 'FOCUS');
        if (focus) { f.zcdAcc = (f.zcdAcc || 0) + 0.2 * focus; while (f.zcdAcc >= 1) { f.zcdAcc -= 1; if (f.zCooldown > 0) f.zCooldown--; } }
      }
      if (f.zRecast > 0) f.zRecast--;
      if (f.slowTimer > 0) f.slowTimer--;
      if (f.blindTimer > 0) f.blindTimer--;
      const st = f.state;
      if (st === 'ZSK_IAIDO' || st === 'ZSK_CAST' || st === 'ZSK_THROW' || st === 'ZSK_SHOT') { f.vx *= 0.7; f.vy *= 0.7; }
      if (st === 'ZSK_IAIDO_CUT') { f.vx *= 0.6; f.vy *= 0.6; }
      if (st === 'ZSK_CHARGE') {
        const a = f.facing;
        f.vx = Math.cos(a) * 15; f.vy = Math.sin(a) * 15;
        if (f.zCarry < 0 && !f.zCaught) { // one catch per charge
          for (const e of enemiesOf(f)) {
            if (!isAliveF(e) || e.z > 70) continue;
            const dx = e.x - f.x, dy = e.y - f.y, d = Math.hypot(dx, dy);
            if (d < 74 && (dx * Math.cos(a) + dy * Math.sin(a)) > -10) {
              if (!ultConnect(f, e)) continue;
              f.zCarry = e.slot; f.zCaught = true;
              ultClearHolds(e); e.stunTimer = 0; e.isStunned = false;
              e.state = 'HITSTUN'; e.stateTimer = 0; e.stateDuration = 40; e.activeSlash = null; e.bufferedAction = null;
              spawnCallout(e.x, e.y, e.z + 45, '🐂 CAUGHT!', '#fcd34d', 1.1);
              sfx.play('hit');
              break;
            }
          }
        }
        const e = f.zCarry >= 0 ? fighters[f.zCarry] : null;
        if (e) {
          if (e.state === 'KO') f.zCarry = -1;
          else { e.x = f.x + Math.cos(a) * 58; e.y = f.y + Math.sin(a) * 58; e.vx = f.vx; e.vy = f.vy; e.z = 6; e.vz = 0; e.state = 'HITSTUN'; e.stateTimer = 0; }
        }
        // blocked by a wall / cover (barely moved last frame): slam them now
        const moved = Math.hypot(f.x - f.zPrevX, f.y - f.zPrevY);
        f.zPrevX = f.x; f.zPrevY = f.y;
        if (f.stateTimer > 4 && moved < 5 && f.zCarry >= 0) { zTitanRelease(f); f.stateTimer = f.stateDuration; }
        if (f.animTime % 2 === 0) particles.push({ x: f.x, y: f.y, z: 4, vx: -f.vx * 0.1, vy: -f.vy * 0.1, vz: 1.5, color: '#d6b38a', size: 4, life: 14, maxLife: 14 });
        if (f.stateTimer >= f.stateDuration - 1) { zTitanRelease(f); f.vx *= 0.2; f.vy *= 0.2; }
      }
      if (st === 'ZSK_SWING') {
        const u = Math.min(1, f.stateTimer / 12), k = 1 - (1 - u) * (1 - u);
        const nx = f.zFromX + (f.zToX - f.zFromX) * k, ny = f.zFromY + (f.zToY - f.zFromY) * k;
        f.vx = nx - f.x; f.vy = ny - f.y;
        f.z = Math.max(f.z, Math.sin(u * Math.PI) * 34);
        for (const e of enemiesOf(f)) {
          if (!isAliveF(e) || f.zHit.includes(e.slot) || Math.hypot(e.x - f.x, e.y - f.y) > 62 || e.z > 120) continue;
          f.zHit.push(e.slot);
          if (!ultConnect(f, e)) continue;
          applyDamage(e, Math.round(50 * f.dmgScale)); zHit(f);
          const side = Math.atan2(e.y - f.y, e.x - f.x);
          zFlinch(e, 20, Math.cos(side) * 8, Math.sin(side) * 8);
          spawnHitSparks(e.x, e.y, e.z + 35, f.config.glowColor, 14, 8);
          sfx.play('hit');
        }
        if (u >= 1) { f.vx *= 0.3; f.vy *= 0.3; }
      }
      if (st === 'ZSK_HOP') { f.vx *= 0.88; f.vy *= 0.88; }
    }

    // ---------- Z projectiles (summons, pillars, tethers, bullets) ----------
    function updateZProjectile(p) {
      const f = fighters[p.ownerSlot];
      if (!f) return true;
      if (p.kind === 'shiki' || p.kind === 'mirror') {
        p.life--;
        if (p.kind === 'shiki') { // follow just behind your shoulder
          const tx = f.x - Math.cos(f.facing) * 46 + Math.cos(f.facing + Math.PI / 2) * 38, ty = f.y - Math.sin(f.facing) * 46 + Math.sin(f.facing + Math.PI / 2) * 38;
          p.x += (tx - p.x) * 0.14; p.y += (ty - p.y) * 0.14; p.z = f.z + 40;
        } else if (f.afterimages && p.life > 0) {
          f.afterimages.push({ x: p.x, y: p.y, z: 0, life: 2 }); // the mirror image: you, drawn as a ghost at the mirror
        }
        if (p.dart > 0) p.dart--;
        if (p.flash > 0) p.flash--;
        for (let i = p.queue.length - 1; i >= 0; i--) {
          const q = p.queue[i];
          if (--q.t > 0) continue;
          p.queue.splice(i, 1);
          if (p.kind === 'shiki') {
            const t = oppOf(f);
            if (!t || !isAliveF(t) || Math.hypot(t.x - p.x, t.y - p.y) > 460) continue;
            p.dart = 8; p.dx = t.x; p.dy = t.y; p.dz = t.z + 38;
            if (!ultConnect(f, t)) continue;
            applyDamage(t, q.dmg); zHit(f);
            zFlinch(t, 8, 0, 0);
            spawnHitSparks(t.x, t.y, t.z + 38, '#fde68a', 8, 6);
          }
        }
        if (p.life <= 0 || f.state === 'KO') { spawnHitSparks(p.x, p.y, (p.z || 0) + 30, p.kind === 'shiki' ? '#fff7ed' : '#fbcfe8', 14, 7); return true; }
        return false;
      }
      if (p.kind === 'hammer') {
        p.life--; p.spin += 0.55;
        if (p.out > 0) { p.out--; }
        else { // come back to the Miko
          const dx = f.x - p.x, dy = f.y - p.y, d = Math.hypot(dx, dy) || 1;
          p.vx = dx / d * 22; p.vy = dy / d * 22;
          if (d < 40) return true;
        }
        p.x += p.vx; p.y += p.vy; p.z += ((f.z + 45) - p.z) * 0.2;
        const list = p.out > 0 ? p.hitOut : p.hitBack;
        for (const e of enemiesOf(f)) {
          if (!isAliveF(e) || list.includes(e.slot) || Math.hypot(e.x - p.x, e.y - p.y) > 60 || Math.abs(e.z + 40 - p.z) > 90) continue;
          list.push(e.slot);
          if (!ultConnect(f, e)) continue;
          const hp0 = e.hp + (e.shieldHp || 0);
          applyDamage(e, Math.round(110 * f.dmgScale)); zHit(f);
          const dealt = Math.max(0, hp0 - e.hp - (e.shieldHp || 0));
          const a = Math.atan2(p.vy, p.vx);
          zFlinch(e, 18, Math.cos(a) * 6, Math.sin(a) * 6);
          if (dealt > 0 && f.state !== 'KO') { // Divine shield: as much as the hammer dealt, 5 s
            f.shieldHp = Math.round((f.shieldHp || 0) + dealt);
            f.maxShieldHp = Math.max(f.maxShieldHp || 0, f.shieldHp);
            f.shieldTimer = Math.max(f.shieldTimer || 0, 300);
            spawnCallout(f.x, f.y, f.z + 55, `🛡️ +${Math.round(dealt)}`, '#fde68a', 1.0);
          }
          sfx.play('heavyHit');
          camera.shake = Math.max(camera.shake, 8);
          spawnHitSparks(e.x, e.y, e.z + 40, p.color, 16, 9);
        }
        return p.life <= 0;
      }
      if (p.kind === 'gravity') {
        const t = fighters[p.tgt];
        if (t) { p.x = t.x; p.y = t.y; }
        // debris and dark motes getting sucked into the well
        if (p.life % 2 === 0) {
          const a = p.life * 1.7, r = 120;
          particles.push({ x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r, z: 6 + (p.life % 5) * 14,
            vx: -Math.cos(a) * r / 14 + Math.cos(a + 1.57) * 3, vy: -Math.sin(a) * r / 14 + Math.sin(a + 1.57) * 3, vz: -0.6,
            color: p.life % 4 ? '#7c3aed' : '#e9d5ff', size: 3.5, life: 14, maxLife: 14 });
        }
        return --p.life <= 0;
      }
      if (p.kind === 'smite') {
        if (p.delay > 0) { p.delay--; if (p.delay === 0) zSmiteStrike(f, p); return false; }
        return --p.life <= 0;
      }
      if (p.kind === 'siphon') {
        const t = fighters[p.tgt];
        p.life--;
        if (!t || !isAliveF(t) || !isAliveF(f) || Math.hypot(t.x - f.x, t.y - f.y) > 460) {
          if (t && isAliveF(f)) spawnCallout(f.x, f.y, f.z + 40, '🩸 TETHER BROKEN', '#94a3b8', 0.9);
          return true;
        }
        p.x = t.x; p.y = t.y;
        if (p.life % 10 === 0) {
          const d = Math.round(13 * f.dmgScale);
          if (t.iframeTimer <= 0) {
            const before = t.hp;
            applyDamage(t, d); zHit(f);
            const got = Math.max(0, before - t.hp);
            f.hp = Math.min(f.maxHp, f.hp + got);
            p.drained += got;
            particles.push({ x: t.x, y: t.y, z: t.z + 40, vx: (f.x - t.x) * 0.06, vy: (f.y - t.y) * 0.06, vz: 0.5, color: '#fb7185', size: 4, life: 16, maxLife: 16 });
          }
        }
        if (p.life <= 0) { if (p.drained > 0) spawnCallout(f.x, f.y, f.z + 50, `🩸 +${Math.round(p.drained)} HP`, '#4ade80', 1.1); return true; }
        return false;
      }
      if (p.kind === 'ricochet') {
        // 80% bigger bullet: 6 bounces (walls, cover AND enemies), homes on the nearest enemy after a wall bounce,
        // +20% per wall bounce, can hit the same enemy again after bouncing away (max 3 hits per shot)
        const SPEED = 22, MAXB = 6, MAXHITS = 3;
        p.life--;
        for (const k in p.lock) if (p.lock[k] > 0) p.lock[k]--;
        p.trail.push([p.x, p.y]); if (p.trail.length > 10) p.trail.shift();
        p.x += p.vx; p.y += p.vy;
        let bounced = false;
        const rect = arenaRectHalf();
        if (rect) {
          if (Math.abs(p.x) > rect.w - 24) { p.x = Math.sign(p.x) * (rect.w - 24); p.vx = -p.vx; bounced = true; }
          if (Math.abs(p.y) > rect.h - 24) { p.y = Math.sign(p.y) * (rect.h - 24); p.vy = -p.vy; bounced = true; }
        } else {
          const r = Math.hypot(p.x, p.y), R = getArenaRadiusAtAngle(Math.atan2(p.y, p.x)) - 24;
          if (r > R) { const nx = p.x / r, ny = p.y / r, vn = p.vx * nx + p.vy * ny; p.vx -= 2 * vn * nx; p.vy -= 2 * vn * ny; p.x = nx * R; p.y = ny * R; bounced = true; }
        }
        if (!bounced) for (const o of getArenaObstacles()) {
          if (!pointInObstacle(p.x, p.y, 10, o)) continue;
          if (o.rect) {
            const ox = (o.w / 2 + 10) - Math.abs(p.x - o.x), oy = (o.d / 2 + 10) - Math.abs(p.y - o.y);
            if (ox < oy) { p.vx = -p.vx; p.x += Math.sign(p.x - o.x) * ox; } else { p.vy = -p.vy; p.y += Math.sign(p.y - o.y) * oy; }
          } else {
            const dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy) || 1, nx = dx / d, ny = dy / d, vn = p.vx * nx + p.vy * ny;
            p.vx -= 2 * vn * nx; p.vy -= 2 * vn * ny; p.x = o.x + nx * (o.radius + 11); p.y = o.y + ny * (o.radius + 11);
          }
          bounced = true; break;
        }
        if (bounced) {
          p.bounces++; p.wallBounces++;
          if (p.bounces > MAXB) return true;
          // home in: aim at the nearest living enemy
          let best = null, bd = Infinity;
          for (const e of enemiesOf(f)) { if (!isAliveF(e)) continue; const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < bd) { bd = d; best = e; } }
          if (best && bd > 1) { p.vx = (best.x - p.x) / bd * SPEED; p.vy = (best.y - p.y) / bd * SPEED; }
          spawnHitSparks(p.x, p.y, p.z, '#fde68a', 12, 7);
          sfx.play('hit');
        }
        for (const e of enemiesOf(f)) {
          if (!isAliveF(e) || p.lock[e.slot] > 0 || Math.hypot(e.x - p.x, e.y - p.y) > 64 || Math.abs(e.z + 40 - p.z) > 80) continue;
          p.lock[e.slot] = 14;
          // bounce off them (away from their centre)
          const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
          p.vx = dx / d * SPEED; p.vy = dy / d * SPEED;
          p.bounces++;
          if (!ultConnect(f, e)) { if (p.bounces > MAXB) return true; continue; }
          const dmg = Math.round(108 * Math.pow(1.2, p.wallBounces) * f.dmgScale);
          applyDamage(e, dmg); zHit(f, p.wallBounces > 0);
          const a = Math.atan2(-dy, -dx);
          zFlinch(e, 18, Math.cos(a) * 7, Math.sin(a) * 7);
          spawnHitSparks(e.x, e.y, e.z + 40, p.color, 20, 11);
          if (p.wallBounces) spawnCallout(e.x, e.y, e.z + 50, `🎯 RICOCHET ×${p.wallBounces}!`, '#fde68a', 1.1);
          sfx.play('heavyHit');
          camera.shake = Math.max(camera.shake, 8);
          if (++p.hits >= MAXHITS || p.bounces > MAXB) return true;
        }
        return p.life <= 0;
      }
      return true;
    }
    function zSmiteStrike(f, p) {
      camera.shake = Math.max(camera.shake, 12);
      sfx.play('heavyHit');
      spawnShockwave(p.x, p.y, 0, '#fef9c3', p.r + 30, false);
      spawnHitSparks(p.x, p.y, 40, '#fef08a', 30, 12);
      for (const e of enemiesOf(f)) {
        if (!isAliveF(e) || Math.hypot(e.x - p.x, e.y - p.y) > p.r || e.z > 160) continue;
        if (!ultConnect(f, e)) continue;
        applyDamage(e, Math.round(80 * f.dmgScale)); zHit(f);
        e.blindTimer = Math.max(e.blindTimer || 0, 60);
        zFlinch(e, 16, 0, 0);
        spawnCallout(e.x, e.y, e.z + 50, '⚡ SMITE · BLINDED!', '#fef08a', 1.15);
      }
    }

    // ---------- drawing ----------
    function drawZProjectile(ctx, p) {
      const f = fighters[p.ownerSlot];
      const TAU = Math.PI * 2;
      if (p.kind === 'shiki') {
        const c = toIso(p.x, p.y, p.z + Math.sin(p.life * 0.12) * 5), sh = toIso(p.x, p.y, 0);
        ctx.save();
        ctx.fillStyle = 'rgba(9,6,18,0.3)'; ctx.beginPath(); ctx.ellipse(sh.isoX, sh.isoY, 14, 6, 0, 0, TAU); ctx.fill();
        ctx.translate(c.isoX, c.isoY);
        const dir = f && Math.cos(f.facing) < 0 ? -1 : 1; ctx.scale(dir, 1);
        ctx.shadowColor = '#fde68a'; ctx.shadowBlur = 10;
        // paper fox: body, head, ears, three tails
        ctx.fillStyle = '#fff7ed'; ctx.strokeStyle = '#1b1424'; ctx.lineWidth = 1.4; ctx.lineJoin = 'round';
        for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(-8, 0); ctx.quadraticCurveTo(-22, -6 + k * 8, -30, -12 + k * 9 + Math.sin(p.life * 0.2 + k) * 2); ctx.quadraticCurveTo(-20, 2 + k * 5, -8, 4); ctx.closePath(); ctx.fill(); ctx.stroke(); }
        ctx.beginPath(); ctx.ellipse(0, 2, 12, 7, 0, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(8, -2); ctx.lineTo(20, -6); ctx.lineTo(12, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(9, -3); ctx.lineTo(10, -14); ctx.lineTo(14, -4); ctx.moveTo(14, -4); ctx.lineTo(17, -12); ctx.lineTo(18, -5); ctx.fill(); ctx.stroke();
        ctx.shadowBlur = 0; ctx.fillStyle = '#e11d48';
        ctx.beginPath(); ctx.arc(14, -2, 1.3, 0, TAU); ctx.fill();
        ctx.fillRect(-4, -1, 6, 1.4); ctx.fillRect(-4, 3, 5, 1.2);
        ctx.restore();
        if (p.dart > 0) { // spirit dart to the target
          const t = toIso(p.dx, p.dy, p.dz), k = 1 - p.dart / 8;
          ctx.save(); ctx.strokeStyle = 'rgba(253,230,138,0.85)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(c.isoX + (t.isoX - c.isoX) * Math.max(0, k - 0.35), c.isoY + (t.isoY - c.isoY) * Math.max(0, k - 0.35)); ctx.lineTo(c.isoX + (t.isoX - c.isoX) * k, c.isoY + (t.isoY - c.isoY) * k); ctx.stroke(); ctx.restore();
        }
        return;
      }
      if (p.kind === 'mirror') {
        const c = toIso(p.x, p.y, 0);
        ctx.save(); ctx.translate(c.isoX, c.isoY); ctx.scale(1, 0.5);
        ctx.strokeStyle = `rgba(251,207,232,${0.35 + 0.25 * Math.sin(p.life * 0.15)})`; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, 46, 0, TAU); ctx.stroke();
        ctx.restore();
        if (p.flash > 0 && p.hx !== undefined) { // echo: a pink beam from the mirror to whoever you just hit
          const a = toIso(p.x, p.y, 50), b = toIso(p.hx, p.hy, p.hz + 40);
          ctx.save(); ctx.globalAlpha = p.flash / 10; ctx.strokeStyle = '#fbcfe8'; ctx.lineWidth = 3; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(a.isoX, a.isoY); ctx.lineTo(b.isoX, b.isoY); ctx.stroke(); ctx.restore();
        }
        return;
      }
      if (p.kind === 'hammer') {
        const c = toIso(p.x, p.y, p.z), sh = toIso(p.x, p.y, 0);
        ctx.save();
        ctx.fillStyle = 'rgba(9,6,18,0.3)'; ctx.beginPath(); ctx.ellipse(sh.isoX, sh.isoY, 22, 9, 0, 0, TAU); ctx.fill();
        ctx.translate(c.isoX, c.isoY); ctx.rotate(p.spin); ctx.scale(1.35, 1.35);
        ctx.translate(-15, 0); // spin around the middle of the hammer
        const cfg = f ? f.config : null;
        _weaponSkin = cfg ? (cfg.weaponSkin || 0) : 0;
        try { drawClassWeapon(ctx, 'MIKO', cfg ? cfg.trimColor : '#f5c542', cfg ? cfg.glowColor : '#fb7185', p.life, '#1b1424', null); } finally { _weaponSkin = 0; }
        ctx.restore();
        return;
      }
      if (p.kind === 'gravity') {
        const t = fighters[p.tgt], z = t ? t.z : 0, c = toIso(p.x, p.y, 0);
        const age = p.maxLife - p.life, k = p.life / p.maxLife;
        const grow = Math.min(1, age / 6), fade = Math.min(1, p.life / 14), R = 118 * grow;
        ctx.save(); ctx.translate(c.isoX, c.isoY);
        // the well: a dark crushing disc on the floor with a bright rim
        ctx.save(); ctx.scale(1, 0.5);
        const g = ctx.createRadialGradient(0, 0, 6, 0, 0, R);
        g.addColorStop(0, `rgba(10,4,24,${0.85 * fade})`); g.addColorStop(0.55, `rgba(59,7,100,${0.6 * fade})`); g.addColorStop(1, `rgba(124,58,237,${0.05 * fade})`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill();
        ctx.shadowColor = '#a78bfa'; ctx.shadowBlur = 18;
        ctx.strokeStyle = `rgba(196,181,253,${0.95 * fade})`; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke();
        ctx.shadowBlur = 0;
        // spiral arcs closing in
        ctx.lineCap = 'round';
        for (let j = 0; j < 5; j++) {
          const u = ((age * 0.045 + j / 5) % 1), r = R * (1 - u) + 6, rot = age * 0.22 + j * 1.3 + u * 3;
          ctx.strokeStyle = `rgba(${j % 2 ? '233,213,255' : '167,139,250'},${(0.9 - u * 0.5) * fade})`; ctx.lineWidth = 5 - u * 3;
          ctx.beginPath(); ctx.arc(0, 0, r, rot, rot + Math.PI * 0.9); ctx.stroke();
        }
        // cracks in the ground
        ctx.strokeStyle = `rgba(233,213,255,${0.55 * fade})`; ctx.lineWidth = 2;
        for (let j = 0; j < 7; j++) {
          const a = j * TAU / 7 + 0.4; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
          ctx.lineTo(Math.cos(a + 0.15) * R * 0.55, Math.sin(a + 0.15) * R * 0.55); ctx.lineTo(Math.cos(a - 0.1) * R * 0.85, Math.sin(a - 0.1) * R * 0.85); ctx.stroke();
        }
        ctx.restore();
        // pressure rings pressing down from above onto the target
        const top = toIso(p.x, p.y, z + 230), mid = toIso(p.x, p.y, z + 40);
        for (let j = 0; j < 3; j++) {
          const u = ((age * 0.05 + j / 3) % 1), y = (top.isoY - c.isoY) * (1 - u) + (mid.isoY - c.isoY) * u, w = 70 - 30 * u;
          ctx.save(); ctx.translate(0, y); ctx.scale(1, 0.35);
          ctx.strokeStyle = `rgba(196,181,253,${(0.25 + 0.6 * u) * fade})`; ctx.lineWidth = 6 - 3 * u;
          ctx.beginPath(); ctx.arc(0, 0, w, 0, TAU); ctx.stroke(); ctx.restore();
        }
        // a soft violet column
        const cg = ctx.createLinearGradient(0, top.isoY - c.isoY, 0, 0);
        cg.addColorStop(0, 'rgba(124,58,237,0)'); cg.addColorStop(1, `rgba(124,58,237,${0.28 * fade})`);
        ctx.fillStyle = cg; ctx.fillRect(-46, top.isoY - c.isoY, 92, c.isoY - top.isoY);
        ctx.restore();
        // label over the target
        if (t) {
          const lb = toIso(t.x, t.y, z + 120);
          ctx.save(); ctx.globalAlpha = fade; ctx.font = '900 15px sans-serif'; ctx.textAlign = 'center';
          ctx.lineWidth = 4; ctx.strokeStyle = '#1b0b33'; ctx.strokeText('▼ CRUSHED', lb.isoX, lb.isoY);
          ctx.fillStyle = '#e9d5ff'; ctx.fillText('▼ CRUSHED', lb.isoX, lb.isoY); ctx.restore();
        }
        return;
      }
      if (p.kind === 'smite') {
        const c = toIso(p.x, p.y, 0);
        ctx.save(); ctx.translate(c.isoX, c.isoY);
        if (p.delay > 0) { // warning ring closing in
          const k = 1 - p.delay / 30;
          ctx.save(); ctx.scale(1, 0.5);
          ctx.strokeStyle = 'rgba(254,240,138,0.85)'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
          ctx.beginPath(); ctx.arc(0, 0, p.r, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
          ctx.fillStyle = `rgba(254,240,138,${0.12 + 0.2 * k})`; ctx.beginPath(); ctx.arc(0, 0, p.r * k, 0, TAU); ctx.fill();
          ctx.restore();
        } else { // the pillar of light
          const k = p.life / p.maxLife;
          const g = ctx.createLinearGradient(0, -520, 0, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, `rgba(254,249,195,${0.7 * k})`); g.addColorStop(1, `rgba(255,255,255,${0.95 * k})`);
          ctx.fillStyle = g; const w = 44 + 30 * (1 - k);
          ctx.fillRect(-w / 2, -520, w, 520);
          ctx.scale(1, 0.5); ctx.fillStyle = `rgba(254,240,138,${0.5 * k})`; ctx.beginPath(); ctx.arc(0, 0, p.r * (1.1 - 0.3 * k), 0, TAU); ctx.fill();
        }
        ctx.restore();
        return;
      }
      if (p.kind === 'siphon') {
        const t = fighters[p.tgt];
        if (!f || !t) return;
        const a = toIso(f.x, f.y, f.z + 50), b = toIso(t.x, t.y, t.z + 45);
        ctx.save(); ctx.lineCap = 'round';
        const wob = Math.sin(p.life * 0.5) * 8;
        for (const [lw, col] of [[7, 'rgba(225,29,72,0.25)'], [2.5, 'rgba(253,164,175,0.95)']]) {
          ctx.strokeStyle = col; ctx.lineWidth = lw;
          ctx.beginPath(); ctx.moveTo(a.isoX, a.isoY); ctx.quadraticCurveTo((a.isoX + b.isoX) / 2, (a.isoY + b.isoY) / 2 - 30 + wob, b.isoX, b.isoY); ctx.stroke();
        }
        ctx.restore();
        return;
      }
      if (p.kind === 'ricochet') {
        const c = toIso(p.x, p.y, p.z);
        ctx.save(); ctx.lineCap = 'round';
        if (p.trail.length > 1) {
          ctx.strokeStyle = 'rgba(253,230,138,0.55)'; ctx.lineWidth = 7;
          ctx.beginPath(); p.trail.forEach(([x, y], i) => { const q = toIso(x, y, p.z); if (i) ctx.lineTo(q.isoX, q.isoY); else ctx.moveTo(q.isoX, q.isoY); }); ctx.lineTo(c.isoX, c.isoY); ctx.stroke();
        }
        ctx.shadowColor = '#fde68a'; ctx.shadowBlur = 12; ctx.fillStyle = '#fffbeb';
        ctx.beginPath(); ctx.arc(c.isoX, c.isoY, 9 + p.wallBounces * 1.5, 0, TAU); ctx.fill();
        ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.arc(c.isoX - 2, c.isoY - 2, 3.5, 0, TAU); ctx.fill();
        ctx.restore();
      }
    }

    // ---------- poses (mapped onto existing rig poses) ----------
    function zPoseInfo(f) {
      switch (f.state) {
        case 'ZSK_IAIDO': return { pose: 'GUARD' };
        case 'ZSK_IAIDO_CUT': return { pose: 'ATTACK4', t: f.stateTimer + 4, dur: 26 };
        case 'ZSK_CAST': return { pose: 'ULTIMATE' };
        case 'ZSK_CHARGE': return { pose: 'SPECIAL_DASH' };
        case 'ZSK_THROW': return { pose: 'ATTACK3', t: f.stateTimer + 2, dur: 18 };
        case 'ZSK_SWING': return { pose: 'SPECIAL_WHIP_PULL' };
        case 'ZSK_SHOT': return { pose: 'HEAVY_LAUNCH', t: f.stateTimer + 4, dur: 20 };
        case 'ZSK_HOP': return { pose: 'DASH' };
      }
      return null;
    }

    // ---------- AI ----------
    function aiZSkill(bot, target, dist) {
      if (!['IDLE', 'MOVE'].includes(bot.state) || !target || !isAliveF(target)) return false;
      const cls = bot.classObj.id;
      if (cls === 'MAGE' && bot.zRecast > 0 && bot.zRecast < 100 && simRand() < 0.2) { triggerPlayerAction(bot.slot, 'SKILL2'); return true; }
      if (bot.zCooldown > 0) return false;
      const rate = aiDifficulty === 'NOVICE' ? 0.012 : (aiDifficulty === 'ADEPT' ? 0.03 : 0.06);
      const attacking = ['ATTACK1', 'ATTACK2', 'ATTACK3', 'ATTACK4', 'HEAVY_LAUNCH'].includes(target.state) || isUltState(target.state);
      let go = false;
      if (cls === 'KENSEI') go = attacking && dist < 220 && simRand() < rate * 6;
      else if (cls === 'ONMYO') go = dist < 500;
      else if (cls === 'TITAN') go = dist > 110 && dist < 380;
      else if (cls === 'MIKO') go = dist < 380;
      else if (cls === 'MAGE') go = dist < 620;
      else if (cls === 'CLERIC') go = dist < 340;
      else if (cls === 'WHIPPER') go = dist > 200 && dist < 360;
      else if (cls === 'GUNNER') go = dist < 620;
      else if (cls === 'REAPER') go = dist < 330;
      else if (cls === 'FAN') go = dist < 190;
      if (!go || (cls !== 'KENSEI' && simRand() > rate)) return false;
      bot.facing = Math.atan2(target.y - bot.y, target.x - bot.x);
      triggerPlayerAction(bot.slot, 'SKILL2');
      return true;
    }

    // ---------- hooks into the rest of the game ----------
    (function () {
      // an attack an Iaido stance "dodges" is countered (ultimates and skills go through ultConnect)
      const _uc = ultConnect;
      ultConnect = function (attacker, defender) {
        if (defender && defender.state === 'ZSK_IAIDO' && zIaidoCounter(defender, attacker)) return false;
        return _uc.apply(this, arguments);
      };
      // summons echo your basic swings
      const _sw = startAttackSwing;
      startAttackSwing = function (f, step) { const r = _sw.apply(this, arguments); zOnSwing(f, step); return r; };
      // Z poses
      const _pi = ultPoseInfo;
      ultPoseInfo = function (f) { return zPoseInfo(f) || _pi.apply(this, arguments); };
    })();
