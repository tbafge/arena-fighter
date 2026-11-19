    // ============================================================================
    // 12I. 4 DISTINCT NATURAL LANDMARK OBSTACLES & PERIMETER PROPS FOR FOREST GLADE
    // ============================================================================
    function drawForestObstacle(ctx, obs) {
      const baseIso = toIso(obs.x, obs.y, 0);
      const now = Date.now() * 0.003;

      ctx.save();
      // Mossy ground patch under every natural obstacle
      ctx.save();
      ctx.translate(baseIso.isoX, baseIso.isoY);
      ctx.scale(1, 0.5);
      ctx.fillStyle = 'rgba(6, 78, 59, 0.65)';
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.4)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, obs.radius + 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      if (obs.kind === 'RUNESTONE') {
        // 1. ANCIENT DRUIDIC STANDING STONE (Tall tapered megalith with glowing spiral runes & moss cap)
        const topIso = toIso(obs.x, obs.y, 195);
        const stoneGrad = ctx.createLinearGradient(baseIso.isoX - 30, baseIso.isoY, baseIso.isoX + 30, topIso.isoY);
        stoneGrad.addColorStop(0, '#1e293b');
        stoneGrad.addColorStop(0.5, '#475569');
        stoneGrad.addColorStop(1, '#0f172a');
        ctx.fillStyle = stoneGrad;
        ctx.strokeStyle = '#090612';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(baseIso.isoX - 28, baseIso.isoY);
        ctx.lineTo(baseIso.isoX - 22, topIso.isoY + 35);
        ctx.lineTo(topIso.isoX - 4, topIso.isoY);
        ctx.lineTo(topIso.isoX + 18, topIso.isoY + 22);
        ctx.lineTo(baseIso.isoX + 28, baseIso.isoY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Lush moss blanket draped over the shoulder of the standing stone
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.moveTo(baseIso.isoX - 22, topIso.isoY + 35);
        ctx.lineTo(topIso.isoX - 4, topIso.isoY);
        ctx.lineTo(topIso.isoX + 18, topIso.isoY + 22);
        ctx.quadraticCurveTo(topIso.isoX + 4, topIso.isoY + 52, baseIso.isoX - 22, topIso.isoY + 35);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Pulsing Emerald Celtic/Druidic Spiral Rune carved into the stone face
        const glowAlpha = 0.65 + 0.35 * Math.sin(now);
        ctx.strokeStyle = `rgba(52, 211, 153, ${glowAlpha})`;
        ctx.lineWidth = 3.0;
        ctx.beginPath();
        ctx.arc(baseIso.isoX, baseIso.isoY - 88, 12, 0, Math.PI * 2);
        ctx.moveTo(baseIso.isoX, baseIso.isoY - 125);
        ctx.lineTo(baseIso.isoX, baseIso.isoY - 45);
        ctx.stroke();

      } else if (obs.kind === 'HOLLOW_TREE') {
        // 2. GNARLED HOLLOW SPIRIT-TREE (Wide ancient trunk with glowing hollow, roots & canopy crown)
        const topIso = toIso(obs.x, obs.y, 185);
        ctx.fillStyle = '#3f2518';
        ctx.strokeStyle = '#090612';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(baseIso.isoX - 34, baseIso.isoY + 4);
        ctx.quadraticCurveTo(baseIso.isoX - 24, baseIso.isoY - 60, topIso.isoX - 26, topIso.isoY);
        ctx.lineTo(topIso.isoX + 26, topIso.isoY);
        ctx.quadraticCurveTo(baseIso.isoX + 24, baseIso.isoY - 60, baseIso.isoX + 34, baseIso.isoY + 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Glowing Golden-Emerald Hollow Cavity in the Trunk
        ctx.fillStyle = '#064e3b';
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(baseIso.isoX, baseIso.isoY - 52, 12, 22, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Floating Wisp inside the Tree Hollow
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(baseIso.isoX, baseIso.isoY - 52 + Math.sin(now * 1.5) * 4, 5.5, 0, Math.PI * 2);
        ctx.fill();

        // Lush Overhead Foliage Crown
        [
          { dx: -24, dy: -8, rx: 38, ry: 22, col: '#047857' },
          { dx: 24, dy: -8, rx: 38, ry: 22, col: '#059669' },
          { dx: 0, dy: -22, rx: 46, ry: 26, col: '#10b981' }
        ].forEach(c => {
          ctx.fillStyle = c.col;
          ctx.beginPath();
          ctx.ellipse(topIso.isoX + c.dx, topIso.isoY + c.dy, c.rx, c.ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#090612';
          ctx.lineWidth = 2;
          ctx.stroke();
        });

      } else if (obs.kind === 'MUSHROOM_CLUSTER') {
        // 3. GIANT BIOLUMINESCENT MUSHROOM COLONY (3 tiered glowing mushrooms on a mossy boulder)
        const shrooms = [
          { dx: -16, dy: -4, h: 78, capW: 24, capH: 15, col: '#06b6d4', spot: '#cffafe' },
          { dx: 18, dy: 2, h: 64, capW: 20, capH: 13, col: '#10b981', spot: '#d9f99d' },
          { dx: 0, dy: -10, h: 122, capW: 34, capH: 21, col: '#34d399', spot: '#fef08a' }
        ];
        shrooms.forEach(sh => {
          const sx = baseIso.isoX + sh.dx;
          const sy = baseIso.isoY + sh.dy;
          // Curved Stalk
          ctx.fillStyle = '#ecfdf5';
          ctx.strokeStyle = '#090612';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(sx - 6, sy);
          ctx.quadraticCurveTo(sx - 4, sy - sh.h * 0.5, sx - 4, sy - sh.h);
          ctx.lineTo(sx + 4, sy - sh.h);
          ctx.quadraticCurveTo(sx + 4, sy - sh.h * 0.5, sx + 6, sy);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Glowing Umbrella Cap
          const capY = sy - sh.h;
          const halo = ctx.createRadialGradient(sx, capY, 4, sx, capY, sh.capW * 1.4);
          halo.addColorStop(0, sh.spot + '88');
          halo.addColorStop(1, 'rgba(16, 185, 129, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(sx, capY, sh.capW * 1.4, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = sh.col;
          ctx.beginPath();
          ctx.ellipse(sx, capY, sh.capW, sh.capH, 0, Math.PI, 0, false);
          ctx.quadraticCurveTo(sx, capY + 6, sx - sh.capW, capY);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Bioluminescent Cap Spots
          ctx.fillStyle = sh.spot;
          [-0.45, 0, 0.45].forEach(u => {
            ctx.beginPath();
            ctx.arc(sx + u * sh.capW, capY - sh.capH * 0.45, 3.2, 0, Math.PI * 2);
            ctx.fill();
          });
        });

      } else {
        // 4. CASCADING SPRING BOULDER (Stacked mossy river rocks with a trickling spring & lotus)
        const rocks = [
          { dx: 0, dy: 0, rx: 34, ry: 22, col: '#334155' },
          { dx: -6, dy: -26, rx: 26, ry: 18, col: '#475569' },
          { dx: 4, dy: -48, rx: 18, ry: 14, col: '#64748b' }
        ];
        rocks.forEach(rk => {
          ctx.fillStyle = rk.col;
          ctx.strokeStyle = '#090612';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.ellipse(baseIso.isoX + rk.dx, baseIso.isoY + rk.dy, rk.rx, rk.ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Moss cap on each boulder tier
          ctx.fillStyle = '#16a34a';
          ctx.beginPath();
          ctx.ellipse(baseIso.isoX + rk.dx, baseIso.isoY + rk.dy - rk.ry * 0.45, rk.rx * 0.78, rk.ry * 0.45, 0, 0, Math.PI * 2);
          ctx.fill();
        });

        // Trickling Spirit-Water Stream pouring down the stacked boulders
        ctx.strokeStyle = '#67e8f9';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(baseIso.isoX + 4, baseIso.isoY - 54);
        ctx.quadraticCurveTo(baseIso.isoX + 16, baseIso.isoY - 28, baseIso.isoX + 10, baseIso.isoY + 6);
        ctx.stroke();
      }

      ctx.restore();
    }

    function drawForestPerimeterProp(ctx, pData) {
      const pIso = toIso(pData.x, pData.y, 0);
      const isFront = (pData.x + pData.y) > 420;
      ctx.save();
      if (isFront) ctx.globalAlpha = 0.65;
      ctx.translate(pIso.isoX, pIso.isoY);

      if (pData.idx % 3 === 0) {
        // Mossy Boulder Outcrop & Fern Fronds
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#090612';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, -10, 26, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.ellipse(0, -18, 20, 9, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (pData.idx % 3 === 1) {
        // Twisted Root Arch & Firefly Lantern Flower
        ctx.strokeStyle = '#3f2518';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(-18, 0);
        ctx.quadraticCurveTo(0, -48, 18, 0);
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(0, -24, 5.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Hollow Mossy Log & Glowing Toadstools
        ctx.fillStyle = '#47291b';
        ctx.strokeStyle = '#090612';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-24, -16, 48, 16, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#34d399';
        ctx.beginPath();
        ctx.arc(-8, -20, 6, Math.PI, 0);
        ctx.arc(10, -18, 5, Math.PI, 0);
        ctx.fill();
      }
      ctx.restore();
    }
