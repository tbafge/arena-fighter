    // ============================================================================
    // 13I. GACHA EFFECT ITEMS (won from the Gacha Wheel - the wheel itself comes later)
    //   Dash trails, hit-spark styles, name titles. Only YOUR fighter (slot 0) can use them; bots never
    //   (sanitized to 0). Owned ids live in the shop's owned set: 'gacha:trail:N', 'gacha:spark:N', 'gacha:title:N'.
    //   Config fields: trailId / sparkId / titleId (0 = none / default).
    // ============================================================================
    const GACHA_FX = {
      trail: [
        { id: 1, name: 'Sakura Drift', desc: 'A pink silk ribbon that sheds petals when you dash' },
        { id: 2, name: 'Thunder Streak', desc: 'Crackling cyan lightning follows every dash' }
      ],
      spark: [
        { id: 1, name: 'Starburst Gold', desc: 'Your hits burst into gold and white stars' },
        { id: 2, name: 'Void Bloom', desc: 'Violet crystal shards and a dark ring on every hit' }
      ],
      title: [
        { id: 1, name: 'Cube Slayer', desc: 'Shown under your name in matches', cls: 't-cube' },
        { id: 2, name: 'Heavenly Prodigy', desc: 'Shown under your name in matches', cls: 't-prodigy' }
      ],
      // idle poses (12ze): gender-specific, Customize lists only your gender's
      pose: Object.keys(IDLE_POSES).map(Number).map(id => ({ id, name: IDLE_POSES[id].name, desc: IDLE_POSES[id].desc, gender: IDLE_POSES[id].gender }))
    };
    const GACHA_FX_KEYS = { trail: 'trailId', spark: 'sparkId', title: 'titleId', pose: 'poseId' };
    const GACHA_FX_LABELS = { trail: ['Dash Trail', 'None'], spark: ['Hit Sparks', 'Default'], title: ['Title', 'None'], pose: ['Idle Pose', 'Default'] };
    // a small toast at the top of the screen (Customize messages)
    function _gachaToast(text) {
      let el = document.getElementById('gachaToast');
      if (!el) { el = document.createElement('div'); el.id = 'gachaToast'; el.className = 'gacha-toast'; document.body.appendChild(el); }
      el.textContent = text; el.classList.add('on');
      clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 2800);
    }
    function gachaOwns(kind, id) { return !id || shopOwns(`gacha:${kind}:${id}`); }
    function gachaFx(f, kind) {
      if (!f || !isHuman(f) || f.isShape || !f.config) return null; // people's cosmetics (bots never wear gacha items)
      const id = f.config[GACHA_FX_KEYS[kind]] || 0;
      return id ? GACHA_FX[kind].find(i => i.id === id) || null : null;
    }

    // Bots never wear gacha items; you only wear what you own
    function isGachaOutfit(g, id) { return !!((OUTFITS[g] || [])[id] || {}).gacha; }
    function gachaSanitize() {
      fighterConfigs.forEach((cfg, slot) => {
        if (isGachaOutfit(cfg.gender, cfg.outfitId) && (slot !== 0 || !shopOwns(`gacha:outfit:${cfg.gender}:${cfg.outfitId}`))) cfg.outfitId = 0;
        if (isGachaWeapon(cfg.classId, cfg.weaponSkin) && (slot !== 0 || !shopOwns(`gacha:weapon:${cfg.classId}:${cfg.weaponSkin}`))) cfg.weaponSkin = 0;
        for (const kind in GACHA_FX_KEYS) {
          const key = GACHA_FX_KEYS[kind], v = cfg[key] || 0;
          const ok = slot === 0 && GACHA_FX[kind].some(i => i.id === v && (!i.gender || i.gender === cfg.gender)) && gachaOwns(kind, v);
          if (v && !ok) cfg[key] = 0;
        }
      });
      fighterPool.forEach((f, i) => f.applyConfig(fighterConfigs[i]));
    }

    // ---------------------------------------------------------------------------
    // Particle shapes (drawn by the main particle pass in 12g)
    // ---------------------------------------------------------------------------
    function drawFxParticle(ctx, p, pIso) {
      const x = pIso.isoX, y = pIso.isoY, s = p.size;
      if (p.kind === 'star') {
        ctx.translate(x, y); ctx.rotate(p.life * 0.25);
        ctx.beginPath();
        for (let i = 0; i < 8; i++) { const r = i % 2 ? s * 0.38 : s * 1.5, a = i * Math.PI / 4; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
        ctx.closePath(); ctx.fill();
      } else if (p.kind === 'shard') {
        const a = Math.atan2((p.vx + p.vy) * 0.5 - p.vz * 0.85, (p.vx - p.vy) * 0.866);
        ctx.translate(x, y); ctx.rotate(a);
        ctx.beginPath(); ctx.moveTo(s * 2.2, 0); ctx.lineTo(0, s * 0.55); ctx.lineTo(-s * 1.2, 0); ctx.lineTo(0, -s * 0.55); ctx.closePath(); ctx.fill();
        ctx.globalAlpha *= 0.8; ctx.strokeStyle = '#1e1033'; ctx.lineWidth = 1; ctx.stroke();
      } else if (p.kind === 'petal') {
        ctx.translate(x, y); ctx.rotate(p.life * 0.18 + p.size);
        ctx.beginPath(); ctx.ellipse(0, 0, s * 1.1, s * 0.6, 0, 0, Math.PI * 2); ctx.fill();
      } else if (p.kind === 'feather') { // small white feather, rocking as it drifts down
        ctx.translate(x, y); ctx.rotate(Math.sin(p.life * 0.09 + p.size) * 0.7 + 0.6);
        const L = s * 3.2, w = s * 0.75;
        ctx.beginPath(); ctx.moveTo(0, -L / 2); ctx.bezierCurveTo(w, -L * 0.2, w, L * 0.25, 0, L / 2); ctx.bezierCurveTo(-w, L * 0.25, -w, -L * 0.2, 0, -L / 2); ctx.closePath();
        ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.strokeStyle = 'rgba(27, 20, 36, 0.55)'; ctx.lineWidth = 0.7; ctx.stroke();
        ctx.strokeStyle = 'rgba(245, 197, 66, 0.8)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(0, -L / 2); ctx.lineTo(0, L / 2); ctx.stroke();
      } else if (p.kind === 'mote') { // tiny gold twinkle
        ctx.globalCompositeOperation = 'lighter';
        const tw = 0.6 + 0.4 * Math.sin(p.life * 0.4 + p.size * 7);
        ctx.translate(x, y); ctx.scale(tw, tw);
        ctx.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? s * 0.3 : s * 1.4, a = i * Math.PI / 4; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill();
      } else if (p.kind === 'ring') { // flat gold ring blooming on the floor
        const k = 1 - p.life / p.maxLife;
        ctx.globalAlpha *= 0.8;
        ctx.strokeStyle = p.color; ctx.lineWidth = 1.6 * (1 - k) + 0.4;
        ctx.beginPath(); ctx.ellipse(x, y, (6 + k * 18) * 1.22, (6 + k * 18) * 0.62, 0, 0, Math.PI * 2); ctx.stroke();
      } else { // 'bolt' spark
        ctx.beginPath(); ctx.arc(x, y, s, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha *= 0.35; ctx.beginPath(); ctx.arc(x, y, s * 2.4, 0, Math.PI * 2); ctx.fill();
      }
    }

    // ---------------------------------------------------------------------------
    // Hit sparks: sparks spawned while YOUR fighter is acting (your hits) take your equipped style
    // ---------------------------------------------------------------------------
    let _gachaRingAt = 0;
    (function () {
      const _spawn = spawnHitSparks;
      spawnHitSparks = function (x, y, z, color, count = 16, speed = 8) {
        const f = _actingFighter;
        const fx = (gameState === 'PLAYING' && f && isHuman(f)) ? gachaFx(f, 'spark') : null;
        if (!fx) return _spawn.apply(this, arguments);
        const start = particles.length;
        _spawn(x, y, z, color, count, speed);
        for (let i = start; i < particles.length; i++) {
          const p = particles[i];
          if (fx.id === 1) { p.kind = 'star'; p.color = i % 3 ? '#fde047' : '#ffffff'; p.size *= 1.1; }
          else { p.kind = 'shard'; p.color = ['#a855f7', '#f0abfc', '#6d28d9'][i % 3]; }
        }
        if (fx.id === 2 && f.animTime - _gachaRingAt > 6) { // dark bloom ring (not on every spark call)
          _gachaRingAt = f.animTime;
          spawnShockwave(x, y, z, '#7c3aed', 70, false);
        }
      };
    })();

    // ---------------------------------------------------------------------------
    // Dash trails: a short history of your body position while dashing / chase-leaping
    // ---------------------------------------------------------------------------
    const TRAIL_STATES = ['DASH', 'SPECIAL_DASH', 'CHASE_LEAP'];
    const TRAIL_LIFE = 16;
    // Seraph's Grace ambient: falling feathers, rising gold motes, golden footsteps (subtle; your fighter only)
    function updateSeraphFx(f) {
      if (!f.config || f.config.gender !== 'FEMALE' || f.config.outfitId !== 12 || f.state === 'KO') return;
      f.seraphTick = (f.seraphTick || 0) + 1;
      const t = f.seraphTick, back = -(f.renderFlip || 1);
      if (t % 70 === 0) { // a feather drifts off the wings
        const ang = f.facing + Math.PI + (Math.random() - 0.5) * 1.2;
        particles.push({ kind: 'feather', x: f.x + Math.cos(ang) * 22, y: f.y + Math.sin(ang) * 22, z: f.z + 70 + Math.random() * 20,
          vx: Math.cos(ang) * 0.4, vy: Math.sin(ang) * 0.4, vz: 0, floatVz: -0.55, color: '#ffffff', size: 2.6 + Math.random() * 0.8, life: 120, maxLife: 120 });
      }
      if (t % 26 === 0) { // gold mote rising
        particles.push({ kind: 'mote', x: f.x + (Math.random() - 0.5) * 50, y: f.y + (Math.random() - 0.5) * 50, z: f.z + 10 + Math.random() * 50,
          vx: 0, vy: 0, vz: 0.5, floatVz: 0.6, color: '#fde68a', size: 1.6 + Math.random() * 1.1, life: 60, maxLife: 60 });
      }
      if (f.z < 2 && Math.hypot(f.vx, f.vy) > 1.5 && t % 16 === 0) { // golden footstep
        particles.push({ kind: 'ring', x: f.x, y: f.y, z: 0.5, vx: 0, vy: 0, vz: 0, floatVz: 0, color: 'rgba(253, 224, 71, 0.9)', size: 1, life: 30, maxLife: 30 });
      }
    }
    // Storm Warlord ambient: static sparks off the body, faint electric rings on heavy steps
    // Storm Fist ambient (ki / inner fire): rising embers, a spark trail off the scarf tips, dust + a warm ring on steps
    function updateWarlordFx(f) {
      if (!f.config || f.config.gender !== 'MALE' || f.config.outfitId !== 12 || f.state === 'KO') return;
      f.warTick = (f.warTick || 0) + 1;
      const t = f.warTick, back = f.facing + Math.PI;
      if (t % 22 === 0) { // ember rising around him
        particles.push({ kind: 'mote', x: f.x + (Math.random() - 0.5) * 44, y: f.y + (Math.random() - 0.5) * 44, z: f.z + 8 + Math.random() * 40,
          vx: 0, vy: 0, vz: 0.6, floatVz: 0.75, color: Math.random() < 0.6 ? '#fdba74' : '#fb923c', size: 1.4 + Math.random(), life: 55, maxLife: 55 });
      }
      if (t % 30 === 0) { // ember shed from the scarf tails
        particles.push({ kind: 'mote', x: f.x + Math.cos(back) * 40, y: f.y + Math.sin(back) * 40, z: f.z + 55 + Math.random() * 15,
          vx: Math.cos(back) * 0.6, vy: Math.sin(back) * 0.6, vz: 0.2, floatVz: 0.35, color: '#fca5a5', size: 1.2, life: 40, maxLife: 40 });
      }
      if (f.z < 2 && Math.hypot(f.vx, f.vy) > 1.5 && t % 18 === 0) { // footstep: dust puff + faint warm ring
        particles.push({ kind: 'ring', x: f.x, y: f.y, z: 0.5, vx: 0, vy: 0, vz: 0, floatVz: 0, color: 'rgba(251, 146, 60, 0.7)', size: 1, life: 24, maxLife: 24 });
        for (let i = 0; i < 3; i++) particles.push({ x: f.x + (Math.random() - 0.5) * 16, y: f.y + (Math.random() - 0.5) * 16, z: 2,
          vx: (Math.random() - 0.5) * 1.2, vy: (Math.random() - 0.5) * 1.2, vz: 0.5, floatVz: 0.15, color: 'rgba(214, 199, 176, 0.55)', size: 2.2 + Math.random() * 1.6, life: 26, maxLife: 26 });
      }
    }
    function updateGachaTrails() {
      for (const f of fighters) {
        if (isHuman(f)) { updateSeraphFx(f); updateWarlordFx(f); }
        const fx = gachaFx(f, 'trail');
        if (!fx) { if (f.trailPts) f.trailPts.length = 0; continue; }
        const pts = f.trailPts || (f.trailPts = []);
        for (const q of pts) q.age++;
        while (pts.length && pts[0].age > TRAIL_LIFE) pts.shift();
        const moving = TRAIL_STATES.includes(f.state) && Math.hypot(f.vx, f.vy) > 2;
        if (!moving) continue;
        pts.push({ x: f.x, y: f.y, z: f.z + 6, age: 0, j: Math.random() }); // at the feet
        f.trailTick = (f.trailTick || 0) + 1;
        if (fx.id === 1 && f.trailTick % 2 === 0) {
          particles.push({ kind: 'petal', x: f.x + (Math.random() - 0.5) * 24, y: f.y + (Math.random() - 0.5) * 24, z: f.z + 4 + Math.random() * 14,
            vx: (Math.random() - 0.5) * 1.5, vy: (Math.random() - 0.5) * 1.5, vz: 3 + Math.random() * 2,
            color: Math.random() < 0.5 ? '#fbcfe8' : '#f472b6', size: 2.6 + Math.random() * 2, life: 30, maxLife: 30 });
        }
        if (fx.id === 2 && f.trailTick % 2 === 0) {
          particles.push({ kind: 'bolt', x: f.x, y: f.y, z: f.z + 2 + Math.random() * 14,
            vx: (Math.random() - 0.5) * 5, vy: (Math.random() - 0.5) * 5, vz: 2 + Math.random() * 3,
            color: Math.random() < 0.5 ? '#67e8f9' : '#e0f2fe', size: 1.6 + Math.random() * 1.4, life: 16, maxLife: 16 });
        }
      }
    }
    function drawGachaTrail(ctx, f) {
      const pts = f.trailPts;
      if (!pts || pts.length < 2) return;
      const fx = gachaFx(f, 'trail');
      if (!fx) return;
      drawTrailStyle(ctx, pts.map(q => { const p = toIso(q.x, q.y, q.z); return { x: p.isoX, y: p.isoY, a: 1 - q.age / TRAIL_LIFE }; }), fx.id, 1);
    }
    // Shared by matches and the Customize preview: P = [{x, y, a}] in screen space, oldest first; k = size scale
    function drawTrailStyle(ctx, P, id, k) {
      if (P.length < 2) return;
      ctx.save();
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (id === 1) {
        // silk ribbon: wide soft pink fading to a thin tail
        for (let i = 1; i < P.length; i++) {
          const a = P[i].a;
          ctx.strokeStyle = `rgba(244, 114, 182, ${0.45 * a})`; ctx.lineWidth = (4 + 22 * a) * k;
          ctx.beginPath(); ctx.moveTo(P[i - 1].x, P[i - 1].y); ctx.lineTo(P[i].x, P[i].y); ctx.stroke();
          ctx.strokeStyle = `rgba(253, 242, 248, ${0.7 * a})`; ctx.lineWidth = (1.5 + 5 * a) * k;
          ctx.beginPath(); ctx.moveTo(P[i - 1].x, P[i - 1].y - 4 * k); ctx.lineTo(P[i].x, P[i].y - 4 * k); ctx.stroke();
        }
      } else {
        // lightning: jagged path re-rolled every frame, cyan glow + white core
        ctx.globalCompositeOperation = 'lighter';
        const jag = P.map((q, i) => ({ x: q.x + (Math.random() - 0.5) * 16 * k * (i % 2 ? 1 : 0.4), y: q.y + (Math.random() - 0.5) * 16 * k, a: q.a }));
        for (const [w, col] of [[10, 'rgba(34, 211, 238, 0.35)'], [4, 'rgba(165, 243, 252, 0.8)'], [1.6, 'rgba(255, 255, 255, 0.95)']]) {
          for (let i = 1; i < jag.length; i++) {
            ctx.globalAlpha = jag[i].a; ctx.strokeStyle = col; ctx.lineWidth = w * k * (0.5 + jag[i].a * 0.5);
            ctx.beginPath(); ctx.moveTo(jag[i - 1].x, jag[i - 1].y); ctx.lineTo(jag[i].x, jag[i].y); ctx.stroke();
          }
        }
      }
      ctx.restore();
    }

    // ---------------------------------------------------------------------------
    // Titles: HUD line under your name + over your head in 2v2
    // ---------------------------------------------------------------------------
    function updateHudTitle() {
      const el = document.getElementById('hudP1Title');
      if (!el) return;
      const t = gachaFx(fighters[localSlot] || fighters[0], 'title');
      el.classList.toggle('hidden', !t);
      if (t) { el.textContent = t.name; el.className = 'hud-title ' + t.cls; }
    }
    const TITLE_COLORS = { 1: ['#fde047', '#7c2d12'], 2: ['#fbcfe8', '#701a75'] };

    // ---------------------------------------------------------------------------
    // Customize: "Gacha Effects" block (your fighter only)
    // ---------------------------------------------------------------------------
    let _gachaNoteTimer = null;
    // Customize: clicking a tile previews it on the turntable (even locked ones); owned ones are also equipped
    let forgeOutfitPreview = null; // a locked gacha outfit shown on the turntable (id), or null
    let forgeGachaPreview = null; // { kind, id } shown on the turntable instead of what is equipped
    function gachaPick(kind, id) {
      const key = GACHA_FX_KEYS[kind];
      if (currentForgeTab !== 0) return;
      forgeGachaPreview = { kind, id };
      _forgeFx.burst = -1;
      if (!gachaOwns(kind, id)) {
        sfx.play('ui');
        const note = document.getElementById('gachaFxNote');
        if (note) {
          note.textContent = '👁 Preview · 🎰 win it on the Gacha Wheel (title menu)';
          note.classList.add('on');
          clearTimeout(_gachaNoteTimer); _gachaNoteTimer = setTimeout(() => note.classList.remove('on'), 2600);
        }
        renderGachaFxSection();
        return;
      }
      updateFighterConfig(key, id);
    }
    function renderGachaFxSection() {
      const box = document.getElementById('gachaFxSection');
      if (!box) return;
      if (currentForgeTab !== 0) { box.innerHTML = '<div class="fg-row"><span class="fg-label">Gacha Effects</span></div><div class="gacha-note-static">Gacha items are for your fighter only.</div>'; return; }
      const cfg = fighterConfigs[0];
      box.innerHTML = '<div class="fg-row"><span class="fg-label">Gacha Effects</span><span id="gachaFxNote" class="gacha-fx-note"></span></div>' +
        Object.keys(GACHA_FX).filter(kind => GACHA_FX[kind].some(it => !it.gender || it.gender === (cfg.gender || 'MALE'))).map(kind => { // (no female idle poses yet)
          const key = GACHA_FX_KEYS[kind], [label, none] = GACHA_FX_LABELS[kind], cur = cfg[key] || 0;
          const tiles = [{ id: 0, name: none }].concat(GACHA_FX[kind].filter(it => !it.gender || it.gender === (cfg.gender || 'MALE'))).map(it => {
            const owned = gachaOwns(kind, it.id);
            const pv = forgeGachaPreview && forgeGachaPreview.kind === kind && forgeGachaPreview.id === it.id && !owned;
            return `<button class="fg-tile ${it.id === cur ? 'on fuchsia' : ''} ${owned ? '' : 'gacha-locked'} ${pv ? 'gacha-previewing' : ''}" title="${it.desc || ''}" onclick="gachaPick('${kind}', ${it.id})"><span class="truncate">${it.name}</span>${owned ? '' : '<span class="shop-lock">🎰</span>'}</button>`;
          }).join('');
          return `<div class="gacha-fx-label">${label}</div><div class="fg-grid3">${tiles}</div>`;
        }).join('');
    }

    (function () {
      gachaSanitize();
      const _render = renderForgeUI;
      renderForgeUI = function () { const r = _render.apply(this, arguments); renderGachaFxSection(); return r; };
      const _update = updateFighterConfig;
      updateFighterConfig = function (key, value, silent) {
        if (key === 'outfitId' && currentForgeTab === 0) {
          const cfg = fighterConfigs[0], g = cfg.gender;
          if (isGachaOutfit(g, value)) {
            const preset = GACHA_OUTFIT_PRESETS[(g === 'FEMALE' ? 'F' : 'M') + value] || {};
            if (!shopOwns(`gacha:outfit:${g}:${value}`)) { // locked: preview it on the turntable only
              forgeOutfitPreview = value;
              turntableDummy.applyConfig(Object.assign({}, cfg, { outfitId: value }, preset));
              sfx.play('ui');
              _gachaToast(`👁 Previewing ${OUTFITS[g][value].name} · 🎰 win it on the Gacha Wheel`);
              return;
            }
            forgeOutfitPreview = null;
            const r0 = _update.apply(this, arguments);
            Object.assign(cfg, preset); fighterPool[0].applyConfig(cfg); turntableDummy.applyConfig(cfg); renderForgeUI();
            return r0;
          }
        }
        if (key === 'weaponSkin' && currentForgeTab === 0 && isGachaWeapon(fighterConfigs[0].classId, value) && !shopOwns(`gacha:weapon:${fighterConfigs[0].classId}:${value}`)) {
          turntableDummy.applyConfig(Object.assign({}, fighterConfigs[0], { weaponSkin: value })); // locked: preview only
          sfx.play('ui');
          _gachaToast(`👁 Previewing ${WEAPON_SKIN_NAMES[fighterConfigs[0].classId][value]} · 🎰 win it on the Weapon Wheel`);
          return;
        }
        if (currentForgeTab === 0) forgeOutfitPreview = null;
        const r = _update.apply(this, arguments);
        if (key === 'trailId' || key === 'sparkId' || key === 'titleId' || key === 'poseId') { gachaSanitize(); renderForgeUI(); }
        if (key === 'gender') gachaSanitize(); // a pose of the other gender is dropped
        return r;
      };
      const _phys = updateGamePhysics;
      updateGamePhysics = function () { const r = _phys.apply(this, arguments); if (gameState === 'PLAYING' || gameState === 'COUNTDOWN') updateGachaTrails(); return r; };
      const _draw = drawDonghuaFighter;
      drawDonghuaFighter = function (ctx, f, x, y, scale, isGhost) {
        if (!isGhost && f && f.trailPts && f.trailPts.length && gameState !== 'FORGE') drawGachaTrail(ctx, f);
        const forge = f === turntableDummy && gameState === 'FORGE' && uiScreen === 'FORGE' && currentForgeTab === 0;
        if (forge) drawForgeGachaFx(ctx, x, y, scale, 'back');
        const r = _draw.apply(this, arguments);
        if (forge) drawForgeGachaFx(ctx, x, y, scale, 'front');
        return r;
      };
      // leaving the Forge / switching fighter drops the preview
      const _tab = selectForgeTab;
      selectForgeTab = function () { forgeGachaPreview = null; forgeOutfitPreview = null; return _tab.apply(this, arguments); };
      const _done = forgeDone;
      forgeDone = function () {
        if (uiScreen === 'FORGE' && currentForgeTab === 0 && forgeOutfitPreview !== null) {
          const o = OUTFITS[fighterConfigs[0].gender][forgeOutfitPreview];
          forgeOutfitPreview = null;
          turntableDummy.applyConfig(fighterConfigs[0]);
          sfx.play('ui');
          _gachaToast(`🔒 You don't own ${o ? o.name : 'that outfit'}: it was only a preview (win it on the Gacha Wheel)`);
          return;
        }
        const pv = forgeGachaPreview;
        if (uiScreen === 'FORGE' && currentForgeTab === 0 && pv && pv.id && !gachaOwns(pv.kind, pv.id)) {
          const it = GACHA_FX[pv.kind].find(i => i.id === pv.id);
          forgeGachaPreview = null;
          sfx.play('ui');
          _gachaToast(`🔒 You don't own ${it ? it.name : 'that effect'}: it was only a preview (win it on the Gacha Wheel)`);
          renderGachaFxSection();
          return;
        }
        return _done.apply(this, arguments);
      };
      const _sec = selectForgeSection;
      selectForgeSection = function (sec) {
        if (sec !== 'FX' && forgeGachaPreview) { forgeGachaPreview = null; renderGachaFxSection(); }
        if (sec !== 'LOOK' && forgeOutfitPreview !== null) { forgeOutfitPreview = null; turntableDummy.applyConfig(fighterConfigs[0]); }
        return _sec.apply(this, arguments);
      };
      const _of = openForge;
      openForge = function () { forgeGachaPreview = null; forgeOutfitPreview = null; return _of.apply(this, arguments); };
      // random bots / bot Randomize never roll a gacha outfit
      const _rnd = randomizeFighterConfig;
      randomizeFighterConfig = function (cfg) {
        const r = _rnd.apply(this, arguments);
        if (isGachaOutfit(cfg.gender, cfg.outfitId)) { const ok = OUTFITS[cfg.gender].filter(o => !o.gacha); cfg.outfitId = ok[Math.floor(Math.random() * ok.length)].id; }
        return r;
      };
      const _score = updateHudScoreboard;
      updateHudScoreboard = function () { const r = _score.apply(this, arguments); updateHudTitle(); return r; };
      const _marker = drawTeamMarker;
      drawTeamMarker = function (ctx, f, fIso) {
        const r = _marker.apply(this, arguments);
        const t = f.state !== 'KO' && gachaFx(f, 'title');
        if (t) {
          const [c, ink] = TITLE_COLORS[t.id] || ['#fff', '#000'];
          ctx.save();
          ctx.font = 'italic 800 9px "Rajdhani", sans-serif'; ctx.textAlign = 'center';
          ctx.lineWidth = 3; ctx.strokeStyle = ink;
          ctx.strokeText(`« ${t.name} »`, fIso.isoX, fIso.isoY - 168 - 16);
          ctx.fillStyle = c; ctx.fillText(`« ${t.name} »`, fIso.isoX, fIso.isoY - 168 - 16);
          ctx.restore();
        }
        return r;
      };
    })();

    // ---------------------------------------------------------------------------
    // Customize turntable preview: what is equipped, or the tile you just clicked
    //   trail = a streak orbiting the fighter (back half behind, front half in front)
    //   sparks = a burst every 1.4s timed with a slash; title = « title » over the head
    // ---------------------------------------------------------------------------
    const _forgeFx = { burst: -1 };
    function _forgeFxId(kind) {
      if (forgeGachaPreview && forgeGachaPreview.kind === kind) return forgeGachaPreview.id;
      return fighterConfigs[0][GACHA_FX_KEYS[kind]] || 0;
    }
    function _seed(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
    function drawForgeGachaFx(ctx, cx, cy, k, layer) {
      const t = performance.now() / 1000;
      // --- trail orbit
      const trail = _forgeFxId('trail');
      if (trail) {
        const R = 56 * k, N = 26, bodyY = cy + 6 * k; // around the feet
        const pts = [];
        for (let i = N; i >= 0; i--) {
          const a = t * 2.4 - i * 0.075;
          pts.push({ x: cx + Math.cos(a) * R * 1.25, y: bodyY + Math.sin(a) * R * 0.42 - Math.sin(a * 2) * 6 * k, a: 1 - i / N, s: Math.sin(a) });
        }
        // split into runs on this layer (back = upper half of the ellipse)
        let run = [];
        const flush = () => { if (run.length > 1) drawTrailStyle(ctx, run, trail, k * 0.55); run = []; };
        for (const q of pts) { if ((layer === 'back') === (q.s < 0)) run.push(q); else flush(); }
        flush();
        if (layer === 'front') { // petals / sparks shed along the path
          for (let i = 0; i < 6; i++) {
            const a = t * 2.4 - i * 0.32 - 0.2, life = (t * 1.6 + i * 0.37) % 1;
            const x = cx + Math.cos(a) * R * 1.25 + (_seed(i) - 0.5) * 20 * k, y = bodyY + Math.sin(a) * R * 0.42 - life * 14 * k;
            ctx.save(); ctx.globalAlpha = 1 - life;
            if (trail === 1) { ctx.fillStyle = i % 2 ? '#fbcfe8' : '#f472b6'; ctx.translate(x, y); ctx.rotate(t * 3 + i); ctx.beginPath(); ctx.ellipse(0, 0, 3.4 * k, 1.9 * k, 0, 0, Math.PI * 2); ctx.fill(); }
            else { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = i % 2 ? '#67e8f9' : '#e0f2fe'; ctx.beginPath(); ctx.arc(x, y - life * 50 * k, 1.8 * k, 0, Math.PI * 2); ctx.fill(); }
            ctx.restore();
          }
        }
      }
      const tc = turntableDummy.config;
      if (layer === 'front' && tc && tc.gender === 'FEMALE' && tc.outfitId === 12) drawForgeSeraphFx(ctx, cx, cy, k, t);
      if (layer === 'front' && tc && tc.gender === 'MALE' && tc.outfitId === 12) drawForgeWarlordFx(ctx, cx, cy, k, t);
      if (layer !== 'front') return;
      // --- spark bursts with a slash
      const spark = _forgeFxId('spark');
      if (spark) {
        const P = 1.4, n = Math.floor(t / P), u = (t % P) / P;
        if (n !== _forgeFx.burst) {
          _forgeFx.burst = n;
          turntableDummy.activeSlash = { classId: turntableDummy.classObj.id, step: 1 + (n % 3), arc: 2.6, dir: n % 2 ? -1 : 1, radius: turntableDummy.classObj.range, life: 18, maxLife: 18, heavy: false };
        }
        if (u > 0.12 && u < 0.85) {
          const T = (u - 0.12) * 46, ox = cx + 46 * k, oy = cy - 62 * k;
          for (let i = 0; i < 18; i++) {
            const ang = _seed(n * 31 + i) * Math.PI * 2, sp = (0.5 + _seed(n * 7 + i) * 0.8) * 4.2 * k * 0.6;
            const vx = Math.cos(ang) * sp, vy = Math.sin(ang) * sp - 1.4 * k;
            const x = ox + vx * T, y = oy + vy * T + 0.05 * k * T * T, sz = (2.4 + _seed(i + 9) * 2.6) * k * 0.6;
            ctx.save(); ctx.globalAlpha = 1 - (u - 0.12) / 0.73;
            if (spark === 1) {
              ctx.fillStyle = i % 3 ? '#fde047' : '#ffffff'; ctx.translate(x, y); ctx.rotate(T * 0.25 + i);
              ctx.beginPath(); for (let j = 0; j < 8; j++) { const r = j % 2 ? sz * 0.38 : sz * 1.5, a = j * Math.PI / 4; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill();
            } else {
              ctx.fillStyle = ['#a855f7', '#f0abfc', '#6d28d9'][i % 3]; ctx.translate(x, y); ctx.rotate(Math.atan2(vy + 0.1 * k * T, vx));
              ctx.beginPath(); ctx.moveTo(sz * 2.2, 0); ctx.lineTo(0, sz * 0.55); ctx.lineTo(-sz * 1.2, 0); ctx.lineTo(0, -sz * 0.55); ctx.closePath(); ctx.fill();
            }
            ctx.restore();
          }
          if (spark === 2 && u < 0.5) { // dark bloom ring
            ctx.save(); ctx.globalAlpha = 1 - u * 2; ctx.strokeStyle = '#7c3aed'; ctx.lineWidth = 3 * k * 0.6;
            ctx.beginPath(); ctx.ellipse(ox, oy, (12 + u * 70) * k * 0.6, (6 + u * 35) * k * 0.6, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
          }
        }
      }
      // --- title over the head
      const title = _forgeFxId('title');
      if (title) {
        const it = GACHA_FX.title.find(i => i.id === title);
        const [c, ink] = TITLE_COLORS[title] || ['#fff', '#000'];
        ctx.save();
        ctx.font = `italic 800 ${Math.round(9 * k)}px "Rajdhani", sans-serif`; ctx.textAlign = 'center';
        ctx.lineWidth = 3.5; ctx.strokeStyle = ink; ctx.lineJoin = 'round';
        const ty = cy - 138 * k;
        ctx.strokeText(`« ${it.name} »`, cx, ty); ctx.fillStyle = c; ctx.fillText(`« ${it.name} »`, cx, ty);
        ctx.restore();
      }
    }

    // Customize turntable: the same Seraph's Grace ambient effects, looped in screen space
    function drawForgeSeraphFx(ctx, cx, cy, k, t) {
      const flip = turntableDummy.renderFlip || 1;
      ctx.save();
      for (let i = 0; i < 3; i++) { // feathers drifting down from the wings
        const u = (t * 0.22 + i / 3) % 1, sd = _seed(Math.floor(t * 0.22 + i / 3) * 13 + i);
        const x = cx - flip * (24 + sd * 22) * k + Math.sin(u * 7 + i) * 6 * k, y = cy - (96 - u * 92) * k;
        ctx.save(); ctx.globalAlpha = Math.sin(u * Math.PI); ctx.translate(x, y); ctx.rotate(Math.sin(u * 9 + i) * 0.7 + 0.6);
        const L = 9 * k * 0.72, w = 2.2 * k * 0.72;
        ctx.beginPath(); ctx.moveTo(0, -L / 2); ctx.bezierCurveTo(w, -L * 0.2, w, L * 0.25, 0, L / 2); ctx.bezierCurveTo(-w, L * 0.25, -w, -L * 0.2, 0, -L / 2); ctx.closePath();
        ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.strokeStyle = 'rgba(27, 20, 36, 0.55)'; ctx.lineWidth = 0.8; ctx.stroke();
        ctx.strokeStyle = 'rgba(245, 197, 66, 0.85)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(0, -L / 2); ctx.lineTo(0, L / 2); ctx.stroke();
        ctx.restore();
      }
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 6; i++) { // gold motes rising around her
        const u = (t * 0.35 + i / 6) % 1, sd = _seed(Math.floor(t * 0.35 + i / 6) * 7 + i * 3);
        const x = cx + (sd - 0.5) * 70 * k, y = cy - (8 + u * 70) * k, s = (1.6 + sd) * k * 0.8 * (0.6 + 0.4 * Math.sin(t * 9 + i));
        ctx.globalAlpha = Math.sin(u * Math.PI) * 0.9; ctx.fillStyle = '#fde68a';
        ctx.beginPath(); for (let j = 0; j < 8; j++) { const r = j % 2 ? s * 0.3 : s * 1.4, a = j * Math.PI / 4; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }

    // Customize turntable: Storm Warlord static sparks around the body
    function drawForgeWarlordFx(ctx, cx, cy, k, t) { // Customize turntable: embers rising around him
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 7; i++) {
        const u = (t * 0.32 + i / 7) % 1, sd = _seed(Math.floor(t * 0.32 + i / 7) * 11 + i * 3);
        const x = cx + (sd - 0.5) * 66 * k + Math.sin(u * 6 + i) * 3 * k, y = cy - (6 + u * 80) * k, s = (1.5 + sd) * k * 0.75;
        ctx.globalAlpha = Math.sin(u * Math.PI) * 0.9; ctx.fillStyle = i % 3 ? '#fdba74' : '#fb923c';
        ctx.beginPath(); for (let j = 0; j < 8; j++) { const r = j % 2 ? s * 0.3 : s * 1.4, a = j * Math.PI / 4; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }

