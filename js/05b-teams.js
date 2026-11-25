    // ============================================================================
    // 5B. TEAMS & TARGETS (1v1 and 2v2)
    //   fighters[i].slot === i. Slot 0 = you, slot 1 = main opponent, slot 2 = your ally, slot 3 = 2nd opponent.
    //   team = slot % 2 (team 0 = you + ally, team 1 = opponents).
    //   "The opponent" of a fighter is its current TARGET (oppOf). In 1v1 that is simply the other fighter.
    //   Attacks only ever hit enemies; landing a hit makes that enemy your target (so Chase/Dunk follow it).
    // ============================================================================
    let is2v2 = false;
    // Free-for-all: 4 fighters like 2v2 (is2v2 stays true for the 4-seat plumbing), but every fighter is its own team
    let isFFA = false;
    function applyTeams() { for (const f of fighterPool) f.team = isFFA ? f.slot : f.slot % 2; }
    function myTeam() { const me = fighters[localSlot]; return me ? me.team : localSlot % 2; }
    function teamMode() { return is2v2 && !isFFA; } // real teams of two

    function isAliveF(f) { return !!f && f.state !== 'KO'; }
    // Fan shares the Onmyo Mystic's mid-range kit plumbing: ranged Chase (air hold), remote dunk, aim cone
    function orbLike(id) { return id === 'ONMYO' || id === 'FAN'; }
    function enemiesOf(f) { return fighters.filter(e => e !== f && e.team !== f.team); }
    function alliesOf(f) { return fighters.filter(e => e !== f && e.team === f.team); }

    function oppOf(f) {
      const t = f.target;
      if (t && t !== f && t.team !== f.team && fighters[t.slot] === t) return t;
      const es = enemiesOf(f);
      return es.find(isAliveF) || es[0];
    }

    // Enemies in the order an attack checks them: current target first
    // The closest living enemy (ties: lowest slot), or oppOf(f) if none is alive
    function nearestEnemy(f) {
      let best = null, bd = Infinity;
      for (const e of enemiesOf(f)) { if (!isAliveF(e)) continue; const d = Math.hypot(e.x - f.x, e.y - f.y); if (d < bd) { bd = d; best = e; } }
      return best || oppOf(f);
    }
    // Shielded fighters can't be healed (every heal source except Titan's own Rebirth regeneration, 08c)
    function canBeHealed(f) { return !(f.shieldHp > 0); }

    function hitOrder(f) {
      const t = oppOf(f);
      return [t].concat(enemiesOf(f).filter(e => e !== t));
    }

    // The enemy of `victim` that is holding it in the air with a given class's Chase / Air Combo (if any)
    const HOLD_STATES = ['CHASE_LEAP', 'AIR_ATTACK1', 'AIR_ATTACK2', 'AIR_ATTACK3'];
    function holderOf(victim, classId) {
      return enemiesOf(victim).find(e => e.classObj.id === classId && HOLD_STATES.includes(e.state) && oppOf(e) === victim);
    }

    // Someone who is mid-combo keeps their target (Chase, Air Combo, Dunk, ultimates...)
    const TARGET_LOCK_STATES = ['CHASE_LEAP', 'AIR_ATTACK1', 'AIR_ATTACK2', 'AIR_ATTACK3', 'AIR_FINISHER', 'DUNK_SLAM', 'DUNK_DIVE',
      'DUNK_LAND', 'HEAVY_LAUNCH', 'SPECIAL_DASH', 'SPECIAL_ORB', 'SPECIAL_WHIP_PULL', 'ATTACK1', 'ATTACK2', 'ATTACK3', 'ATTACK4'];
    function targetLocked(f) {
      return f.inChaseFollowup || f.chaseWindowTimer > 0 || f.pendingSkyChase > 0 || f.whipHookedOpp ||
        TARGET_LOCK_STATES.includes(f.state) || (typeof isUltState === 'function' && isUltState(f.state));
    }

    // Is `e` currently attacking / comboing `victim`? (used by the AI to peel for its ally)
    function isPressuring(e, victim) {
      if (!isAliveF(e) || oppOf(e) !== victim) return false;
      return e.inChaseFollowup || HOLD_STATES.includes(e.state) || ['DUNK_SLAM', 'DUNK_DIVE', 'ATTACK1', 'ATTACK2', 'ATTACK3', 'ATTACK4', 'HEAVY_LAUNCH'].includes(e.state) ||
        (typeof isUltState === 'function' && isUltState(e.state)) || ['HITSTUN', 'LAUNCHED', 'DUNK_VICTIM_DIVE'].includes(victim.state);
    }

    // Called once per frame before fighters act
    function updateTargets() {
      for (const f of fighters) {
        if (!isAliveF(f)) continue;
        const cur = oppOf(f);
        if (targetLocked(f) && isAliveF(cur)) { f.target = cur; continue; }
        const alive = enemiesOf(f).filter(isAliveF);
        if (alive.length <= 1) { f.target = alive[0] || cur; continue; }
        if (isHuman(f)) {
          // You: the enemy closest to your aim cursor
          let best = alive[0], bd = Infinity;
          for (const e of alive) {
            const d = Math.hypot(e.x - simInputs[f.slot].ax, e.y - simInputs[f.slot].ay);
            if (d < bd) { bd = d; best = e; }
          }
          f.target = best;
        } else {
          aiChooseTarget(f, alive, cur);
        }
      }
    }

    // AI target choice: stick with a target for a while, peel for a pressured ally, otherwise the nearest enemy
    function aiChooseTarget(bot, alive, cur) {
      if (bot.aiRetarget > 0 && isAliveF(cur)) { bot.aiRetarget--; bot.target = cur; return; }
      bot.aiRetarget = 25 + Math.floor(simRand() * 20);
      const peelChance = aiDifficulty === 'NOVICE' ? 0.25 : (aiDifficulty === 'ADEPT' ? 0.55 : 0.85);
      for (const ally of alliesOf(bot)) {
        if (!isAliveF(ally)) continue;
        const attacker = alive.find(e => isPressuring(e, ally));
        if (attacker && simRand() < peelChance) { bot.target = attacker; return; }
      }
      let best = alive[0], bd = Infinity;
      for (const e of alive) {
        let d = Math.hypot(e.x - bot.x, e.y - bot.y) * (e === cur ? 0.75 : 1); // a little sticky
        if (isFFA) {
          // free-for-all: spread out. Someone already fought by others looks "further away" (+45% per attacker),
          // and each re-pick adds a random lean so bots don't all agree on the same victim.
          const crowd = fighters.filter(o => o !== bot && o !== e && isAliveF(o) && o.target === e).length;
          d *= (1 + 0.45 * crowd) * (0.8 + simRand() * 0.4);
        }
        if (d < bd) { bd = d; best = e; }
      }
      bot.target = best;
    }

    // A team is out when every member is KO
    function teamEliminated(team) {
      return fighters.filter(f => f.team === team).every(f => f.state === 'KO');
    }

    // For drawing: the enemy currently doing something TO this fighter (holding / chasing / dunking it)
    function comboAttackerOf(f) {
      const ens = enemiesOf(f);
      return ens.find(e => oppOf(e) === f && (HOLD_STATES.includes(e.state) || e.chaseWindowTimer > 0 ||
        ['DUNK_SLAM', 'DUNK_DIVE', 'DUNK_LAND'].includes(e.state))) || ens.find(e => oppOf(e) === f) || oppOf(f);
    }

    // Floor ring colour: you = blue, your ally = teal, opponents = rose
    function fighterRingColor(f) {
      if (f.slot === localSlot) return '#38bdf8';
      return f.team === myTeam() ? '#2dd4bf' : '#fb7185';
    }

    // 2v2: little HP bar over every fighter + a marker over the enemy you are targeting
    function drawTeamMarker(ctx, f, fIso) {
      if (f.state === 'KO') return;
      const x = fIso.isoX, y = fIso.isoY - 168;
      const w = 54, h = 5;
      ctx.save();
      ctx.fillStyle = 'rgba(9, 6, 18, 0.8)';
      ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, h + 2);
      ctx.fillStyle = fighterRingColor(f);
      ctx.fillRect(x - w / 2, y, w * Math.max(0, f.hp / f.maxHp), h);
      if (f.shieldHp > 0) {
        ctx.fillStyle = 'rgba(253, 230, 138, 0.9)';
        ctx.fillRect(x - w / 2, y - 3, w * Math.min(1, f.shieldHp / f.maxHp), 2);
      }
      ctx.font = '800 10px "Rajdhani", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#090612';
      ctx.strokeText(f.name, x, y - 5);
      ctx.fillStyle = f.slot === localSlot ? '#bae6fd' : (f.team === myTeam() ? '#99f6e4' : '#fecdd3');
      ctx.fillText(f.name, x, y - 5);
      // Your current target
      if (gameState === 'PLAYING' && fighters[localSlot] && fighters[localSlot].state !== 'KO' && oppOf(fighters[localSlot]) === f) {
        const bob = Math.sin(f.animTime * 0.15) * 3;
        ctx.fillStyle = '#38bdf8';
        ctx.strokeStyle = '#090612';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x - 8, y - 30 + bob);
        ctx.lineTo(x + 8, y - 30 + bob);
        ctx.lineTo(x, y - 19 + bob);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
