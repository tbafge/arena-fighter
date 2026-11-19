    // ============================================================================
    // 4. SHRINE & FOREST ARENA OBSTACLES, CONTOURS & AMBIENT PARTICLES
    // ============================================================================
    const SHRINE_PILLARS = [
      { x: 340, y: 0, radius: 42, kind: 'TORII' },
      { x: -340, y: 0, radius: 42, kind: 'TORII' },
      { x: 0, y: 340, radius: 42, kind: 'TORII' },
      { x: 0, y: -340, radius: 42, kind: 'TORII' },
      // Stone lanterns (tōrō) in the four corners & the bronze incense censer near the rear gate
      { x: -680, y: -515, radius: 30, kind: 'TORO' },
      { x: 680, y: -515, radius: 30, kind: 'TORO' },
      { x: 680, y: 515, radius: 30, kind: 'TORO' },
      { x: -680, y: 515, radius: 30, kind: 'TORO' },
      { x: 0, y: -505, radius: 40, kind: 'CENSER' }
    ];

    // Completely different asymmetric layout & landmark types for the Verdant Spirit Grove
    const FOREST_OBSTACLES = [
      { x: -350, y: -180, radius: 46, kind: 'RUNESTONE' },
      { x: 350, y: 180, radius: 48, kind: 'HOLLOW_TREE' },
      { x: -210, y: 310, radius: 44, kind: 'MUSHROOM_CLUSTER' },
      { x: 220, y: -300, radius: 46, kind: 'SPRING_BOULDER' }
    ];

    // Sunset Tide Cove: two leaning palms, a tide-pool rock cluster and a beached rowboat
    const BEACH_OBSTACLES = [
      { x: -330, y: -230, radius: 40, kind: 'PALM', lean: -0.35 },
      { x: 330, y: 250, radius: 40, kind: 'PALM', lean: 0.4 },
      { x: -240, y: 320, radius: 50, kind: 'TIDE_ROCKS' },
      { x: 280, y: -290, radius: 52, kind: 'ROWBOAT' }
    ];

    // ------------------------------------------------------------------------
    // NEON CROSSING (CITY): rectangular street plaza with box / wall COVER.
    // Rect obstacles: { rect: true, x, y (center), w (along x), d (along y), ht (height), kind }.
    // Cover blocks movement, blocks ground-level line of sight for attacks and projectiles, and
    // launched fighters splat against it (Wall Counter window) just like the outer walls.
    // ------------------------------------------------------------------------
    const CITY_HALF_W = 840;
    const CITY_HALF_H = 600;
    function cityRect(kind, x, y, w, d, ht, extra) {
      return Object.assign({ rect: true, kind, x, y, w, d, ht, radius: Math.hypot(w, d) / 2 }, extra || {});
    }
    const CITY_OBSTACLES = [
      // Stacked shipping crates (tall cover) flanking the middle
      cityRect('CRATES', -170, -330, 96, 96, 118, { seed: 1 }),
      cityRect('CRATES', 170, 330, 96, 96, 118, { seed: 2 }),
      // Jersey-barrier lines (low walls), each built from 100-unit segments
      cityRect('BARRIER', -380, -235, 100, 38, 62),
      cityRect('BARRIER', -480, -235, 100, 38, 62),
      cityRect('BARRIER', 380, 235, 100, 38, 62),
      cityRect('BARRIER', 480, 235, 100, 38, 62),
      cityRect('BARRIER', -600, 150, 38, 100, 62),
      cityRect('BARRIER', -600, 250, 38, 100, 62),
      cityRect('BARRIER', 600, -150, 38, 100, 62),
      cityRect('BARRIER', 600, -250, 38, 100, 62),
      // Dumpsters and a single crate near the back / front corners
      cityRect('DUMPSTER', -520, -470, 120, 66, 84, { lid: 0 }),
      cityRect('DUMPSTER', 520, 470, 120, 66, 84, { lid: 1 }),
      cityRect('CRATE', 120, -440, 70, 70, 70, { seed: 3 }),
      cityRect('CRATE', -120, 440, 70, 70, 70, { seed: 4 })
    ];

    // Half extents of rectangular arenas (null for the round ones)
    function arenaRectHalf() {
      if (currentArena === 'SHRINE') return { w: SHRINE_HALF_W, h: SHRINE_HALF_H };
      if (currentArena === 'CITY') return { w: CITY_HALF_W, h: CITY_HALF_H };
      return null;
    }
    function isOutOfArena(x, y, pad) {
      const r = arenaRectHalf();
      if (r) return Math.abs(x) > r.w - pad || Math.abs(y) > r.h - pad;
      return Math.hypot(x, y) > getArenaRadiusAtAngle(Math.atan2(y, x)) - pad;
    }

    // Push a point (body radius pad) out of an obstacle. Returns {x, y, nx, ny} or null when not touching.
    function obstaclePush(px, py, pad, ob) {
      if (!ob.rect) {
        const dx = px - ob.x, dy = py - ob.y, dist = Math.hypot(dx, dy), min = ob.radius + pad;
        if (dist >= min || dist < 0.001) return null;
        return { x: ob.x + dx / dist * min, y: ob.y + dy / dist * min, nx: dx / dist, ny: dy / dist };
      }
      const hw = ob.w / 2, hd = ob.d / 2;
      const cx = Math.max(ob.x - hw, Math.min(ob.x + hw, px));
      const cy = Math.max(ob.y - hd, Math.min(ob.y + hd, py));
      const dx = px - cx, dy = py - cy, dist = Math.hypot(dx, dy);
      if (dist > 0.001) {
        if (dist >= pad) return null;
        return { x: cx + dx / dist * pad, y: cy + dy / dist * pad, nx: dx / dist, ny: dy / dist };
      }
      // Center is inside the box: leave through the nearest face
      const exits = [
        [ob.x + hw - px, 1, 0], [px - (ob.x - hw), -1, 0], [ob.y + hd - py, 0, 1], [py - (ob.y - hd), 0, -1]
      ].sort((a, b) => a[0] - b[0]);
      const [, nx, ny] = exits[0];
      return { x: nx ? ob.x + nx * (hw + pad) : px, y: ny ? ob.y + ny * (hd + pad) : py, nx, ny };
    }
    function pointInObstacle(x, y, pad, ob) {
      if (!ob.rect) return Math.hypot(x - ob.x, y - ob.y) < ob.radius + pad;
      return Math.abs(x - ob.x) < ob.w / 2 + pad && Math.abs(y - ob.y) < ob.d / 2 + pad;
    }
    // Does segment A->B cross the (padded) box? Slab test.
    function segmentHitsRect(ax, ay, bx, by, ob, pad = 0) {
      const minX = ob.x - ob.w / 2 - pad, maxX = ob.x + ob.w / 2 + pad;
      const minY = ob.y - ob.d / 2 - pad, maxY = ob.y + ob.d / 2 + pad;
      let t0 = 0, t1 = 1;
      const dx = bx - ax, dy = by - ay;
      for (const [p, q] of [[-dx, ax - minX], [dx, maxX - ax], [-dy, ay - minY], [dy, maxY - ay]]) {
        if (Math.abs(p) < 1e-9) { if (q < 0) return false; continue; }
        const t = q / p;
        if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
        else { if (t < t0) return false; if (t < t1) t1 = t; }
      }
      return true;
    }
    // Cover between two fighters / points at ground level (both lower than the cover's top). Returns the obstacle or null.
    function coverBetween(a, b) {
      for (const ob of getArenaObstacles()) {
        if (!ob.rect) continue;
        if (Math.max(a.z || 0, b.z || 0) >= ob.ht) continue;
        if (segmentHitsRect(a.x, a.y, b.x, b.y, ob)) return ob;
      }
      return null;
    }
    // A projectile at (x, y, z) is inside cover
    function projectileInCover(x, y, z) {
      for (const ob of getArenaObstacles()) {
        if (ob.rect && z < ob.ht && pointInObstacle(x, y, 4, ob)) return ob;
      }
      return null;
    }
    // Where a bot should walk to get around cover toward (tx, ty): the best padded corner it can reach directly
    function coverDetour(bx, by, tx, ty) {
      const obs = getArenaObstacles().filter(o => o.rect);
      const blockedBy = (ax, ay, cx, cy) => obs.find(o => segmentHitsRect(ax, ay, cx, cy, o, 18));
      const ob = blockedBy(bx, by, tx, ty);
      if (!ob) return null;
      const pad = 62;
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => [ob.x + sx * (ob.w / 2 + pad), ob.y + sy * (ob.d / 2 + pad)]);
      let best = null, bestCost = Infinity;
      for (const [cx, cy] of corners) {
        if (isOutOfArena(cx, cy, 40)) continue;
        if (Math.hypot(cx - bx, cy - by) < 24) continue;
        if (blockedBy(bx, by, cx, cy)) continue;
        // corners that still can't see the target cost extra, so the bot commits to the way around
        const cost = Math.hypot(cx - bx, cy - by) + Math.hypot(tx - cx, ty - cy) + (blockedBy(cx, cy, tx, ty) ? 500 : 0);
        if (cost < bestCost) { bestCost = cost; best = { x: cx, y: cy }; }
      }
      return best;
    }

    // SHAPES LAND (PvE only): a 12-sided platform with four big geometric figures
    const SHAPES_RADIUS = 700;
    const SHAPES_OBSTACLES = [
      { x: -330, y: -210, radius: 54, kind: 'PYRAMID' },
      { x: 330, y: 230, radius: 48, kind: 'CUBE_STACK' },
      { x: -250, y: 330, radius: 40, kind: 'ORB' },
      { x: 280, y: -320, radius: 42, kind: 'CYLINDER' }
    ];

    // WASTELANDS: rough round dust bowl; car wreck, oil drums, broken pillar, tire stack (round colliders)
    const WASTE_OBSTACLES = [
      { x: -340, y: -190, radius: 62, kind: 'WRECK' },
      { x: 320, y: 240, radius: 44, kind: 'DRUMS' },
      { x: -230, y: 330, radius: 36, kind: 'PILLAR' },
      { x: 270, y: -320, radius: 38, kind: 'TIRES' }
    ];

    function getArenaObstacles() {
      if (currentArena === 'WASTELAND') return WASTE_OBSTACLES;
      if (currentArena === 'SHAPES') return SHAPES_OBSTACLES;
      if (currentArena === 'CITY') return CITY_OBSTACLES;
      if (currentArena === 'BEACH') return BEACH_OBSTACLES;
      return currentArena === 'FOREST' ? FOREST_OBSTACLES : SHRINE_PILLARS;
    }

    // Organic multi-lobed root-buttress boundary for the Forest Glade vs Rectangular Shrine radius
    function getArenaRadiusAtAngle(ang) {
      if (currentArena === 'WASTELAND') return 735 + Math.cos(ang * 3 + 0.7) * 30 + Math.sin(ang * 5 - 0.3) * 18 + Math.cos(ang * 9) * 8;
      if (currentArena === 'SHAPES') {
        // dodecagon: distance to the flat edge at this angle
        const seg = Math.PI * 2 / 12;
        const a = ((ang % seg) + seg) % seg - seg / 2;
        return SHAPES_RADIUS * Math.cos(seg / 2) / Math.cos(a);
      }
      if (currentArena === 'BEACH') {
        // Rounded sandbar with a gentle bay and a spit of sand
        return 755 + Math.cos(ang * 2 + 0.5) * 38 + Math.sin(ang * 3 - 0.4) * 22;
      }
      if (currentArena === 'FOREST') {
        return 742 + Math.cos(ang * 2 - 0.55) * 42 + Math.sin(ang * 5 + 0.35) * 26 + Math.cos(ang * 3 - 0.2) * 18;
      }
      const ca = Math.abs(Math.cos(ang)) || 0.0001;
      const sa = Math.abs(Math.sin(ang)) || 0.0001;
      const r = arenaRectHalf() || { w: SHRINE_HALF_W, h: SHRINE_HALF_H };
      return Math.min(r.w / ca, r.h / sa);
    }

    const sakuraPetals = Array.from({ length: 55 }, () => ({
      x: (Math.random() - 0.5) * 1500,
      y: (Math.random() - 0.5) * 1500,
      z: Math.random() * 260 + 20,
      vx: -0.6 - Math.random() * 0.8,
      vy: 0.4 + Math.random() * 0.7,
      vz: -0.45 - Math.random() * 0.35,
      size: 4 + Math.random() * 4.5,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.06
    }));
