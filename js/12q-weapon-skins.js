    // ============================================================================
    // 12Q. WEAPON STYLES: default + 2 alternate looks per class weapon (cosmetic only).
    //   cfg.weaponSkin = 0 (default), 1, 2. Every style keeps the original grip point at the hand, length,
    //   and (pistol) muzzle position, so swings, slash smears and projectiles still line up.
    //   _weaponSkin is set by the arm renderer right before the weapon is drawn.
    // ============================================================================
    let _weaponSkin = 0;

    const WEAPON_SKIN_NAMES = {
      KENSEI: ['Spirit Steel', 'Crimson Lacquer', 'Jade Imperial'],
      TITAN: ['Rune Zanbato', 'Obsidian Cleaver', 'Runebone Greatsword'],
      ONMYO: ['Spirit Orb', 'Lotus Orb', 'Caged Star'],
      MIKO: ['Shrine Hammer', 'Bronze Lion', 'Crystal Shard'],
      MAGE: ['Astral Crescent', 'Dragon Pearl', 'Moon Chimes'],
      CLERIC: ['Winged Halo', 'Sun Disc', 'Sakura Branch'],
      WHIPPER: ['Thorn Whip', 'Coin Chain', 'Bone Spine'],
      GUNNER: ['Rune Pistol', 'Ornate Flintlock', 'White Tech']
    };

    // shared bits
    function _wsGold(ctx, y0, y1, gold) { return _metalGrad(ctx, 0, y0, 0, y1, gold); }
    function _wsTassel(ctx, x, y, col, t) {
      const sw = Math.sin(t * 0.09) * 1.6;
      ctx.strokeStyle = shadeHexColor(col, -0.15); ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 3 + sw * 0.4, y + 3.9, x - 2.5 + sw, y + 7.9); ctx.stroke();
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(x - 3.6 + sw, y + 7.6); ctx.lineTo(x - 1.4 + sw, y + 7.6); ctx.lineTo(x - 0.8 + sw, y + 12); ctx.lineTo(x - 4.2 + sw, y + 12); ctx.closePath(); ctx.fill();
    }
    function _wsEdgeGlow(ctx, glow, active, draw) {
      ctx.save();
      ctx.shadowColor = glow; ctx.shadowBlur = active ? 8 : 4;
      ctx.strokeStyle = glow; ctx.lineWidth = active ? 1.3 : 0.9; ctx.globalAlpha = active ? 1 : 0.85;
      ctx.beginPath(); draw(); ctx.stroke();
      ctx.restore();
    }
    const _katanaBlade = () => {
      const p = new Path2D();
      p.moveTo(10.6, -2.3); p.quadraticCurveTo(46, -4.4, 80.5, -1.1); p.quadraticCurveTo(83.4, -0.4, 83.6, 0.2);
      p.quadraticCurveTo(80.5, 2.0, 76, 2.6); p.quadraticCurveTo(44, 0.7, 10.6, 2.2); p.closePath();
      return p;
    };

    const WEAPON_SKINS = {
      // ========================================================================
      KENSEI: [
        // 1: Crimson Lacquer — black blade with a red edge, gold dragon guard, red silk wrap
        (ctx, trim, glow, t, ink, slash) => {
          ctx.save(); ctx.translate(7, 0); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
          _wsTassel(ctx, -11, 0.6, '#dc2626', t);
          ctx.fillStyle = '#12101a'; ctx.beginPath(); ctx.roundRect(-10, -2.35, 15.2, 4.7, 1.3); ctx.fill();
          ctx.save(); ctx.beginPath(); ctx.roundRect(-10, -2.35, 15.2, 4.7, 1.3); ctx.clip(); _wrapBands(ctx, -10, 5, 2.6, '#b91c1c', 2.9); ctx.restore();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.15; ctx.beginPath(); ctx.roundRect(-10, -2.35, 15.2, 4.7, 1.3); ctx.stroke();
          ctx.fillStyle = _wsGold(ctx, -2.7, 2.7, trim); ctx.beginPath(); ctx.roundRect(-11.6, -2.7, 2.2, 5.4, 0.9); ctx.fill(); ctx.stroke();
          // dragon guard: horned gold shape
          ctx.fillStyle = _wsGold(ctx, -8, 8, trim);
          ctx.beginPath(); ctx.moveTo(5.6, -3); ctx.lineTo(4.4, -8.6); ctx.lineTo(7.4, -6.0); ctx.lineTo(9.6, -9.4); ctx.lineTo(9.0, -3); ctx.lineTo(9.0, 3); ctx.lineTo(9.6, 9.4); ctx.lineTo(7.4, 6.0); ctx.lineTo(4.4, 8.6); ctx.lineTo(5.6, 3); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.stroke();
          ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(7.3, 0, 1.1, 0, Math.PI * 2); ctx.fill();
          const blade = _katanaBlade();
          const bg = ctx.createLinearGradient(0, -4, 0, 2.6); bg.addColorStop(0, '#3a3346'); bg.addColorStop(0.5, '#1a1622'); bg.addColorStop(1, '#0c0a12');
          ctx.fillStyle = bg; ctx.fill(blade);
          ctx.save(); ctx.clip(blade);
          ctx.fillStyle = '#dc2626';
          ctx.beginPath(); ctx.moveTo(10.6, 3); for (let x = 10.6; x <= 84; x += 2) { const u = (x - 10.6) / 70; ctx.lineTo(x, 2.2 - 1.5 * Math.sin(u * Math.PI) - 0.7); } ctx.lineTo(84, 3); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(12, -1.6); ctx.quadraticCurveTo(46, -3.6, 78, -1.0); ctx.stroke();
          ctx.strokeStyle = 'rgba(220,38,38,0.6)'; ctx.lineWidth = 0.4;
          ctx.beginPath(); for (let x = 20; x < 70; x += 12) { ctx.moveTo(x, -1.4); ctx.lineTo(x + 3, -0.6); ctx.lineTo(x + 5.5, -1.8); } ctx.stroke();
          _glint(ctx, t, 10, 84, -5, 9);
          ctx.restore();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.2; ctx.stroke(blade);
          _wsEdgeGlow(ctx, '#ef4444', slash, () => { ctx.moveTo(11, 2.0); ctx.quadraticCurveTo(44, 0.5, 76, 2.4); ctx.quadraticCurveTo(80.5, 1.8, 83.4, 0.2); });
          ctx.restore();
        },
        // 2: Jade Imperial — translucent jade blade, gold cloud guard, white & gold grip
        (ctx, trim, glow, t, ink, slash) => {
          ctx.save(); ctx.translate(7, 0); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
          _wsTassel(ctx, -11, 0.6, trim, t);
          ctx.fillStyle = '#f4f1ea'; ctx.beginPath(); ctx.roundRect(-10, -2.35, 15.2, 4.7, 1.3); ctx.fill();
          ctx.save(); ctx.beginPath(); ctx.roundRect(-10, -2.35, 15.2, 4.7, 1.3); ctx.clip(); _wrapBands(ctx, -10, 5, 2.6, shadeHexColor(trim, -0.1), 3.4); ctx.restore();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.15; ctx.beginPath(); ctx.roundRect(-10, -2.35, 15.2, 4.7, 1.3); ctx.stroke();
          ctx.fillStyle = '#10b981'; ctx.beginPath(); ctx.arc(-11.2, 0, 2.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          // cloud guard: three gold lobes each side
          ctx.fillStyle = _wsGold(ctx, -8, 8, trim);
          ctx.beginPath();
          for (const s of [-1, 1]) { ctx.moveTo(7, 0); ctx.arc(6.4, s * 3.0, 2.1, 0, Math.PI * 2); ctx.moveTo(8.6, s * 6.0); ctx.arc(7.0, s * 6.2, 1.8, 0, Math.PI * 2); }
          ctx.fill();
          ctx.beginPath(); ctx.roundRect(5.4, -2.2, 3.4, 4.4, 1); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 0.7;
          ctx.beginPath(); for (const s of [-1, 1]) { ctx.arc(6.4, s * 3.0, 2.1, 0, Math.PI * 2); ctx.moveTo(8.8, s * 6.2); ctx.arc(7.0, s * 6.2, 1.8, 0, Math.PI * 2); } ctx.stroke();
          const blade = _katanaBlade();
          const jg = ctx.createLinearGradient(0, -4, 0, 2.6); jg.addColorStop(0, '#065f46'); jg.addColorStop(0.5, '#34d399'); jg.addColorStop(1, '#d1fae5');
          ctx.fillStyle = jg; ctx.fill(blade);
          ctx.save(); ctx.clip(blade);
          ctx.strokeStyle = 'rgba(6, 78, 59, 0.45)'; ctx.lineWidth = 0.4;
          ctx.beginPath(); for (let x = 16; x < 80; x += 9) { ctx.moveTo(x, -3); ctx.bezierCurveTo(x + 3, -1, x - 1, 0.5, x + 4, 2.5); } ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(40, -1.2, 22, 0.7, -0.02, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = trim; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(12, -0.4); ctx.quadraticCurveTo(30, -1.4, 40, -1.0); ctx.stroke();
          _glint(ctx, t, 10, 84, -5, 9);
          ctx.restore();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.2; ctx.stroke(blade);
          _wsEdgeGlow(ctx, glow, slash, () => { ctx.moveTo(11, 2.0); ctx.quadraticCurveTo(44, 0.5, 76, 2.4); ctx.quadraticCurveTo(80.5, 1.8, 83.4, 0.2); });
          ctx.restore();
        }
      ],
      // ========================================================================
      TITAN: [
        // 1: Obsidian Cleaver — glassy black blade with a jagged spine and a glowing edge
        (ctx, trim, glow, t, ink, slash) => {
          ctx.save(); ctx.translate(7, 0); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
          ctx.fillStyle = '#1a1420'; ctx.beginPath(); ctx.roundRect(-23, -2.9, 23, 5.8, 1.5); ctx.fill();
          ctx.save(); ctx.beginPath(); ctx.roundRect(-23, -2.9, 23, 5.8, 1.5); ctx.clip(); _wrapBands(ctx, -24, 0, 3.2, '#3b2f4a', 3.2); ctx.restore();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.roundRect(-23, -2.9, 23, 5.8, 1.5); ctx.stroke();
          ctx.fillStyle = '#2a2234'; ctx.beginPath(); ctx.moveTo(-23, -3.4); ctx.lineTo(-29, 0); ctx.lineTo(-23, 3.4); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#2a2234';
          ctx.beginPath(); ctx.moveTo(-0.5, -11); ctx.lineTo(5.5, -6); ctx.lineTo(5.5, 6); ctx.lineTo(-0.5, 11); ctx.lineTo(2.2, 0); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = trim; ctx.lineWidth = 0.9; ctx.stroke();
          const blade = new Path2D();
          blade.moveTo(5, -6.8);
          const spine = [[14, -9.6], [20, -7.6], [28, -11.0], [36, -8.2], [46, -11.6], [54, -8.6], [64, -11.2], [72, -8.8], [80, -10.0]];
          spine.forEach(([x, y]) => blade.lineTo(x, y));
          blade.lineTo(90, -1.0); blade.lineTo(80, 6.8); blade.lineTo(5, 5.2); blade.closePath();
          const bg = ctx.createLinearGradient(0, -11, 0, 7); bg.addColorStop(0, '#4b3d63'); bg.addColorStop(0.45, '#171221'); bg.addColorStop(1, '#0a0810');
          ctx.fillStyle = bg; ctx.fill(blade);
          ctx.save(); ctx.clip(blade);
          ctx.fillStyle = 'rgba(167, 139, 250, 0.25)';
          ctx.beginPath(); ctx.moveTo(10, -6); ctx.lineTo(60, -9); ctx.lineTo(70, -3); ctx.lineTo(20, -1); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 0.5;
          ctx.beginPath(); ctx.moveTo(18, -5); ctx.lineTo(30, -2); ctx.lineTo(44, -6); ctx.moveTo(50, -4); ctx.lineTo(62, -1); ctx.stroke();
          _glint(ctx, t, 5, 90, -12, 20);
          ctx.restore();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.4; ctx.stroke(blade);
          _wsEdgeGlow(ctx, glow, slash, () => { ctx.moveTo(6, 5.1); ctx.lineTo(80, 6.7); ctx.lineTo(89.5, -0.8); });
          ctx.restore();
        },
        // 2: Runebone Greatsword — carved bone blade with glowing cracks, vertebra grip
        (ctx, trim, glow, t, ink, slash) => {
          ctx.save(); ctx.translate(7, 0); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
          for (let k = 0; k < 5; k++) {
            const x = -22 + k * 4.6;
            ctx.fillStyle = '#e7dfcc'; ctx.beginPath(); ctx.ellipse(x + 2.2, 0, 2.3, 3.0, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = ink; ctx.lineWidth = 0.8; ctx.stroke();
            ctx.strokeStyle = '#a89a80'; ctx.lineWidth = 0.4; ctx.beginPath(); ctx.moveTo(x + 2.2, -2.4); ctx.lineTo(x + 2.2, 2.4); ctx.stroke();
          }
          ctx.fillStyle = '#d6cbb2'; ctx.beginPath(); ctx.arc(-25, 0, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.stroke();
          ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(-25, 0, 1.1, 0, Math.PI * 2); ctx.fill();
          // horn guard
          ctx.fillStyle = '#d6cbb2';
          ctx.beginPath(); ctx.moveTo(1, -2); ctx.quadraticCurveTo(-1, -9, 4, -12); ctx.quadraticCurveTo(3, -7, 6, -3); ctx.lineTo(6, 3); ctx.quadraticCurveTo(3, 7, 4, 12); ctx.quadraticCurveTo(-1, 9, 1, 2); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.0; ctx.stroke();
          const blade = new Path2D();
          blade.moveTo(5, -6.8); blade.quadraticCurveTo(40, -10, 80, -8.8); blade.lineTo(89, 0); blade.lineTo(78, 6.8); blade.quadraticCurveTo(40, 4.6, 5, 5.2); blade.closePath();
          const bg = ctx.createLinearGradient(0, -9, 0, 7); bg.addColorStop(0, '#f5efe0'); bg.addColorStop(0.55, '#d8ccb0'); bg.addColorStop(1, '#a8987a');
          ctx.fillStyle = bg; ctx.fill(blade);
          ctx.save(); ctx.clip(blade);
          ctx.strokeStyle = 'rgba(120, 100, 70, 0.4)'; ctx.lineWidth = 0.5;
          ctx.beginPath(); for (let x = 12; x < 84; x += 7) { ctx.moveTo(x, -7); ctx.quadraticCurveTo(x + 1.5, 0, x - 0.5, 6); } ctx.stroke();
          const pulse = 0.6 + 0.4 * Math.sin(t * 0.1);
          ctx.save(); ctx.shadowColor = glow; ctx.shadowBlur = 5;
          ctx.strokeStyle = glow; ctx.globalAlpha = pulse; ctx.lineWidth = 0.9;
          ctx.beginPath(); ctx.moveTo(10, -1); ctx.lineTo(22, -3.6); ctx.lineTo(30, 0.6); ctx.lineTo(42, -2.6); ctx.lineTo(50, 1.2); ctx.lineTo(62, -2.0); ctx.lineTo(72, 0.8); ctx.lineTo(82, -1.4);
          ctx.moveTo(30, 0.6); ctx.lineTo(33, 4.2); ctx.moveTo(50, 1.2); ctx.lineTo(48, -5.6); ctx.moveTo(62, -2.0); ctx.lineTo(66, 4.0);
          ctx.stroke(); ctx.restore();
          _glint(ctx, t, 5, 89, -10, 18);
          ctx.restore();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.4; ctx.stroke(blade);
          _wsEdgeGlow(ctx, glow, slash, () => { ctx.moveTo(6, 5.1); ctx.quadraticCurveTo(40, 4.5, 78, 6.7); ctx.lineTo(88.5, 0.2); });
          ctx.restore();
        }
      ],
      // ========================================================================
      ONMYO: [
        // 1: Lotus Orb — a glowing pearl cradled by slowly turning lotus petals
        (ctx, trim, glow, t, ink, slash) => {
          const hx = 14 + Math.cos(t * 0.12) * 2.5, hy = 2 + Math.sin(t * 0.15) * 3.0;
          ctx.save(); ctx.translate(hx, hy); ctx.scale(slash ? 0.55 : 1, slash ? 0.55 : 1);
          const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, 16);
          aura.addColorStop(0, 'rgba(255,255,255,0.9)'); aura.addColorStop(0.5, glow); aura.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = aura; ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
          const petal = (a, len, w, col, front) => {
            ctx.save(); ctx.rotate(a);
            ctx.fillStyle = col;
            ctx.beginPath(); ctx.moveTo(0, 2); ctx.quadraticCurveTo(w, -len * 0.5, 0, -len); ctx.quadraticCurveTo(-w, -len * 0.5, 0, 2); ctx.fill();
            ctx.strokeStyle = ink; ctx.lineWidth = 0.6; ctx.stroke();
            ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 0.4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -len * 0.75); ctx.stroke();
            ctx.restore();
          };
          const spin = t * 0.02;
          for (let k = 0; k < 6; k++) petal(spin + k * Math.PI / 3 + Math.PI / 6, 14, 4.6, '#f9a8d4', false);
          for (let k = 0; k < 6; k++) petal(spin + k * Math.PI / 3, 11, 3.8, '#fce7f3', true);
          const R = 5.6 + Math.sin(t * 0.18) * 0.4;
          const sg = ctx.createRadialGradient(-1.8, -2, 0.4, 0, 0, R);
          sg.addColorStop(0, '#ffffff'); sg.addColorStop(0.5, shadeHexColor(glow, 0.4)); sg.addColorStop(1, shadeHexColor(glow, -0.3));
          ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.1; ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.ellipse(-1.8, -2.2, 1.6, 0.9, -0.5, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = trim; ctx.lineWidth = 1.0; ctx.beginPath(); ctx.ellipse(0, 0, 9, 3.4, spin * 2, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        },
        // 2: Caged Star — a dark star core inside a gold armillary cage with orbiting moons
        (ctx, trim, glow, t, ink, slash) => {
          const hx = 14 + Math.cos(t * 0.12) * 2.5, hy = 2 + Math.sin(t * 0.15) * 3.0;
          ctx.save(); ctx.translate(hx, hy); ctx.scale(slash ? 0.55 : 1, slash ? 0.55 : 1);
          const R = 7.2;
          const halo = ctx.createRadialGradient(0, 0, R * 0.6, 0, 0, R * 2);
          halo.addColorStop(0, glow); halo.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = halo; ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.arc(0, 0, R * 2, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
          const core = ctx.createRadialGradient(-1.5, -1.5, 0.3, 0, 0, R);
          core.addColorStop(0, '#2e1065'); core.addColorStop(0.7, '#0b0614'); core.addColorStop(1, shadeHexColor(glow, -0.2));
          ctx.fillStyle = core; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
          ctx.save(); ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.clip();
          ctx.fillStyle = '#ffffff';
          for (let k = 0; k < 7; k++) { const a = k * 2.3 + t * 0.01, rr = (k * 1.7) % 6; ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.1 + k)); ctx.beginPath(); ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr, 0.45, 0, Math.PI * 2); ctx.fill(); }
          ctx.globalAlpha = 1; ctx.restore();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke();
          // gold cage: meridian & equator rings
          ctx.strokeStyle = _metalGrad(ctx, -R, -R, R, R, trim); ctx.lineWidth = 1.4;
          for (const a of [0, Math.PI / 3, -Math.PI / 3]) { ctx.beginPath(); ctx.ellipse(0, 0, R + 1.6, (R + 1.6) * 0.32, a + t * 0.015, 0, Math.PI * 2); ctx.stroke(); }
          ctx.beginPath(); ctx.ellipse(0, 0, (R + 1.6) * 0.3, R + 1.6, t * 0.02, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = trim; ctx.beginPath(); ctx.arc(0, -R - 2.2, 1.0, 0, Math.PI * 2); ctx.arc(0, R + 2.2, 1.0, 0, Math.PI * 2); ctx.fill();
          for (let k = 0; k < 2; k++) {
            const a = t * (0.06 + k * 0.03) + k * 2;
            const x = Math.cos(a) * (14 + k * 3), y = Math.sin(a) * (5 + k);
            ctx.fillStyle = k ? '#cbd5e1' : '#fef3c7';
            ctx.beginPath(); ctx.arc(x, y, 1.6 - k * 0.3, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = ink; ctx.lineWidth = 0.5; ctx.stroke();
          }
          ctx.restore();
        }
      ],
      // ========================================================================
      MIKO: [
        // 1: Bronze Lion — round bronze drum head with a lion face relief
        (ctx, trim, glow, t, ink) => {
          ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
          const hg = ctx.createLinearGradient(0, -2.4, 0, 2.4); hg.addColorStop(0, '#3b2a20'); hg.addColorStop(1, '#1a120c');
          ctx.fillStyle = hg; ctx.beginPath(); ctx.roundRect(-24, -2.4, 78, 4.8, 1.2); ctx.fill();
          ctx.save(); ctx.beginPath(); ctx.roundRect(-24, -2.4, 78, 4.8, 1.2); ctx.clip(); _wrapBands(ctx, -21, -7, 2.6, '#7f1d1d', 2.4); ctx.restore();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.roundRect(-24, -2.4, 78, 4.8, 1.2); ctx.stroke();
          const bronze = '#b8742a';
          ctx.fillStyle = _metalGrad(ctx, 0, -3.6, 0, 3.6, bronze); ctx.beginPath(); ctx.roundRect(-26, -3.6, 4.5, 7.2, 0.8); ctx.fill(); ctx.stroke();
          ctx.translate(48, 0);
          // drum-shaped head seen side-on
          ctx.fillStyle = _metalGrad(ctx, -14, -24, 14, 24, bronze);
          ctx.beginPath(); ctx.roundRect(-13, -23, 26, 46, 6); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.4; ctx.stroke();
          ctx.strokeStyle = shadeHexColor(bronze, -0.45); ctx.lineWidth = 0.8;
          ctx.beginPath(); for (const y of [-18, 18]) { ctx.moveTo(-13, y); ctx.lineTo(13, y); } ctx.stroke();
          ctx.fillStyle = shadeHexColor(bronze, 0.3);
          for (const y of [-20.5, 20.5]) for (let x = -10; x <= 10; x += 4) { ctx.beginPath(); ctx.arc(x, y, 0.8, 0, Math.PI * 2); ctx.fill(); }
          // lion face: mane ring, eyes, nose, mouth with ring
          ctx.fillStyle = shadeHexColor(bronze, -0.2);
          ctx.beginPath(); for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; ctx.moveTo(0, 0); ctx.arc(Math.cos(a) * 9, Math.sin(a) * 9, 2.4, 0, Math.PI * 2); } ctx.fill();
          ctx.fillStyle = _metalGrad(ctx, -8, -8, 8, 8, shadeHexColor(bronze, 0.15)); ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 0.8; ctx.stroke();
          ctx.fillStyle = glow; ctx.beginPath(); ctx.ellipse(-3, -2.4, 1.3, 0.8, 0.2, 0, Math.PI * 2); ctx.ellipse(3, -2.4, 1.3, 0.8, -0.2, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 0.7;
          ctx.beginPath(); ctx.moveTo(-1.4, 0.2); ctx.lineTo(0, 1.8); ctx.lineTo(1.4, 0.2); ctx.moveTo(-3, 3.2); ctx.quadraticCurveTo(0, 5.0, 3, 3.2); ctx.stroke();
          ctx.strokeStyle = trim; ctx.lineWidth = 1.0; ctx.beginPath(); ctx.arc(0, 6.2, 2.0, 0, Math.PI * 2); ctx.stroke();
          ctx.save(); ctx.beginPath(); ctx.roundRect(-13, -23, 26, 46, 6); ctx.clip(); _glint(ctx, t, -13, 13, -23, 46, 0.4); ctx.restore(); // keep the shine on the head
          ctx.fillStyle = _metalGrad(ctx, 13, -4, 13, 4, bronze);
          ctx.beginPath(); ctx.moveTo(13, -4.6); ctx.lineTo(22, 0); ctx.lineTo(13, 4.6); ctx.closePath(); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 1.1; ctx.stroke();
          ctx.restore();
        },
        // 2: Crystal Shard — a cluster of glowing crystals bound to the haft
        (ctx, trim, glow, t, ink) => {
          ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
          const hg = ctx.createLinearGradient(0, -2.4, 0, 2.4); hg.addColorStop(0, '#475569'); hg.addColorStop(1, '#1e293b');
          ctx.fillStyle = hg; ctx.beginPath(); ctx.roundRect(-24, -2.4, 78, 4.8, 1.2); ctx.fill();
          ctx.save(); ctx.beginPath(); ctx.roundRect(-24, -2.4, 78, 4.8, 1.2); ctx.clip(); _wrapBands(ctx, -21, -7, 2.6, '#0f172a', 2.4); ctx.restore();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.roundRect(-24, -2.4, 78, 4.8, 1.2); ctx.stroke();
          ctx.translate(48, 0);
          const crystals = [[0, -2, 7, 26, 0], [-6, 6, 5, 18, -0.5], [6, 6, 5, 20, 0.5], [-4, -14, 4.4, 16, -2.6], [5, -14, 4.4, 15, 2.6], [0, 14, 5, 15, 3.14]];
          const pulse = 0.75 + 0.25 * Math.sin(t * 0.12);
          ctx.save(); ctx.shadowColor = glow; ctx.shadowBlur = 8; ctx.globalAlpha = pulse;
          ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill(); ctx.restore();
          crystals.forEach(([x, y, w, h, a]) => {
            ctx.save(); ctx.translate(x, y); ctx.rotate(a);
            const cg = ctx.createLinearGradient(-w, 0, w, 0);
            cg.addColorStop(0, shadeHexColor(glow, -0.35)); cg.addColorStop(0.5, shadeHexColor(glow, 0.5)); cg.addColorStop(1, shadeHexColor(glow, -0.1));
            ctx.fillStyle = cg; ctx.globalAlpha = 0.92;
            ctx.beginPath(); ctx.moveTo(0, -h / 2); ctx.lineTo(w, -h / 2 + w); ctx.lineTo(w * 0.8, h / 2); ctx.lineTo(-w * 0.8, h / 2); ctx.lineTo(-w, -h / 2 + w); ctx.closePath(); ctx.fill();
            ctx.globalAlpha = 1; ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.stroke();
            ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(0, -h / 2); ctx.lineTo(0, h / 2); ctx.stroke();
            ctx.restore();
          });
          ctx.fillStyle = _metalGrad(ctx, -9, -3, 9, 3, trim);
          ctx.beginPath(); ctx.roundRect(-9, -3, 4, 6, 1); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 0.8; ctx.stroke();
          ctx.restore();
        }
      ],
      // ========================================================================
      MAGE: [
        // 1: Dragon Pearl — twisted dark staff, golden dragon talons clutching a glowing pearl
        (ctx, trim, glow, t, ink) => {
          ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
          ctx.fillStyle = '#2a1a12'; ctx.beginPath(); ctx.roundRect(-26, -2.1, 80, 4.2, 1.2); ctx.fill();
          ctx.save(); ctx.beginPath(); ctx.roundRect(-26, -2.1, 80, 4.2, 1.2); ctx.clip();
          ctx.strokeStyle = '#5a3a26'; ctx.lineWidth = 1.4; ctx.beginPath(); for (let x = -26; x < 56; x += 5) { ctx.moveTo(x, 2.4); ctx.quadraticCurveTo(x + 2.5, 0, x + 5, -2.4); } ctx.stroke();
          ctx.restore();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.25; ctx.beginPath(); ctx.roundRect(-26, -2.1, 80, 4.2, 1.2); ctx.stroke();
          ctx.fillStyle = _metalGrad(ctx, 0, -3.2, 0, 3.2, trim); ctx.beginPath(); ctx.roundRect(-28, -3.2, 4.5, 6.4, 0.8); ctx.fill(); ctx.stroke();
          ctx.translate(58, 0); ctx.scale(1.45, 1.45);
          const pulse = Math.sin(t * 0.14) * 1.2;
          const gg = ctx.createRadialGradient(4, 0, 1, 4, 0, 9 + pulse * 0.6);
          gg.addColorStop(0, '#ffffff'); gg.addColorStop(0.5, glow); gg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = gg; ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.arc(4, 0, 9 + pulse * 0.6, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
          // back talon, pearl, front talons
          const talon = (a, len) => {
            ctx.save(); ctx.rotate(a);
            ctx.fillStyle = _metalGrad(ctx, 0, -2, 0, 2, trim);
            ctx.beginPath(); ctx.moveTo(-2, -1.6); ctx.quadraticCurveTo(len * 0.6, -3.4, len, -0.6); ctx.quadraticCurveTo(len * 0.55, -0.6, -2, 1.6); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = ink; ctx.lineWidth = 0.8; ctx.stroke();
            ctx.restore();
          };
          talon(-0.05, 9.5);
          const pg = ctx.createRadialGradient(2.6, -1.6, 0.4, 4, 0, 5);
          pg.addColorStop(0, '#ffffff'); pg.addColorStop(0.6, '#f1f5f9'); pg.addColorStop(1, shadeHexColor(glow, 0.1));
          ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(4, 0, 4.8, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.0; ctx.stroke();
          talon(-0.75, 11); talon(0.75, 11);
          ctx.fillStyle = _metalGrad(ctx, -3, -3, -3, 3, trim); ctx.beginPath(); ctx.ellipse(-2, 0, 3.0, 3.4, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.stroke();
          ctx.restore();
        },
        // 2: Moon Chimes — pale moon disc finial with hanging chimes that sway
        (ctx, trim, glow, t, ink) => {
          ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
          const sg = ctx.createLinearGradient(0, -2.1, 0, 2.1); sg.addColorStop(0, '#e2e8f0'); sg.addColorStop(1, '#94a3b8');
          ctx.fillStyle = sg; ctx.beginPath(); ctx.roundRect(-26, -2.1, 80, 4.2, 1.2); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.25; ctx.stroke();
          for (const [x, w, h] of [[-28, 4.5, 3.2], [20, 3.4, 2.8], [48, 5.2, 3.4]]) { ctx.fillStyle = _metalGrad(ctx, 0, -h, 0, h, trim); ctx.beginPath(); ctx.roundRect(x, -h, w, h * 2, 0.8); ctx.fill(); ctx.stroke(); }
          ctx.translate(63, 0);
          const pulse = Math.sin(t * 0.12) * 1.0;
          const gg = ctx.createRadialGradient(0, 0, 2, 0, 0, 15 + pulse);
          gg.addColorStop(0, 'rgba(255,255,255,0.9)'); gg.addColorStop(0.5, glow); gg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(0, 0, 15 + pulse, 0, Math.PI * 2); ctx.fill();
          const mg = ctx.createRadialGradient(-3, -3, 1, 0, 0, 10);
          mg.addColorStop(0, '#ffffff'); mg.addColorStop(1, '#cbd5e1');
          ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.2; ctx.stroke();
          ctx.fillStyle = 'rgba(100,116,139,0.35)';
          [[-3, -2, 2.2], [3, 3, 1.4], [2.5, -4, 1.0], [-2.5, 4, 1.2]].forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); });
          ctx.strokeStyle = trim; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.stroke();
          // chimes hang in screen-down direction (counter the arm's rotation)
          const m = ctx.getTransform();
          const rot = Math.atan2(m.b, m.a) * (m.a * m.d - m.b * m.c < 0 ? -1 : 1);
          [[-6, 9, 0], [0, 11, 1.3], [6, 9, 2.6]].forEach(([x, len, ph]) => {
            const sx = x, sy = 9.5;
            const sw = Math.sin(t * 0.1 + ph) * 0.25;
            ctx.save(); ctx.translate(sx, sy); ctx.rotate(-rot + sw);
            ctx.strokeStyle = trim; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, len - 4); ctx.stroke();
            ctx.fillStyle = _metalGrad(ctx, -0.9, 0, 0.9, 0, trim); ctx.beginPath(); ctx.roundRect(-0.9, len - 4, 1.8, 5, 0.6); ctx.fill();
            ctx.strokeStyle = ink; ctx.lineWidth = 0.4; ctx.stroke();
            ctx.restore();
          });
          ctx.restore();
        }
      ],
      // ========================================================================
      CLERIC: [
        // 1: Sun Disc — golden sun with rays and a radiant center gem
        (ctx, trim, glow, t, ink) => {
          ctx.save(); ctx.translate(-2, 0); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
          ctx.fillStyle = _metalGrad(ctx, 0, -2, 0, 2, trim); ctx.beginPath(); ctx.roundRect(-6, -2.0, 40, 4.0, 1.5); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 1.2; ctx.stroke();
          ctx.strokeStyle = shadeHexColor(trim, -0.4); ctx.lineWidth = 0.5; ctx.beginPath(); for (let x = -4; x < 32; x += 4) { ctx.moveTo(x, -2); ctx.lineTo(x + 2, 2); } ctx.stroke();
          ctx.translate(36, 0);
          const spin = t * 0.015;
          const pulse = Math.sin(t * 0.15) * 1.2;
          const wg = ctx.createRadialGradient(0, 0, 1, 0, 0, 15 + pulse);
          wg.addColorStop(0, '#ffffff'); wg.addColorStop(0.5, '#fde68a'); wg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = wg; ctx.beginPath(); ctx.arc(0, 0, 15 + pulse, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = _metalGrad(ctx, -12, -12, 12, 12, trim);
          ctx.beginPath();
          for (let k = 0; k < 24; k++) { const a = spin + k / 24 * Math.PI * 2, r = k % 2 ? 7.2 : 12; if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
          ctx.closePath(); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.stroke();
          ctx.fillStyle = shadeHexColor(trim, 0.35); ctx.beginPath(); ctx.arc(0, 0, 6.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          const gem = ctx.createRadialGradient(-1, -1, 0.3, 0, 0, 3.4);
          gem.addColorStop(0, '#ffffff'); gem.addColorStop(1, glow);
          ctx.fillStyle = gem; ctx.beginPath(); ctx.arc(0, 0, 3.4, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 0.6; ctx.stroke();
          ctx.restore();
        },
        // 2: Sakura Branch — a living cherry branch in bloom, petals drifting off
        (ctx, trim, glow, t, ink) => {
          ctx.save(); ctx.translate(-2, 0); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
          ctx.strokeStyle = ink; ctx.lineWidth = 4.2;
          ctx.beginPath(); ctx.moveTo(-6, 0); ctx.bezierCurveTo(8, 1.5, 20, -1.5, 34, 0.5); ctx.stroke();
          ctx.strokeStyle = '#5b3a29'; ctx.lineWidth = 3.0; ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(-5, -0.8); ctx.bezierCurveTo(8, 0.6, 20, -2.4, 33, -0.4); ctx.stroke();
          // twigs
          ctx.strokeStyle = '#5b3a29'; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(26, -0.4); ctx.quadraticCurveTo(31, -6, 36, -9); ctx.moveTo(30, 0.6); ctx.quadraticCurveTo(36, 5, 40, 7); ctx.moveTo(33, 0.4); ctx.lineTo(43, -1); ctx.stroke();
          ctx.fillStyle = trim; ctx.beginPath(); ctx.roundRect(-8, -2.6, 4, 5.2, 1); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 0.8; ctx.stroke();
          const wg = ctx.createRadialGradient(38, 0, 1, 38, 0, 13);
          wg.addColorStop(0, 'rgba(255,255,255,0.8)'); wg.addColorStop(0.5, glow); wg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = wg; ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.arc(38, 0, 13, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
          const bloom = (x, y, s) => {
            ctx.fillStyle = '#fbcfe8';
            for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * 1.6 * s, y + Math.sin(a) * 1.6 * s, 1.5 * s, 1.0 * s, a, 0, Math.PI * 2); ctx.fill(); }
            ctx.strokeStyle = 'rgba(190, 24, 93, 0.5)'; ctx.lineWidth = 0.3;
            for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * 1.6 * s, y + Math.sin(a) * 1.6 * s, 1.5 * s, 1.0 * s, a, 0, Math.PI * 2); ctx.stroke(); }
            ctx.fillStyle = trim; ctx.beginPath(); ctx.arc(x, y, 0.7 * s, 0, Math.PI * 2); ctx.fill();
          };
          bloom(36, -9, 1.2); bloom(40, 7, 1.1); bloom(43, -1, 1.35); bloom(30, -4, 0.8); bloom(34, 4, 0.85);
          for (let k = 0; k < 3; k++) {
            const ph = ((t * 0.6 + k * 40) % 120) / 120;
            ctx.globalAlpha = 1 - ph; ctx.fillStyle = '#f9a8d4';
            ctx.beginPath(); ctx.ellipse(40 + ph * 6 + k * 2, -3 + ph * 8 + k * 3, 1.1, 0.6, ph * 6, 0, Math.PI * 2); ctx.fill();
          }
          ctx.globalAlpha = 1;
          ctx.restore();
        }
      ]
    };

    // ---------- WHIP styles: only the look of the cord / handle / tip changes; the motion curve is the game's ----------
    function drawWhipSkin(skin, ctx, trim, glow, ink, activeSlash, cp1x, cp1y, cp2x, cp2y, tipX, tipY, segCount, showCrackTip, t) {
      const P = (u) => { const iu = 1 - u; return [iu * iu * iu * 5.5 + 3 * iu * iu * u * cp1x + 3 * iu * u * u * cp2x + u * u * u * tipX, 3 * iu * iu * u * cp1y + 3 * iu * u * u * cp2y + u * u * u * tipY]; };
      const D = (u) => { const iu = 1 - u; return [3 * iu * iu * (cp1x - 5.5) + 6 * iu * u * (cp2x - cp1x) + 3 * u * u * (tipX - cp2x), 3 * iu * iu * cp1y + 6 * iu * u * (cp2y - cp1y) + 3 * u * u * (tipY - cp2y)]; };
      ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      const coins = skin === 1;
      // handle
      ctx.fillStyle = coins ? '#7f1d1d' : '#e7dfcc';
      ctx.beginPath(); ctx.roundRect(-14, -2.6, 18, 5.2, 1.6); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.roundRect(-14, -2.6, 18, 5.2, 1.6); ctx.clip();
      if (coins) _wrapBands(ctx, -14, 4, 2.8, '#450a0a', 2.4);
      else { ctx.strokeStyle = '#a89a80'; ctx.lineWidth = 0.5; ctx.beginPath(); for (let x = -12; x < 4; x += 3) { ctx.moveTo(x, -2.6); ctx.lineTo(x, 2.6); } ctx.stroke(); }
      ctx.restore();
      ctx.strokeStyle = ink; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.roundRect(-14, -2.6, 18, 5.2, 1.6); ctx.stroke();
      if (coins) {
        ctx.fillStyle = _metalGrad(ctx, -17, -3, -12, 3, trim); ctx.beginPath(); ctx.arc(-14.5, 0, 3.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        _wsTassel(ctx, -16.5, 1.4, '#dc2626', t);
      } else {
        ctx.fillStyle = '#d6cbb2'; ctx.beginPath(); ctx.arc(-14.5, 0, 3.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#1a1420'; ctx.beginPath(); ctx.arc(-15.4, -0.8, 0.8, 0, Math.PI * 2); ctx.arc(-13.6, -0.8, 0.8, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = coins ? _metalGrad(ctx, 2, -4, 2, 4, trim) : '#d6cbb2';
      ctx.beginPath(); ctx.roundRect(2, -4.2, 3.8, 8.4, 1.2); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.stroke();
      // cord core
      ctx.strokeStyle = ink; ctx.lineWidth = activeSlash ? 2.6 : 2.1;
      ctx.beginPath(); ctx.moveTo(5.5, 0); ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, tipX, tipY); ctx.stroke();
      ctx.strokeStyle = coins ? '#7f1d1d' : '#8a7c62'; ctx.lineWidth = activeSlash ? 1.4 : 1.1; ctx.stroke();
      // links along the cord
      const n = Math.max(8, segCount * 2 + 2);
      for (let s = 1; s <= n; s++) {
        const u = s / (n + 1);
        const [x, y] = P(u); const [dx, dy] = D(u); const ang = Math.atan2(dy, dx);
        const sz = (activeSlash ? 2.5 : 2.1) * (1 - u * 0.4);
        ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
        if (coins) {
          ctx.fillStyle = _metalGrad(ctx, 0, -sz, 0, sz, trim);
          ctx.beginPath(); ctx.ellipse(0, 0, sz * 0.55, sz, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 0.6; ctx.stroke();
          ctx.fillStyle = '#3a2410'; ctx.fillRect(-sz * 0.18, -sz * 0.3, sz * 0.36, sz * 0.6);
        } else {
          ctx.fillStyle = '#ede4cf';
          ctx.beginPath(); ctx.ellipse(0, 0, sz * 0.8, sz * 0.9, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = ink; ctx.lineWidth = 0.55; ctx.stroke();
          ctx.fillStyle = '#d6cbb2';
          ctx.beginPath(); ctx.moveTo(-sz * 0.3, -sz * 0.8); ctx.lineTo(-sz * 1.1, -sz * 1.7); ctx.lineTo(sz * 0.2, -sz * 0.9); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(-sz * 0.3, sz * 0.8); ctx.lineTo(-sz * 1.1, sz * 1.7); ctx.lineTo(sz * 0.2, sz * 0.9); ctx.closePath(); ctx.fill(); ctx.stroke();
        }
        ctx.restore();
      }
      // tip
      const tipAng = Math.atan2(tipY - cp2y, tipX - cp2x);
      ctx.save(); ctx.translate(tipX, tipY); ctx.rotate(tipAng);
      if (coins) {
        ctx.fillStyle = _metalGrad(ctx, -2, -5, 9, 5, trim);
        ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(1, -3.8); ctx.lineTo(-2, 0); ctx.lineTo(1, 3.8); ctx.closePath(); ctx.fill();
      } else {
        ctx.fillStyle = '#ede4cf';
        ctx.beginPath(); ctx.moveTo(-2, -2.4); ctx.quadraticCurveTo(8, -4, 10, 1.6); ctx.quadraticCurveTo(6, -0.6, 2, 2.4); ctx.lineTo(-2, 2.4); ctx.closePath(); ctx.fill();
      }
      ctx.strokeStyle = ink; ctx.lineWidth = 1.0; ctx.stroke();
      ctx.save(); ctx.shadowColor = glow; ctx.shadowBlur = 4; ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(2.6, 0, 0.9, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      if (showCrackTip) {
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(4, 0, 7.5, 0, Math.PI * 2); ctx.moveTo(12, 0); ctx.lineTo(18, 0); ctx.moveTo(4, -8); ctx.lineTo(4, -13); ctx.moveTo(4, 8); ctx.lineTo(4, 13); ctx.stroke();
      }
      ctx.restore();
      ctx.restore();
    }

    // ---------- PISTOL styles: body only; the muzzle stays at (23, -6.8) so shots and charge effects line up ----------
    function drawPistolSkin(skin, ctx, trim, glow, ink, t) {
      ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      if (skin === 1) {
        // Ornate Flintlock: carved wooden grip, long brass-banded barrel, flared muzzle
        const wood = ctx.createLinearGradient(-6, -4, 2, 8); wood.addColorStop(0, '#8a4b25'); wood.addColorStop(1, '#4a2410');
        ctx.fillStyle = wood;
        ctx.beginPath(); ctx.moveTo(-3.6, -4.8); ctx.lineTo(4.0, -4.6); ctx.quadraticCurveTo(1.6, 2.0, 0.4, 7.6); ctx.quadraticCurveTo(-3.4, 9.4, -6.6, 7.4); ctx.quadraticCurveTo(-4.6, 2.0, -3.6, -4.8); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = 1.1; ctx.stroke();
        ctx.fillStyle = _metalGrad(ctx, -7, 6, -1, 9, trim); ctx.beginPath(); ctx.ellipse(-3.2, 8.0, 3.6, 1.6, -0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 220, 160, 0.35)'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(-3, -2); ctx.quadraticCurveTo(-2, 2, -3.6, 6); ctx.stroke();
        ctx.strokeStyle = trim; ctx.lineWidth = 1.0; ctx.beginPath(); ctx.arc(3.6, -2.4, 2.4, 0.1, Math.PI * 0.95); ctx.stroke();
        const bar = ctx.createLinearGradient(0, -9, 0, -4.6); bar.addColorStop(0, '#6b7280'); bar.addColorStop(0.5, '#374151'); bar.addColorStop(1, '#1f2937');
        ctx.fillStyle = bar; ctx.beginPath(); ctx.roundRect(-4.4, -8.6, 25.4, 3.8, 1.2); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 1.0; ctx.stroke();
        ctx.fillStyle = wood; ctx.beginPath(); ctx.roundRect(-4.6, -5.2, 14, 2.0, 0.8); ctx.fill(); ctx.stroke();
        for (const x of [2, 9, 15.5]) { ctx.fillStyle = _metalGrad(ctx, 0, -9.2, 0, -4.2, trim); ctx.beginPath(); ctx.roundRect(x, -9.2, 1.6, 5.0, 0.4); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 0.5; ctx.stroke(); }
        ctx.fillStyle = _metalGrad(ctx, 0, -10.4, 0, -3.2, trim);
        ctx.beginPath(); ctx.moveTo(20, -9.0); ctx.lineTo(23.4, -10.4); ctx.lineTo(23.4, -3.2); ctx.lineTo(20, -4.6); ctx.closePath(); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.stroke();
        ctx.fillStyle = '#111'; ctx.beginPath(); ctx.ellipse(23.2, -6.8, 0.6, 1.6, 0, 0, Math.PI * 2); ctx.fill();
        // flintlock hammer + pan
        ctx.fillStyle = '#4b5563';
        ctx.beginPath(); ctx.moveTo(-3.6, -8.4); ctx.quadraticCurveTo(-7.4, -12.4, -4.2, -13.4); ctx.lineTo(-2.6, -11.6); ctx.lineTo(-1.6, -8.4); ctx.closePath(); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 0.8; ctx.stroke();
        ctx.fillStyle = trim; ctx.fillRect(-0.6, -10.0, 2.4, 1.4);
        ctx.strokeStyle = glow; ctx.lineWidth = 0.6; ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 0.18);
        ctx.beginPath(); ctx.moveTo(4, -6.6); ctx.lineTo(18, -6.6); ctx.stroke(); ctx.globalAlpha = 1;
      } else {
        // White Tech: sleek angular white shell with gold seams and glowing vents
        const white = ctx.createLinearGradient(0, -10, 0, -4); white.addColorStop(0, '#ffffff'); white.addColorStop(0.6, '#e2e8f0'); white.addColorStop(1, '#94a3b8');
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath(); ctx.moveTo(-4.4, -3.6); ctx.lineTo(2.6, -3.6); ctx.lineTo(1.2, 7.6); ctx.lineTo(-5.2, 7.0); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = 1.0; ctx.stroke();
        ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.moveTo(-3.4, -1.6); ctx.lineTo(1.4, -1.6); ctx.lineTo(0.4, 5.6); ctx.lineTo(-3.8, 5.2); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = trim; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(2.4, -3.4); ctx.lineTo(6.4, -3.4); ctx.lineTo(5.4, 0.4); ctx.stroke();
        ctx.fillStyle = white;
        ctx.beginPath(); ctx.moveTo(-6.6, -9.6); ctx.lineTo(18.6, -9.8); ctx.lineTo(22.6, -8.4); ctx.lineTo(22.6, -5.2); ctx.lineTo(18.6, -3.6); ctx.lineTo(-5.6, -3.6); ctx.lineTo(-6.8, -6.0); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = 1.1; ctx.stroke();
        ctx.strokeStyle = trim; ctx.lineWidth = 0.6;
        ctx.beginPath(); ctx.moveTo(-5.4, -6.0); ctx.lineTo(10, -6.0); ctx.lineTo(12, -7.6); ctx.lineTo(18, -7.6); ctx.stroke();
        const pulse = 0.6 + 0.4 * Math.sin(t * 0.18);
        ctx.fillStyle = glow; ctx.globalAlpha = pulse;
        for (let k = 0; k < 4; k++) ctx.fillRect(1 + k * 3.2, -9.0, 1.8, 1.6);
        ctx.fillRect(13.2, -5.4, 4.6, 1.0);
        ctx.globalAlpha = 1;
        ctx.fillStyle = _metalGrad(ctx, 0, -9.6, 0, -4, trim); ctx.beginPath(); ctx.roundRect(21.4, -9.4, 1.8, 5.2, 0.6); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 0.7; ctx.stroke();
        ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(23.0, -6.8, 0.9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(-4, -9.2, 14, 0.7);
      }
      ctx.restore();
    }

    // ---------- SOUL REAPER: scythe (default + 2 styles). Grip at the hand; haft runs along +x (to ~58), blade at the far end
    //            curls back toward the wielder (cutting edge on the inside of the curve). Each style has its own silhouette. ----------
    function _crescentPath(c1x, c1y, R, c2x, c2y, r) {
      // area inside circle 1 and outside circle 2, built from sampled arc points (robust for any overlap)
      const N = 64, phi = Math.atan2(c1y - c2y, c1x - c2x);
      const outer = [], inner = [];
      for (let i = 0; i <= N; i++) {
        const a = phi - Math.PI + (2 * Math.PI) * i / N, x = c1x + Math.cos(a) * R, y = c1y + Math.sin(a) * R;
        if (Math.hypot(x - c2x, y - c2y) >= r) outer.push([x, y]);
      }
      for (let i = 0; i <= N; i++) {
        const a = phi - Math.PI + (2 * Math.PI) * i / N, x = c2x + Math.cos(a) * r, y = c2y + Math.sin(a) * r;
        if (Math.hypot(x - c1x, y - c1y) <= R) inner.push([x, y]);
      }
      const last = outer[outer.length - 1];
      if (inner.length && Math.hypot(inner[0][0] - last[0], inner[0][1] - last[1]) > Math.hypot(inner[inner.length - 1][0] - last[0], inner[inner.length - 1][1] - last[1])) inner.reverse();
      const path = new Path2D();
      outer.concat(inner).forEach(([x, y], i) => i ? path.lineTo(x, y) : path.moveTo(x, y));
      path.closePath();
      return path;
    }

    function drawScythe(ctx, trim, glow, t, ink, slash, style) {
      ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.scale(1, -1); // blade on the other side of the haft (details that must stay upright flip back locally)
      if (style === 1) _scytheBone(ctx, trim, glow, t, ink, slash);
      else if (style === 2) _scytheMoon(ctx, trim, glow, t, ink, slash);
      else _scytheSoul(ctx, trim, glow, t, ink, slash);
      ctx.restore();
    }

    // 0: SOUL SCYTHE — black-violet haft with spiral wrap, a big hooked steel blade with a notched spine,
    //    glowing rune fuller and spirit wisps peeling off the edge
    function _scytheSoul(ctx, trim, glow, t, ink, slash) {
      // butt spike
      ctx.fillStyle = _metalGrad(ctx, -34, -3, -24, 3, trim);
      ctx.beginPath(); ctx.moveTo(-24, -2.8); ctx.lineTo(-34, 0); ctx.lineTo(-24, 2.8); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.stroke();
      // haft
      const hg = ctx.createLinearGradient(0, -2.3, 0, 2.3); hg.addColorStop(0, '#3b2847'); hg.addColorStop(0.5, '#1f1427'); hg.addColorStop(1, '#0e0814');
      ctx.fillStyle = hg; ctx.beginPath(); ctx.roundRect(-24, -2.2, 83, 4.4, 1.3); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.roundRect(-24, -2.2, 83, 4.4, 1.3); ctx.clip();
      _wrapBands(ctx, -18, 2, 2.6, '#5b21b6', 3.2);         // grip wrap
      ctx.strokeStyle = 'rgba(167,139,250,0.35)'; ctx.lineWidth = 0.6;   // spiral inlay
      ctx.beginPath(); for (let x = 8; x < 54; x += 6) { ctx.moveTo(x, -2.2); ctx.lineTo(x + 4, 2.2); } ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = ink; ctx.lineWidth = 1.25; ctx.beginPath(); ctx.roundRect(-24, -2.2, 83, 4.4, 1.3); ctx.stroke();
      for (const [x, w] of [[-26, 3.6], [3, 2.6], [30, 2.6]]) {
        ctx.fillStyle = _metalGrad(ctx, 0, -3, 0, 3, trim); ctx.beginPath(); ctx.roundRect(x, -3.0, w, 6.0, 0.9); ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.stroke();
      }
      // blade: spine with a notch, long hook to a point, inner cutting edge
      const blade = new Path2D();
      blade.moveTo(60, -3);
      blade.bezierCurveTo(66, -12, 64, -24, 54, -31);
      blade.lineTo(50.5, -29.5); blade.lineTo(48, -34);               // spine notch
      blade.bezierCurveTo(38, -39, 24, -38, 12, -31);                 // hook
      blade.bezierCurveTo(26, -32, 42, -27, 49, -17);                 // cutting edge
      blade.bezierCurveTo(52, -12, 53.5, -7, 54, -3);
      blade.closePath();
      const bg = ctx.createLinearGradient(60, -2, 22, -36); bg.addColorStop(0, '#5b5a72'); bg.addColorStop(0.5, '#2c2a3a'); bg.addColorStop(1, '#13111c');
      ctx.fillStyle = bg; ctx.fill(blade);
      ctx.save(); ctx.clip(blade);
      // bright bevel along the cutting edge
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(13, -31); ctx.bezierCurveTo(26, -32, 42, -27, 49, -17); ctx.bezierCurveTo(52, -12, 53.5, -7, 54, -3); ctx.stroke();
      // rune fuller
      const pulse = 0.55 + 0.45 * Math.sin(t * 0.12);
      ctx.save(); ctx.shadowColor = glow; ctx.shadowBlur = 5; ctx.strokeStyle = glow; ctx.globalAlpha = pulse; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(57, -8); ctx.bezierCurveTo(58, -18, 52, -27, 40, -32); ctx.stroke();
      ctx.fillStyle = glow;
      for (const [x, y] of [[57, -13], [54, -21], [48, -27], [40, -31.5]]) { ctx.beginPath(); ctx.moveTo(x, y - 1.6); ctx.lineTo(x + 1.2, y); ctx.lineTo(x, y + 1.6); ctx.lineTo(x - 1.2, y); ctx.closePath(); ctx.fill(); }
      ctx.restore();
      _glint(ctx, t, 12, 66, -40, 38);
      ctx.restore();
      ctx.strokeStyle = ink; ctx.lineWidth = 1.3; ctx.stroke(blade);
      // glowing edge + spirit wisps peeling off it
      ctx.save(); ctx.shadowColor = glow; ctx.shadowBlur = slash ? 9 : 5; ctx.strokeStyle = glow; ctx.lineWidth = slash ? 1.4 : 1;
      ctx.beginPath(); ctx.moveTo(14, -31.2); ctx.bezierCurveTo(26, -32.2, 42, -27.2, 49, -17.2); ctx.bezierCurveTo(52, -12, 53.3, -7, 53.8, -3.4); ctx.stroke();
      ctx.globalAlpha = 0.45; ctx.lineWidth = 0.8;
      for (let k = 0; k < 3; k++) {
        const ph = (t * 0.03 + k / 3) % 1, x = 46 - k * 11, y = -22 + k * -3;
        ctx.globalAlpha = 0.5 * (1 - ph);
        ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x - 3, y + 4 + ph * 4, x + 3, y + 7 + ph * 6, x - 1, y + 10 + ph * 9); ctx.stroke();
      }
      ctx.restore();
      // socket with a violet gem
      ctx.fillStyle = _metalGrad(ctx, 54, -5, 62, 5, trim);
      ctx.beginPath(); ctx.roundRect(53.5, -4.6, 8, 9.2, 2); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 1; ctx.stroke();
      ctx.save(); ctx.shadowColor = glow; ctx.shadowBlur = 4; ctx.fillStyle = glow;
      ctx.beginPath(); ctx.moveTo(57.5, -2.6); ctx.lineTo(59.6, 0); ctx.lineTo(57.5, 2.6); ctx.lineTo(55.4, 0); ctx.closePath(); ctx.fill(); ctx.restore();
    }

    // 1: BONE REAPER — knuckled vertebra haft, a skull at the head, and a jawbone blade with teeth on the inner edge
    function _scytheBone(ctx, trim, glow, t, ink, slash) {
      const ivory = '#eadfc4', ivoryD = '#b9a985', ivoryL = '#fbf6ea';
      // vertebra haft
      const seg = (x0, x1) => {
        const g = ctx.createLinearGradient(0, -2.4, 0, 2.4); g.addColorStop(0, ivoryL); g.addColorStop(0.6, ivory); g.addColorStop(1, ivoryD);
        ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x0, -1.9, x1 - x0, 3.8, 1.4); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 1; ctx.stroke();
      };
      const joints = [-24, -13, -2, 9, 20, 31, 42, 52];
      for (let i = 0; i < joints.length - 1; i++) seg(joints[i] + 1.5, joints[i + 1] - 1.5);
      for (const x of joints) {
        ctx.fillStyle = ivory; ctx.beginPath(); ctx.ellipse(x, 0, 2.4, 3.3, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.stroke();
        ctx.strokeStyle = ivoryD; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(x, -3); ctx.lineTo(x, 3); ctx.stroke();
      }
      // leather grip wrap + bead string
      ctx.save(); ctx.beginPath(); ctx.roundRect(-11.5, -2, 19, 4, 1); ctx.clip(); _wrapBands(ctx, -12, 8, 2.2, '#5c3a26', 2.6); ctx.restore();
      const sw = Math.sin(t * 0.09) * 1.4;
      ctx.save(); ctx.scale(1, -1); // beads hang down
      ctx.strokeStyle = '#3b2a1e'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(-24, 2.5); ctx.quadraticCurveTo(-27, 7, -26 + sw, 11); ctx.stroke();
      for (const [k, c] of [[0, ivory], [1, glow], [2, ivory]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(-25.6 + sw * (0.4 + k * 0.3), 5.5 + k * 2.6, 1.2, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
      // jawbone blade
      const blade = new Path2D();
      blade.moveTo(58, -6);
      blade.bezierCurveTo(66, -18, 58, -32, 40, -36);
      blade.bezierCurveTo(30, -38, 20, -36, 10, -30);
      blade.bezierCurveTo(24, -30, 38, -26, 46, -18);
      blade.bezierCurveTo(50, -14, 52, -10, 53, -5);
      blade.closePath();
      const bg = ctx.createLinearGradient(60, -4, 20, -36); bg.addColorStop(0, ivoryL); bg.addColorStop(0.6, ivory); bg.addColorStop(1, ivoryD);
      ctx.fillStyle = bg; ctx.fill(blade);
      ctx.save(); ctx.clip(blade);
      ctx.strokeStyle = 'rgba(140, 118, 80, 0.45)'; ctx.lineWidth = 0.5;    // bone grain
      ctx.beginPath(); for (let k = 0; k < 5; k++) { ctx.moveTo(58 - k * 2, -8 - k); ctx.bezierCurveTo(60 - k * 2, -20 - k, 48 - k * 3, -31 + k, 30 - k * 2, -34 + k); } ctx.stroke();
      const pulse = 0.55 + 0.45 * Math.sin(t * 0.1);
      ctx.save(); ctx.shadowColor = glow; ctx.shadowBlur = 5; ctx.strokeStyle = glow; ctx.globalAlpha = pulse; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(57, -12); ctx.lineTo(52, -19); ctx.lineTo(55, -23); ctx.lineTo(46, -29); ctx.moveTo(52, -19); ctx.lineTo(47, -18); ctx.stroke(); ctx.restore();
      ctx.restore();
      ctx.strokeStyle = ink; ctx.lineWidth = 1.3; ctx.stroke(blade);
      // teeth along the inner (cutting) edge
      const edge = (u) => { // cubic on the inner edge from (10,-30) to (46,-18)
        const P0 = [10, -30], P1 = [24, -30], P2 = [38, -26], P3 = [46, -18]; const m = 1 - u;
        return [m * m * m * P0[0] + 3 * m * m * u * P1[0] + 3 * m * u * u * P2[0] + u * u * u * P3[0], m * m * m * P0[1] + 3 * m * m * u * P1[1] + 3 * m * u * u * P2[1] + u * u * u * P3[1]];
      };
      ctx.fillStyle = ivoryL; ctx.strokeStyle = ink; ctx.lineWidth = 0.8;
      for (let k = 0; k < 7; k++) {
        const u0 = 0.1 + k * 0.125, [x0, y0] = edge(u0), [x1, y1] = edge(u0 + 0.09);
        const nx = -(y1 - y0), ny = x1 - x0, nl = Math.hypot(nx, ny) || 1, len = k % 2 ? 3 : 4.4;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo((x0 + x1) / 2 + nx / nl * len, (y0 + y1) / 2 + ny / nl * len); ctx.lineTo(x1, y1); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      if (slash) { ctx.save(); ctx.shadowColor = glow; ctx.shadowBlur = 8; ctx.strokeStyle = glow; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(11, -30); ctx.bezierCurveTo(24, -30, 38, -26, 46, -18); ctx.stroke(); ctx.restore(); }
      // skull at the head
      ctx.save(); ctx.translate(57, 0); ctx.scale(1, -1); // skull stays upright
      ctx.fillStyle = ivory; ctx.strokeStyle = ink; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.ellipse(0, -1, 6.2, 6.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(-3.6, 3.2, 7.2, 4.2, 1.2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = ivoryD; ctx.lineWidth = 0.6; ctx.beginPath(); for (const x of [-1.8, 0, 1.8]) { ctx.moveTo(x, 3.6); ctx.lineTo(x, 7); } ctx.stroke();
      ctx.fillStyle = '#1a1016'; ctx.beginPath(); ctx.ellipse(-2.3, -1.4, 1.8, 2.1, 0.2, 0, Math.PI * 2); ctx.ellipse(2.3, -1.4, 1.8, 2.1, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-0.7, 1.8); ctx.lineTo(0, 0.6); ctx.lineTo(0.7, 1.8); ctx.closePath(); ctx.fill();
      ctx.save(); ctx.shadowColor = glow; ctx.shadowBlur = 5; ctx.fillStyle = glow; ctx.globalAlpha = 0.7 + 0.3 * Math.sin(t * 0.14);
      ctx.beginPath(); ctx.arc(-2.3, -1.3, 0.9, 0, Math.PI * 2); ctx.arc(2.3, -1.3, 0.9, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      ctx.restore();
    }

    // 2: CRESCENT MOON — silver haft with moon-phase discs, a full crescent-moon blade with a floating star in its hollow
    //    and a little moon charm on a chain
    function _scytheMoon(ctx, trim, glow, t, ink, slash) {
      const silver = '#cbd5e1';
      // haft
      const hg = ctx.createLinearGradient(0, -2.1, 0, 2.1); hg.addColorStop(0, '#f8fafc'); hg.addColorStop(0.5, '#cbd5e1'); hg.addColorStop(1, '#64748b');
      ctx.fillStyle = hg; ctx.beginPath(); ctx.roundRect(-24, -2, 80, 4, 2); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.roundRect(-24, -2, 80, 4, 2); ctx.clip(); _wrapBands(ctx, -19, 1, 2.2, '#6d28d9', 2.6); ctx.restore();
      ctx.strokeStyle = ink; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.roundRect(-24, -2, 80, 4, 2); ctx.stroke();
      // moon-phase discs along the haft (new -> full)
      [[10, 0.15], [24, 0.5], [38, 0.85]].forEach(([x, ph]) => {
        ctx.fillStyle = '#1e1b4b'; ctx.beginPath(); ctx.arc(x, 0, 3.4, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 0.8; ctx.stroke();
        ctx.save(); ctx.beginPath(); ctx.arc(x, 0, 2.7, 0, Math.PI * 2); ctx.clip();
        ctx.fillStyle = '#f5f3ff'; ctx.beginPath(); ctx.arc(x + (1 - ph) * 5.4 - 2.7, 0, 2.7, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      });
      // pommel orb
      ctx.save(); ctx.shadowColor = glow; ctx.shadowBlur = 5; ctx.fillStyle = '#e0e7ff'; ctx.beginPath(); ctx.arc(-26, 0, 3, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(-26, 0, 3, 0, Math.PI * 2); ctx.stroke();
      // crescent blade
      const blade = _crescentPath(42, -19, 22, 33, -13, 19.5);
      const bg = ctx.createRadialGradient(48, -26, 2, 42, -19, 24); bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.6, '#dbe4ff'); bg.addColorStop(1, '#a5b4fc');
      ctx.fillStyle = bg; ctx.fill(blade);
      ctx.save(); ctx.clip(blade);
      ctx.fillStyle = 'rgba(165, 180, 252, 0.45)'; // soft craters
      for (const [x, y, r] of [[58, -22, 2.4], [52, -34, 1.6], [61, -12, 1.4], [44, -38, 1.2]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
      _glint(ctx, t, 18, 66, -42, 40, 0.7);
      ctx.restore();
      ctx.strokeStyle = ink; ctx.lineWidth = 1.3; ctx.stroke(blade);
      // glowing inner edge
      ctx.save(); ctx.shadowColor = '#e0e7ff'; ctx.shadowBlur = slash ? 10 : 6; ctx.strokeStyle = slash ? '#ffffff' : '#e0e7ff'; ctx.lineWidth = slash ? 1.5 : 1;
      ctx.beginPath(); ctx.arc(33, -13, 19.5, -1.62, 0.02); ctx.stroke(); ctx.restore();
      // floating star in the hollow
      const bob = Math.sin(t * 0.08) * 1.2;
      ctx.save(); ctx.translate(36, -17 + bob); ctx.rotate(t * 0.03);
      ctx.shadowColor = glow; ctx.shadowBlur = 8; ctx.fillStyle = '#fef9c3';
      ctx.beginPath(); for (let k = 0; k < 8; k++) { const r = k % 2 ? 1.4 : 3.6, a = k * Math.PI / 4; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill();
      ctx.restore();
      // collar + chain with a moon charm
      ctx.fillStyle = _metalGrad(ctx, 53, -4, 60, 4, silver); ctx.beginPath(); ctx.roundRect(53, -3.6, 6.5, 7.2, 1.6); ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = 0.9; ctx.stroke();
      const sw = Math.sin(t * 0.09) * 1.6;
      ctx.scale(1, -1); // the charm hangs down
      ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 0.8; ctx.setLineDash([1.2, 0.9]);
      ctx.beginPath(); ctx.moveTo(56, 3.6); ctx.quadraticCurveTo(55 + sw * 0.4, 7, 55.5 + sw, 10); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#fef3c7'; ctx.beginPath(); ctx.arc(55.5 + sw, 12, 2.3, 0.6, Math.PI * 2 - 0.6); ctx.arc(56.6 + sw, 11.4, 1.7, Math.PI * 2 - 0.9, 0.9, true); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = ink; ctx.lineWidth = 0.6; ctx.stroke();
    }
    WEAPON_SKIN_NAMES.REAPER = ['Soul Scythe', 'Bone Reaper', 'Crescent Moon'];
    WEAPON_SKINS.REAPER = [
      (ctx, trim, glow, t, ink, slash) => drawScythe(ctx, trim, glow, t, ink, slash, 1),
      (ctx, trim, glow, t, ink, slash) => drawScythe(ctx, trim, glow, t, ink, slash, 2)
    ];
    WEAPON_SKIN_NAMES.FAN = ['Sakura Tessen', 'Iron War Fan', 'Phoenix Plume'];
    WEAPON_SKINS.FAN = [
      (ctx, trim, glow, t, ink, slash) => drawHeldFan(ctx, trim, glow, t, ink, slash, 1),
      (ctx, trim, glow, t, ink, slash) => drawHeldFan(ctx, trim, glow, t, ink, slash, 2)
    ];
