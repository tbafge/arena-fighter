    // ============================================================================
    // 12QB. GACHA WEAPONS: one per class, won from the Weapon Wheel (never sold, never used by bots).
    //   Each is the class's weapon reforged in "celestial" metal: pale-gold trim + a class aura colour, drawn with
    //   a soft glow, a shimmering bright pass that pulses, and sparkles drifting along the weapon.
    //   It is weapon style index 3 (WEAPON_SKIN_NAMES[cls][3]); item id 'gacha:weapon:<CLASS>:3'.
    // ============================================================================
    const GACHA_WEAPON_STYLE = 3;
    const GACHA_WEAPONS = {      // name, aura, trim, length along the weapon (for the sparkles)
      KENSEI:  ['Heavenfall Edge', '#60a5fa', '#fff1c1', 84],
      TITAN:   ['Worldbreaker', '#f97316', '#ffe8a3', 96],
      ONMYO:   ['Eclipse Sigil Orb', '#a855f7', '#f5e1ff', 20],
      MIKO:    ['Thunder God Mallet', '#facc15', '#fff7d1', 60],
      MAGE:    ['Starweaver Staff', '#22d3ee', '#e0fbff', 70],
      CLERIC:  ['Seraph Sunwand', '#fde047', '#ffffff', 50],
      WHIPPER: ['Dragon Lash', '#ef4444', '#ffd6a5', 40],
      GUNNER:  ['Nova Revolver', '#38bdf8', '#e0f2fe', 30],
      REAPER:  ['Abyss Harvester', '#4ade80', '#d1fae5', 70],
      FAN:     ['Celestial Crane Fan', '#fb7185', '#ffe4e6', 26]
    };
    function isGachaWeapon(cls, i) { return i === GACHA_WEAPON_STYLE && !!GACHA_WEAPONS[cls]; }
    function _gwSpark(ctx, x, y, r, col, a) {
      ctx.globalAlpha = a; ctx.fillStyle = col; ctx.beginPath();
      ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r); ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill();
    }
    function _gwDraw(cls, ctx, trim, glow, t, ink, slash) {
      const [, aura, metal, len] = GACHA_WEAPONS[cls];
      const base = () => { const s = _weaponSkin; _weaponSkin = 0; try { drawClassWeapon(ctx, cls, metal, aura, t, ink, slash); } finally { _weaponSkin = s; } };
      const pulse = 0.5 + 0.5 * Math.sin(t * 0.08);
      ctx.save(); ctx.shadowColor = aura; ctx.shadowBlur = 9 + pulse * 6 + (slash ? 6 : 0); base(); ctx.restore();
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.16 + 0.16 * pulse;
      const cap = typeof _gunMuzzleCapture !== 'undefined' ? _gunMuzzleCapture : null;
      if (cap) _gunMuzzleCapture = null; // the muzzle was already captured by the first pass
      try { base(); } finally { if (cap) _gunMuzzleCapture = cap; }
      ctx.restore();
      ctx.save();
      for (let k = 0; k < 6; k++) { // sparkles drifting along the weapon
        const u = ((t * 0.006 + k / 6) % 1), x = 6 + u * len, y = Math.sin(t * 0.05 + k * 2.1) * 5;
        _gwSpark(ctx, x, y, 1.1 + (k % 3) * 0.6, k % 2 ? '#ffffff' : aura, Math.sin(u * Math.PI) * 0.95);
      }
      ctx.restore();
    }
    for (const cls of Object.keys(GACHA_WEAPONS)) {
      if (!WEAPON_SKINS[cls] || !WEAPON_SKIN_NAMES[cls]) continue;
      while (WEAPON_SKINS[cls].length < GACHA_WEAPON_STYLE - 1) WEAPON_SKINS[cls].push(null);
      WEAPON_SKINS[cls][GACHA_WEAPON_STYLE - 1] = (ctx, trim, glow, t, ink, slash) => _gwDraw(cls, ctx, trim, glow, t, ink, slash);
      WEAPON_SKIN_NAMES[cls][GACHA_WEAPON_STYLE] = GACHA_WEAPONS[cls][0];
    }
