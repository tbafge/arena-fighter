    // ============================================================================
    // 12QB. GACHA WEAPONS: one per class, won from the Weapon Wheel (never sold, never used by bots).
    //   Each has its OWN design (not a recolour), drawn in the same weapon frame as the class's other styles
    //   (grip at the hand, weapon along +x, same length / pistol muzzle), plus a soft aura glow and sparkles.
    //   It is weapon style index 3 (WEAPON_SKIN_NAMES[cls][3]); item id 'gacha:weapon:<CLASS>:3'.
    // ============================================================================
    const GACHA_WEAPON_STYLE = 3;
    const GACHA_WEAPONS = {      // name, aura colour, length along the weapon (sparkles)
      KENSEI:  ['Heavenfall Edge', '#60a5fa', 84],
      TITAN:   ['Worldbreaker', '#f97316', 92],
      ONMYO:   ['Eclipse Sigil Orb', '#a855f7', 0],
      MIKO:    ['Thunder God Mallet', '#facc15', 60],
      MAGE:    ['Stormrend Staff', '#22d3ee', 66],
      CLERIC:  ['Seraph Sunwand', '#fde047', 46],
      WHIPPER: ['Dragon Lash', '#ef4444', 0],
      GUNNER:  ['Nova Revolver', '#38bdf8', 24],
      REAPER:  ['Abyss Harvester', '#4ade80', 66],
      FAN:     ['Celestial Crane Fan', '#fb7185', 0]
    };
    function isGachaWeapon(cls, i) { return i === GACHA_WEAPON_STYLE && !!GACHA_WEAPONS[cls]; }
    const _GW_TAU = Math.PI * 2;
    function _gwSpark(ctx, x, y, r, col, a) {
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = col; ctx.beginPath();
      ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r); ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill(); ctx.restore();
    }
    function _gwSparkles(ctx, t, len, aura, x0 = 6, spread = 5) {
      for (let k = 0; k < 6; k++) {
        const u = ((t * 0.006 + k / 6) % 1);
        _gwSpark(ctx, x0 + u * len, Math.sin(t * 0.05 + k * 2.1) * spread, 1.1 + (k % 3) * 0.6, k % 2 ? '#ffffff' : aura, Math.sin(u * Math.PI) * 0.95);
      }
    }
    function _gwGlow(ctx, aura, t, slash, fn) { // draw fn() with a pulsing aura glow
      ctx.save(); ctx.shadowColor = aura; ctx.shadowBlur = 8 + (0.5 + 0.5 * Math.sin(t * 0.08)) * 6 + (slash ? 6 : 0); fn(); ctx.restore();
    }
    function _gwGrip(ctx, x0, x1, h, col, band, ink) { // wrapped grip from x0 to x1
      ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x0, -h, x1 - x0, h * 2, 1.3); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.roundRect(x0, -h, x1 - x0, h * 2, 1.3); ctx.clip(); _wrapBands(ctx, x0, x1, 2.6, band, h * 1.25); ctx.restore();
      ctx.strokeStyle = ink; ctx.lineWidth = 1.15; ctx.beginPath(); ctx.roundRect(x0, -h, x1 - x0, h * 2, 1.3); ctx.stroke();
    }
    const _GW_GOLD = '#f5d77a', _GW_WHITE = '#f8fafc';

    const GACHA_WEAPON_DRAW = {
      // ---- Heavenfall Edge: crystal blade with a glowing core, feathered wing guard, star shards past the tip
      KENSEI(ctx, t, ink, slash, aura) {
        ctx.save(); ctx.translate(7, 0); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        _gwGrip(ctx, -10, 5.2, 2.35, _GW_WHITE, '#93c5fd', ink);
        ctx.fillStyle = _metalGrad(ctx, 0, -3, 0, 3, _GW_GOLD); ctx.beginPath(); ctx.arc(-11.4, 0, 2.6, 0, _GW_TAU); ctx.fill(); ctx.stroke();
        _gwGlow(ctx, aura, t, slash, () => { // wing guard: feathers fanning up and down
          for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
            ctx.save(); ctx.translate(7.5, 0); ctx.rotate(s * (0.35 + k * 0.32));
            ctx.fillStyle = k % 2 ? _GW_WHITE : '#dbeafe';
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-2.2, s * -5, -1.2 - k * 0.6, s * -(10 - k * 1.2)); ctx.quadraticCurveTo(1.6, s * -5, 1.6, 0); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = ink; ctx.lineWidth = 0.55; ctx.stroke(); ctx.restore();
          }
        });
        ctx.fillStyle = _metalGrad(ctx, 0, -3.5, 0, 3.5, _GW_GOLD); ctx.beginPath(); ctx.roundRect(5.6, -3.4, 4.4, 6.8, 1.2); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.stroke();
        const blade = new Path2D();
        blade.moveTo(10, -2.6); blade.lineTo(70, -3.0); blade.lineTo(80, 0); blade.lineTo(70, 3.0); blade.lineTo(10, 2.6); blade.closePath();
        _gwGlow(ctx, aura, t, slash, () => {
          const bg = ctx.createLinearGradient(0, -3, 0, 3); bg.addColorStop(0, 'rgba(219,234,254,0.95)'); bg.addColorStop(0.5, 'rgba(147,197,253,0.85)'); bg.addColorStop(1, 'rgba(59,130,246,0.9)');
          ctx.fillStyle = bg; ctx.fill(blade);
        });
        ctx.save(); ctx.clip(blade);
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.1; ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 0.1);
        ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(76, 0); ctx.stroke(); ctx.globalAlpha = 1;
        ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 0.4;
        ctx.beginPath(); for (let x = 16; x < 68; x += 9) { ctx.moveTo(x, -2.6); ctx.lineTo(x + 4, 0); ctx.lineTo(x, 2.6); } ctx.stroke();
        _glint(ctx, t, 10, 80, -4, 8);
        ctx.restore();
        ctx.strokeStyle = ink; ctx.lineWidth = 1.1; ctx.stroke(blade);
        for (let k = 0; k < 3; k++) { // floating shards past the tip
          const x = 84 + k * 5.5, y = Math.sin(t * 0.08 + k) * 1.2;
          ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.02 + k);
          ctx.fillStyle = '#dbeafe'; ctx.beginPath(); ctx.moveTo(0, -1.8 + k * 0.3); ctx.lineTo(1.2, 0); ctx.lineTo(0, 1.8 - k * 0.3); ctx.lineTo(-1.2, 0); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 0.4; ctx.stroke(); ctx.restore();
        }
        _wsEdgeGlow(ctx, aura, slash, () => { ctx.moveTo(10, 2.6); ctx.lineTo(70, 3.0); ctx.lineTo(80, 0); });
        ctx.restore();
      },
      // ---- Worldbreaker: obsidian slab with a ringed molten planet set in a hole near the tip, lava cracks
      TITAN(ctx, t, ink, slash, aura) {
        ctx.save(); ctx.translate(7, 0); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        _gwGrip(ctx, -23, 0, 2.9, '#1c1917', '#9a3412', ink);
        ctx.fillStyle = _metalGrad(ctx, 0, -4, 0, 4, _GW_GOLD); ctx.beginPath(); ctx.moveTo(-23, -3.6); ctx.lineTo(-29, 0); ctx.lineTo(-23, 3.6); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(5, -8); ctx.lineTo(5, 8); ctx.lineTo(0, 12); ctx.lineTo(2, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        const blade = new Path2D();
        blade.moveTo(5, -8); blade.lineTo(60, -12); blade.lineTo(82, -12); blade.quadraticCurveTo(93, -8, 92, 0); blade.lineTo(84, 9); blade.lineTo(5, 7); blade.closePath();
        const hole = new Path2D(); hole.arc(74, -1.5, 6.2, 0, _GW_TAU);
        _gwGlow(ctx, aura, t, slash, () => {
          const bg = ctx.createLinearGradient(0, -12, 0, 9); bg.addColorStop(0, '#44403c'); bg.addColorStop(0.5, '#1c1917'); bg.addColorStop(1, '#0c0a09');
          ctx.fillStyle = bg; ctx.fill(blade);
        });
        ctx.save(); ctx.clip(blade);
        ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 0.9; ctx.globalAlpha = 0.65 + 0.35 * Math.sin(t * 0.09);
        ctx.beginPath(); ctx.moveTo(8, 2); ctx.lineTo(22, -3); ctx.lineTo(30, 3); ctx.lineTo(44, -5); ctx.lineTo(54, 1); ctx.lineTo(66, -6);
        ctx.moveTo(30, 3); ctx.lineTo(36, 6); ctx.moveTo(44, -5); ctx.lineTo(48, -10); ctx.stroke(); ctx.globalAlpha = 1;
        _glint(ctx, t, 5, 92, -12, 21);
        ctx.restore();
        ctx.strokeStyle = _GW_GOLD; ctx.lineWidth = 1.0; ctx.beginPath(); ctx.moveTo(6, 6.2); ctx.lineTo(83.5, 8.2); ctx.lineTo(91.2, 0); ctx.stroke();
        ctx.strokeStyle = ink; ctx.lineWidth = 1.4; ctx.stroke(blade);
        // the planet: molten core + tilted ring
        ctx.fillStyle = '#0c0a09'; ctx.fill(hole); ctx.stroke(hole);
        _gwGlow(ctx, aura, t, slash, () => {
          const pg = ctx.createRadialGradient(72.5, -3, 0.5, 74, -1.5, 4.6); pg.addColorStop(0, '#fff7ed'); pg.addColorStop(0.4, '#fdba74'); pg.addColorStop(1, '#c2410c');
          ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(74, -1.5, 4.2, 0, _GW_TAU); ctx.fill();
        });
        ctx.strokeStyle = _GW_GOLD; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.ellipse(74, -1.5, 8.2, 2.2, -0.35 + Math.sin(t * 0.03) * 0.1, 0, _GW_TAU); ctx.stroke();
        ctx.restore();
      },
      // ---- Eclipse Sigil Orb: a black sun with a burning corona, a turning sigil circle and orbiting talismans
      ONMYO(ctx, t, ink, slash, aura) {
        const hx = 14 + Math.cos(t * 0.12) * 2.5, hy = 2 + Math.sin(t * 0.15) * 3.0;
        ctx.save(); ctx.translate(hx, hy); ctx.scale(slash ? 0.6 : 1, slash ? 0.6 : 1);
        const spin = t * 0.02;
        ctx.save(); ctx.rotate(-spin); ctx.strokeStyle = 'rgba(216,180,254,0.85)'; ctx.lineWidth = 0.6;
        ctx.beginPath(); ctx.arc(0, 0, 13, 0, _GW_TAU); ctx.arc(0, 0, 11, 0, _GW_TAU); ctx.stroke();
        ctx.beginPath(); for (let k = 0; k < 6; k++) { const a = k * _GW_TAU / 6, b = a + _GW_TAU / 3; ctx.moveTo(Math.cos(a) * 11, Math.sin(a) * 11); ctx.lineTo(Math.cos(b) * 11, Math.sin(b) * 11); } ctx.stroke();
        ctx.restore();
        _gwGlow(ctx, aura, t, slash, () => { // corona flames
          ctx.fillStyle = '#c084fc';
          ctx.beginPath(); for (let k = 0; k < 16; k++) { const a = k * _GW_TAU / 16 + spin, r = 8.6 + (k % 2 ? 0 : 2.4 + Math.sin(t * 0.2 + k) * 0.8); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill();
        });
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, 7.6, 0, _GW_TAU); ctx.fill();
        ctx.fillStyle = '#0b0614'; ctx.beginPath(); ctx.arc(0.8, -0.4, 7.0, 0, _GW_TAU); ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(0, 0, 7.6, 0, _GW_TAU); ctx.stroke();
        for (let k = 0; k < 3; k++) { // ofuda talismans orbiting
          const a = spin * 2 + k * _GW_TAU / 3, x = Math.cos(a) * 16, y = Math.sin(a) * 6;
          ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(a) * 0.3);
          ctx.fillStyle = '#fef3c7'; ctx.fillRect(-1.6, -4, 3.2, 8); ctx.strokeStyle = ink; ctx.lineWidth = 0.5; ctx.strokeRect(-1.6, -4, 3.2, 8);
          ctx.strokeStyle = '#7c3aed'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(0, 3); ctx.moveTo(-1, -1); ctx.lineTo(1, -1); ctx.moveTo(-1, 1.2); ctx.lineTo(1, 1.2); ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      },
      // ---- Thunder God Mallet: twin taiko head with tomoe, a ring of thunder drums behind it, crackling bolts
      MIKO(ctx, t, ink, slash, aura) {
        ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        _gwGrip(ctx, -24, 40, 2.4, '#1e293b', '#facc15', ink);
        ctx.fillStyle = _metalGrad(ctx, 0, -3.6, 0, 3.6, _GW_GOLD); ctx.beginPath(); ctx.roundRect(-26, -3.6, 4.5, 7.2, 0.8); ctx.fill(); ctx.stroke();
        ctx.translate(50, 0);
        ctx.save(); ctx.rotate(t * 0.01); // ring of small drums behind the head
        ctx.strokeStyle = _GW_GOLD; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0, 0, 22, 0, _GW_TAU); ctx.stroke();
        for (let k = 0; k < 8; k++) { const a = k * _GW_TAU / 8; ctx.fillStyle = '#b91c1c'; ctx.beginPath(); ctx.arc(Math.cos(a) * 22, Math.sin(a) * 22, 2.8, 0, _GW_TAU); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 0.6; ctx.stroke();
          ctx.fillStyle = _GW_GOLD; ctx.beginPath(); ctx.arc(Math.cos(a) * 22, Math.sin(a) * 22, 1.0, 0, _GW_TAU); ctx.fill(); }
        ctx.restore();
        _gwGlow(ctx, aura, t, slash, () => {
          ctx.fillStyle = _metalGrad(ctx, -12, -20, 12, 20, '#7f1d1d'); ctx.beginPath(); ctx.roundRect(-11, -19, 22, 38, 5); ctx.fill();
        });
        ctx.strokeStyle = ink; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.roundRect(-11, -19, 22, 38, 5); ctx.stroke();
        ctx.fillStyle = _GW_WHITE; ctx.beginPath(); ctx.ellipse(0, 0, 8.6, 13.5, 0, 0, _GW_TAU); ctx.fill(); ctx.stroke(); // drum skin
        ctx.fillStyle = _GW_GOLD; for (const y of [-17, 17]) for (let x = -8; x <= 8; x += 4) { ctx.beginPath(); ctx.arc(x, y, 0.8, 0, _GW_TAU); ctx.fill(); }
        ctx.fillStyle = '#b91c1c'; // mitsudomoe
        for (let k = 0; k < 3; k++) { ctx.save(); ctx.rotate(k * _GW_TAU / 3 + t * 0.02); ctx.beginPath(); ctx.arc(0, -3.4, 2.6, 0, _GW_TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(2.6, -3.4); ctx.quadraticCurveTo(3.6, 1.6, -1.8, 3.6); ctx.quadraticCurveTo(1.2, 0.6, -2.6, -3.4); ctx.fill(); ctx.restore(); }
        if ((Math.floor(t / 6) % 3) !== 0) { // crackling bolts
          ctx.save(); ctx.shadowColor = aura; ctx.shadowBlur = 6; ctx.strokeStyle = '#fef9c3'; ctx.lineWidth = 0.8;
          ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(11, s * 10); ctx.lineTo(16, s * 13); ctx.lineTo(14, s * 16); ctx.lineTo(19, s * 21); } ctx.stroke(); ctx.restore();
        }
        ctx.restore();
      },
      // ---- Stormrend Staff: obsidian shaft split by glowing storm cracks, iron bands, a spiked pommel; the head is three
      // curved iron talons clutching a jagged floating storm crystal, with lightning arcing between the talons
      MAGE(ctx, t, ink, slash, aura) {
        ctx.save(); ctx.lineJoin = 'miter'; ctx.lineCap = 'round';
        const iron = '#3f3f46', ironL = '#a1a1aa';
        // spiked pommel
        ctx.fillStyle = _metalGrad(ctx, -32, -3, -26, 3, ironL); ctx.beginPath(); ctx.moveTo(-26, -2.6); ctx.lineTo(-33.5, 0); ctx.lineTo(-26, 2.6); ctx.closePath(); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.stroke();
        // obsidian shaft
        const sg = ctx.createLinearGradient(0, -2.2, 0, 2.2); sg.addColorStop(0, '#3b3b4a'); sg.addColorStop(0.5, '#18181f'); sg.addColorStop(1, '#09090c');
        ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(-26, -2.1); ctx.lineTo(48, -2.5); ctx.lineTo(48, 2.5); ctx.lineTo(-26, 2.1); ctx.closePath(); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 1.2; ctx.stroke();
        // glowing storm cracks running up the shaft
        const fl = 0.6 + 0.4 * Math.sin(t * 0.13);
        _gwGlow(ctx, aura, t, slash, () => {
          ctx.strokeStyle = aura; ctx.globalAlpha = 0.7 + 0.3 * fl; ctx.lineWidth = 0.6; ctx.beginPath();
          ctx.moveTo(-20, 0.6); ctx.lineTo(-12, -0.9); ctx.lineTo(-5, 0.8); ctx.lineTo(4, -0.7); ctx.lineTo(12, 1.0); ctx.lineTo(22, -0.8); ctx.lineTo(31, 0.7); ctx.lineTo(41, -1.0); ctx.lineTo(47, 0.2);
          ctx.moveTo(4, -0.7); ctx.lineTo(7, -2.0); ctx.moveTo(22, -0.8); ctx.lineTo(25, 1.9); ctx.stroke(); ctx.globalAlpha = 1;
        });
        // iron bands with rivets
        for (const x of [-22, 2, 30]) {
          ctx.fillStyle = _metalGrad(ctx, x, -3, x + 3, 3, iron); ctx.beginPath(); ctx.moveTo(x, -3.0); ctx.lineTo(x + 3.2, -3.4); ctx.lineTo(x + 3.2, 3.4); ctx.lineTo(x, 3.0); ctx.closePath(); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 0.7; ctx.stroke();
          ctx.fillStyle = ironL; ctx.beginPath(); ctx.arc(x + 1.6, 0, 0.5, 0, _GW_TAU); ctx.fill();
        }
        // collar where the talons grow out
        ctx.fillStyle = _metalGrad(ctx, 46, -4, 52, 4, iron); ctx.beginPath(); ctx.moveTo(46, -3.0); ctx.lineTo(52, -4.6); ctx.lineTo(53.5, 0); ctx.lineTo(52, 4.6); ctx.lineTo(46, 3.0); ctx.closePath(); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.stroke();
        ctx.translate(62, 0);
        // three talons curling round the crystal (top, bottom, and a short back one)
        const talon = (sgn, len) => {
          ctx.beginPath(); ctx.moveTo(-9.5, sgn * 2.4);
          ctx.quadraticCurveTo(-6, sgn * (len + 4), 4, sgn * (len + 1)); ctx.lineTo(7.5, sgn * (len - 3.6));          // hooked tip
          ctx.quadraticCurveTo(2, sgn * (len - 1.2), -5.6, sgn * 1.2); ctx.closePath();
          ctx.fillStyle = _metalGrad(ctx, -8, sgn * len, 6, 0, ironL); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(-7, sgn * 3.2); ctx.quadraticCurveTo(-4.4, sgn * (len + 1.6), 3.4, sgn * (len - 0.2)); ctx.stroke();
        };
        talon(-1, 11); talon(1, 11);
        // jagged storm crystal, floating and slowly turning
        const cy = Math.sin(t * 0.09) * 0.8, rot = Math.sin(t * 0.04) * 0.18;
        ctx.save(); ctx.translate(0, cy); ctx.rotate(rot);
        const shard = new Path2D(); shard.moveTo(10.5, 0); shard.lineTo(3, -3.2); shard.lineTo(1.2, -6.8); shard.lineTo(-2.6, -2.6); shard.lineTo(-6, -1.2); shard.lineTo(-4.2, 1.6); shard.lineTo(-1.6, 6.0); shard.lineTo(2.4, 3.0); shard.closePath();
        const cg = ctx.createLinearGradient(-6, -6, 10, 6); cg.addColorStop(0, shadeHexColor(aura, -0.45)); cg.addColorStop(0.45, shadeHexColor(aura, 0.25)); cg.addColorStop(0.6, shadeHexColor(aura, 0.8)); cg.addColorStop(1, shadeHexColor(aura, -0.55));
        _gwGlow(ctx, aura, t, slash, () => { ctx.fillStyle = cg; ctx.fill(shard); });
        ctx.strokeStyle = ink; ctx.lineWidth = 0.8; ctx.stroke(shard);
        ctx.strokeStyle = shadeHexColor(aura, 0.85); ctx.lineWidth = 0.45; ctx.beginPath(); ctx.moveTo(-2.6, -2.6); ctx.lineTo(2.4, 3.0); ctx.moveTo(3, -3.2); ctx.lineTo(2.4, 3.0); ctx.stroke();
        ctx.restore();
        // lightning arcing between the talon tips through the crystal (re-rolls every few frames)
        const seed = Math.floor(t / 4);
        const jit = k => (Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453) % 1;
        _gwGlow(ctx, aura, t, slash, () => {
          ctx.strokeStyle = shadeHexColor(aura, 0.8); ctx.lineWidth = 0.7; ctx.globalAlpha = 0.55 + 0.45 * fl;
          ctx.beginPath(); ctx.moveTo(5.5, -9.5);
          for (let k = 1; k < 6; k++) ctx.lineTo(5.5 + jit(k) * 4 - 1.5, -9.5 + k * 3.8);
          ctx.lineTo(5.5, 9.5); ctx.stroke(); ctx.globalAlpha = 1;
        });
        // a few storm sparks flicking off the crystal
        for (let k = 0; k < 3; k++) { const u = ((t * 0.02 + k / 3) % 1); _gwSpark(ctx, 6 + u * 10, (jit(k + 9) - 0.5) * 10 * u, 1.2, k % 2 ? '#ffffff' : aura, (1 - u) * 0.9); }
        ctx.restore();
      },
      // ---- Seraph Sunwand: white-gold wand, a sunburst of six wings round a radiant core, a floating halo
      CLERIC(ctx, t, ink, slash, aura) {
        ctx.save(); ctx.translate(-2, 0); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        ctx.fillStyle = _metalGrad(ctx, 0, -2, 0, 2, _GW_WHITE); ctx.beginPath(); ctx.roundRect(-6, -2.0, 40, 4.0, 1.5); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.strokeStyle = _GW_GOLD; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(32, 0); ctx.stroke();
        ctx.translate(40, 0);
        const spin = t * 0.008;
        _gwGlow(ctx, aura, t, slash, () => {
          for (let k = 0; k < 6; k++) {
            ctx.save(); ctx.rotate(spin + k * _GW_TAU / 6);
            ctx.fillStyle = k % 2 ? _GW_WHITE : '#fef9c3';
            ctx.beginPath(); ctx.moveTo(0, -3); ctx.quadraticCurveTo(6, -6, 14, -3.6); ctx.quadraticCurveTo(10, -1.6, 13, 0.6); ctx.quadraticCurveTo(7, 0.4, 0, 3); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = ink; ctx.lineWidth = 0.5; ctx.stroke(); ctx.restore();
          }
        });
        const cg = ctx.createRadialGradient(-1, -1, 0.4, 0, 0, 5); cg.addColorStop(0, '#ffffff'); cg.addColorStop(0.6, '#fde047'); cg.addColorStop(1, '#ca8a04');
        ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(0, 0, 4.8, 0, _GW_TAU); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 0.8; ctx.stroke();
        ctx.strokeStyle = _GW_GOLD; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(18 + Math.sin(t * 0.06), 0, 2.2, 7, 0, 0, _GW_TAU); ctx.stroke(); // halo ahead of the wand
        ctx.restore();
      },
      // ---- Abyss Harvester: black haft with soul-green runes, a twin crescent blade, ghost-fire at the joint
      REAPER(ctx, t, ink, slash, aura) {
        ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        _gwGrip(ctx, -20, 58, 2.2, '#0f0f14', '#14532d', ink);
        ctx.fillStyle = '#4ade80'; for (let x = -14; x < 52; x += 10) { ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 0.1 + x); ctx.fillRect(x, -0.6, 3, 1.2); } ctx.globalAlpha = 1;
        // same placement as the other scythe styles: the blade hangs off the head and curls back toward the wielder
        const outer = _crescentPath(44, 19, 22, 35, 13, 19.5), inner = _crescentPath(45, 21, 15, 37, 16, 13.5);
        ctx.save();
        _gwGlow(ctx, aura, t, slash, () => {
          const bg = ctx.createLinearGradient(40, -6, 60, 40); bg.addColorStop(0, '#d1fae5'); bg.addColorStop(0.4, '#1f2937'); bg.addColorStop(1, '#030712');
          ctx.fillStyle = bg; ctx.fill(outer);
        });
        ctx.strokeStyle = ink; ctx.lineWidth = 1.1; ctx.stroke(outer);
        ctx.fillStyle = 'rgba(74,222,128,0.85)'; ctx.fill(inner); ctx.strokeStyle = ink; ctx.lineWidth = 0.6; ctx.stroke(inner);
        ctx.restore();
        ctx.fillStyle = _metalGrad(ctx, 0, -4, 0, 4, '#9ca3af'); ctx.beginPath(); ctx.roundRect(52, -3.8, 8, 7.6, 2); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.stroke();
        for (let k = 0; k < 3; k++) { // ghost-fire
          const y = -5 - k * 3 - ((t * 0.3 + k * 4) % 6), a = 1 - ((t * 0.3 + k * 4) % 6) / 6;
          ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#86efac'; ctx.beginPath(); ctx.ellipse(56 + Math.sin(t * 0.2 + k) * 1.5, y, 1.6, 2.6, 0, 0, _GW_TAU); ctx.fill(); ctx.restore();
        }
        ctx.restore();
      }
    };

    // ---- Dragon Lash (whip): dragon-head guard, red-gold scale links, a flame tail blade at the tip
    function _gwWhip(ctx, trim, glow, ink, activeSlash, cp1x, cp1y, cp2x, cp2y, tipX, tipY, segCount, showCrackTip, t) {
      const aura = GACHA_WEAPONS.WHIPPER[1];
      const P = (u) => { const iu = 1 - u; return [iu * iu * iu * 5.5 + 3 * iu * iu * u * cp1x + 3 * iu * u * u * cp2x + u * u * u * tipX, 3 * iu * iu * u * cp1y + 3 * iu * u * u * cp2y + u * u * u * tipY]; };
      const D = (u) => { const iu = 1 - u; return [3 * iu * iu * (cp1x - 5.5) + 6 * iu * u * (cp2x - cp1x) + 3 * u * u * (tipX - cp2x), 3 * iu * iu * cp1y + 6 * iu * u * (cp2y - cp1y) + 3 * u * u * (tipY - cp2y)]; };
      ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      _gwGrip(ctx, -14, 4, 2.6, '#450a0a', _GW_GOLD, ink);
      ctx.fillStyle = _metalGrad(ctx, 0, -5, 0, 5, _GW_GOLD); // dragon head guard
      ctx.beginPath(); ctx.moveTo(2, -4.6); ctx.lineTo(8, -5.4); ctx.lineTo(10.5, -2); ctx.lineTo(7.6, 0); ctx.lineTo(10.5, 2); ctx.lineTo(8, 5.4); ctx.lineTo(2, 4.6); ctx.closePath(); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.stroke();
      ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(6, -2.4, 0.8, 0, _GW_TAU); ctx.arc(6, 2.4, 0.8, 0, _GW_TAU); ctx.fill();
      _gwGlow(ctx, aura, t, activeSlash, () => {
        ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = activeSlash ? 2.6 : 2.1; ctx.beginPath(); ctx.moveTo(5.5, 0); ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, tipX, tipY); ctx.stroke();
      });
      const n = Math.max(8, segCount * 2 + 2);
      for (let s = 1; s <= n; s++) {
        const u = s / (n + 1), [x, y] = P(u), [dx, dy] = D(u), sz = (activeSlash ? 2.7 : 2.3) * (1 - u * 0.45);
        ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(dy, dx));
        ctx.fillStyle = s % 2 ? '#dc2626' : _GW_GOLD;
        ctx.beginPath(); ctx.moveTo(-sz, -sz * 0.8); ctx.lineTo(sz, 0); ctx.lineTo(-sz, sz * 0.8); ctx.quadraticCurveTo(-sz * 0.4, 0, -sz, -sz * 0.8); ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = 0.5; ctx.stroke(); ctx.restore();
      }
      const [dx, dy] = D(1);
      ctx.save(); ctx.translate(tipX, tipY); ctx.rotate(Math.atan2(dy, dx));
      _gwGlow(ctx, aura, t, activeSlash, () => {
        ctx.fillStyle = '#fb923c'; ctx.beginPath(); ctx.moveTo(-2, -3); ctx.quadraticCurveTo(4, -4.4, 8, 0); ctx.quadraticCurveTo(4, 4.4, -2, 3); ctx.quadraticCurveTo(1, 0, -2, -3); ctx.fill();
      });
      ctx.fillStyle = '#fef3c7'; ctx.beginPath(); ctx.moveTo(0, -1.2); ctx.quadraticCurveTo(3.6, -1.4, 5.6, 0); ctx.quadraticCurveTo(3.6, 1.4, 0, 1.2); ctx.fill();
      ctx.restore();
      if (showCrackTip) _gwSpark(ctx, tipX, tipY, 4, '#fde68a', 0.9);
      ctx.restore();
    }
    // ---- Nova Revolver: white-gold revolver, glowing star cylinder, fin-shaped barrel shroud (muzzle stays at 23, -6.8)
    function _gwPistol(ctx, trim, glow, ink, t) {
      const aura = GACHA_WEAPONS.GUNNER[1];
      ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.fillStyle = '#e2e8f0'; // grip with a gold star inlay
      ctx.beginPath(); ctx.moveTo(-4.6, -4.2); ctx.lineTo(2.8, -4.2); ctx.quadraticCurveTo(1.4, 2, 1.0, 7.6); ctx.quadraticCurveTo(-2.8, 9, -6.0, 7.4); ctx.quadraticCurveTo(-5.0, 2, -4.6, -4.2); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = ink; ctx.lineWidth = 1.0; ctx.stroke();
      _gwSpark(ctx, -2.2, 2.6, 2.0, _GW_GOLD, 1);
      ctx.strokeStyle = _GW_GOLD; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(3.8, -2.6, 2.4, 0.1, Math.PI * 0.95); ctx.stroke();
      _gwGlow(ctx, aura, t, false, () => { // barrel shroud with fins
        const w = ctx.createLinearGradient(0, -11, 0, -4); w.addColorStop(0, '#ffffff'); w.addColorStop(1, '#94a3b8');
        ctx.fillStyle = w; ctx.beginPath(); ctx.moveTo(-6, -9.4); ctx.lineTo(4, -9.6); ctx.lineTo(8, -12.4); ctx.lineTo(10, -9.8); ctx.lineTo(20, -9.6); ctx.lineTo(23.2, -8.2); ctx.lineTo(23.2, -5.4); ctx.lineTo(20, -4.0); ctx.lineTo(-5, -4.0); ctx.lineTo(-6.6, -6.2); ctx.closePath(); ctx.fill();
      });
      ctx.strokeStyle = ink; ctx.lineWidth = 1.0; ctx.stroke();
      ctx.strokeStyle = _GW_GOLD; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(-5, -6.6); ctx.lineTo(22, -6.6); ctx.stroke();
      const pulse = 0.6 + 0.4 * Math.sin(t * 0.18); // star cylinder
      ctx.save(); ctx.translate(2.4, -6.8); ctx.rotate(t * 0.04);
      ctx.fillStyle = '#0c4a6e'; ctx.beginPath(); ctx.arc(0, 0, 3.4, 0, _GW_TAU); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 0.7; ctx.stroke();
      ctx.globalAlpha = pulse; _gwSpark(ctx, 0, 0, 2.8, '#7dd3fc', 1); ctx.restore();
      ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(23.0, -6.8, 0.9, 0, _GW_TAU); ctx.fill();
      ctx.restore();
    }
    // ---- Celestial Crane Fan: white crane-feather leaves with black tips, a red crown jewel, gold ribs
    function _gwFan(ctx, trim, glow, t, ink, slash) {
      if (slash && slash.classId === 'FAN') { const prog = 1 - slash.life / slash.maxLife; if (prog > 0.08 && prog < 0.92) return; }
      const aura = GACHA_WEAPONS.FAN[1];
      ctx.save(); ctx.translate(4, 0);
      _gwGrip(ctx, -8, 4, 1.8, '#f8fafc', '#e11d48', ink);
      const _closed = typeof _poseWeapon !== 'undefined' && _poseWeapon && _poseWeapon.fanClosed; // idle pose: folded shut
      ctx.translate(3, 0); ctx.rotate(_closed ? 0 : -0.15 + Math.sin(t * 0.05) * 0.05);
      const N = 9, R = 26, a0 = _closed ? -0.07 : -1.05, a1 = _closed ? 0.07 : 1.05;
      _gwGlow(ctx, aura, t, slash, () => {
        for (let k = 0; k < N; k++) {
          const a = a0 + (a1 - a0) * k / (N - 1);
          ctx.save(); ctx.rotate(a);
          ctx.fillStyle = _GW_WHITE; ctx.beginPath(); ctx.moveTo(2, 0); ctx.quadraticCurveTo(R * 0.6, -4.2, R + 2, 0); ctx.quadraticCurveTo(R * 0.6, 4.2, 2, 0); ctx.fill();
          ctx.restore();
        }
      });
      for (let k = 0; k < N; k++) {
        const a = a0 + (a1 - a0) * k / (N - 1);
        ctx.save(); ctx.rotate(a);
        ctx.beginPath(); ctx.moveTo(2, 0); ctx.quadraticCurveTo(R * 0.6, -4.2, R + 2, 0); ctx.quadraticCurveTo(R * 0.6, 4.2, 2, 0);
        ctx.save(); ctx.clip(); ctx.fillStyle = '#111827'; ctx.fillRect(R - 4, -5, 8, 10); ctx.restore();
        ctx.strokeStyle = ink; ctx.lineWidth = 0.5; ctx.stroke();
        ctx.strokeStyle = _GW_GOLD; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(1, 0); ctx.lineTo(R - 2, 0); ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = '#e11d48'; ctx.beginPath(); ctx.arc(0, 0, 2.6, 0, _GW_TAU); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 0.6; ctx.stroke();
      ctx.restore();
    }

    for (const cls of Object.keys(GACHA_WEAPONS)) {
      if (!WEAPON_SKIN_NAMES[cls]) continue;
      WEAPON_SKIN_NAMES[cls][GACHA_WEAPON_STYLE] = GACHA_WEAPONS[cls][0];
      const draw = GACHA_WEAPON_DRAW[cls];
      if (!draw && cls !== 'FAN') continue; // whip + pistol go through their own skin drawers (wrapped below)
      if (!WEAPON_SKINS[cls]) WEAPON_SKINS[cls] = [];
      while (WEAPON_SKINS[cls].length < GACHA_WEAPON_STYLE - 1) WEAPON_SKINS[cls].push(null);
      WEAPON_SKINS[cls][GACHA_WEAPON_STYLE - 1] = cls === 'FAN'
        ? (ctx, trim, glow, t, ink, slash) => _gwFan(ctx, trim, glow, t, ink, slash)
        : (ctx, trim, glow, t, ink, slash) => {
          const [, fixed, len] = GACHA_WEAPONS[cls];
          const aura = cls === 'MAGE' && glow && glow[0] === '#' ? glow : fixed;   // the Mage staff follows the chosen glow colour
          draw(ctx, t, ink, slash, aura);
          if (len) { ctx.save(); _gwSparkles(ctx, t, len, aura); ctx.restore(); }
        };
    }
    (function () {
      const whip = drawWhipSkin;
      drawWhipSkin = function (skin) { if (skin === GACHA_WEAPON_STYLE) return _gwWhip.apply(this, [].slice.call(arguments, 1)); return whip.apply(this, arguments); };
      const pistol = drawPistolSkin;
      drawPistolSkin = function (skin, ctx, trim, glow, ink, t) {
        if (skin !== GACHA_WEAPON_STYLE) return pistol.apply(this, arguments);
        _gwPistol(ctx, trim, glow, ink, t);
        ctx.save(); _gwSparkles(ctx, t, 18, GACHA_WEAPONS.GUNNER[1], 0, 3); ctx.restore();
      };
    })();
