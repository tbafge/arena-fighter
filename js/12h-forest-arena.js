    // ============================================================================
    // 12H. BESPOKE NATURE ARENA: "VERDANT SPIRIT GROVE" (ORGANIC SHAPE, RIVER & TREANT SANCTUARY)
    // ============================================================================
    function drawForestGladeArena(ctx) {
      const now = Date.now() * 0.002;
      const segs = 64;
      const rimPts = [];
      for (let i = 0; i < segs; i++) {
        const ang = (i * Math.PI * 2) / segs;
        const r = getArenaRadiusAtAngle(ang);
        rimPts.push({ x: Math.cos(ang) * r, y: Math.sin(ang) * r, ang, r });
      }

      // ========================================================================
      // 1. GIANT GNARLED ROOT-BUTTRESS CLIFF & HANGING IVY CURTAINS
      // ========================================================================
      for (let i = 0; i < segs; i++) {
        const v1 = rimPts[i];
        const v2 = rimPts[(i + 1) % segs];
        const t1 = toIso(v1.x, v1.y, -4);
        const t2 = toIso(v2.x, v2.y, -4);
        if (t1.isoY + t2.isoY > -260) {
          const flare = 1.06 + Math.sin(v1.ang * 5 + 0.35) * 0.08;
          const m1 = toIso(v1.x * flare, v1.y * flare, -95);
          const m2 = toIso(v2.x * flare, v2.y * flare, -95);
          const b1 = toIso(v1.x * 0.68, v1.y * 0.68, -220);
          const b2 = toIso(v2.x * 0.68, v2.y * 0.68, -220);

          // Furrowed Ancient Heartwood Bark Cliff
          ctx.fillStyle = i % 2 === 0 ? '#2b1810' : '#1f110b';
          ctx.beginPath();
          ctx.moveTo(t1.isoX, t1.isoY);
          ctx.lineTo(t2.isoX, t2.isoY);
          ctx.lineTo(m2.isoX, m2.isoY);
          ctx.lineTo(b2.isoX, b2.isoY);
          ctx.lineTo(b1.isoX, b1.isoY);
          ctx.lineTo(m1.isoX, m1.isoY);
          ctx.closePath();
          ctx.fill();

          // Vertical bark grain & hanging root tendrils every few segments
          if (i % 4 === 0) {
            ctx.strokeStyle = '#3f2518';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.moveTo(t1.isoX, t1.isoY);
            ctx.quadraticCurveTo(m1.isoX - 10, m1.isoY, b1.isoX - 6, b1.isoY + 28);
            ctx.stroke();

            // Hanging bioluminescent ivy vine
            const swayVine = Math.sin(now * 1.4 + i) * 6;
            ctx.strokeStyle = '#10b981';
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(t1.isoX, t1.isoY + 6);
            ctx.quadraticCurveTo(t1.isoX + swayVine, t1.isoY + 45, t1.isoX + swayVine * 1.3, t1.isoY + 86);
            ctx.stroke();
          }
        }
      }

      // ========================================================================
      // 2. ORGANIC SCALLOPED GLADE PLATEAU, TREE-RINGS & WINDING SPIRIT-BROOK
      // ========================================================================
      ctx.save();
      ctx.beginPath();
      rimPts.forEach((v, idx) => {
        const p = toIso(v.x, v.y, 0);
        if (idx === 0) ctx.moveTo(p.isoX, p.isoY);
        else ctx.lineTo(p.isoX, p.isoY);
      });
      ctx.closePath();

      // Lush Mossy Turf & Heartwood Glade Floor Gradient
      const gladeGrad = ctx.createRadialGradient(0, 0, 30, 0, 0, 820);
      gladeGrad.addColorStop(0, '#2b4c32');
      gladeGrad.addColorStop(0.42, '#1e3a27');
      gladeGrad.addColorStop(0.78, '#14291d');
      gladeGrad.addColorStop(1, '#0d1c14');
      ctx.fillStyle = gladeGrad;
      ctx.fill();
      ctx.clip();

      // 2A. Organic Concentric Heartwood Growth Rings & Turf Clearings (Floor Plane)
      ctx.save();
      ctx.scale(1, 0.5);

      // Warm ancient tree-stump growth rings subtly visible beneath the forest moss
      for (let ring = 1; ring <= 7; ring++) {
        const baseR = ring * 95;
        ctx.strokeStyle = ring % 2 === 0 ? 'rgba(63, 39, 29, 0.38)' : 'rgba(16, 185, 129, 0.12)';
        ctx.lineWidth = ring % 2 === 0 ? 3.5 : 2.0;
        ctx.beginPath();
        for (let s = 0; s <= 48; s++) {
          const a = (s * Math.PI * 2) / 48;
          const wobble = baseR + Math.sin(a * 4 + ring) * 14 + Math.cos(a * 7 - ring) * 8;
          const rx = Math.cos(a) * wobble;
          const ry = Math.sin(a) * wobble;
          if (s === 0) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        }
        ctx.closePath();
        ctx.stroke();
      }

      // Soft mossy meadow clearings & sun-dappled turf patches
      const meadowPatches = [
        { x: -310, y: 180, rx: 165, ry: 120, rot: 0.3, col: 'rgba(52, 211, 153, 0.09)' },
        { x: 290, y: -170, rx: 175, ry: 125, rot: -0.4, col: 'rgba(163, 230, 53, 0.08)' },
        { x: -180, y: -260, rx: 140, ry: 105, rot: 0.8, col: 'rgba(16, 185, 129, 0.08)' },
        { x: 210, y: 270, rx: 150, ry: 110, rot: -0.7, col: 'rgba(132, 204, 22, 0.08)' }
      ];
      meadowPatches.forEach(mp => {
        ctx.fillStyle = mp.col;
        ctx.beginPath();
        ctx.ellipse(mp.x, mp.y, mp.rx, mp.ry, mp.rot, 0, Math.PI * 2);
        ctx.fill();
      });

      drawGroveFloorFlats(ctx); // dappled light, roots, clover, leaves, pebbled banks

      // 2B. Winding Bioluminescent Spirit-Brook flowing diagonally across the Glade!
      // Flows from the Rear-Top Waterfall (-220, -760) through (0, 0) to the Front-Bottom Cascade (220, 760)
      const buildRiverBank = (offsetX) => {
        ctx.beginPath();
        const steps = 28;
        for (let s = 0; s <= steps; s++) {
          const u = (s / steps) * 2 - 1; // -1 to +1
          const ry = u * 790;
          const rx = Math.sin(u * 2.6) * 155 + u * 95 + offsetX;
          if (s === 0) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        }
      };

      // Pebbled muddy riverbanks
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      buildRiverBank(0);
      ctx.strokeStyle = '#1f2922';
      ctx.lineWidth = 148;
      ctx.stroke();

      // Outer emerald-cyan shallow water glow
      buildRiverBank(0);
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.45)';
      ctx.lineWidth = 122;
      ctx.stroke();

      // Deep luminous spirit-stream channel
      buildRiverBank(0);
      ctx.strokeStyle = 'rgba(6, 182, 212, 0.52)';
      ctx.lineWidth = 88;
      ctx.stroke();

      // Animated shimmering water current ribbons
      ctx.strokeStyle = 'rgba(167, 243, 208, 0.42)';
      ctx.lineWidth = 3.2;
      ctx.setLineDash([28, 22]);
      ctx.lineDashOffset = -now * 55;
      buildRiverBank(-18);
      ctx.stroke();
      buildRiverBank(18);
      ctx.stroke();
      ctx.setLineDash([]);

      // Swimming Spirit-Koi Silhouettes & Floating Lily Pads in the Brook
      for (let k = 0; k < 4; k++) {
        const uKoi = (((now * 0.08 + k * 0.25) % 1) * 1.6) - 0.8;
        const ky = uKoi * 750;
        const kx = Math.sin(uKoi * 2.6) * 155 + uKoi * 95 + Math.sin(now * 2 + k) * 16;
        ctx.fillStyle = k % 2 === 0 ? 'rgba(251, 146, 60, 0.55)' : 'rgba(254, 240, 138, 0.55)';
        ctx.beginPath();
        ctx.ellipse(kx, ky, 5.5, 12, Math.cos(uKoi * 2.6) * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Floating Lily Pads & Pink/Gold Water Lotus Blossoms along the brook edges
      const lilies = [
        { u: -0.52, side: -34, hasFlower: true },
        { u: -0.35, side: 38, hasFlower: false },
        { u: 0.32, side: -36, hasFlower: true },
        { u: 0.55, side: 32, hasFlower: false },
        { u: 0.68, side: -28, hasFlower: true }
      ];
      lilies.forEach(ly => {
        const py = ly.u * 760;
        const px = Math.sin(ly.u * 2.6) * 155 + ly.u * 95 + ly.side;
        ctx.fillStyle = '#15803d';
        ctx.strokeStyle = '#052e16';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(px, py, 16, 0.25, Math.PI * 1.85);
        ctx.lineTo(px, py);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        if (ly.hasFlower) {
          ctx.fillStyle = '#fda4af';
          ctx.beginPath();
          ctx.arc(px, py, 6.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(px, py, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      drawGroveRiverExtras(ctx); // stepping stones & flow glints

      // 2C. Central Arched Timber & Moss Footbridge spanning the Spirit-Brook at (0, 0)
      ctx.save();
      ctx.rotate(-0.32);
      // Bridge shadow on the water
      ctx.fillStyle = 'rgba(4, 12, 9, 0.48)';
      ctx.beginPath();
      ctx.roundRect(-98, -58, 196, 122, 16);
      ctx.fill();

      // Heavy Hewn Cedar Bridge Stringer Beams
      ctx.fillStyle = '#3f2518';
      ctx.strokeStyle = '#090612';
      ctx.lineWidth = 3;
      ctx.fillRect(-94, -54, 188, 14);
      ctx.strokeRect(-94, -54, 188, 14);
      ctx.fillRect(-94, 40, 188, 14);
      ctx.strokeRect(-94, 40, 188, 14);

      // Transverse Wooden Deck Planks with Woodgrain & Mossy Edges
      for (let p = -4; p <= 4; p++) {
        const px = p * 20;
        ctx.fillStyle = p % 2 === 0 ? '#5c3724' : '#4d2e1e';
        ctx.beginPath();
        ctx.roundRect(px - 8.5, -48, 17, 96, 3);
        ctx.fill();
        ctx.strokeStyle = '#1a0f0a';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      // Glowing Druidic Rune Circle carved into the center of the wooden bridge
      ctx.strokeStyle = 'rgba(110, 231, 183, 0.55)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // 2D. Asymmetric Natural Spawn Clearings (P1 Sunlit Stone Slab vs P2 Fairy-Ring of Mushrooms)
      // P1 Spawn (-240, 200): Ancient Sun-Dappled Mossy Altar Slab
      const p1X = -240, p1Y = 200;
      ctx.save();
      ctx.translate(p1X, p1Y);
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let k = 0; k < 7; k++) {
        const a = (k * Math.PI * 2) / 7 + 0.2;
        const r = 64 + (k % 2) * 8;
        if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.65)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 42, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // P2 Spawn (240, -200): Enchanted Fairy-Ring of Bioluminescent Mushrooms & Clover
      const p2X = 240, p2Y = -200;
      ctx.save();
      ctx.translate(p2X, p2Y);
      ctx.fillStyle = 'rgba(20, 83, 45, 0.55)';
      ctx.beginPath();
      ctx.arc(0, 0, 66, 0, Math.PI * 2);
      ctx.fill();
      for (let m = 0; m < 10; m++) {
        const a = (m * Math.PI * 2) / 10;
        const mx = Math.cos(a) * 62;
        const my = Math.sin(a) * 62;
        ctx.fillStyle = m % 2 === 0 ? '#38bdf8' : '#a3e635';
        ctx.strokeStyle = '#052e16';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(mx, my, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      // 2E. Scattered Wildflower Clusters, Fern Tufts & Exposed Tree Roots across the Glade
      for (let fIdx = 0; fIdx < 24; fIdx++) {
        const ang = fIdx * 2.39996;
        const dist = 155 + (fIdx * 23) % 520;
        const fx = Math.cos(ang) * dist;
        const fy = Math.sin(ang) * dist;
        ctx.fillStyle = fIdx % 3 === 0 ? '#fde047' : (fIdx % 3 === 1 ? '#f472b6' : '#38bdf8');
        ctx.beginPath();
        ctx.arc(fx, fy, 4.2, 0, Math.PI * 2);
        ctx.arc(fx + 6, fy + 3, 3.2, 0, Math.PI * 2);
        ctx.arc(fx - 5, fy + 4, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore(); // End Floor Scale(1, 0.5)

      drawGroveUprights(ctx); // swaying grass, wildflowers, reeds

      // Cascade Waterfall at the Front-Bottom River Exit (where the brook pours off the cliff)
      const exitIso = toIso(95, 730, 0);
      const exitBot = toIso(95, 730, -195);
      const exitGrad = ctx.createLinearGradient(exitIso.isoX, exitIso.isoY, exitBot.isoX, exitBot.isoY);
      exitGrad.addColorStop(0, 'rgba(167, 243, 208, 0.78)');
      exitGrad.addColorStop(0.5, 'rgba(6, 182, 212, 0.45)');
      exitGrad.addColorStop(1, 'rgba(6, 182, 212, 0)');
      ctx.fillStyle = exitGrad;
      ctx.beginPath();
      ctx.moveTo(exitIso.isoX - 38, exitIso.isoY);
      ctx.lineTo(exitIso.isoX + 38, exitIso.isoY);
      ctx.lineTo(exitBot.isoX + 54, exitBot.isoY);
      ctx.lineTo(exitBot.isoX - 54, exitBot.isoY);
      ctx.closePath();
      ctx.fill();

      ctx.restore(); // End Glade Floor Clip

      // ========================================================================
      // 3. ORGANIC MOSSY ROOT-BERM PERIMETER RIM (NO OCTAGONAL STONE RAILINGS!)
      // ========================================================================
      ctx.save();
      ctx.strokeStyle = '#09140e';
      ctx.lineWidth = 9;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      rimPts.forEach((v, idx) => {
        const p = toIso(v.x, v.y, 4);
        if (idx === 0) ctx.moveTo(p.isoX, p.isoY);
        else ctx.lineTo(p.isoX, p.isoY);
      });
      ctx.closePath();
      ctx.stroke();

      // Twisted Root & Moss Rim Highlight
      ctx.strokeStyle = '#2b6a3a';
      ctx.lineWidth = 4.5;
      ctx.stroke();
      ctx.restore();
      drawGroveRimFringe(ctx, rimPts);

      // 4. Rear elder world-tree, crag and twin waterfalls (12v drawElderWorldTree)
      drawElderWorldTree(ctx, now);
    }

