    // ============================================================================
    // 9B. Z SKILL HOOKS THAT NEED THE DAMAGE CODE (loaded after 09-hit-detection.js)
    // ============================================================================
    (function () {
      // Mirror Dance: while your mirror is up, every hit you land lands again for 33%
      let echoing = false;
      const _ad = applyDamage;
      applyDamage = function (victim, amount) {
        const r = _ad.apply(this, arguments);
        if (echoing || !(amount > 0) || !victim) return r;
        const dealer = _actingFighter && _actingFighter !== victim && _actingFighter.team !== victim.team ? _actingFighter : comboAttackerOf(victim);
        if (!dealer || dealer === victim || dealer.team === victim.team || dealer.state === 'KO') return r;
        const m = projectiles.find(p => p.kind === 'mirror' && p.ownerSlot === dealer.slot && p.life > 0);
        if (!m) return r;
        echoing = true;
        try { _ad.call(this, victim, Math.max(1, Math.round(amount * 0.33))); } finally { echoing = false; }
        m.flash = 10; m.hx = victim.x; m.hy = victim.y; m.hz = victim.z;
        zHit(dealer);
        return r;
      };
    })();
