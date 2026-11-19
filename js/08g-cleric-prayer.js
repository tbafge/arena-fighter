    // ============================================================================
    // 8G. DIVINE CLERIC Q: PRAYER CIRCLE (hold to channel)
    //   While Q is held: a fast spinning ring around the Cleric heals the Cleric and allies inside it
    //   1.5% Max HP every 0.5 s. Radius = 40% of the ultimate's sanctuary. Moving is allowed at half speed;
    //   (half speed) any other action, getting hit or releasing Q ends it. Cooldown depends on how long it was held:
    //   under 3 s -> 4 s, 3 to 7 s -> 8 s, 7 s or more -> 12 s. A channel can last at most 10 s.
    // ============================================================================
    const CLERIC_PRAYER_RADIUS = 120;          // 40% of CLERIC_ULT_RADIUS (300)
    const CLERIC_PRAYER_TICK = 30;             // 0.5 s
    const CLERIC_PRAYER_PCT = 0.015;
    const CLERIC_PRAYER_MAX = 600;             // 10 s
    const CLERIC_PRAYER_SLOW = 0.5;              // half speed while praying

    function clericPrayerCooldown(frames) {
      const s = frames / 60;
      return s < 3 ? 240 : (s < 7 ? 480 : 720);
    }

    function startClericChannel(f, opp) {
      if (f.clericChannelOn) return;
      f.state = 'IDLE'; f.stateTimer = 0; f.activeSlash = null; f.bufferedAction = null;
      f.clericChannelOn = true;
      f.clericChannel = 0;
      // bots decide up front how long they'll pray (the player holds the key)
      if (f.slot !== 0) {
        const base = aiDifficulty === 'NOVICE' ? 90 : (aiDifficulty === 'ADEPT' ? 150 : 200);
        f.clericHoldTarget = base + Math.floor(Math.random() * 240);
      }
      sfx.play('ui');
      spawnShockwave(f.x, f.y, f.z + 6, '#34d399', 90, false);
      spawnCallout(f.x, f.y, f.z + 40, '✨ PRAYER CIRCLE', '#34d399', 1.1);
    }

    function endClericChannel(f) {
      if (!f.clericChannelOn) return;
      f.clericChannelOn = false;
      f.specialCooldown = clericPrayerCooldown(f.clericChannel);
      spawnShockwave(f.x, f.y, f.z + 6, '#a7f3d0', 70, false);
    }

    // every 0.5 s: a normal heal (shows "+N HP" like every other heal; counted in the match stats for the Cleric)
    function _prayerHeal(target, healer) {
      healFighter(target, target.maxHp * CLERIC_PRAYER_PCT, 'PRAYER', healer);
    }

    // every physics step, for every fighter
    function updateClericChannel(f) {
      if (!f.clericChannelOn) return;
      const stillOk = f.state === 'IDLE' || f.state === 'MOVE';
      const released = f.slot === 0 && !keys['KeyQ'];
      const enemyClose = f.slot !== 0 && enemiesOf(f).some(e => isAliveF(e) && Math.hypot(e.x - f.x, e.y - f.y) < 85 && ['ATTACK1', 'ATTACK2', 'ATTACK3', 'ATTACK4', 'HEAVY_LAUNCH', 'SPECIAL_DASH'].includes(e.state)) && f.clericChannel > 20;
      const botDone = f.slot !== 0 && f.clericChannel >= (f.clericHoldTarget || 180);
      if (!stillOk || f.state === 'KO' || gameState !== 'PLAYING' || released || enemyClose || botDone || f.clericChannel >= CLERIC_PRAYER_MAX) {
        if (f.clericChannel === 0 && stillOk && gameState === 'PLAYING') _prayerTick(f); // a quick tap still heals once
        endClericChannel(f);
        return;
      }
      if (f.clericChannel % CLERIC_PRAYER_TICK === 0) _prayerTick(f);
      f.clericChannel++;
      // slowed while praying
      const sp = Math.hypot(f.vx, f.vy), cap = f.moveSpeed * CLERIC_PRAYER_SLOW;
      if (sp > cap) { f.vx *= cap / sp; f.vy *= cap / sp; }
    }
    function _prayerTick(f) {
      for (const t of [f].concat(alliesOf(f))) {
        if (!isAliveF(t)) continue;
        if (Math.hypot(t.x - f.x, t.y - f.y) <= CLERIC_PRAYER_RADIUS) _prayerHeal(t, f);
      }
    }

    // the spinning ring (world space, drawn on the floor under the fighters)
    function drawClericPrayer(ctx) {
      for (const f of fighters) {
        if (!f.clericChannelOn) continue;
        const c = toIso(f.x, f.y, 0);
        const t = Date.now() * 0.001;
        const R = CLERIC_PRAYER_RADIUS;
        const grow = Math.min(1, (f.clericChannel + 1) / 10);
        ctx.save();
        ctx.translate(c.isoX, c.isoY);
        ctx.scale(1, 0.5);
        const r = R * 1.2247 * grow;                      // world circle -> iso ellipse
        const g = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r);
        g.addColorStop(0, 'rgba(52, 211, 153, 0.05)'); g.addColorStop(0.75, 'rgba(52, 211, 153, 0.14)'); g.addColorStop(1, 'rgba(167, 243, 208, 0.32)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(167, 243, 208, 0.55)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
        // the quick spinning line: three bright arcs sweeping around the edge + a fading trail
        const spin = t * 9;
        for (let k = 0; k < 3; k++) {
          const a0 = spin + k * (Math.PI * 2 / 3);
          for (let s = 0; s < 6; s++) {
            ctx.strokeStyle = s === 0 ? '#ffffff' : `rgba(110, 255, 190, ${0.95 - s * 0.14})`;
            ctx.lineWidth = s === 0 ? 7 : 6.5 - s * 0.8;
            ctx.beginPath(); ctx.arc(0, 0, r, a0 - (s + 1) * 0.14, a0 - s * 0.14); ctx.stroke();
          }
        }
        // inner rune ring counter-rotating
        ctx.rotate(-t * 1.6);
        ctx.strokeStyle = (f.config.trimColor || '#f5c542') + 'aa'; ctx.lineWidth = 1.6; ctx.setLineDash([10, 9]);
        ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        ctx.restore();
        // rising motes
        if (Math.random() < 0.5) {
          const a = Math.random() * Math.PI * 2, d = Math.random() * R;
          particles.push({ x: f.x + Math.cos(a) * d, y: f.y + Math.sin(a) * d, z: 4, vx: 0, vy: 0, vz: 1.6 + Math.random(), color: Math.random() < 0.5 ? '#a7f3d0' : '#fef3c7', size: 2.4, life: 26, maxLife: 26 });
        }
      }
    }
