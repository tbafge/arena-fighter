    // ============================================================================
    // 12G. SAKUGA CRESCENT SLASH SMEARS & ISOMETRIC SHRINE ARENA RENDERER
    // ============================================================================
    function drawSakugaSlashSmear(ctx, slash, glowColor, trimColor) {
      ctx.save();
      const prog = 1 - slash.life / slash.maxLife;
      const alpha = Math.sin((slash.life / slash.maxLife) * Math.PI);
      ctx.globalAlpha = Math.max(0, alpha);

      // ASTRAL ARCHMAGE (MAGE) & DIVINE CLERIC (CLERIC Ground Casts): Subtle Casting Halo in character space
      if (slash.classId === 'MAGE' || slash.classId === 'CLERIC') {
        ctx.translate(12, -44);
        const rPulse = 14 + prog * 18;
        ctx.strokeStyle = glowColor;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(18, -6, rPulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(18, -6, 5.5 * (1 - prog * 0.5), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return;
      }

      // Fan / Orb air-combo throws are drawn in world space toward the target (drawAirThrowFx in 08f)
      if (slash.airTarget) { ctx.restore(); return; }

      // TESSEN DANCER: boomerang fan throw (08f)
      if (slash.classId === 'FAN') {
        drawFanThrowSmear(ctx, slash, glowColor, trimColor);
        ctx.restore();
        return;
      }

      // SPIRIT GUNSLINGER: no melee smear (muzzle flash is drawn on the pistol, rounds are world-space tracers)
      if (slash.classId === 'GUNNER') {
        ctx.restore();
        return;
      }

      // SERPENT LASHER (WHIPPER): The whip now physically uncoils and extends directly from the handle in drawClassWeapon()!
      if (slash.classId === 'WHIPPER') {
        ctx.restore();
        return;
      }

      // Short-to-Mid Range Ranged Spirit Orb Projection for ONMYO class! (55% Range)
      if (slash.classId === 'ONMYO') {
        ctx.translate(10, -44);
        const extend = Math.sin(Math.min(1, prog * 1.45) * Math.PI * 0.5);
        const maxDist = slash.radius * 0.68;
        const curDist = 14 + extend * maxDist;
        const lateralCurve = Math.sin(prog * Math.PI) * slash.dir * (slash.step === 3 ? 22 : 12);

        const orbX = curDist;
        const orbY = lateralCurve * 0.45;

        // 1. High-Contrast Sakuga Telekinetic Energy Beam / Wake connecting hand to projected Orb
        const beamGrad = ctx.createLinearGradient(0, 0, orbX, orbY);
        beamGrad.addColorStop(0, 'rgba(255,255,255,0)');
        beamGrad.addColorStop(0.4, glowColor);
        beamGrad.addColorStop(0.85, trimColor);
        beamGrad.addColorStop(1, '#ffffff');

        ctx.strokeStyle = beamGrad;
        ctx.lineWidth = slash.heavy ? 16 : 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(orbX * 0.5, -lateralCurve * 0.65, orbX, orbY);
        ctx.stroke();

        // Inner white laser core
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = slash.heavy ? 5.5 : 3.2;
        ctx.beginPath();
        ctx.moveTo(6, 0);
        ctx.quadraticCurveTo(orbX * 0.5, -lateralCurve * 0.65, orbX, orbY);
        ctx.stroke();

        // 2. Orbiting Kinetic Pulse Rings along the ranged trajectory
        ctx.strokeStyle = trimColor;
        ctx.lineWidth = 2.0;
        for (let rIdx = 1; rIdx <= 2; rIdx++) {
          const tRing = rIdx * 0.35;
          const rx = orbX * tRing;
          const ry = orbY * tRing;
          ctx.beginPath();
          ctx.ellipse(rx, ry, 5, (slash.heavy ? 18 : 12) * (1 - tRing * 0.3), 0.2, 0, Math.PI * 2);
          ctx.stroke();
        }

        // 3. Projected Ranged Spirit Orb Detonation Sphere at Short-Mid Range
        const blastR = slash.heavy ? 24 : 15;
        const orbGrad = ctx.createRadialGradient(orbX, orbY, 2, orbX, orbY, blastR * 1.45);
        orbGrad.addColorStop(0, '#ffffff');
        orbGrad.addColorStop(0.5, glowColor);
        orbGrad.addColorStop(0.85, trimColor);
        orbGrad.addColorStop(1, 'rgba(0,0,0,0)');

        ctx.fillStyle = orbGrad;
        ctx.beginPath();
        ctx.arc(orbX, orbY, blastR * 1.45, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(orbX, orbY, blastR * 0.58, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#090612';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        ctx.restore();
        return;
      }

      // Standard & Heavy Melee Crescent Smear (Katana, Zanbato, Colossal War-Hammer)
      ctx.translate(8, -42);
      ctx.scale(1, 0.62);
      ctx.rotate(slash.dir * (-0.8 + prog * 1.4));

      const rOuter = slash.radius * 0.92;
      const rInner = rOuter * (slash.heavy || slash.classId === 'MIKO' ? 0.38 : 0.58);

      const grad = ctx.createRadialGradient(0, 0, rInner * 0.6, 0, 0, rOuter);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.55, glowColor);
      grad.addColorStop(0.85, trimColor);
      grad.addColorStop(1, '#ffffff');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, rOuter, -slash.arc * 0.5, slash.arc * 0.5);
      ctx.arc(0, 0, rInner, slash.arc * 0.5, -slash.arc * 0.5, true);
      ctx.closePath();
      ctx.fill();

      // Crisp dark ink outer edge for sakuga contrast
      ctx.strokeStyle = '#090612';
      ctx.lineWidth = slash.heavy || slash.classId === 'MIKO' ? 3.2 : 1.8;
      ctx.stroke();

      ctx.restore();
    }

    function renderArenaAndScene(ctx, W, H) {
      ctx.clearRect(0, 0, W, H);

      // Deep night twilight sky background with celestial moon, nebula & distant mountain silhouettes
      drawCelestialBackdrop(ctx, W, H);

      // Mode 1: Pre-Game "Fighter Forge" Live 360° Turntable
      if (gameState === 'FORGE') {
        ctx.save();
        const centerX = W * (typeof forgeStageX === "number" ? forgeStageX : 0.5); // the Shop shows the turntable on the left
        const centerY = H * (forgeZoom ? 0.68 : 0.62);
        const rigScale = forgeZoom ? 3.35 : 2.15;

        // Glowing Turntable Pedestal
        ctx.save();
        ctx.translate(centerX, centerY + 8);
        ctx.scale(1, 0.5);

        const pedGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, 125);
        pedGrad.addColorStop(0, turntableDummy.config.glowColor + '66');
        pedGrad.addColorStop(0.65, 'rgba(245, 197, 66, 0.18)');
        pedGrad.addColorStop(1, 'rgba(9, 6, 18, 0)');
        ctx.fillStyle = pedGrad;
        ctx.beginPath();
        ctx.arc(0, 0, 125, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#f5c542';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 88, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = turntableDummy.config.glowColor;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([12, 8]);
        ctx.beginPath();
        ctx.arc(0, 0, 104, turntableAngle, turntableAngle + Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Update dummy facing from turntable angle
        turntableDummy.facing = turntableAngle;
        drawDonghuaFighter(ctx, turntableDummy, centerX, centerY, rigScale, false);
        ctx.restore();
        return;
      }

      // Mode 2: Active Isometric Shrine Arena Combat
      // Dynamic Camera Tracking & Zoom between Player 1 and Player 2
      // Frame every fighter still standing (in 1v1: the midpoint of the two and their distance, as before)
      let camF = fighters.filter(f => f.state !== 'KO');
      if (gameMode === 'PVE' && fighters[0]) {
        // Shapes Land: follow you + the shapes near you (not the whole arena)
        const me = fighters[0];
        camF = [me].concat(camF.filter(f => f !== me && Math.hypot(f.x - me.x, f.y - me.y) < 430));
      }
      if (camF.length < 2) camF = gameMode === 'PVE' ? [fighters[0], fighters[0]] : fighters;
      const camIso = camF.map(f => toIso(f.x, f.y, f.z * 0.5));
      const minX = Math.min(...camIso.map(p => p.isoX)), maxX = Math.max(...camIso.map(p => p.isoX));
      const minY = Math.min(...camIso.map(p => p.isoY)), maxY = Math.max(...camIso.map(p => p.isoY));
      const midX = (minX + maxX) * 0.5;
      const midY = (minY + maxY) * 0.5 - 35;
      let sepDist = 0;
      for (let a = 0; a < camIso.length; a++) {
        for (let b = a + 1; b < camIso.length; b++) {
          sepDist = Math.max(sepDist, Math.hypot(camIso[a].isoX - camIso[b].isoX, camIso[a].isoY - camIso[b].isoY));
        }
      }
      const targetZoom = Math.max(0.66, Math.min(1.18, 680 / Math.max(380, sepDist + 240)));

      if (gameState === 'MENU' && menuPreviewCamera) {
        camera.x = menuPreviewCamera.x;
        camera.y = menuPreviewCamera.y;
        camera.zoom = menuPreviewCamera.zoom;
      } else if (gameState === 'MENU') {
        // Menus: slow cinematic drift over the empty arena
        const t = Date.now() * 0.001;
        camera.x = Math.sin(t * 0.07) * 170;
        camera.y = -30 + Math.sin(t * 0.05 + 1.2) * 80;
        camera.zoom = 0.8 + Math.sin(t * 0.06) * 0.07;
      } else {
        camera.x += (midX - camera.x) * 0.12;
        camera.y += (midY - camera.y) * 0.12;
        camera.zoom += (targetZoom - camera.zoom) * 0.08;
      }

      let shakeX = 0, shakeY = 0;
      if (camera.shake > 0.2) {
        // SHAKE_SCALE: global screen-shake strength (0.5 = all shake halved)
        shakeX = (Math.random() - 0.5) * camera.shake * 2.2 * SHAKE_SCALE;
        shakeY = (Math.random() - 0.5) * camera.shake * 2.2 * SHAKE_SCALE;
        camera.shake *= 0.84;
      } else {
        camera.shake = 0;
      }

      // Convert Mouse Screen Position to Isometric World Floor Coordinates (for P1 360° reticle)
      const camIsoX = (mouse.screenX - W * 0.5 - shakeX) / camera.zoom + camera.x;
      const camIsoY = (mouse.screenY - H * 0.5 - shakeY) / camera.zoom + camera.y;
      const worldMouse = fromIsoFloor(camIsoX, camIsoY);
      mouse.worldX = worldMouse.x;
      mouse.worldY = worldMouse.y;

      ctx.save();
      ctx.translate(W * 0.5 + shakeX, H * 0.5 + shakeY);
      ctx.scale(camera.zoom, camera.zoom);
      ctx.translate(-camera.x, -camera.y);

      // 1. Draw Arena Floor & Architecture (Octagonal Shrine vs Organic World-Tree Forest Glade)
      // (lit for the current time of day: daylight or moonlight grade on the floor layer only)
      drawArenaFloorLit(ctx, (fctx) => {
        if (currentArena === 'WASTELAND') {
          drawWastelandArena(fctx);
        } else if (currentArena === 'SHAPES') {
          drawShapesLandArena(fctx);
        } else if (currentArena === 'CITY') {
          drawCityStreetArena(fctx);
        } else if (currentArena === 'BEACH') {
          drawSunsetBeachArena(fctx);
        } else if (currentArena === 'FOREST') {
          drawForestGladeArena(fctx);
        } else {
          drawOctagonalCourtyard(fctx);
        }
      });

      if (currentArena === 'SHRINE') drawShrineLandmarks(ctx);

      drawClericPrayer(ctx); // Cleric Q channel ring (08g)

      // 1A. Draw Active Divine Cleric Sanctuary Healing Fields (4s Ground Zone)
      for (const hf of healingFields) {
        const hIso = toIso(hf.x, hf.y, 0);
        const fade = hf.life < 35 ? (hf.life / 35) : 1.0;
        const pulse = Math.sin(Date.now() * 0.006) * 5;
        ctx.save();
        ctx.translate(hIso.isoX, hIso.isoY);
        ctx.globalAlpha = fade * 0.9;

        ctx.save();
        ctx.scale(1, 0.5);
        const fGrad = ctx.createRadialGradient(0, 0, 12, 0, 0, hf.radius);
        fGrad.addColorStop(0, hf.ult ? 'rgba(253, 230, 138, 0.28)' : 'rgba(52, 211, 153, 0.30)');
        fGrad.addColorStop(0.68, hf.ult ? 'rgba(52, 211, 153, 0.14)' : 'rgba(16, 185, 129, 0.18)');
        fGrad.addColorStop(1, hf.ult ? 'rgba(253, 230, 138, 0.45)' : 'rgba(52, 211, 153, 0.45)');
        ctx.fillStyle = fGrad;
        ctx.beginPath();
        ctx.arc(0, 0, hf.radius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = hf.ult ? '#fde68a' : '#34d399';
        ctx.lineWidth = hf.ult ? 5 : 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, hf.radius, 0, Math.PI * 2);
        ctx.stroke();

        // Rotating Holy Cross & Halo Sigil inside the Sanctuary Field
        ctx.rotate(Date.now() * 0.0012);
        ctx.strokeStyle = hf.trimColor || '#f5c542';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([14, 10]);
        ctx.beginPath();
        ctx.arc(0, 0, hf.radius * 0.78 + pulse * 0.4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(-hf.radius * 0.55, 0); ctx.lineTo(hf.radius * 0.55, 0);
        ctx.moveTo(0, -hf.radius * 0.55); ctx.lineTo(0, hf.radius * 0.55);
        ctx.stroke();
        ctx.restore();

        // Rising Emerald-Gold Healing Motes inside the Sanctuary
        const colGrad = ctx.createLinearGradient(0, 0, 0, -95);
        colGrad.addColorStop(0, 'rgba(52, 211, 153, 0.25)');
        colGrad.addColorStop(1, 'rgba(52, 211, 153, 0)');
        ctx.fillStyle = colGrad;
        ctx.fillRect(-hf.radius * 0.85, -95, hf.radius * 1.7, 95);
        ctx.restore();
      }

      if (typeof drawMageUltFloor === 'function') drawMageUltFloor(ctx); // Mage ultimate sigils + shockwave (12zf)
      // 1B. Draw Ground Range Delimiting AoE Telegraphs & Mage/Cleric AoEs
      for (const aoe of groundAoEs) {
        const aIso = toIso(aoe.x, aoe.y, 0);
        const isWindup = aoe.age < aoe.windupFrames;
        const windupProg = Math.min(1, aoe.age / Math.max(1, aoe.windupFrames));
        const holdProg = isWindup ? 0 : (aoe.age - aoe.windupFrames) / Math.max(1, aoe.holdFrames);
        const alpha = isWindup ? (0.45 + windupProg * 0.5) : Math.max(0, 1 - holdProg);

        ctx.save();
        ctx.translate(aIso.isoX, aIso.isoY);

        if (aoe.isGroundErupt) {
          // DIVINE CLERIC LMB / RMB / Q: Ground-Erupting Holy Pillar AoE
          ctx.globalAlpha = alpha * 0.92;
          ctx.save();
          ctx.scale(1, 0.5);

          const gGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, aoe.radius);
          gGrad.addColorStop(0, isWindup ? aoe.trimColor + '33' : '#ffffffaa');
          gGrad.addColorStop(0.65, aoe.color + '55');
          gGrad.addColorStop(1, aoe.color + '00');
          ctx.fillStyle = gGrad;
          ctx.beginPath();
          ctx.arc(0, 0, aoe.radius, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = isWindup ? aoe.trimColor : '#ffffff';
          ctx.lineWidth = isWindup ? 2.4 : 3.8;
          ctx.beginPath();
          ctx.arc(0, 0, aoe.radius * (isWindup ? 0.4 + windupProg * 0.6 : 1.0), 0, Math.PI * 2);
          ctx.stroke();

          // Inner Sacred Cross Emblem on the Ground
          ctx.strokeStyle = aoe.color;
          ctx.lineWidth = 2.0;
          const cr = aoe.radius * 0.58;
          ctx.beginPath();
          ctx.moveTo(-cr, 0); ctx.lineTo(cr, 0);
          ctx.moveTo(0, -cr); ctx.lineTo(0, cr);
          ctx.stroke();
          ctx.restore();

          // Upward Ground-Erupting Light Geyser after windup completes!
          if (!isWindup) {
            const pillarH = (aoe.radius > 95 ? 210 : 145) * Math.sin((1 - holdProg * 0.7) * Math.PI * 0.5);
            const pWidth = aoe.radius * 0.76 * (1 - holdProg * 0.35);
            const pilGrad = ctx.createLinearGradient(0, 4, 0, -pillarH);
            pilGrad.addColorStop(0, '#ffffff');
            pilGrad.addColorStop(0.35, aoe.trimColor);
            pilGrad.addColorStop(0.75, aoe.color + '88');
            pilGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
            ctx.fillStyle = pilGrad;
            ctx.beginPath();
            ctx.moveTo(-pWidth, 0);
            ctx.lineTo(pWidth, 0);
            ctx.lineTo(pWidth * 0.65, -pillarH);
            ctx.lineTo(-pWidth * 0.65, -pillarH);
            ctx.closePath();
            ctx.fill();

            // Upward-shooting light rays
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(0, 2); ctx.lineTo(0, -pillarH * 1.15);
            ctx.moveTo(-pWidth * 0.45, 0); ctx.lineTo(-pWidth * 0.45, -pillarH * 0.9);
            ctx.moveTo(pWidth * 0.45, 0); ctx.lineTo(pWidth * 0.45, -pillarH * 0.9);
            ctx.stroke();
          }

          ctx.restore();
          continue;
        }

        if (aoe.isMeteor) {
          // ASTRAL ARCHMAGE LMB: Subtle Sky-Falling Meteor AoE
          ctx.globalAlpha = alpha * 0.88;
          ctx.save();
          ctx.scale(1, 0.5);

          // Subtle ground target circle & inner sigil ring
          const mGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, aoe.radius);
          mGrad.addColorStop(0, isWindup ? aoe.color + '20' : '#ffffff88');
          mGrad.addColorStop(0.7, aoe.color + '38');
          mGrad.addColorStop(1, aoe.color + '00');
          ctx.fillStyle = mGrad;
          ctx.beginPath();
          ctx.arc(0, 0, aoe.radius, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = isWindup ? aoe.color : aoe.trimColor;
          ctx.lineWidth = isWindup ? 2.0 : 3.2;
          ctx.beginPath();
          ctx.arc(0, 0, aoe.radius * (isWindup ? 0.85 + windupProg * 0.15 : 1.0), 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          // Descending Sky-Falling Meteor Star during windup & early impact frames
          if (aoe.age <= aoe.windupFrames + 3) {
            const fallT = Math.min(1, aoe.age / Math.max(1, aoe.windupFrames));
            const meteorZ = (1 - fallT) * 210;
            const meteorX = (1 - fallT) * -28;
            const meteorY = -meteorZ * Z_SCALE;

            const tailGrad = ctx.createLinearGradient(meteorX - 18, meteorY - 65, meteorX, meteorY);
            tailGrad.addColorStop(0, 'rgba(255,255,255,0)');
            tailGrad.addColorStop(0.6, aoe.color);
            tailGrad.addColorStop(1, '#ffffff');
            ctx.strokeStyle = tailGrad;
            ctx.lineWidth = 7.5;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(meteorX - 18, meteorY - 65);
            ctx.lineTo(meteorX, meteorY);
            ctx.stroke();

            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(meteorX, meteorY, 6.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = aoe.trimColor;
            ctx.lineWidth = 2.0;
            ctx.stroke();
          } else {
            // Subtle rising stardust crown on meteor touch-down
            const burstH = 42 * (1 - holdProg);
            ctx.strokeStyle = aoe.color;
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(-aoe.radius * 0.45, 0);
            ctx.lineTo(-aoe.radius * 0.55, -burstH);
            ctx.moveTo(0, 4);
            ctx.lineTo(0, -burstH * 1.25);
            ctx.moveTo(aoe.radius * 0.45, 0);
            ctx.lineTo(aoe.radius * 0.55, -burstH);
            ctx.stroke();
          }

          ctx.restore();
          continue;
        }

        ctx.globalAlpha = alpha;

        // Floor-plane isometric projection (scale Y by 0.5)
        ctx.save();
        ctx.scale(1, 0.5);

        // Ambient danger zone fill inside the exact 180-radius delimiter
        const zoneGrad = ctx.createRadialGradient(0, 0, 12, 0, 0, aoe.radius);
        zoneGrad.addColorStop(0, isWindup ? aoe.color + '22' : aoe.trimColor + '66');
        zoneGrad.addColorStop(0.75, aoe.color + '44');
        zoneGrad.addColorStop(1, aoe.color + '88');
        ctx.fillStyle = zoneGrad;
        ctx.beginPath();
        ctx.arc(0, 0, aoe.radius, 0, Math.PI * 2);
        ctx.fill();

        // Expanding inner telegraph wave during cast windup (0 -> full 180 radius)
        if (isWindup) {
          const fillR = aoe.radius * windupProg;
          ctx.fillStyle = aoe.trimColor + '33';
          ctx.beginPath();
          ctx.arc(0, 0, fillR, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3.0;
          ctx.beginPath();
          ctx.arc(0, 0, fillR, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          // Seismic Ground Fissure Cracks across the delimited 180-radius circle upon impact
          ctx.strokeStyle = aoe.trimColor;
          ctx.lineWidth = 2.6 * (1 - holdProg * 0.5);
          for (let k = 0; k < 8; k++) {
            const ang = (k * Math.PI) / 4 + 0.2;
            ctx.beginPath();
            ctx.moveTo(Math.cos(ang) * 18, Math.sin(ang) * 18);
            ctx.lineTo(Math.cos(ang + 0.12) * (aoe.radius * 0.55), Math.sin(ang + 0.12) * (aoe.radius * 0.55));
            ctx.lineTo(Math.cos(ang - 0.06) * (aoe.radius * 0.96), Math.sin(ang - 0.06) * (aoe.radius * 0.96));
            ctx.stroke();
          }
        }

        // Crisp Outer Delimiting Range Boundary Ring
        ctx.strokeStyle = isWindup ? aoe.color : '#ffffff';
        ctx.lineWidth = isWindup ? 3.5 : 5.0;
        ctx.beginPath();
        ctx.arc(0, 0, aoe.radius, 0, Math.PI * 2);
        ctx.stroke();

        // Rotating Dashed Sacred Seal Ring inside the boundary
        ctx.save();
        ctx.rotate(aoe.age * 0.06);
        ctx.strokeStyle = aoe.trimColor;
        ctx.lineWidth = 2.0;
        ctx.setLineDash([16, 10]);
        ctx.beginPath();
        ctx.arc(0, 0, aoe.radius * 0.86, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        ctx.restore(); // End floor-plane scale

        // Vertical Sky-Lift Energy Pillars rising from the delimited perimeter on impact
        if (!isWindup) {
          const pillarH = 175 * (1 - holdProg * 0.65);
          const pilGrad = ctx.createLinearGradient(0, 0, 0, -pillarH);
          pilGrad.addColorStop(0, aoe.trimColor + '88');
          pilGrad.addColorStop(0.5, aoe.color + '44');
          pilGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.fillStyle = pilGrad;
          ctx.fillRect(-aoe.radius * 0.82, -pillarH, aoe.radius * 1.64, pillarH);
        }

        ctx.restore();
      }
      // 2. Draw P1 360° Floor Aim Reticle (Plus Mage/Cleric Limited AoE Range Ring)
      if (gameState === 'PLAYING') {
        const f1 = fighters[localSlot] || fighters[0];
        if (f1.classObj.id === 'MAGE' || f1.classObj.id === 'CLERIC' || f1.classObj.id === 'GUNNER') {
          const maxR = f1.classObj.id === 'CLERIC' ? 260 : (f1.classObj.id === 'GUNNER' ? GUN_SHOT_RANGE : 280);
          const f1FloorIso = toIso(f1.x, f1.y, 0);
          ctx.save();
          ctx.translate(f1FloorIso.isoX, f1FloorIso.isoY);
          ctx.scale(1, 0.5);
          ctx.strokeStyle = f1.config.glowColor + '44';
          ctx.lineWidth = 2.0;
          ctx.setLineDash([12, 8]);
          ctx.beginPath();
          ctx.arc(0, 0, maxR * COS30, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        const retIso = toIso(mouse.worldX, mouse.worldY, 0);
        ctx.save();
        ctx.translate(retIso.isoX, retIso.isoY);
        ctx.scale(1, 0.5);
        ctx.strokeStyle = f1.config.glowColor;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 4. Depth-Sorted Entities (Arena Obstacles, Perimeter Props, Fighters, Afterimages, Particles)
      const renderList = [];

      for (const pil of getArenaObstacles()) {
        renderList.push({
          type: 'PILLAR',
          depth: pil.rect ? cityObstacleDepth(pil) : pil.x + pil.y,
          data: pil
        });
      }

      if (currentArena === 'SHRINE') {
        // 8 Rectangular Courtyard Corner & Mid-Wall Braziers
        const shrineBraziers = [
          { x: -SHRINE_HALF_W, y: -SHRINE_HALF_H, idx: 0 },
          { x: 0,              y: -SHRINE_HALF_H, idx: 1 },
          { x: SHRINE_HALF_W,  y: -SHRINE_HALF_H, idx: 2 },
          { x: SHRINE_HALF_W,  y: 0,              idx: 3 },
          { x: SHRINE_HALF_W,  y: SHRINE_HALF_H,  idx: 4 },
          { x: 0,              y: SHRINE_HALF_H,  idx: 5 },
          { x: -SHRINE_HALF_W, y: SHRINE_HALF_H,  idx: 6 },
          { x: -SHRINE_HALF_W, y: 0,              idx: 7 }
        ];
        for (const bz of shrineBraziers) {
          if (bz.x === -SHRINE_HALF_W && bz.y <= 0 || bz.y === -SHRINE_HALF_H) continue; // back-wall braziers: drawn with the landmarks (12u)
          renderList.push({
            type: 'BRAZIER',
            depth: bz.x + bz.y,
            data: bz
          });
        }
      }

      if (currentArena === 'FOREST') {
        for (const gp of getGroveEdgeProps()) {
          renderList.push({ type: 'GROVE_EDGE', depth: gp.x + gp.y, data: gp });
        }
      }
      if (currentArena === 'CITY') {
        for (const cp of getCityEdgeProps()) renderList.push({ type: 'CITY_EDGE', depth: cp.x + cp.y, data: cp });
      }
      if (currentArena === 'BEACH') {
        for (const tk of getBeachTikiPositions()) {
          renderList.push({ type: 'TIKI', depth: tk.x + tk.y, data: tk });
        }
      }

      if (gameState !== 'MENU') drawUltimateFloorFx(ctx);

      for (const f of (gameState === 'MENU' ? [] : fighters)) {
        if (f.pveGone) continue; // popped PvE shape
        if (f.isShape) { renderList.push({ type: 'FIGHTER', depth: f.x + f.y, fighter: f }); continue; } // shapes draw their own shadow (12w)
        // Draw Ground Shadow directly on floor
        const shadowIso = toIso(f.x, f.y, 0);
        const fIsoNow = toIso(f.x, f.y, f.z);
        const shadowScale = Math.max(0.32, 1 - f.z / 320);
        ctx.save();
        ctx.translate(shadowIso.isoX, shadowIso.isoY);
        ctx.scale(1, 0.5);
        ctx.fillStyle = 'rgba(5, 3, 10, 0.65)';
        ctx.beginPath();
        ctx.arc(0, 0, 26 * shadowScale, 0, Math.PI * 2);
        ctx.fill();

        // Player Ring Indicator
        if (f.state !== 'KO') { // defeated fighters lose their team ring
          ctx.strokeStyle = fighterRingColor(f);
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, 30 * shadowScale, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();

        // Vertical Altitude Tether Line & Meteor Dive Pillar when airborne so 3D height is unmistakable!
        if (f.z > 14) {
          ctx.save();
          if ((f.state === 'DUNK_DIVE' || f.state === 'DUNK_VICTIM_DIVE') && !f.mageSlammed && !f.orbSlammed) {
            // Blazing vertical/diagonal Meteor Dive Comet Pillar connecting airborne fighters to impact point
            const beamGrad = ctx.createLinearGradient(fIsoNow.isoX, fIsoNow.isoY - 35, shadowIso.isoX, shadowIso.isoY);
            beamGrad.addColorStop(0, '#ffffff');
            beamGrad.addColorStop(0.45, f.config.glowColor);
            beamGrad.addColorStop(1, 'rgba(245, 197, 66, 0.15)');
            ctx.strokeStyle = beamGrad;
            ctx.lineWidth = 18;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(fIsoNow.isoX, fIsoNow.isoY - 30);
            ctx.lineTo(shadowIso.isoX, shadowIso.isoY);
            ctx.stroke();
          } else if (!f.mageSlammed && !f.orbSlammed) {
            ctx.strokeStyle = f.team === myTeam() ? 'rgba(56, 189, 248, 0.45)' : 'rgba(251, 113, 133, 0.45)';
            ctx.lineWidth = 1.6;
            ctx.setLineDash([5, 5]);
            ctx.beginPath();
            ctx.moveTo(shadowIso.isoX, shadowIso.isoY);
            ctx.lineTo(fIsoNow.isoX, fIsoNow.isoY);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Afterimages
        for (const aft of f.afterimages) {
          renderList.push({
            type: 'GHOST',
            depth: aft.x + aft.y - 1,
            fighter: f,
            aft
          });
        }

        renderList.push({
          type: 'FIGHTER',
          depth: f.x + f.y,
          fighter: f
        });
      }

      renderList.sort((a, b) => a.depth - b.depth);

      for (const item of renderList) {
        if (item.type === 'CITY_EDGE') {
          drawCityEdgeProp(ctx, item.data);
        } else if (item.type === 'PILLAR') {
          if (currentArena === 'WASTELAND') {
            drawWasteObstacle(ctx, item.data);
          } else if (currentArena === 'SHAPES') {
            drawShapesObstacle(ctx, item.data);
          } else if (currentArena === 'CITY') {
            drawCityObstacle(ctx, item.data);
          } else if (currentArena === 'BEACH') {
            drawBeachObstacle(ctx, item.data);
          } else if (currentArena === 'FOREST') {
            drawGroveObstacle(ctx, item.data);
          } else if (item.data.kind === 'TORO') {
            drawStoneLantern(ctx, item.data);
          } else if (item.data.kind === 'CENSER') {
            drawShrineCenser(ctx, item.data);
          } else {
            drawToriiPillar(ctx, item.data);
          }
        } else if (item.type === 'BRAZIER') {
          drawCornerBrazier(ctx, item.data);
        } else if (item.type === 'TIKI') {
          drawTikiTorch(ctx, item.data);
        } else if (item.type === 'GROVE_EDGE') {
          drawGroveEdgeProp(ctx, item.data);
        } else if (item.type === 'FOREST_PROP') {
          drawForestPerimeterProp(ctx, item.data);
        } else if (item.type === 'GHOST') {
          const gIso = toIso(item.aft.x, item.aft.y, item.aft.z);
          drawDonghuaFighter(ctx, item.fighter, gIso.isoX, gIso.isoY, 1.35, true);
        } else if (item.type === 'FIGHTER') {
          const f = item.fighter;
          const fIso = toIso(f.x, f.y, f.z);
          drawDonghuaFighter(ctx, f, fIso.isoX, fIso.isoY, 1.35, false);
          drawUltimateFighterFx(ctx, f, fIso);
          if (typeof drawMageUltFighter === 'function') drawMageUltFighter(ctx, f, fIso);
          drawAirThrowFx(ctx, f, fIso);
          if (is2v2) drawTeamMarker(ctx, f, fIso);

          // Draw CHASE READY Target Lock Reticle on Launched Opponent!
          const opp = comboAttackerOf(f);
          if (opp.chaseWindowTimer > 0 && f.state === 'LAUNCHED') {
            ctx.save();
            ctx.translate(fIso.isoX, fIso.isoY - 45);
            ctx.rotate(f.animTime * 0.12);
            ctx.strokeStyle = '#f5c542';
            ctx.lineWidth = 3;
            ctx.strokeRect(-26, -26, 52, 52);
            ctx.restore();
          }

          // Draw ONMYO MYSTIC Telekinetic Air-Hold Tether & Crushing Orb VFX!
          const oppChannelingOrbAir = orbLike(opp.classObj.id) && ['CHASE_LEAP', 'AIR_ATTACK1', 'AIR_ATTACK2', 'AIR_ATTACK3'].includes(opp.state);
          const showOrbTether = f.z > 8 && (
            (f.heldByOrbChase && f.state === 'LAUNCHED' && oppChannelingOrbAir) ||
            (f.orbSlammed && (f.state === 'DUNK_VICTIM_DIVE' || f.state === 'KO'))
          );
          if (showOrbTether && opp.classObj.id === 'FAN') {
            drawFanHoldFx(ctx, f, opp, fIso, toIso(opp.x, opp.y, opp.z)); // Tessen Dancer: wind vortex / Tempest Downdraft (08f)
          } else if (showOrbTether) {
            const oppIso = toIso(opp.x, opp.y, opp.z);
            ctx.save();
            // 1. Astral Telekinetic Tether Beam from Onmyo Mystic's palm to the suspended victim
            const tetherGrad = ctx.createLinearGradient(oppIso.isoX, oppIso.isoY - 42, fIso.isoX, fIso.isoY - 40);
            tetherGrad.addColorStop(0, opp.config.trimColor);
            tetherGrad.addColorStop(0.5, opp.config.glowColor);
            tetherGrad.addColorStop(1, '#ffffff');
            ctx.strokeStyle = tetherGrad;
            ctx.lineWidth = f.orbSlammed ? 8.5 : 4.5;
            ctx.setLineDash([10, 6]);
            ctx.beginPath();
            ctx.moveTo(oppIso.isoX, oppIso.isoY - 42);
            ctx.quadraticCurveTo((oppIso.isoX + fIso.isoX) * 0.5, Math.min(oppIso.isoY, fIso.isoY) - 95, fIso.isoX, fIso.isoY - 40);
            ctx.stroke();
            ctx.setLineDash([]);

            // 2. Telekinetic Prison Rings & Giant Crushing Spirit Orb over Victim
            ctx.translate(fIso.isoX, fIso.isoY - 42);
            const orbR = f.orbSlammed ? 38 : 28;
            const sphereGrad = ctx.createRadialGradient(0, f.orbSlammed ? -28 : 0, 4, 0, f.orbSlammed ? -28 : 0, orbR * 1.35);
            sphereGrad.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
            sphereGrad.addColorStop(0.5, opp.config.glowColor + '88');
            sphereGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = sphereGrad;
            ctx.beginPath();
            ctx.arc(0, f.orbSlammed ? -28 : 0, orbR * 1.35, 0, Math.PI * 2);
            ctx.fill();

            // Rotating Gyro-Seals around suspended target (glows gold during Just Dunk sweet-spot window!)
            const inSweetWindow = opp.stateTimer >= 8 && opp.stateTimer <= 28;
            ctx.rotate(f.animTime * 0.16);
            ctx.strokeStyle = inSweetWindow ? '#f5c542' : opp.config.glowColor;
            ctx.lineWidth = inSweetWindow ? 3.4 : 2.2;
            ctx.beginPath();
            ctx.ellipse(0, 0, 34, 14, 0.35, 0, Math.PI * 2);
            ctx.ellipse(0, 0, 34, 14, -0.35, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // Draw ASTRAL ARCHMAGE Ranged Star-Bind Constellation & Extinction Starfall Comet Dunk VFX!
          const oppChannelingMageAir = opp.classObj.id === 'MAGE' && ['CHASE_LEAP', 'AIR_ATTACK1', 'AIR_ATTACK2', 'AIR_ATTACK3'].includes(opp.state);
          const showMageStarfall = f.z > 8 && (
            (f.boundByMageSigil && f.state === 'LAUNCHED' && oppChannelingMageAir) ||
            (f.mageSlammed && (f.state === 'DUNK_VICTIM_DIVE' || f.state === 'KO'))
          );
          if (showMageStarfall) {
            const oppIso = toIso(opp.x, opp.y, opp.z);
            const floorIso = toIso(f.x, f.y, 0);
            const skyGateIso = toIso(f.x, f.y, 260);
            const inSweetWindow = opp.stateTimer >= 8 && opp.stateTimer <= 28;
            const portalColor = (f.mageSlammed ? f.mageSlamSweet : inSweetWindow) ? '#f5c542' : opp.config.glowColor;
            const subColor = opp.config.trimColor;

            // 1. Arcane Caster Astrolabe Circle hovering beneath the Archmage
            ctx.save();
            ctx.translate(oppIso.isoX, oppIso.isoY);
            ctx.scale(1, 0.5);
            ctx.rotate(f.animTime * 0.08);
            ctx.strokeStyle = portalColor;
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.arc(0, 0, 44, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeRect(-30, -30, 60, 60);
            ctx.restore();

            // 2. Fixed High-Altitude Celestial Star-Gate Portal in the Sky (z = 260)
            const gateX = skyGateIso.isoX;
            const gateY = skyGateIso.isoY;
            ctx.save();
            ctx.translate(gateX, gateY);
            ctx.scale(1, 0.44);
            ctx.rotate(-f.animTime * 0.11);

            const gateGrad = ctx.createRadialGradient(0, 0, 6, 0, 0, 82);
            gateGrad.addColorStop(0, '#ffffff');
            gateGrad.addColorStop(0.45, portalColor + '99');
            gateGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = gateGrad;
            ctx.beginPath();
            ctx.arc(0, 0, 82, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = portalColor;
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.arc(0, 0, 62, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.6;
            ctx.strokeRect(-41, -41, 82, 82);
            ctx.rotate(Math.PI / 4);
            ctx.strokeStyle = subColor;
            ctx.strokeRect(-41, -41, 82, 82);
            ctx.restore();

            // 3. Starlight Confinement Cage (during Chase Hold) OR Sakuga Extinction Starfall Spear (during Dunk Slam!)
            ctx.save();
            if (f.mageSlammed) {
              const groundY = floorIso.isoY;
              const totalSpan = Math.max(40, groundY - gateY);
              const diveProg = Math.min(1, Math.max(0, 1 - f.z / 160));

              // 3A. Ground Target Magic Seal expanding as the comet approaches the floor
              ctx.save();
              ctx.translate(floorIso.isoX, groundY);
              ctx.scale(1, 0.5);
              ctx.rotate(f.animTime * 0.14);
              const sealR = 36 + diveProg * 54;
              ctx.strokeStyle = portalColor;
              ctx.lineWidth = 2.6;
              ctx.beginPath();
              ctx.arc(0, 0, sealR, 0, Math.PI * 2);
              ctx.stroke();
              ctx.strokeStyle = subColor;
              ctx.lineWidth = 1.5;
              ctx.strokeRect(-sealR * 0.68, -sealR * 0.68, sealR * 1.36, sealR * 1.36);
              ctx.restore();

              // 3B. Tapered Conical Starlight Wake from Sky Gate down to the plummeting victim (no hard rectangle edges!)
              const tipY = Math.min(groundY, fIso.isoY + 8);
              const coneGrad = ctx.createLinearGradient(gateX, gateY, gateX, tipY);
              coneGrad.addColorStop(0, portalColor + '00');
              coneGrad.addColorStop(0.18, portalColor + '66');
              coneGrad.addColorStop(0.75, subColor + '99');
              coneGrad.addColorStop(1, '#ffffff00');
              ctx.fillStyle = coneGrad;
              ctx.beginPath();
              ctx.moveTo(gateX - 42, gateY);
              ctx.lineTo(gateX + 42, gateY);
              ctx.lineTo(fIso.isoX + 14, tipY);
              ctx.lineTo(fIso.isoX - 14, tipY);
              ctx.closePath();
              ctx.fill();

              // 3C. Dual Helical Starlight Ribbons spiraling down from the Sky Gate around the victim
              for (let h = 0; h < 2; h++) {
                ctx.strokeStyle = h === 0 ? '#ffffff' : portalColor;
                ctx.lineWidth = h === 0 ? 2.4 : 3.2;
                ctx.beginPath();
                const steps = 16;
                for (let s = 0; s <= steps; s++) {
                  const u = s / steps;
                  const py = gateY + (tipY - gateY) * u;
                  const taper = (1 - u * 0.55) * 32;
                  const px = gateX + Math.sin(u * Math.PI * 3.5 - f.animTime * 0.35 + h * Math.PI) * taper;
                  if (s === 0) ctx.moveTo(px, py);
                  else ctx.lineTo(px, py);
                }
                ctx.stroke();
              }

              // 3D. High-Velocity Vertical Sakuga Speed-Streaks
              ctx.strokeStyle = '#ffffffcc';
              ctx.lineWidth = 1.8;
              for (let k = -2; k <= 2; k++) {
                if (k === 0) continue;
                const sx = fIso.isoX + k * 13;
                const syTop = Math.max(gateY, fIso.isoY - 95 - Math.abs(k) * 14);
                ctx.beginPath();
                ctx.moveTo(sx, syTop);
                ctx.lineTo(sx, fIso.isoY - 8);
                ctx.stroke();
              }

              // 3E. Sculpted Crystalline Star-Lance / Astral Comet Crown framing the victim (replaces flat yellow circle!)
              const lanceY = fIso.isoY - 22;
              ctx.save();
              ctx.translate(fIso.isoX, lanceY);

              // Swept V-shaped shockwave wings behind the descending star-lance
              const wingGrad = ctx.createLinearGradient(0, 28, 0, -58);
              wingGrad.addColorStop(0, '#ffffff');
              wingGrad.addColorStop(0.45, portalColor);
              wingGrad.addColorStop(1, portalColor + '00');
              ctx.fillStyle = wingGrad;
              ctx.beginPath();
              ctx.moveTo(0, 32);
              ctx.quadraticCurveTo(22, -4, 46, -42);
              ctx.quadraticCurveTo(16, -18, 10, -58);
              ctx.lineTo(0, -34);
              ctx.lineTo(-10, -58);
              ctx.quadraticCurveTo(-16, -18, -46, -42);
              ctx.quadraticCurveTo(-22, -4, 0, 32);
              ctx.closePath();
              ctx.fill();

              // Sharp 4-Pointed Astral Star-Lance Spearhead
              ctx.fillStyle = '#ffffff';
              ctx.strokeStyle = portalColor;
              ctx.lineWidth = 2.2;
              ctx.beginPath();
              ctx.moveTo(0, 36);   // Downward piercing tip
              ctx.lineTo(11, 4);
              ctx.lineTo(30, -2);
              ctx.lineTo(9, -10);
              ctx.lineTo(0, -44);  // Upper trailing spire
              ctx.lineTo(-9, -10);
              ctx.lineTo(-30, -2);
              ctx.lineTo(-11, 4);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();

              // Descending Mach Shock-Ring around the spearhead waist
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 2.4;
              ctx.beginPath();
              ctx.ellipse(0, 6, 28, 9, 0, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            } else {
              // Zero-G Constellation Bind: Vertical starlight bars & orbiting star-runes around suspended target
              ctx.strokeStyle = portalColor + '88';
              ctx.lineWidth = 2.0;
              ctx.setLineDash([8, 6]);
              for (let b = -1; b <= 1; b++) {
                ctx.beginPath();
                ctx.moveTo(gateX + b * 24, gateY);
                ctx.lineTo(fIso.isoX + b * 18, fIso.isoY - 10);
                ctx.stroke();
              }
              ctx.setLineDash([]);

              // Orbiting Starlight Diamonds around Victim
              ctx.translate(fIso.isoX, fIso.isoY - 40);
              for (let s = 0; s < 4; s++) {
                const ang = f.animTime * 0.14 + (s * Math.PI) / 2;
                const sx = Math.cos(ang) * 34;
                const sy = Math.sin(ang) * 14;
                ctx.fillStyle = inSweetWindow ? '#f5c542' : '#ffffff';
                ctx.beginPath();
                ctx.moveTo(sx, sy - 5);
                ctx.lineTo(sx + 4, sy);
                ctx.lineTo(sx, sy + 5);
                ctx.lineTo(sx - 4, sy);
                ctx.closePath();
                ctx.fill();
              }
            }
            ctx.restore();
          }
        }
      }

      // 4A. Draw Mage 360° World-Space Linear Arcane Beam on RMB / Heavy Launch & Air Finisher
      for (const f of fighters) {
        if (f.activeSlash && f.activeSlash.classId === 'MAGE' && f.activeSlash.linear) {
          const sl = f.activeSlash;
          const prog = 1 - sl.life / sl.maxLife;
          const fade = Math.sin(prog * Math.PI);
          const pinch = prog < 0.15 ? (prog / 0.15) : Math.max(0.12, 1 - Math.pow((prog - 0.15) / 0.85, 1.6));
          const beamAngle = sl.facing !== undefined ? sl.facing : f.facing;
          const extendRatio = Math.min(1, prog * 3.2);
          const beamLen = sl.radius * extendRatio;

          // Anchor beam origin at the raised Astral Staff crystal height (z + 64) along the 360° aim ray
          const originIso = toIso(f.x, f.y, f.z + 64);
          let endIso = toIso(f.x + Math.cos(beamAngle) * beamLen, f.y + Math.sin(beamAngle) * beamLen, f.z + 64);
          if (sl.airTarget) { // Air Combo finisher: the beam reaches out to wherever the target is (and a little past it)
            const tIso = toIso(sl.airTarget.x, sl.airTarget.y, sl.airTarget.z + 42);
            const k = extendRatio * 1.12;
            endIso = { isoX: originIso.isoX + (tIso.isoX - originIso.isoX) * k, isoY: originIso.isoY + (tIso.isoY - originIso.isoY) * k };
          }
          const rayDx = endIso.isoX - originIso.isoX;
          const rayDy = endIso.isoY - originIso.isoY;
          const rayDist = Math.hypot(rayDx, rayDy) || 1;
          const screenAng = Math.atan2(rayDy, rayDx);

          // Offset start point to the tip of the extended staff crystal
          const muzzleOffset = Math.min(46, rayDist * 0.32);
          const startX = originIso.isoX + Math.cos(screenAng) * muzzleOffset;
          const startY = originIso.isoY + Math.sin(screenAng) * muzzleOffset;
          const screenLen = Math.max(18, rayDist - muzzleOffset);
          const phase = f.animTime * 0.55;

          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, fade * 1.25));
          ctx.translate(startX, startY);
          ctx.rotate(screenAng);

          // 1. Ambient Outer Mana Bloom
          const halfW = 19 * pinch;
          const outerGrad = ctx.createLinearGradient(0, -halfW * 1.6, 0, halfW * 1.6);
          outerGrad.addColorStop(0, f.config.glowColor + '00');
          outerGrad.addColorStop(0.5, f.config.glowColor + '66');
          outerGrad.addColorStop(1, f.config.glowColor + '00');
          ctx.fillStyle = outerGrad;
          ctx.beginPath();
          ctx.ellipse(screenLen * 0.5, 0, screenLen * 0.54, halfW * 1.6, 0, 0, Math.PI * 2);
          ctx.fill();

          // 2. Dynamic Undulating Sakuga Plasma Torrent Silhouette (tapered nozzle -> roaring wave body -> spearhead tip)
          const segs = 20;
          const buildBeamPath = (widthScale) => {
            const path = new Path2D();
            path.moveTo(0, 0);
            for (let i = 0; i <= segs; i++) {
              const u = i / segs;
              const x = u * screenLen;
              const env = Math.sin(Math.pow(u, 0.45) * Math.PI * 0.92);
              const wave = Math.sin(u * 14 - phase) * 2.6 + Math.cos(u * 23 + phase * 1.3) * 1.4;
              const y = (halfW * env + wave * pinch) * widthScale;
              path.lineTo(x, -y);
            }
            path.lineTo(screenLen + 14 * widthScale, 0);
            for (let i = segs; i >= 0; i--) {
              const u = i / segs;
              const x = u * screenLen;
              const env = Math.sin(Math.pow(u, 0.45) * Math.PI * 0.92);
              const wave = Math.sin(u * 14 - phase + 1.1) * 2.6 + Math.cos(u * 23 + phase * 1.3) * 1.4;
              const y = (halfW * env + wave * pinch) * widthScale;
              path.lineTo(x, y);
            }
            path.closePath();
            return path;
          };

          const outerPath = buildBeamPath(1.0);
          const corePath = buildBeamPath(0.48);

          // Bold Sakuga dark ink border + vibrant outer plasma fill
          ctx.strokeStyle = '#090612';
          ctx.lineWidth = 4.2;
          ctx.lineJoin = 'round';
          ctx.stroke(outerPath);

          const bodyGrad = ctx.createLinearGradient(0, 0, screenLen, 0);
          bodyGrad.addColorStop(0, f.config.trimColor);
          bodyGrad.addColorStop(0.22, f.config.glowColor);
          bodyGrad.addColorStop(0.8, f.config.glowColor);
          bodyGrad.addColorStop(1, '#ffffff');
          ctx.fillStyle = bodyGrad;
          ctx.fill(outerPath);

          // Blazing white inner core
          ctx.fillStyle = '#ffffff';
          ctx.fill(corePath);

          // 3. Dual Counter-Spiraling Helical Energy Ribbons corkscrewing down the beam
          for (let h = 0; h < 2; h++) {
            ctx.strokeStyle = h === 0 ? f.config.trimColor : '#ffffff';
            ctx.lineWidth = (h === 0 ? 2.6 : 1.8) * pinch;
            ctx.beginPath();
            for (let i = 0; i <= 24; i++) {
              const u = i / 24;
              const x = u * screenLen;
              const amp = (4 + Math.sin(u * Math.PI) * 13) * pinch;
              const y = Math.sin(u * Math.PI * 5 - phase * 1.5 + h * Math.PI) * amp;
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.stroke();
          }

          // 4. Crackling Sakuga Arcane Lightning Filaments dancing along the beam
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.35;
          ctx.beginPath();
          let lx = 8, ly = 0;
          ctx.moveTo(lx, ly);
          while (lx < screenLen - 12) {
            lx += 16 + ((Math.sin(lx * 0.7 + phase) + 1) * 8);
            ly = Math.sin(lx * 1.9 - phase * 2.3) * (halfW * 1.15);
            ctx.lineTo(Math.min(screenLen, lx), ly);
          }
          ctx.stroke();

          // 5. Traveling Shockwave Rings rushing from muzzle to tip
          for (let rIdx = 0; rIdx < 3; rIdx++) {
            const ringU = ((rIdx / 3) + prog * 1.35) % 1;
            const rx = ringU * screenLen;
            const ryRad = (8 + Math.sin(ringU * Math.PI) * 12) * pinch;
            ctx.strokeStyle = rIdx % 2 === 0 ? '#ffffff' : f.config.trimColor;
            ctx.lineWidth = 2.0 * (1 - ringU * 0.4);
            ctx.beginPath();
            ctx.ellipse(rx, 0, 5.5, ryRad, 0, 0, Math.PI * 2);
            ctx.stroke();
          }

          // 6. Spinning Isometric Arcane Muzzle Sigil & Starburst at Staff Crystal Origin (0,0)
          ctx.save();
          ctx.scale(0.46, 1.0);
          ctx.rotate(phase * 0.8);
          const sigilR = (22 + Math.sin(phase) * 3) * Math.min(1.15, pinch * 1.3);
          ctx.strokeStyle = f.config.trimColor;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(0, 0, sigilR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.6;
          ctx.strokeRect(-sigilR * 0.68, -sigilR * 0.68, sigilR * 1.36, sigilR * 1.36);
          ctx.rotate(Math.PI / 4);
          ctx.strokeRect(-sigilR * 0.68, -sigilR * 0.68, sigilR * 1.36, sigilR * 1.36);
          ctx.restore();

          // 4-Pointed Sakuga Star Flare at Muzzle & Tip
          const drawStarFlare = (fx, fy, rad) => {
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.moveTo(fx, fy - rad);
            ctx.quadraticCurveTo(fx + rad * 0.18, fy - rad * 0.18, fx + rad * 1.35, fy);
            ctx.quadraticCurveTo(fx + rad * 0.18, fy + rad * 0.18, fx, fy + rad);
            ctx.quadraticCurveTo(fx - rad * 0.18, fy + rad * 0.18, fx - rad * 1.35, fy);
            ctx.quadraticCurveTo(fx - rad * 0.18, fy - rad * 0.18, fx, fy - rad);
            ctx.closePath();
            ctx.fill();
          };
          drawStarFlare(2, 0, 16 * pinch);
          drawStarFlare(screenLen, 0, 22 * pinch);

          ctx.restore();
        }

        // 4A-2. Draw Serpent Lasher 360° World-Space Long Whip Grapple Throw & Pull [Q] (Anchored to Whip Handle!)
        if (f.activeSlash && f.activeSlash.classId === 'WHIPPER' && f.activeSlash.whipPull) {
          const sl = f.activeSlash;
          const opp = oppOf(f);
          const prog = 1 - sl.life / sl.maxLife;
          const fade = Math.sin(prog * Math.PI);
          const whipAng = sl.facing !== undefined ? sl.facing : f.facing;

          const startIso = toIso(f.x + Math.cos(whipAng) * 18, f.y + Math.sin(whipAng) * 18, f.z + 42);
          let tipWorldX, tipWorldY, tipWorldZ;
          if (f.whipHookedOpp && opp.state !== 'KO') {
            tipWorldX = opp.x;
            tipWorldY = opp.y;
            tipWorldZ = opp.z + 38;
          } else {
            const extend = prog < 0.45 ? (prog / 0.45) : Math.max(0, 1 - (prog - 0.45) / 0.55);
            const curLen = sl.radius * extend;
            tipWorldX = f.x + Math.cos(whipAng) * curLen;
            tipWorldY = f.y + Math.sin(whipAng) * curLen;
            tipWorldZ = f.z + 40;
          }
          const endIso = toIso(tipWorldX, tipWorldY, tipWorldZ);

          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, fade * 1.3));
          const midX = (startIso.isoX + endIso.isoX) * 0.5;
          const midY = (startIso.isoY + endIso.isoY) * 0.5 - Math.sin(prog * Math.PI * 2) * 14;

          // Physical Dark Iron Whip Cord
          ctx.strokeStyle = '#1b1424';
          ctx.lineWidth = 5.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(startIso.isoX, startIso.isoY);
          ctx.quadraticCurveTo(midX, midY, endIso.isoX, endIso.isoY);
          ctx.stroke();

          // Inner Whip Spine
          ctx.strokeStyle = f.config.glowColor;
          ctx.lineWidth = 2.4;
          ctx.stroke();

          // Segmented Gold Vertebrae Nodes along the Extended Grapple Whip
          ctx.fillStyle = f.config.trimColor;
          ctx.strokeStyle = '#1b1424';
          ctx.lineWidth = 1.2;
          for (let s = 1; s <= 9; s++) {
            const u = s / 10;
            const iu = 1 - u;
            const nx = iu * iu * startIso.isoX + 2 * iu * u * midX + u * u * endIso.isoX;
            const ny = iu * iu * startIso.isoY + 2 * iu * u * midY + u * u * endIso.isoY;
            ctx.beginPath();
            ctx.arc(nx, ny, 2.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }

          // Barbed Scorpion-Stinger Tip at the End of the Grapple Whip
          const tanAng = Math.atan2(endIso.isoY - midY, endIso.isoX - midX);
          ctx.translate(endIso.isoX, endIso.isoY);
          ctx.rotate(tanAng);
          ctx.fillStyle = f.config.glowColor;
          ctx.strokeStyle = '#1b1424';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(11, 0);
          ctx.lineTo(-3, -6);
          ctx.lineTo(1.5, 0);
          ctx.lineTo(-3, 6);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }

      drawFanWorldFx(ctx); // Fan: Whirlwind + Gale Scar trails (08f)
      // 4B. Draw Active Ranged Projectiles (Onmyo Mystic's Ranged Stun Orb)
      for (const proj of projectiles) {
        if (proj.kind === 'tracer' || proj.kind === 'repulse' || proj.kind === 'pillar') {
          drawGunnerProjectile(ctx, proj);
          continue;
        }
        if (proj.kind === 'ultshell') {
          drawUltProjectile(ctx, proj);
          continue;
        }
        if (proj.kind === 'reaperBolt') {
          drawReaperBolt(ctx, proj);
          continue;
        }
        if (proj.kind === 'fanUlt') {
          drawFanUltProjectile(ctx, proj);
          continue;
        }
        if (proj.kind === 'fanVortex') {
          drawFanVortex(ctx, proj);
          continue;
        }
        if (Z_PROJ_KINDS.includes(proj.kind)) {
          drawZProjectile(ctx, proj);
          continue;
        }
        const pIso = toIso(proj.x, proj.y, proj.z);
        const shadowIso = toIso(proj.x, proj.y, 0);

        // Ground shadow under orb
        ctx.save();
        ctx.translate(shadowIso.isoX, shadowIso.isoY);
        ctx.scale(1, 0.5);
        ctx.fillStyle = 'rgba(9, 6, 18, 0.45)';
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Glowing Astral Stun Sphere & Rotating Gyro-Seal
        ctx.save();
        ctx.translate(pIso.isoX, pIso.isoY);
        const halo = ctx.createRadialGradient(0, 0, 3, 0, 0, 28);
        halo.addColorStop(0, '#ffffff');
        halo.addColorStop(0.45, proj.color);
        halo.addColorStop(0.85, proj.trimColor);
        halo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, 28, 0, Math.PI * 2);
        ctx.fill();

        ctx.rotate(proj.life * 0.25);
        ctx.strokeStyle = proj.trimColor;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, 20, 8, 0.4, 0, Math.PI * 2);
        ctx.ellipse(0, 0, 20, 8, -0.4, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#090612';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }

      // 5. Draw Hit Sparks & Drifting Sakura Petals
      for (const p of particles) {
        const pIso = toIso(p.x, p.y, p.z);
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        if (p.kind) drawFxParticle(ctx, p, pIso); // gacha hit sparks / trail particles (13i)
        else {
          ctx.beginPath();
          ctx.arc(pIso.isoX, pIso.isoY, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      for (const pet of sakuraPetals) {
        const petIso = toIso(pet.x, pet.y, pet.z);
        ctx.save();
        ctx.translate(petIso.isoX, petIso.isoY);
        if (currentArena === 'WASTELAND') {
          drawWasteMote(ctx, pet);
        } else if (currentArena === 'SHAPES') {
          drawShapesMote(ctx, pet);
        } else if (currentArena === 'CITY') {
          drawCityMote(ctx, pet);
        } else if (currentArena === 'BEACH') {
          drawBeachMote(ctx, pet);
        } else if (currentArena === 'FOREST') {
          // Verdant Spirit Grove: Mix of glowing golden-green fireflies & drifting spirit leaves
          if (isNightNow() || Math.abs(Math.round(pet.size * 10)) % 3 === 0) { // at night every particle is a firefly
            const pulse = 0.55 + 0.45 * Math.sin(Date.now() * 0.008 + pet.x);
            const ffGrad = ctx.createRadialGradient(0, 0, 0.5, 0, 0, pet.size * 2.4);
            ffGrad.addColorStop(0, `rgba(254, 240, 138, ${pulse})`);
            ffGrad.addColorStop(0.45, `rgba(52, 211, 153, ${pulse * 0.7})`);
            ffGrad.addColorStop(1, 'rgba(16, 185, 129, 0)');
            ctx.fillStyle = ffGrad;
            ctx.beginPath();
            ctx.arc(0, 0, pet.size * 2.4, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.rotate(pet.rot);
            ctx.fillStyle = Math.round(pet.size) % 2 === 0 ? '#34d399' : '#a3e635';
            ctx.beginPath();
            ctx.moveTo(-pet.size * 1.1, 0);
            ctx.quadraticCurveTo(0, -pet.size * 0.65, pet.size * 1.1, 0);
            ctx.quadraticCurveTo(0, pet.size * 0.65, -pet.size * 1.1, 0);
            ctx.closePath();
            ctx.fill();
          }
        } else {
          ctx.rotate(pet.rot);
          ctx.fillStyle = '#fda4af';
          ctx.beginPath();
          ctx.ellipse(0, 0, pet.size, pet.size * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Night mood: soft vignette (before callouts so they stay crisp)
      drawNightVignette(ctx);

      // 6. Draw Floating Combat Callouts (JUST DUNK!, WALL COUNTER!, PERFECT PARRY!)
      for (const c of callouts) {
        const cIso = toIso(c.x, c.y, c.z);
        ctx.save();
        ctx.globalAlpha = Math.min(1, (c.life / c.maxLife) * 1.6);
        ctx.font = `900 ${Math.round(20 * c.scale)}px "Rajdhani", sans-serif`;
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#090612';
        ctx.lineWidth = 5;
        ctx.strokeText(c.text, cIso.isoX, cIso.isoY);
        ctx.fillStyle = c.color;
        ctx.fillText(c.text, cIso.isoX, cIso.isoY);
        ctx.restore();
      }

      ctx.restore();
      drawUltimateCutIn(ctx, W, H);
    }
    // Pre-computed deterministic stone cracks & weathering for the courtyard floor
    const ARENA_FLOOR_CRACKS = [
      { x: -180, y: -90, rot: 0.4, len: 65 },
      { x: 210, y: 130, rot: -1.1, len: 78 },
      { x: -95, y: 290, rot: 1.8, len: 62 },
      { x: 280, y: -240, rot: 2.5, len: 84 },
      { x: -390, y: -210, rot: -0.6, len: 72 },
      { x: 140, y: -420, rot: 0.9, len: 68 },
      { x: -420, y: 260, rot: -2.1, len: 74 },
      { x: 430, y: 220, rot: 0.2, len: 64 }
    ];

    function drawCelestialBackdrop(ctx, W, H) {
      if (currentArena === 'WASTELAND') { drawWastelandBackdrop(ctx, W, H); return; }
      if (currentArena === 'SHAPES') { drawShapesBackdrop(ctx, W, H); return; }
      if (currentArena === 'CITY') { drawCityBackdrop(ctx, W, H); return; }
      if (currentArena === 'BEACH') {
        if (isNightNow()) drawBeachNightBackdrop(ctx, W, H); else drawSunsetBackdrop(ctx, W, H);
        return;
      }
      if (currentArena === 'SHRINE' && !isNightNow()) { drawShrineDayBackdrop(ctx, W, H); return; }
      if (currentArena === 'FOREST' && isNightNow()) { drawForestNightBackdrop(ctx, W, H); return; }
      const now = Date.now() * 0.001;
      const isForest = currentArena === 'FOREST';

      // 1. Deep Celestial Twilight or Enchanted Forest Canopy Sky Gradient
      const skyGrad = ctx.createRadialGradient(W * 0.5, H * 0.28, 30, W * 0.5, H * 0.55, Math.max(W, H) * 0.9);
      if (isForest) {
        skyGrad.addColorStop(0, '#13382c');
        skyGrad.addColorStop(0.38, '#0a221b');
        skyGrad.addColorStop(0.72, '#05130f');
        skyGrad.addColorStop(1, '#020806');
      } else {
        skyGrad.addColorStop(0, '#2a1842');
        skyGrad.addColorStop(0.38, '#150d28');
        skyGrad.addColorStop(0.72, '#090614');
        skyGrad.addColorStop(1, '#040208');
      }
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, H);

      // 2. Twinkling Starfield / Forest Fireflies & Aurora / Canopy Sunbeams
      ctx.save();
      if (isForest) {
        // Enchanted Diagonal Canopy God-Rays filtering down from the upper forest crown
        for (let r = 0; r < 5; r++) {
          const rx = W * (0.18 + r * 0.16) + Math.sin(now * 0.4 + r) * 24;
          const rayGrad = ctx.createLinearGradient(rx, 0, rx + 140, H * 0.75);
          rayGrad.addColorStop(0, 'rgba(167, 243, 208, 0.09)');
          rayGrad.addColorStop(0.55, 'rgba(52, 211, 153, 0.04)');
          rayGrad.addColorStop(1, 'rgba(16, 185, 129, 0)');
          ctx.fillStyle = rayGrad;
          ctx.beginPath();
          ctx.moveTo(rx - 45, 0);
          ctx.lineTo(rx + 45, 0);
          ctx.lineTo(rx + 210, H * 0.78);
          ctx.lineTo(rx + 65, H * 0.78);
          ctx.closePath();
          ctx.fill();
        }
      } else {
        // Sweeping Celestial Qi Aurora Ribbon across the upper sky
        const auroraGrad = ctx.createLinearGradient(0, H * 0.08, W, H * 0.36);
        auroraGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
        auroraGrad.addColorStop(0.28, 'rgba(56, 189, 248, 0.08)');
        auroraGrad.addColorStop(0.52, 'rgba(192, 132, 252, 0.11)');
        auroraGrad.addColorStop(0.76, 'rgba(245, 197, 66, 0.07)');
        auroraGrad.addColorStop(1, 'rgba(225, 29, 72, 0)');
        ctx.fillStyle = auroraGrad;
        ctx.beginPath();
        ctx.moveTo(0, H * 0.22);
        ctx.bezierCurveTo(W * 0.32, H * 0.04 + Math.sin(now * 0.5) * 18, W * 0.68, H * 0.38 - Math.cos(now * 0.5) * 18, W, H * 0.16);
        ctx.lineTo(W, H * 0.32);
        ctx.bezierCurveTo(W * 0.68, H * 0.52 - Math.cos(now * 0.5) * 18, W * 0.32, H * 0.18 + Math.sin(now * 0.5) * 18, 0, H * 0.36);
        ctx.closePath();
        ctx.fill();
      }

      for (let s = 0; s < 42; s++) {
        const sx = ((s * 197.3) % 1) * W;
        const sy = ((s * 311.7) % 1) * (H * 0.65);
        const twinkle = 0.25 + 0.65 * Math.pow(Math.sin(now * 1.4 + s * 2.1), 2);
        ctx.fillStyle = isForest
          ? (s % 3 === 0 ? `rgba(163, 230, 53, ${twinkle})` : `rgba(110, 231, 183, ${twinkle * 0.85})`)
          : (s % 5 === 0 ? `rgba(245, 197, 66, ${twinkle})` : `rgba(226, 232, 240, ${twinkle * 0.8})`);
        ctx.beginPath();
        ctx.arc(sx, sy, s % 7 === 0 ? 2.0 : 1.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Periodic Shooting Star / Falling Spirit Seed across the upper sky
      const meteorCycle = (now * 0.35) % 4.5;
      if (meteorCycle < 1.0) {
        const mx = W * (0.78 - meteorCycle * 0.42);
        const my = H * (0.08 + meteorCycle * 0.18);
        const mGrad = ctx.createLinearGradient(mx, my, mx + 95, my - 42);
        mGrad.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
        mGrad.addColorStop(0.4, isForest ? 'rgba(52, 211, 153, 0.55)' : 'rgba(56, 189, 248, 0.45)');
        mGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.strokeStyle = mGrad;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.lineTo(mx + 95, my - 42);
        ctx.stroke();
      }

      // Giant Sovereign Moon & Horizon Silhouettes (When in combat)
      if (gameState !== 'FORGE') {
        const moonX = W * 0.5 - camera.x * 0.08;
        const moonY = H * 0.16 - camera.y * 0.05;
        const moonHalo = ctx.createRadialGradient(moonX, moonY, 18, moonX, moonY, 195);
        if (isForest) {
          moonHalo.addColorStop(0, 'rgba(209, 250, 229, 0.38)');
          moonHalo.addColorStop(0.45, 'rgba(52, 211, 153, 0.15)');
          moonHalo.addColorStop(1, 'rgba(16, 185, 129, 0)');
        } else {
          moonHalo.addColorStop(0, 'rgba(254, 243, 199, 0.35)');
          moonHalo.addColorStop(0.45, 'rgba(245, 197, 66, 0.12)');
          moonHalo.addColorStop(1, 'rgba(245, 197, 66, 0)');
        }
        ctx.fillStyle = moonHalo;
        ctx.beginPath();
        ctx.arc(moonX, moonY, 195, 0, Math.PI * 2);
        ctx.fill();

        // Outer Celestial / Druidic Astrolabe Ring around the Moon
        ctx.strokeStyle = isForest ? 'rgba(110, 231, 183, 0.22)' : 'rgba(245, 197, 66, 0.16)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(moonX, moonY, 72, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = isForest ? 'rgba(236, 253, 245, 0.92)' : 'rgba(254, 249, 231, 0.9)';
        ctx.beginPath();
        ctx.arc(moonX, moonY, 46, 0, Math.PI * 2);
        ctx.fill();

        // Distant Horizon Silhouettes: Immortal Peaks & Pagodas (SHRINE) OR Colossal World-Trees & Forest Crags (FOREST)
        const peaks = [
          { x: W * 0.14, y: H * 0.48, w: 190, h: 165, hasFeature: true },
          { x: W * 0.27, y: H * 0.52, w: 145, h: 120, hasFeature: false },
          { x: W * 0.76, y: H * 0.50, w: 165, h: 140, hasFeature: false },
          { x: W * 0.88, y: H * 0.46, w: 210, h: 180, hasFeature: true }
        ];
        peaks.forEach((pk, idx) => {
          const px = pk.x - camera.x * 0.12;
          const py = pk.y - camera.y * 0.08 + Math.sin(now * 0.8 + idx) * 4;
          const pkGrad = ctx.createLinearGradient(px, py - pk.h, px, py + 40);
          if (isForest) {
            pkGrad.addColorStop(0, '#143328');
            pkGrad.addColorStop(0.65, '#091914');
            pkGrad.addColorStop(1, 'rgba(5, 14, 11, 0)');
          } else {
            pkGrad.addColorStop(0, '#2b1d42');
            pkGrad.addColorStop(0.65, '#120b20');
            pkGrad.addColorStop(1, 'rgba(9, 6, 20, 0)');
          }
          ctx.fillStyle = pkGrad;
          ctx.beginPath();
          ctx.moveTo(px - pk.w * 0.5, py + 30);
          ctx.lineTo(px - pk.w * 0.18, py - pk.h * 0.65);
          ctx.lineTo(px, py - pk.h);
          ctx.lineTo(px + pk.w * 0.22, py - pk.h * 0.55);
          ctx.lineTo(px + pk.w * 0.5, py + 30);
          ctx.closePath();
          ctx.fill();

          if (pk.hasFeature) {
            const topY = py - pk.h;
            if (isForest) {
              // Distant Colossal World-Tree Canopy Silhouette & Bioluminescent Crown
              ctx.fillStyle = '#0c241c';
              ctx.fillRect(px - 7, topY - 28, 14, 34);
              ctx.beginPath();
              ctx.ellipse(px, topY - 34, 48, 22, 0, 0, Math.PI * 2);
              ctx.ellipse(px - 26, topY - 24, 32, 16, 0, 0, Math.PI * 2);
              ctx.ellipse(px + 26, topY - 24, 32, 16, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = 'rgba(110, 231, 183, 0.65)';
              ctx.beginPath();
              ctx.arc(px, topY - 32, 3.0, 0, Math.PI * 2);
              ctx.fill();
            } else {
              // Distant Illuminated Pagoda Spire on the Mountain Peak
              ctx.fillStyle = '#140c24';
              for (let tier = 0; tier < 3; tier++) {
                const tw = 22 - tier * 5;
                const ty = topY - 6 - tier * 9;
                ctx.beginPath();
                ctx.moveTo(px - tw, ty);
                ctx.quadraticCurveTo(px, ty - 5, px + tw, ty);
                ctx.lineTo(px + tw * 0.7, ty - 7);
                ctx.lineTo(px - tw * 0.7, ty - 7);
                ctx.closePath();
                ctx.fill();
              }
              ctx.fillStyle = 'rgba(245, 197, 66, 0.75)';
              ctx.beginPath();
              ctx.arc(px, topY - 11, 2.0, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          // Distant glowing waterfall stream
          ctx.strokeStyle = isForest ? 'rgba(110, 231, 183, 0.28)' : 'rgba(56, 189, 248, 0.25)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(px + 4, py - pk.h * 0.55);
          ctx.lineTo(px + 8, py + 10);
          ctx.stroke();
        });

        // Drifting Sea of Clouds / Bioluminescent Forest Mist in the lower abyss
        for (let c = 0; c < 6; c++) {
          const cx = ((c * 290 + now * (12 + c * 3)) % (W + 400)) - 200;
          const cy = H * (0.58 + (c % 3) * 0.12) - camera.y * 0.04;
          const cGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, 190);
          if (isForest) {
            cGrad.addColorStop(0, 'rgba(16, 68, 52, 0.28)');
            cGrad.addColorStop(0.55, 'rgba(8, 38, 29, 0.15)');
            cGrad.addColorStop(1, 'rgba(3, 14, 10, 0)');
          } else {
            cGrad.addColorStop(0, 'rgba(46, 32, 74, 0.26)');
            cGrad.addColorStop(0.55, 'rgba(24, 16, 42, 0.14)');
            cGrad.addColorStop(1, 'rgba(9, 6, 18, 0)');
          }
          ctx.fillStyle = cGrad;
          ctx.beginPath();
          ctx.ellipse(cx, cy, 190, 52, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    function drawOctagonalCourtyard(ctx) {
      const now = Date.now() * 0.002;
      const W2 = SHRINE_HALF_W; // 800
      const H2 = SHRINE_HALF_H; // 620

      // 8 perimeter vertices around the Rectangle (4 corners + 4 mid-edge points)
      const rectVerts = [
        { x: -W2, y: -H2 }, // 0: Top-Back Corner
        { x: 0,   y: -H2 }, // 1: Back-Right Mid
        { x: W2,  y: -H2 }, // 2: Right Corner
        { x: W2,  y: 0   }, // 3: Front-Right Mid
        { x: W2,  y: H2  }, // 4: Bottom-Front Corner
        { x: 0,   y: H2  }, // 5: Front-Left Mid
        { x: -W2, y: H2  }, // 6: Left Corner
        { x: -W2, y: 0   }  // 7: Back-Left Mid
      ];
      const corners = [rectVerts[0], rectVerts[2], rectVerts[4], rectVerts[6]];

      // ========================================================================
      // 1. SURROUNDING OUTER CELESTIAL LOTUS MOAT, VERANDA & 4 CORNER GAZEBOS
      // ========================================================================
      const moatW = W2 + 165;
      const moatH = H2 + 165;
      const moatCorners = [
        { x: -moatW, y: -moatH },
        { x: moatW,  y: -moatH },
        { x: moatW,  y: moatH  },
        { x: -moatW, y: moatH  }
      ];

      // 1A. Outer Floating Sanctuary Cliff Base (under the surrounding moat terrace)
      for (let i = 0; i < 4; i++) {
        const c1 = moatCorners[i];
        const c2 = moatCorners[(i + 1) % 4];
        const t1 = toIso(c1.x, c1.y, -26);
        const t2 = toIso(c2.x, c2.y, -26);
        if (t1.isoY + t2.isoY > -260) {
          const b1 = toIso(c1.x * 0.72, c1.y * 0.72, -235);
          const b2 = toIso(c2.x * 0.72, c2.y * 0.72, -235);
          ctx.fillStyle = i % 2 === 0 ? '#120c22' : '#0a0714';
          ctx.beginPath();
          ctx.moveTo(t1.isoX, t1.isoY);
          ctx.lineTo(t2.isoX, t2.isoY);
          ctx.lineTo(b2.isoX, b2.isoY);
          ctx.lineTo(b1.isoX, b1.isoY);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#05030a';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }

      // 1B. Outer Stepped Stone Promenade & Luminous Starlight Lotus Moat encircling the Rectangle (z = -24)
      ctx.save();
      ctx.beginPath();
      moatCorners.forEach((c, idx) => {
        const p = toIso(c.x, c.y, -24);
        if (idx === 0) ctx.moveTo(p.isoX, p.isoY);
        else ctx.lineTo(p.isoX, p.isoY);
      });
      ctx.closePath();
      ctx.fillStyle = '#1b142e';
      ctx.fill();
      ctx.strokeStyle = '#f5c542';
      ctx.lineWidth = 3.2;
      ctx.stroke();

      // Inner Glowing Astral Water Moat Channel around the main rectangular courtyard
      const waterW = W2 + 125;
      const waterH = H2 + 125;
      const waterCorners = [
        { x: -waterW, y: -waterH },
        { x: waterW,  y: -waterH },
        { x: waterW,  y: waterH  },
        { x: -waterW, y: waterH  }
      ];
      ctx.beginPath();
      waterCorners.forEach((c, idx) => {
        const p = toIso(c.x, c.y, -22);
        if (idx === 0) ctx.moveTo(p.isoX, p.isoY);
        else ctx.lineTo(p.isoX, p.isoY);
      });
      ctx.closePath();
      const moatGrad = ctx.createRadialGradient(0, 0, 260, 0, 0, 1100);
      moatGrad.addColorStop(0, 'rgba(56, 189, 248, 0.34)');
      moatGrad.addColorStop(0.65, 'rgba(14, 116, 144, 0.30)');
      moatGrad.addColorStop(1, 'rgba(15, 23, 42, 0.78)');
      ctx.fillStyle = moatGrad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.58)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Floating Glowing Lotus Lanterns & Lily Pads drifting in the surrounding Moat
      const moatLanterns = [
        { x: -W2 - 65, y: -320 }, { x: -W2 - 65, y: 290 },
        { x: W2 + 65,  y: -290 }, { x: W2 + 65,  y: 320 },
        { x: -380, y: -H2 - 65 }, { x: 380,  y: -H2 - 65 },
        { x: -380, y: H2 + 65  }, { x: 380,  y: H2 + 65  }
      ];
      moatLanterns.forEach((ml, mIdx) => {
        const driftX = ml.x + Math.sin(now + mIdx) * 12;
        const driftY = ml.y + Math.cos(now * 0.8 + mIdx) * 12;
        const mIso = toIso(driftX, driftY, -20);
        ctx.fillStyle = 'rgba(16, 185, 129, 0.55)';
        ctx.beginPath();
        ctx.ellipse(mIso.isoX, mIso.isoY, 13, 6.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(mIso.isoX, mIso.isoY - 2, 3.8, 0, Math.PI * 2);
        ctx.fill();
      });

      drawShrineMoatLife(ctx); // koi, lilies, ripples & glints

      // 1C. 4 Cardinal Arched Imperial Stone Bridges spanning the Moat into the Rectangular Arena
      const bridges = [
        { x1: -95, y1: -waterH, x2: 95, y2: -H2 }, // Back-North Bridge
        { x1: -95, y1: H2,      x2: 95, y2: waterH }, // Front-South Bridge
        { x1: -waterW, y1: -85, x2: -W2, y2: 85 }, // Left-West Bridge
        { x1: W2,      y1: -85, x2: waterW, y2: 85 }  // Right-East Bridge
      ];
      bridges.forEach(br => {
        const b1 = toIso(br.x1, br.y1, -10);
        const b2 = toIso(br.x2, br.y1, -10);
        const b3 = toIso(br.x2, br.y2, -10);
        const b4 = toIso(br.x1, br.y2, -10);
        ctx.fillStyle = '#2d2346';
        ctx.strokeStyle = '#f5c542';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(b1.isoX, b1.isoY);
        ctx.lineTo(b2.isoX, b2.isoY);
        ctx.lineTo(b3.isoX, b3.isoY);
        ctx.lineTo(b4.isoX, b4.isoY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });

      // 1D. 4 Surrounding Floating Corner Bell-Pavilion Gazebos outside the 4 Rectangle Corners
      const pavilions = [
        { x: -W2 - 220, y: -H2 - 190 },
        { x: W2 + 220,  y: -H2 - 190 },
        { x: W2 + 220,  y: H2 + 190  },
        { x: -W2 - 220, y: H2 + 190  }
      ];
      pavilions.forEach((pv, pIdx) => {
        const bobZ = -12 + Math.sin(now * 1.1 + pIdx * 1.6) * 9;
        const pIso = toIso(pv.x, pv.y, bobZ);
        const cCorner = toIso(corners[pIdx].x, corners[pIdx].y, -10);

        // Golden Spirit-Chain Bridge linking each Corner Pavilion to the Rectangular Shrine
        ctx.strokeStyle = 'rgba(245, 197, 66, 0.5)';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(pIso.isoX, pIso.isoY);
        ctx.quadraticCurveTo((pIso.isoX + cCorner.isoX) * 0.5, Math.max(pIso.isoY, cCorner.isoY) + 18, cCorner.isoX, cCorner.isoY);
        ctx.stroke();
        ctx.setLineDash([]);

        // Floating Stone Plinth
        ctx.fillStyle = '#1f1735';
        ctx.strokeStyle = '#f5c542';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(pIso.isoX, pIso.isoY, 56, 28, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 4 Vermilion Gazebo Columns & Swept Pagoda Roof
        [-28, 28].forEach(ox => {
          ctx.fillStyle = '#991b1b';
          ctx.fillRect(pIso.isoX + ox - 4, pIso.isoY - 58, 8, 56);
        });
        ctx.fillStyle = '#161129';
        ctx.strokeStyle = '#f5c542';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(pIso.isoX - 52, pIso.isoY - 54);
        ctx.quadraticCurveTo(pIso.isoX, pIso.isoY - 88, pIso.isoX + 52, pIso.isoY - 54);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Glowing Spirit Bell suspended inside the Pavilion
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(pIso.isoX, pIso.isoY - 34, 7, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();

      // ========================================================================
      // 2. RECTANGULAR PLATFORM STEPPED CORNICE RIM (z = 0 down to z = -22)
      // ========================================================================
      for (let i = 0; i < 4; i++) {
        const c1 = corners[i];
        const c2 = corners[(i + 1) % 4];
        const t1 = toIso(c1.x, c1.y, 0);
        const t2 = toIso(c2.x, c2.y, 0);
        const b1 = toIso(c1.x, c1.y, -22);
        const b2 = toIso(c2.x, c2.y, -22);

        ctx.fillStyle = i % 2 === 0 ? '#2d2346' : '#1f1833';
        ctx.beginPath();
        ctx.moveTo(t1.isoX, t1.isoY);
        ctx.lineTo(t2.isoX, t2.isoY);
        ctx.lineTo(b2.isoX, b2.isoY);
        ctx.lineTo(b1.isoX, b1.isoY);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#090612';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        ctx.strokeStyle = 'rgba(245, 197, 66, 0.6)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(b1.isoX, b1.isoY - 5);
        ctx.lineTo(b2.isoX, b2.isoY - 5);
        ctx.stroke();
      }

      // ========================================================================
      // 3. PAVED RECTANGULAR COURTYARD FLOOR, GRID TILES & BAGUA ARRAY
      // ========================================================================
      ctx.save();
      ctx.beginPath();
      corners.forEach((c, idx) => {
        const p = toIso(c.x, c.y, 0);
        if (idx === 0) ctx.moveTo(p.isoX, p.isoY);
        else ctx.lineTo(p.isoX, p.isoY);
      });
      ctx.closePath();

      const floorGrad = ctx.createRadialGradient(0, 0, 40, 0, 0, 920);
      floorGrad.addColorStop(0, '#352a52');
      floorGrad.addColorStop(0.4, '#261e3c');
      floorGrad.addColorStop(0.78, '#1b142c');
      floorGrad.addColorStop(1, '#120d1f');
      ctx.fillStyle = floorGrad;
      ctx.fill();
      ctx.clip();
      drawShrineFlagstoneDetail(ctx); // weathered tiles, bevels, moss

      // 3A. Rectangular Imperial Flagstone Grid & Golden Border Inlays
      ctx.strokeStyle = 'rgba(9, 6, 18, 0.52)';
      ctx.lineWidth = 2;
      for (let gx = -W2 + 160; gx < W2; gx += 160) {
        const p1 = toIso(gx, -H2, 0);
        const p2 = toIso(gx, H2, 0);
        ctx.beginPath();
        ctx.moveTo(p1.isoX, p1.isoY);
        ctx.lineTo(p2.isoX, p2.isoY);
        ctx.stroke();
      }
      for (let gy = -H2 + 155; gy < H2; gy += 155) {
        const p1 = toIso(-W2, gy, 0);
        const p2 = toIso(W2, gy, 0);
        ctx.beginPath();
        ctx.moveTo(p1.isoX, p1.isoY);
        ctx.lineTo(p2.isoX, p2.isoY);
        ctx.stroke();
      }

      // Inner Golden Rectangular Border Frame Inlay
      const insetW = W2 - 68;
      const insetH = H2 - 68;
      const insetCorners = [
        { x: -insetW, y: -insetH },
        { x: insetW,  y: -insetH },
        { x: insetW,  y: insetH  },
        { x: -insetW, y: insetH  }
      ];
      ctx.strokeStyle = 'rgba(245, 197, 66, 0.36)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      insetCorners.forEach((c, idx) => {
        const p = toIso(c.x, c.y, 0);
        if (idx === 0) ctx.moveTo(p.isoX, p.isoY);
        else ctx.lineTo(p.isoX, p.isoY);
      });
      ctx.closePath();
      ctx.stroke();

      // 3B. Glowing Spirit-Vein Conduits & Central Grand Bagua Medallion
      ctx.save();
      ctx.scale(1, 0.5);

      const pulseR = 165 + ((now * 140) % 490);
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4;
        const isCardinal = i % 2 === 0;
        ctx.strokeStyle = isCardinal ? 'rgba(56, 189, 248, 0.30)' : 'rgba(245, 197, 66, 0.22)';
        ctx.lineWidth = isCardinal ? 5.5 : 3.0;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * 165, Math.sin(ang) * 165);
        ctx.lineTo(Math.cos(ang) * 620, Math.sin(ang) * 620);
        ctx.stroke();

        const px = Math.cos(ang) * pulseR;
        const py = Math.sin(ang) * pulseR;
        ctx.fillStyle = isCardinal ? 'rgba(186, 230, 253, 0.75)' : 'rgba(254, 240, 138, 0.65)';
        ctx.beginPath();
        ctx.arc(px, py, isCardinal ? 5.5 : 4.0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Outer Duelist Ring (r = 450) & Inner Sacred Ring (r = 225)
      ctx.strokeStyle = 'rgba(245, 197, 66, 0.36)';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(0, 0, 450, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = 'rgba(15, 10, 28, 0.55)';
      ctx.beginPath();
      ctx.arc(0, 0, 225, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(245, 197, 66, 0.48)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 225, 0, Math.PI * 2);
      ctx.arc(0, 0, 165, 0, Math.PI * 2);
      ctx.stroke();

      // 8 Bagua Trigram Rune Bars around the inner ring
      const trigrams = [
        [1, 1, 1], [0, 1, 1], [1, 0, 1], [0, 0, 1],
        [1, 1, 0], [0, 1, 0], [1, 0, 0], [0, 0, 0]
      ];
      for (let t = 0; t < 8; t++) {
        ctx.save();
        ctx.rotate((t * Math.PI) / 4);
        ctx.strokeStyle = 'rgba(245, 197, 66, 0.52)';
        ctx.lineWidth = 4;
        const bars = trigrams[t];
        for (let b = 0; b < 3; b++) {
          const yBar = -182 - b * 11;
          if (bars[b] === 1) {
            ctx.beginPath();
            ctx.moveTo(-22, yBar);
            ctx.lineTo(22, yBar);
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.moveTo(-22, yBar);
            ctx.lineTo(-4, yBar);
            ctx.moveTo(4, yBar);
            ctx.lineTo(22, yBar);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      // 8-Petal Lotus & Central Taiji Medallion at (0, 0)
      for (let p = 0; p < 8; p++) {
        ctx.save();
        ctx.rotate((p * Math.PI) / 4);
        ctx.fillStyle = p % 2 === 0 ? 'rgba(245, 197, 66, 0.16)' : 'rgba(56, 189, 248, 0.12)';
        ctx.strokeStyle = 'rgba(245, 197, 66, 0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -45);
        ctx.quadraticCurveTo(34, -95, 0, -155);
        ctx.quadraticCurveTo(-34, -95, 0, -45);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.rotate(now * 0.15);
      ctx.strokeStyle = '#f5c542';
      ctx.lineWidth = 3.5;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.beginPath();
      ctx.arc(0, 0, 68, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(245, 197, 66, 0.65)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, -34, 34, -Math.PI * 0.5, Math.PI * 0.5, false);
      ctx.arc(0, 34, 34, -Math.PI * 0.5, Math.PI * 0.5, true);
      ctx.stroke();

      ctx.fillStyle = 'rgba(56, 189, 248, 0.65)';
      ctx.beginPath();
      ctx.arc(0, -34, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(251, 113, 133, 0.65)';
      ctx.beginPath();
      ctx.arc(0, 34, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.restore(); // End scale(1, 0.5)

      // 3C. Duelist Starting Position Seals (P1 & P2)
      const spawns = [
        { x: -240, y: 200, col: 'rgba(56, 189, 248, 0.38)', kanji: '蒼' },
        { x: 240, y: -200, col: 'rgba(251, 113, 133, 0.38)', kanji: '紅' }
      ];
      spawns.forEach(sp => {
        const spIso = toIso(sp.x, sp.y, 0);
        ctx.save();
        ctx.translate(spIso.isoX, spIso.isoY);
        ctx.scale(1, 0.5);
        ctx.strokeStyle = sp.col;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 58, 0, Math.PI * 2);
        ctx.arc(0, 0, 44, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeRect(-38, -38, 76, 76);
        ctx.font = '900 32px "Cinzel Decorative", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = sp.col;
        ctx.fillText(sp.kanji, 0, 2);
        ctx.restore();
      });

      // 3D. Rectangular Corner Capstone Medallions & Fallen Sakura Petals
      corners.forEach((v, idx) => {
        const capIso = toIso(v.x * 0.92, v.y * 0.92, 0);
        ctx.save();
        ctx.translate(capIso.isoX, capIso.isoY);
        ctx.scale(1, 0.5);
        ctx.fillStyle = 'rgba(245, 197, 66, 0.22)';
        ctx.strokeStyle = 'rgba(245, 197, 66, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 28, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });

      // 3E. Weathered Battle Cracks on Flagstones
      ARENA_FLOOR_CRACKS.forEach(cr => {
        const cIso = toIso(cr.x, cr.y, 0);
        ctx.save();
        ctx.translate(cIso.isoX, cIso.isoY);
        ctx.scale(1, 0.5);
        ctx.rotate(cr.rot);
        ctx.strokeStyle = 'rgba(7, 4, 14, 0.7)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-cr.len * 0.5, 0);
        ctx.lineTo(-cr.len * 0.15, 9);
        ctx.lineTo(cr.len * 0.2, -7);
        ctx.lineTo(cr.len * 0.5, 4);
        ctx.stroke();
        ctx.restore();
      });

      drawShrineFloorDecor(ctx); // petal drifts & flame light pools
      ctx.restore(); // End Floor Clipping

      // ========================================================================
      // 4. REAR IMPERIAL GATEHOUSE, SAKURA TREES & RECTANGULAR BALUSTRADE WALLS
      // ========================================================================
      // (rear torii gate + sakura trees: drawShrineLandmarks in 12u, drawn after the floor pass)

      // 4C. 3D Carved Stone & Vermilion Balustrade Railings along all 8 Rectangular Wall Segments
      for (let i = 0; i < 8; i++) {
        const v1 = rectVerts[i];
        const v2 = rectVerts[(i + 1) % 8];
        const b1 = toIso(v1.x, v1.y, 0);
        const b2 = toIso(v2.x, v2.y, 0);
        const t1 = toIso(v1.x, v1.y, 28);
        const t2 = toIso(v2.x, v2.y, 28);
        const isFrontWall = (v1.x + v1.y + v2.x + v2.y) > 200;

        ctx.save();
        ctx.globalAlpha = isFrontWall ? 0.55 : 0.92;

        const m1 = toIso(v1.x, v1.y, 11);
        const m2 = toIso(v2.x, v2.y, 11);
        ctx.fillStyle = i % 2 === 0 ? '#2b2342' : '#1e1830';
        ctx.beginPath();
        ctx.moveTo(b1.isoX, b1.isoY);
        ctx.lineTo(b2.isoX, b2.isoY);
        ctx.lineTo(m2.isoX, m2.isoY);
        ctx.lineTo(m1.isoX, m1.isoY);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#090612';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        const posts = 6;
        for (let p = 1; p < posts; p++) {
          const u = p / posts;
          const px = v1.x + (v2.x - v1.x) * u;
          const py = v1.y + (v2.y - v1.y) * u;
          const pBot = toIso(px, py, 11);
          const pTop = toIso(px, py, 27);
          ctx.strokeStyle = '#7f1d1d';
          ctx.lineWidth = 4.5;
          ctx.beginPath();
          ctx.moveTo(pBot.isoX, pBot.isoY);
          ctx.lineTo(pTop.isoX, pTop.isoY);
          ctx.stroke();
        }

        ctx.strokeStyle = '#090612';
        ctx.lineWidth = 6.5;
        ctx.beginPath();
        ctx.moveTo(t1.isoX, t1.isoY);
        ctx.lineTo(t2.isoX, t2.isoY);
        ctx.stroke();

        ctx.strokeStyle = '#f5c542';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(t1.isoX, t1.isoY);
        ctx.lineTo(t2.isoX, t2.isoY);
        ctx.stroke();
        ctx.restore();
      }
    }

    function drawCornerBrazier(ctx, bData) {
      const baseIso = toIso(bData.x, bData.y, 0);
      const topIso = toIso(bData.x, bData.y, 58);
      const isFront = (bData.x + bData.y) > 450;
      const isForest = currentArena === 'FOREST';

      ctx.save();
      if (isFront) ctx.globalAlpha = 0.72;

      // Light Pool cast onto the stone floor around the Brazier base
      ctx.save();
      ctx.translate(baseIso.isoX, baseIso.isoY);
      ctx.scale(1, 0.5);
      const poolGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, 68);
      if (isForest) {
        poolGrad.addColorStop(0, 'rgba(52, 211, 153, 0.30)');
        poolGrad.addColorStop(0.55, 'rgba(163, 230, 53, 0.14)');
        poolGrad.addColorStop(1, 'rgba(16, 185, 129, 0)');
      } else {
        poolGrad.addColorStop(0, 'rgba(245, 197, 66, 0.28)');
        poolGrad.addColorStop(0.55, 'rgba(225, 29, 72, 0.12)');
        poolGrad.addColorStop(1, 'rgba(225, 29, 72, 0)');
      }
      ctx.fillStyle = poolGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 68, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Stone / Heartwood Corner Pillar Pedestal
      ctx.fillStyle = isForest ? '#2e1d15' : '#334155';
      ctx.strokeStyle = '#090612';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(baseIso.isoX - 16, baseIso.isoY);
      ctx.lineTo(topIso.isoX - 13, topIso.isoY);
      ctx.lineTo(topIso.isoX + 13, topIso.isoY);
      ctx.lineTo(baseIso.isoX + 16, baseIso.isoY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Gold / Jade Band & Brazier Bowl
      ctx.fillStyle = isForest ? '#34d399' : '#f5c542';
      ctx.fillRect(topIso.isoX - 15, topIso.isoY - 4, 30, 6);
      ctx.strokeRect(topIso.isoX - 15, topIso.isoY - 4, 30, 6);

      ctx.fillStyle = isForest ? '#064e3b' : '#1e1b2e';
      ctx.beginPath();
      ctx.moveTo(topIso.isoX - 20, topIso.isoY - 16);
      ctx.lineTo(topIso.isoX + 20, topIso.isoY - 16);
      ctx.lineTo(topIso.isoX + 12, topIso.isoY - 3);
      ctx.lineTo(topIso.isoX - 12, topIso.isoY - 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Flickering Spirit Flame (Emerald-Lime in Forest vs Golden-Crimson in Shrine)
      const t = Date.now() * 0.008 + bData.idx;
      const flicker = Math.sin(t) * 4;
      const fGrad = ctx.createRadialGradient(topIso.isoX, topIso.isoY - 26, 2, topIso.isoX, topIso.isoY - 28, 28);
      if (isForest) {
        fGrad.addColorStop(0, '#ffffff');
        fGrad.addColorStop(0.35, '#a3e635');
        fGrad.addColorStop(0.7, '#10b981');
        fGrad.addColorStop(1, 'rgba(16, 185, 129, 0)');
      } else {
        fGrad.addColorStop(0, '#ffffff');
        fGrad.addColorStop(0.35, '#f5c542');
        fGrad.addColorStop(0.7, '#e11d48');
        fGrad.addColorStop(1, 'rgba(225, 29, 72, 0)');
      }
      ctx.fillStyle = fGrad;
      ctx.beginPath();
      ctx.arc(topIso.isoX, topIso.isoY - 26, 28, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = isForest ? '#d9f99d' : '#fde047';
      ctx.beginPath();
      ctx.moveTo(topIso.isoX - 10, topIso.isoY - 16);
      ctx.quadraticCurveTo(topIso.isoX - 12, topIso.isoY - 34, topIso.isoX + flicker, topIso.isoY - 48);
      ctx.quadraticCurveTo(topIso.isoX + 12, topIso.isoY - 34, topIso.isoX + 10, topIso.isoY - 16);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function drawToriiPillar(ctx, pil) {
      const baseIso = toIso(pil.x, pil.y, 0);
      const topIso = toIso(pil.x, pil.y, 215);
      const isForest = currentArena === 'FOREST';
      if (!isForest) drawShrinePillarShadow(ctx, pil);

      // 1. Glowing Floor Rune Seal & Two-Tier Carved Stone / Mossy Root Pedestal
      ctx.save();
      ctx.translate(baseIso.isoX, baseIso.isoY);
      ctx.scale(1, 0.5);
      ctx.strokeStyle = isForest ? 'rgba(52, 211, 153, 0.45)' : 'rgba(56, 189, 248, 0.38)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 56, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = isForest ? '#142e24' : '#1e293b';
      ctx.strokeStyle = '#090612';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isForest ? '#1f4737' : '#475569';
      ctx.beginPath();
      ctx.arc(0, -6, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // 2. Pillar Shaft: Ancient Spirit-Wood Totem wrapped in Vines (FOREST) vs Vermilion Lacquer (SHRINE)
      ctx.save();
      const shaftGrad = ctx.createLinearGradient(baseIso.isoX - 22, baseIso.isoY, baseIso.isoX + 22, baseIso.isoY);
      if (isForest) {
        shaftGrad.addColorStop(0, '#291811');
        shaftGrad.addColorStop(0.42, '#4a2c1d');
        shaftGrad.addColorStop(0.75, '#362015');
        shaftGrad.addColorStop(1, '#1a0f0a');
      } else {
        shaftGrad.addColorStop(0, '#7f1d1d');
        shaftGrad.addColorStop(0.42, '#dc2626');
        shaftGrad.addColorStop(0.75, '#991b1b');
        shaftGrad.addColorStop(1, '#450a0a');
      }
      ctx.fillStyle = shaftGrad;
      ctx.beginPath();
      ctx.moveTo(baseIso.isoX - 21, baseIso.isoY - 4);
      ctx.lineTo(topIso.isoX - 18, topIso.isoY);
      ctx.lineTo(topIso.isoX + 18, topIso.isoY);
      ctx.lineTo(baseIso.isoX + 21, baseIso.isoY - 4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#090612';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Spiraling Emerald Vine & Moss Foliage on Forest Totem Pillars
      if (isForest) {
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(baseIso.isoX - 18, baseIso.isoY - 24);
        ctx.bezierCurveTo(baseIso.isoX + 22, baseIso.isoY - 65, topIso.isoX - 22, baseIso.isoY - 115, topIso.isoX + 16, topIso.isoY + 25);
        ctx.stroke();
      }

      // Lower & Upper Collar Rings
      ctx.fillStyle = isForest ? '#34d399' : '#f5c542';
      ctx.fillRect(baseIso.isoX - 21, baseIso.isoY - 18, 42, 6);
      ctx.strokeRect(baseIso.isoX - 21, baseIso.isoY - 18, 42, 6);
      ctx.fillRect(topIso.isoX - 20, topIso.isoY + 12, 40, 6);
      ctx.strokeRect(topIso.isoX - 20, topIso.isoY + 12, 40, 6);

      // Carved Cross-Brackets & Top Capital
      ctx.fillStyle = isForest ? '#065f46' : '#7f1d1d';
      ctx.beginPath();
      ctx.moveTo(topIso.isoX - 30, topIso.isoY + 4);
      ctx.lineTo(topIso.isoX + 30, topIso.isoY + 4);
      ctx.lineTo(topIso.isoX + 22, topIso.isoY + 14);
      ctx.lineTo(topIso.isoX - 22, topIso.isoY + 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Twin Hanging Lanterns dangling from the left & right Brackets
      const swayP = Math.sin(Date.now() * 0.004 + pil.y) * 2.5;
      [-26, 26].forEach(bx => {
        const lx = topIso.isoX + bx + swayP;
        const ly = topIso.isoY + 24;
        ctx.strokeStyle = isForest ? '#34d399' : '#f5c542';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(topIso.isoX + bx, topIso.isoY + 10);
        ctx.lineTo(lx, ly);
        ctx.stroke();

        ctx.fillStyle = isForest ? '#10b981' : '#e11d48';
        ctx.strokeStyle = '#090612';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(lx, ly + 6, 5.2, 7.0, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(lx, ly + 6, 2.2, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.fillStyle = isForest ? '#064e3b' : '#1e1b2e';
      ctx.beginPath();
      ctx.moveTo(topIso.isoX - 24, topIso.isoY - 8);
      ctx.lineTo(topIso.isoX + 24, topIso.isoY - 8);
      ctx.lineTo(topIso.isoX + 18, topIso.isoY + 4);
      ctx.lineTo(topIso.isoX - 18, topIso.isoY + 4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = isForest ? '#34d399' : '#f5c542';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // 3. Sacred Shimenawa Rope Band & Hanging Shide Talismans
      const ropeY = baseIso.isoY - 128;
      ctx.fillStyle = isForest ? '#65a30d' : '#f5c542';
      ctx.strokeStyle = '#090612';
      ctx.lineWidth = 2;
      ctx.fillRect(baseIso.isoX - 22, ropeY, 44, 9);
      ctx.strokeRect(baseIso.isoX - 22, ropeY, 44, 9);

      // 3 Hanging Shide Paper Talismans
      [-12, 0, 12].forEach(ox => {
        const sx = baseIso.isoX + ox;
        ctx.fillStyle = isForest ? '#ecfccb' : '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(sx - 2.5, ropeY + 9);
        ctx.lineTo(sx + 2.5, ropeY + 9);
        ctx.lineTo(sx + 4.5, ropeY + 18);
        ctx.lineTo(sx + 0.5, ropeY + 18);
        ctx.lineTo(sx + 3.5, ropeY + 27);
        ctx.lineTo(sx - 2.5, ropeY + 27);
        ctx.lineTo(sx - 0.5, ropeY + 18);
        ctx.lineTo(sx - 4.5, ropeY + 18);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#090612';
        ctx.lineWidth = 1.1;
        ctx.stroke();
      });

      // 4. Floating Spirit Flame above Pillar Capital (Emerald-Gold Wisp in Forest vs Azure in Shrine)
      const flameY = topIso.isoY - 22 + Math.sin(Date.now() * 0.005 + pil.x) * 6;
      const flameGrad = ctx.createRadialGradient(topIso.isoX, flameY, 2, topIso.isoX, flameY, 26);
      if (isForest) {
        flameGrad.addColorStop(0, '#ffffff');
        flameGrad.addColorStop(0.4, '#a3e635');
        flameGrad.addColorStop(0.75, '#10b981');
        flameGrad.addColorStop(1, 'rgba(16, 185, 129, 0)');
      } else {
        flameGrad.addColorStop(0, '#ffffff');
        flameGrad.addColorStop(0.4, '#38bdf8');
        flameGrad.addColorStop(0.75, '#0284c7');
        flameGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      }
      ctx.fillStyle = flameGrad;
      ctx.beginPath();
      ctx.arc(topIso.isoX, flameY, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (!isForest) drawShrinePillarDetail(ctx, pil, baseIso, topIso);
    }

    // Spirit Gunslinger projectiles: plain tracers, the spiraling LAUNCH round, the REPULSOR wave and the launch light-pillar
    function drawGunnerProjectile(ctx, proj) {
      const shift = muzzleVisualShift(proj); // drawn from the pistol muzzle for the first few frames
      if (shift) { ctx.save(); ctx.translate(shift.x, shift.y); _drawGunnerProjectile(ctx, proj); ctx.restore(); return; }
      _drawGunnerProjectile(ctx, proj);
    }
    function _drawGunnerProjectile(ctx, proj) {
      if (proj.kind === 'pillar') {
        const k = proj.life / proj.maxLife;
        const base = toIso(proj.x, proj.y, 0), top = toIso(proj.x, proj.y, 230);
        ctx.save();
        const w = 30 * (0.35 + 0.65 * k);
        const g = ctx.createLinearGradient(0, base.isoY, 0, top.isoY);
        g.addColorStop(0, proj.color);
        g.addColorStop(0.35, '#ffffff');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.globalAlpha = 0.75 * k;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(base.isoX - w / 2, base.isoY);
        ctx.lineTo(top.isoX - w * 0.15, top.isoY);
        ctx.lineTo(top.isoX + w * 0.15, top.isoY);
        ctx.lineTo(base.isoX + w / 2, base.isoY);
        ctx.closePath(); ctx.fill();
        ctx.translate(base.isoX, base.isoY); ctx.scale(1, 0.5);
        ctx.strokeStyle = proj.trimColor; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, 40 + (1 - k) * 40, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
        return;
      }

      if (proj.kind === 'repulse') {
        // Concussive crescent wave: white front + trim-colored rim, two fading echo rings behind it
        const prog = 1 - proj.life / proj.maxLife;
        const cosA = Math.cos(proj.ang), sinA = Math.sin(proj.ang);
        const half = REPULSE_WIDTH * (0.75 + 0.35 * prog);
        ctx.save();
        ctx.lineCap = 'round';
        const arcAt = (back, scale, alpha, wOuter, wInner) => {
          const hx = proj.x - cosA * back, hy = proj.y - sinA * back;
          const p1 = toIso(hx - sinA * half * scale, hy + cosA * half * scale, proj.z);
          const p2 = toIso(hx + sinA * half * scale, hy - cosA * half * scale, proj.z);
          const c = toIso(hx + cosA * 30 * scale, hy + sinA * 30 * scale, proj.z);
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = proj.trimColor; ctx.lineWidth = wOuter;
          ctx.beginPath(); ctx.moveTo(p1.isoX, p1.isoY); ctx.quadraticCurveTo(c.isoX, c.isoY, p2.isoX, p2.isoY); ctx.stroke();
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = wInner;
          ctx.beginPath(); ctx.moveTo(p1.isoX, p1.isoY); ctx.quadraticCurveTo(c.isoX, c.isoY, p2.isoX, p2.isoY); ctx.stroke();
          // Same arc projected on the floor so the wave's width reads at any camera angle
          const f1 = toIso(hx - sinA * half * scale, hy + cosA * half * scale, 0);
          const f2 = toIso(hx + sinA * half * scale, hy - cosA * half * scale, 0);
          const fc = toIso(hx + cosA * 30 * scale, hy + sinA * 30 * scale, 0);
          ctx.globalAlpha = alpha * 0.45;
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = wInner * 0.8;
          ctx.beginPath(); ctx.moveTo(f1.isoX, f1.isoY); ctx.quadraticCurveTo(fc.isoX, fc.isoY, f2.isoX, f2.isoY); ctx.stroke();
        };
        const fade = Math.min(1, proj.life / 3);
        arcAt(40, 0.7, 0.3 * fade, 8, 4);
        arcAt(20, 0.85, 0.55 * fade, 12, 5);
        arcAt(0, 1, fade, 17, 8);
        ctx.restore();
        return;
      }

      const head = toIso(proj.x, proj.y, proj.z);
      const sp = Math.hypot(proj.vx, proj.vy, proj.vz) || 1;
      const traveled = Math.hypot(proj.x - proj.ox, proj.y - proj.oy, proj.z - proj.oz);
      const len = Math.min(traveled, proj.launcher ? 120 : (proj.heavy ? 90 : 60));
      const tx = proj.x - proj.vx / sp * len, ty = proj.y - proj.vy / sp * len, tz = proj.z - proj.vz / sp * len;
      const tail = toIso(tx, ty, tz);
      const fade = Math.min(1, proj.life / Math.max(1, proj.maxLife * 0.35) + 0.25);
      ctx.save();
      ctx.lineCap = 'round';

      if (proj.launcher) {
        // LAUNCH ROUND: twin glowing helix strands corkscrewing around a white core, star-shaped head with upward chevrons
        const dxs = head.isoX - tail.isoX, dys = head.isoY - tail.isoY;
        const L = Math.hypot(dxs, dys) || 1;
        const nx = -dys / L, ny = dxs / L;
        const N = 14;
        for (const strand of [0, 1]) {
          ctx.globalAlpha = fade;
          ctx.strokeStyle = strand ? proj.trimColor : proj.color;
          ctx.lineWidth = 4.2;
          ctx.beginPath();
          for (let i = 0; i <= N; i++) {
            const t = i / N;
            const amp = 13 * t;
            const off = Math.sin(proj.phase + t * 9 - proj.life * 0.9 + strand * Math.PI) * amp;
            const px = tail.isoX + dxs * t + nx * off, py = tail.isoY + dys * t + ny * off;
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
        ctx.globalAlpha = 0.5 * fade;
        ctx.strokeStyle = proj.color; ctx.lineWidth = 9;
        ctx.beginPath(); ctx.moveTo(tail.isoX, tail.isoY); ctx.lineTo(head.isoX, head.isoY); ctx.stroke();
        ctx.globalAlpha = fade;
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(tail.isoX, tail.isoY); ctx.lineTo(head.isoX, head.isoY); ctx.stroke();
        ctx.translate(head.isoX, head.isoY);
        const g = ctx.createRadialGradient(0, 0, 1, 0, 0, 22);
        g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, proj.color); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill();
        ctx.rotate(proj.life * 0.5);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const r = k % 2 ? 4 : 13, a = k * Math.PI / 4;
          if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = proj.trimColor; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.rotate(-proj.life * 0.5);
        // upward chevrons above the head: "this one lifts"
        ctx.strokeStyle = proj.trimColor; ctx.lineWidth = 2.6;
        for (let k = 0; k < 2; k++) {
          const yy = -20 - k * 9 - ((proj.maxLife - proj.life) % 3) * 2;
          ctx.globalAlpha = fade * (k ? 0.55 : 0.9);
          ctx.beginPath(); ctx.moveTo(-7, yy + 5); ctx.lineTo(0, yy); ctx.lineTo(7, yy + 5); ctx.stroke();
        }
        ctx.restore();
        return;
      }

      ctx.globalAlpha = 0.55 * fade;
      ctx.strokeStyle = proj.color;
      ctx.lineWidth = proj.heavy ? 11 : 5.5;
      ctx.beginPath(); ctx.moveTo(tail.isoX, tail.isoY); ctx.lineTo(head.isoX, head.isoY); ctx.stroke();
      ctx.globalAlpha = fade;
      ctx.strokeStyle = proj.explosive ? '#fed7aa' : '#ffffff';
      ctx.lineWidth = proj.heavy ? 4 : 2;
      ctx.beginPath(); ctx.moveTo(tail.isoX, tail.isoY); ctx.lineTo(head.isoX, head.isoY); ctx.stroke();
      if (proj.heavy) {
        const g = ctx.createRadialGradient(head.isoX, head.isoY, 1, head.isoX, head.isoY, 16);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.4, proj.explosive ? '#fb923c' : proj.color);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(head.isoX, head.isoY, 16, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
