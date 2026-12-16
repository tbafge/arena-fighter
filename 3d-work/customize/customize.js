    // ============================================================================
    // CUSTOMIZE v2 (3D build) + GUIDE
    //   Customize: the left panel gets a big title, six icon tabs (Fighter / Outfit / Hair / Colors / Effects /
    //   Presets) and card grids (3D thumbnails for outfits and hairstyles). The fighter stands big in a round
    //   stage on the right: no auto-spin, drag to rotate (with a little inertia), zoom with + / - or the wheel,
    //   and a pose button: Standing, Sitting (on a bench, 3D only), special idle poses and the action poses.
    //   The class card and the controls list left Customize: they live in the new Guide screen (title menu),
    //   which explains every class (stats, skills, weapon styles) and every control in more detail.
    //   Rendering only: nothing here touches the simulation. Reuses the game's own setters
    //   (updateFighterConfig, selectForgeSection, setForgePose...), so shop locks, presets, gacha effects
    //   and translations keep working. Patched onto the V25 build by tools/customize_patch.py.
    // ============================================================================
    (function () {
      const $ = id => document.getElementById(id);
      const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
      const CZ = window.CZ = { zoom: 0, k: 0, fy: 0, vel: 0, drag: null, pose: 'STAND', thumbs: new Map(), queue: [], queued: new Set(), pumping: false, gtab: 'CLASSES', gcls: null };
      const ZOOMS = [{ mul: 1.0, focus: 0.5 }, { mul: 1.45, focus: 0.66 }, { mul: 2.05, focus: 0.8 }, { mul: 2.8, focus: 0.9 }];
      // visible model height in preview units (the 3D scene squashes height by Z_SCALE 0.85; women are scaled 1.08, men 1.14)
      const modelH = cfg => ((cfg && cfg.gender) === 'FEMALE' ? 138 : 146);
      const TABS = [['FIGHTER', '⚔️', 'Fighter'], ['OUTFIT', '👘', 'Outfit'], ['HAIR', '💇', 'Hair'], ['COLORS', '🎨', 'Colors'], ['FX', '✨', 'Effects'], ['PRESETS', '⭐', 'Presets']];
      const active = () => typeof gameState !== 'undefined' && gameState === 'FORGE' && typeof uiScreen !== 'undefined' && uiScreen === 'FORGE';
      const has3D = () => typeof arenaRenderer !== 'undefined' && arenaRenderer.enabled && typeof wardrobeStudio !== 'undefined' && wardrobeStudio !== false;
      const panelRight = () => { const p = document.querySelector('#forgeOverlay.cz .fg-panel'); return p ? p.getBoundingClientRect().right : innerWidth * 0.38; };

      // ---------------------------------------------------------------- Spanish ----
      const ES_CZ = {
        'CUSTOMIZE': 'PERSONALIZAR', 'Fighter': 'Luchador', 'Hair': 'Pelo', 'Colors': 'Colores', 'Effects': 'Efectos', 'Presets': 'Presets',
        'Drag to rotate': 'Arrastrá para girar', 'Scroll to zoom': 'Rueda para acercar', 'Zoom in': 'Acercar', 'Zoom out': 'Alejar', 'Pose': 'Pose',
        'Standing': 'Parado', 'Sitting': 'Sentado', 'Special poses': 'Poses especiales', 'Action poses': 'Poses de acción',
        'Stride': 'Paso', 'Attack': 'Ataque', 'Parry': 'Desvío', 'Hurt': 'Herido', 'Not owned': 'No la tenés',
        'Guide': 'Guía', 'Classes & controls': 'Clases y controles', 'GUIDE': 'GUÍA', 'Classes': 'Clases',
        'Stats': 'Estadísticas', 'Weapon styles': 'Estilos de arma', 'Soul perks': 'Ventajas de alma', 'Use this class': 'Usar esta clase',
        'Pick one in Customize; every perk works with every class.': 'Elegí una en Personalizar; todas sirven con cualquier clase.',
        'How much damage you can take.': 'Cuánto daño aguantás.',
        'Basic attacks': 'Ataques básicos', 'LMB ×4 combo, reach 118': 'Combo de LMB ×4, alcance 118',
        'Up to four hits; LMB ×3 → RMB ends it with a launch.': 'Hasta cuatro golpes; Clic izq. ×3 → Clic der. lo termina con un lanzamiento.',
        'Movement': 'Movimiento', 'Defense': 'Defensa', 'Air combos': 'Combos aéreos', 'System': 'Sistema',
        'Run in any direction.': 'Corré en cualquier dirección.', 'Your attacks and skills go toward the cursor.': 'Tus ataques y habilidades van hacia el cursor.',
        'Jump. Right after you launch someone it becomes Chase.': 'Saltá. Justo después de lanzar a alguien, se vuelve Perseguir.',
        'A quick dash: invincible for 0.3s, 0.8s cooldown.': 'Un impulso rápido: invencible por 0.3s, recarga de 0.8s.',
        'Your basic combo, up to four hits.': 'Tu combo básico, hasta cuatro golpes.',
        'Ends the combo with a launch that sends the enemy flying up.': 'Termina el combo con un lanzamiento que manda al enemigo por el aire.',
        'Grabs an enemy who is guarding or parrying and launches them. Against anyone else it misses.': 'Agarra a un enemigo que está en guardia o desviando y lo lanza. Contra cualquier otro, falla.',
        'After a launch: leap after the enemy.': 'Después de un lanzamiento: saltá tras el enemigo.',
        'During a Chase: slam the enemy into the ground.': 'Durante una persecución: estampá al enemigo contra el piso.',
        'Air Finisher': 'Remate aéreo', 'During a Chase: three air hits, then LMB for the Air Finisher.': 'Durante una persecución: tres golpes en el aire, después Clic izq. para el remate aéreo.',
        'A short guard (about 0.5s). Guarded hits only chip a little HP.': 'Una guardia corta (unos 0.5s). Los golpes bloqueados solo sacan un poco de vida.',
        'A hit that lands in the first 0.2s of your guard is parried.': 'Un golpe que entra en los primeros 0.2s de tu guardia se desvía.',
        'Only while you are being comboed: pushes the attacker away. 12s cooldown.': 'Solo mientras te están haciendo un combo: empuja al atacante. Recarga de 12s.',
        'Special skill': 'Habilidad especial', 'Second skill': 'Segunda habilidad',
        'Your class special (see Classes).': 'La especial de tu clase (mirá Clases).', 'Your class second skill (see Classes).': 'La segunda habilidad de tu clase (mirá Clases).',
        'When your Ultimate meter is full.': 'Cuando tu barra de Definitiva está llena.',
        'Close the shop or the gacha': 'Cerrar la tienda o el gacha', 'Switch between 2D and 3D': 'Cambiar entre 2D y 3D', 'Graphics quality': 'Calidad gráfica',
        'Performance overlay': 'Medidor de rendimiento', 'Previous / next combo trial': 'Desafío de combo anterior / siguiente', 'In Training': 'En Entrenamiento',
        'Idle Pose': 'Pose de espera', 'Shoulder Rest': 'Arma al hombro', 'Easy Stance': 'Postura relajada', 'At Ease': 'En descanso',
        'Heel Pop': 'Talón arriba', 'Weapon Cradle': 'Arma abrazada', 'Toe Point': 'Punta de pie',
        'Weapon slung over the shoulder, fist on the hip, feet planted wide': 'El arma apoyada en el hombro, el puño en la cadera, los pies bien abiertos',
        'Weight on one leg, free hand on the hip, weapon held easy': 'El peso en una pierna, la mano libre en la cadera, el arma relajada',
        'Upright, chin up, weapon lowered out in front': 'Erguido, el mentón alto, el arma baja hacia adelante',
        'On one leg, the other heel kicked up behind, weapon held behind her back': 'En una pierna, el otro talón levantado atrás, el arma detrás de la espalda',
        'Knees together, weapon hugged upright against her shoulder, head tilted toward it': 'Rodillas juntas, el arma abrazada contra el hombro, la cabeza inclinada hacia ella',
        'Front toe pointed forward, weight back, hand on the hip, weapon trailing behind': 'La punta del pie adelante, el peso atrás, la mano en la cadera, el arma por detrás',
        'BUY': 'COMPRAR', 'PULL': 'TIRAR', 'Preview': 'Vista previa', "You don't own this yet": 'Todavía no lo tenés',
        'Buy it in the Shop': 'Compralo en la Tienda', 'Win it on the Gacha Wheel': 'Ganalo en la Rueda Gacha', 'Win it on the Weapon Wheel': 'Ganalo en la Rueda de armas',
        'Stop previewing': 'Dejar de previsualizar',
        'Hold': 'Mantener', 'or': 'o', 'after a launch': 'después de un lanzamiento', 'in the air': 'en el aire'
      };
      try {
        for (const k in ES_CZ) {
          ES[k] = ES_CZ[k];
          const key = k.replace(_NUM, '{}'), v = ES_CZ[k].replace(_NUM, '{}');
          _esExact.set(key, v); _esLower.set(key.toLowerCase(), v);
        }
        _trCache.clear();
      } catch (e) { /* i18n not present */ }

      // ------------------------------------------------------------ layout ----
      const POSE_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="4.5" r="2.2"/><path d="M12 7.5v6.5M12 14l-3.5 6M12 14l3.5 6M6 10.5l6-1.5 6 1.5"/></svg>';
      function build() {
        const ov = $('forgeOverlay');
        if (!ov || ov.classList.contains('cz')) return;
        ov.classList.add('cz'); ov.dataset.look = 'outfit';
        const panel = ov.querySelector('.fg-panel');
        const top = document.createElement('div'); top.className = 'cz-top';
        const back = document.createElement('button'); back.className = 'cz-pill'; back.textContent = '← Back'; back.onclick = () => forgeBack();
        const mute = $('muteBtn'); if (mute) mute.className = 'mute-btn cz-pill';
        top.append(back); if (mute) top.append(mute);
        const title = document.createElement('h1'); title.className = 'cz-title'; title.textContent = 'CUSTOMIZE';
        const tabs = document.createElement('div'); tabs.className = 'cz-tabs';
        tabs.innerHTML = TABS.map(([id, ic, label]) => `<button class="cz-tab" data-tab="${id}" onclick="czTab('${id}')"><i>${ic}</i><span>${label}</span></button>`).join('');
        const rule = document.createElement('div'); rule.className = 'cz-rule';
        panel.prepend(top, title, $('forgeTabs'), tabs, rule);
        // Style section -> two tabs: Outfit (first three children) and Hair (last two)
        const look = ov.querySelector('.fg-sec[data-sec="LOOK"]');
        if (look) [...look.children].forEach((el, i) => el.classList.add(i < 3 ? 'cz-outfit-part' : 'cz-hair-part'));
        // stage: nameplate, round controls, pose menu, hint
        const stage = ov.querySelector('.fg-stage');
        stage.insertAdjacentHTML('beforeend', `
          <div class="cz-plate" id="czPlate"></div>
          <div class="cz-ctrl">
            <button class="cz-round" id="czZoomIn" title="Zoom in" onclick="czZoom(1)">+</button>
            <div class="cz-zoomlvl" id="czZoomLvl"><i></i><i></i><i></i><i></i></div>
            <button class="cz-round" id="czZoomOut" title="Zoom out" onclick="czZoom(-1)">−</button>
            <button class="cz-round" id="czPoseBtn" title="Pose" onclick="czPoseMenu()">${POSE_SVG}</button>
            <div class="cz-menu hidden" id="czPoseMenu"></div>
          </div>
          <div class="cz-hint" id="czHint">Drag to rotate · Scroll to zoom</div>`);
        try { if (localStorage.getItem('cz_hint') === '1') $('czHint').classList.add('gone'); } catch (e) { /* storage blocked */ }
        markZoom();
      }

      function currentTab() {
        const ov = $('forgeOverlay');
        const sec = typeof forgeSection !== 'undefined' ? forgeSection : 'BUILD';
        if (sec === 'LOOK') return ov && ov.dataset.look === 'hair' ? 'HAIR' : 'OUTFIT';
        return { BUILD: 'FIGHTER', COLORS: 'COLORS', FX: 'FX', PRESETS: 'PRESETS' }[sec] || 'FIGHTER';
      }
      function markTabs() {
        const t = currentTab();
        document.querySelectorAll('#forgeOverlay .cz-tab').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
      }
      window.czTab = function (id) {
        const ov = $('forgeOverlay');
        if (id === 'OUTFIT' || id === 'HAIR') ov.dataset.look = id === 'OUTFIT' ? 'outfit' : 'hair';
        selectForgeSection({ FIGHTER: 'BUILD', OUTFIT: 'LOOK', HAIR: 'LOOK', COLORS: 'COLORS', FX: 'FX', PRESETS: 'PRESETS' }[id]);
        markTabs(); decorate();
        const sc = ov.querySelector('.fg-scroll'); if (sc) sc.scrollTop = 0;
      };
      const _apply = _applyForgeSection;
      _applyForgeSection = function () { const r = _apply.apply(this, arguments); markTabs(); return r; };

      // --------------------------------------------------- 3D card thumbnails ----
      const tileId = btn => { const m = /,\s*(\d+)\)/.exec(btn.getAttribute('onclick') || ''); return m ? +m[1] : -1; };
      function lookKey(cfg) {
        return [cfg.gender, cfg.outfitId, cfg.hairId, cfg.classId, cfg.weaponSkin, cfg.skinColor, cfg.eyeColor, cfg.hairColor, cfg.outfitColor, cfg.underShirtColor,
          cfg.secondaryColor, cfg.legwearColor, cfg.footwearColor, cfg.trimColor, cfg.glowColor, has3D() ? 3 : 2].join('|');
      }
      function thumbJob(kind, cfg) {
        const key = kind + '|' + lookKey(cfg);
        if (!CZ.thumbs.has(key) && !CZ.queued.has(key)) { CZ.queued.add(key); CZ.queue.push({ kind, cfg: { ...cfg, poseId: 0 }, key }); pump(); }
        return key;
      }
      function thumbFighter() {
        if (!CZ.tf) CZ.tf = new Fighter(0, fighterConfigs[0]);
        return CZ.tf;
      }
      function renderThumb(job) {
        const { kind, cfg } = job;
        const W = kind === 'class' ? 360 : 240, H = kind === 'hair' ? 240 : (kind === 'class' ? 480 : 320);
        const c = document.createElement('canvas'); c.width = W; c.height = H;
        const g = c.getContext('2d');
        const f = thumbFighter();
        f.applyConfig(cfg); f.state = 'IDLE'; f.facing = 0; f.animTime = 60; f.blinkTimer = 200; f.activeSlash = null;
        for (let i = 0; i < 16; i++) updateSmoothRigKinematics(f, 'IDLE');
        if (kind === 'outfit') drawCharacterPreview(g, f, W / 2, H - 6, 2.12, false, -0.42, true);
        else if (kind === 'class') drawCharacterPreview(g, f, W / 2, H - 14, 2.5, false, -0.55, false);
        else { const k = 6.3, unit = k * 0.78; drawCharacterPreview(g, f, W / 2, 8 + (modelH(cfg) + 4) * unit, k, false, -0.55, true); }
        return c.toDataURL('image/png');
      }
      function pump() {
        if (CZ.pumping) return;
        CZ.pumping = true;
        const step = () => {
          const job = CZ.queue.shift();
          if (!job) { CZ.pumping = false; return; }
          CZ.queued.delete(job.key);
          let url = '';
          try { url = renderThumb(job); } catch (e) { console.warn('thumbnail failed', e); }
          if (CZ.thumbs.size > 500) CZ.thumbs.clear();
          CZ.thumbs.set(job.key, url);
          document.querySelectorAll(`img[data-czk="${CSS.escape(job.key)}"]`).forEach(img => { img.src = url; img.classList.remove('wait'); });
          requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }
      function thumbImg(kind, cfg, cls) {
        const key = thumbJob(kind, cfg), url = CZ.thumbs.get(key);
        return `<img class="cz-thumb ${cls || ''} ${url ? '' : 'wait'}" data-czk="${esc(key)}" ${url ? `src="${url}"` : ''} alt="" draggable="false">`;
      }

      // ---------------------------------------------------- decorate cards ----
      function decorate() {
        const ov = $('forgeOverlay');
        if (!ov || !ov.classList.contains('cz')) return;
        const cfg = fighterConfigs[currentForgeTab];
        ov.style.setProperty('--cz-glow', cfg.glowColor || '#38bdf8');
        // class cards: big icon, name, role
        const cb = $('classButtonsContainer');
        if (cb) [...cb.children].forEach(btn => {
          if (btn.querySelector('.cz-sub')) return;
          const m = /'classId',\s*'(\w+)'/.exec(btn.getAttribute('onclick') || '');
          const role = m && typeof CLASS_ROLE !== 'undefined' ? CLASS_ROLE[m[1]] : '';
          if (role) btn.insertAdjacentHTML('beforeend', `<span class="cz-sub">${esc(role)}</span>`);
        });
        // outfit / hairstyle cards: 3D thumbnail + name (only the visible tab renders, the other waits)
        const tab = currentTab();
        for (const [box, kind, prop] of [['outfitButtonsContainer', 'outfit', 'outfitId'], ['hairButtonsContainer', 'hair', 'hairId']]) {
          const el = $(box);
          if (!el) continue;
          [...el.children].forEach(btn => {
            btn.classList.add('cz-card');
            if (btn.querySelector('.cz-thumb')) return;
            const id = tileId(btn);
            if (id < 0) return;
            const want = (kind === 'outfit' && tab === 'OUTFIT') || (kind === 'hair' && tab === 'HAIR');
            if (!want) return;
            btn.insertAdjacentHTML('afterbegin', thumbImg(kind, { ...cfg, [prop]: id }, kind === 'hair' ? 'head' : ''));
          });
        }
        const t = CZ.try;
        for (const [box, key] of [['outfitButtonsContainer', 'outfitId'], ['hairButtonsContainer', 'hairId'], ['weaponSkinButtonsContainer', 'weaponSkin']]) {
          const el = $(box);
          if (el) [...el.children].forEach(btn => btn.classList.toggle('cz-trying', !!t && t.key === key && tileId(btn) === t.value && currentForgeTab === 0));
        }
        plate(); markTry();
      }
      const _render = renderForgeUI;
      renderForgeUI = function () { const r = _render.apply(this, arguments); try { decorate(); } catch (e) { console.warn(e); } return r; };

      function plate() {
        const el = $('czPlate');
        if (!el) return;
        const cfg = previewCfg();
        const c = CLASSES.find(k => k.id === cfg.classId) || CLASSES[0];
        const ws = (typeof WEAPON_SKIN_NAMES !== 'undefined' && WEAPON_SKIN_NAMES[c.id]) || [c.weapon];
        el.innerHTML = `<b>${esc(cfg.name)}</b><span>${typeof CLASS_ICONS !== 'undefined' ? CLASS_ICONS[c.id] || '' : ''} ${esc(c.name)} <em>·</em> ${esc(ws[Math.min(cfg.weaponSkin || 0, ws.length - 1)])}</span>`;
      }

      // ----------------------------------------------------- zoom + rotation ----
      function markZoom() {
        const dots = document.querySelectorAll('#czZoomLvl i');
        dots.forEach((d, i) => d.classList.toggle('on', 3 - i === CZ.zoom));
        const zi = $('czZoomIn'), zo = $('czZoomOut');
        if (zi) zi.disabled = CZ.zoom >= ZOOMS.length - 1;
        if (zo) zo.disabled = CZ.zoom <= 0;
      }
      function touched() {
        const h = $('czHint');
        if (h && !h.classList.contains('gone')) { h.classList.add('gone'); try { localStorage.setItem('cz_hint', '1'); } catch (e) { /* storage blocked */ } }
      }
      window.czZoom = function (d) {
        const z = Math.max(0, Math.min(ZOOMS.length - 1, CZ.zoom + d));
        if (z === CZ.zoom) return;
        CZ.zoom = z; markZoom(); touched();
        if (typeof sfx !== 'undefined') sfx.play('ui');
      };
      window.addEventListener('pointerdown', e => {
        if (!active() || e.button !== 0 || !e.target || e.target.tagName !== 'CANVAS' || e.clientX < panelRight()) return;
        CZ.drag = { x: e.clientX }; CZ.vel = 0;
        const m = $('czPoseMenu'); if (m) m.classList.add('hidden');
      });
      window.addEventListener('pointermove', e => {
        if (!CZ.drag) return;
        const d = (e.clientX - CZ.drag.x) * 0.0105;
        CZ.drag.x = e.clientX;
        turntableAngle += d; CZ.vel = d;
        if (Math.abs(d) > 0.02) touched();
      });
      window.addEventListener('pointerup', () => { CZ.drag = null; });
      window.addEventListener('blur', () => { CZ.drag = null; });
      let _wheelAt = 0;
      window.addEventListener('wheel', e => {
        if (!active() || e.clientX < panelRight() || !e.target || e.target.tagName !== 'CANVAS') return;
        const now = performance.now();
        if (now - _wheelAt < 160) return;
        _wheelAt = now; czZoom(e.deltaY < 0 ? 1 : -1);
      }, { passive: true });
      // physics loop hook (replaces the old constant spin while the new Customize is open)
      window.czSpinStep = function () {
        if (!active()) return 0.008;
        if (CZ.drag) return 0;
        const v = CZ.vel; CZ.vel *= 0.92;
        if (Math.abs(CZ.vel) < 0.0004) CZ.vel = 0;
        return v;
      };

      // ------------------------------------------------------------- poses ----
      // Sitting: thighs level and shins upright, solved by the 3D leg IK (drop 32 from bobY via crouch), hands on the thighs.
      const SIT = {
        name: 'Sitting', desc: '', get gender() { return (turntableDummy && turntableDummy.config.gender) || 'MALE'; },
        pose: (t, w, w2) => ({ bobY: 61.5, spineLean: 0.04, chestBreath: 0.015 + w * 0.012, chestTwist: 0.03, headPitch: 0.03 + w * 0.012, headTilt: 0.03 * w2,
          hipSwayX: 0, pelvisTilt: 0, legL_hip: -1.571, legL_knee: 1.075, legL_ankle: 0, legR_hip: -1.52, legR_knee: 1.0, legR_ankle: 0,
          armFront_shoulder: -0.4, armFront_elbow: -0.35, wristAngle: 0.1, armBack_shoulder: -0.36, armBack_elbow: -0.38, coatFlare: 0.2 })
      };
      window.czSitting = () => active() && CZ.pose === 'SIT' && has3D();
      const _ipf = idlePoseFor;
      idlePoseFor = function (f) {
        if (typeof turntableDummy !== 'undefined' && f === turntableDummy && active()) {
          if (CZ.pose === 'SIT') return has3D() ? SIT : null;
          if (typeof CZ.pose === 'number') { const P = IDLE_POSES[CZ.pose]; return P && P.gender === (f.config.gender || 'MALE') ? P : null; }
          if (typeof CZ.pose === 'string' && CZ.pose.startsWith('ACT:')) return null;
        }
        return _ipf.apply(this, arguments);
      };
      const ownsPose = id => {
        try { if (typeof gachaOwns === 'function') return gachaOwns('pose', id); } catch (e) { /* older build */ }
        try { if (typeof gachaInv !== 'undefined' && gachaInv.pose) return gachaInv.pose.includes(id); } catch (e) { /* older build */ }
        return true;
      };
      function renderPoseMenu() {
        const m = $('czPoseMenu');
        if (!m) return;
        const g = (fighterConfigs[currentForgeTab] || {}).gender || 'MALE';
        const item = (val, icon, label, extra) => {
          const on = CZ.pose === val;
          return `<button class="${on ? 'on' : ''}" onclick='czSetPose(${JSON.stringify(val)})'><i>${icon}</i><span>${label}</span>${extra ? `<small>${extra}</small>` : ''}</button>`;
        };
        const special = typeof IDLE_POSES !== 'undefined' ? Object.keys(IDLE_POSES).map(Number).filter(id => IDLE_POSES[id].gender === g) : [];
        m.innerHTML = item('STAND', '🧍', 'Standing') + (has3D() ? item('SIT', '🪑', 'Sitting') : '') +
          (special.length ? '<h4>Special poses</h4>' + special.map(id => item(id, '✨', esc(IDLE_POSES[id].name), ownsPose(id) ? '' : '🎰')).join('') : '') +
          '<h4>Action poses</h4>' + [['ACT:STRIDE', '🏃', 'Stride'], ['ACT:ATTACK', '⚔️', 'Attack'], ['ACT:PARRY', '🛡️', 'Parry'], ['ACT:HURT', '💥', 'Hurt'], ['ACT:ULTIMATE', '🌟', 'Ultimate']]
            .map(([v, i, l]) => item(v, i, l)).join('');
      }
      window.czPoseMenu = function () {
        const m = $('czPoseMenu');
        renderPoseMenu();
        m.classList.toggle('hidden');
        $('czPoseBtn').classList.toggle('on', !m.classList.contains('hidden'));
        if (typeof sfx !== 'undefined') sfx.play('ui');
      };
      window.czSetPose = function (p) {
        CZ.pose = p;
        setForgePose(typeof p === 'string' && p.startsWith('ACT:') ? p.slice(4) : 'IDLE');
        renderPoseMenu();
        $('czPoseMenu').classList.add('hidden'); $('czPoseBtn').classList.remove('on');
      };
      document.addEventListener('pointerdown', e => {
        const m = $('czPoseMenu');
        if (m && !m.classList.contains('hidden') && !e.target.closest('.cz-ctrl')) { m.classList.add('hidden'); $('czPoseBtn').classList.remove('on'); }
      });

      // ---------------------------------------------------------- the stage ----
      const hexA = (hex, a) => { const n = parseInt((hex || '#38bdf8').slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
      window.czDrawStage = function (ctx, W, H) {
        if (!active() || typeof forgeStageX !== 'undefined' && forgeStageX !== 0.5) return false;
        const pr = panelRight(), SW = W - pr;
        const glow = (turntableDummy.config && turntableDummy.config.glowColor) || '#38bdf8';
        const R = Math.min(H * 0.5, SW * 0.56);
        const cx = pr + SW * 0.47, cy = H * 0.52;
        ctx.save();
        // the round stage: soft lit disc, rim light brightest on the left edge (the arc in the sketch)
        const disc = ctx.createRadialGradient(cx, cy - R * 0.25, R * 0.05, cx, cy, R);
        disc.addColorStop(0, hexA(glow, 0.2)); disc.addColorStop(0.45, 'rgba(36, 30, 72, 0.55)'); disc.addColorStop(1, 'rgba(14, 11, 32, 0.82)');
        ctx.fillStyle = disc; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
        const rim = ctx.createLinearGradient(cx - R, cy, cx + R, cy);
        rim.addColorStop(0, 'rgba(253, 230, 138, 0.95)'); rim.addColorStop(0.35, hexA(glow, 0.7)); rim.addColorStop(0.75, hexA(glow, 0.12)); rim.addColorStop(1, 'rgba(255,255,255,0.05)');
        ctx.shadowColor = hexA(glow, 0.6); ctx.shadowBlur = 26;
        ctx.strokeStyle = rim; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)'; ctx.lineWidth = 1; ctx.setLineDash([3, 9]);
        ctx.beginPath(); ctx.arc(cx, cy, R * 0.9, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        // framing: zoom level -> scale and the body height kept at the stage centre (sitting lowers the body)
        const z = ZOOMS[CZ.zoom], kT = H * 0.006 * z.mul, hm = modelH(turntableDummy.config);
        CZ.k = CZ.k ? CZ.k + (kT - CZ.k) * 0.2 : kT;
        CZ.fy = CZ.fy ? CZ.fy + (z.focus - CZ.fy) * 0.2 : z.focus;
        const unit = CZ.k * 0.78, sit = window.czSitting();
        const feetY = cy + (CZ.fy * hm - (sit ? 38 * CZ.fy : 0)) * unit;
        // floor: contact shadow + a thin ring
        ctx.save(); ctx.translate(cx, feetY + 2 * unit); ctx.scale(1, 0.3);
        const fl = ctx.createRadialGradient(0, 0, 4, 0, 0, 62 * unit);
        fl.addColorStop(0, 'rgba(0, 0, 0, 0.5)'); fl.addColorStop(0.55, hexA(glow, 0.14)); fl.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = fl; ctx.beginPath(); ctx.arc(0, 0, 62 * unit, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = hexA(glow, 0.45); ctx.lineWidth = 2 / 0.3 * 0.5; ctx.beginPath(); ctx.arc(0, 0, 46 * unit, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
        // the fighter (3D when available; the 2D rig otherwise)
        ctx.save();
        ctx.beginPath(); ctx.rect(pr - 40, 0, W - pr + 40, H); ctx.clip();
        turntableDummy.facing = turntableAngle;
        drawCharacterPreview(ctx, turntableDummy, cx, feetY, CZ.k, false);
        ctx.restore();
        ctx.restore();
        return true;
      };

      // 3D bench under the sitting fighter: added to the preview scene, sharing the fighter's transform
      function makeBench(T) {
        const P = [], C = [];
        const lin = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255].map(v => Math.pow(v, 2.2)); };
        const box = (x0, x1, y0, y1, z0, z1, top, side, front, bottom) => {
          const q = (a, b, c, d, col) => { for (const p of [a, b, c, a, c, d]) { P.push(...p); C.push(...lin(col)); } };
          q([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], top);
          q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], bottom);
          q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], front);
          q([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], front);
          q([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], side);
          q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], side);
        };
        const SEAT = -93.5;
        for (const [z0, z1] of [[-13, -5.6], [-5, 2.4], [3, 10.4]])                 // three seat planks with thin gaps
          box(-20, 20, SEAT - 3.2, SEAT, z0, z1, '#b98250', '#7a4c28', '#8e5b31', '#3b2414');
        for (const s of [-1, 1]) {
          box(s * 17.5 - 2, s * 17.5 + 2, -132, SEAT - 3.2, -11, -7, '#5b3a22', '#3d2515', '#4a2f1b', '#2a190e');   // trestle legs
          box(s * 17.5 - 2, s * 17.5 + 2, -132, SEAT - 3.2, 5.5, 9.5, '#5b3a22', '#3d2515', '#4a2f1b', '#2a190e');
          box(s * 17.5 - 2.2, s * 17.5 + 2.2, SEAT - 6.4, SEAT - 3.2, -12, 10.5, '#6b4428', '#43291a', '#553520', '#2a190e');
        }
        box(-16, 16, -118, -115, -1.5, 1.5, '#5b3a22', '#3d2515', '#4a2f1b', '#2a190e');       // stretcher
        const geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.Float32BufferAttribute(P, 3));
        geo.setAttribute('color', new T.Float32BufferAttribute(C, 3));
        const mesh = new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }));
        mesh.frustumCulled = false;
        return mesh;
      }
      window.czSceneHook = function (T, scene, slots, view) {
        if (!view || !view.bench) return;
        const actor = (slots[0] || []).find(a => a && a.mesh && a.mesh.visible);
        if (!actor) return;
        if (!CZ.bench) CZ.bench = makeBench(T);
        if (CZ.bench.parent !== scene) scene.add(CZ.bench);
        const b = CZ.bench, m = actor.mesh;
        b.visible = true; b.position.copy(m.position); b.quaternion.copy(m.quaternion); b.scale.copy(m.scale);
      };

      // ----------------------------------------------- try-on (things you don't own) ----
      // Clicking a locked shop item or gacha item shows it on the stage instead of jumping away. It is never equipped:
      // DONE turns into BUY (shop: opens the Shop on that item) or PULL (gacha: opens the right wheel). Coming back
      // to Customize equips it if you got it, or puts the preview back if you didn't.
      CZ.try = null; CZ.pending = null; CZ.doneLabel = '✓ DONE';
      const OWN = {
        outfitId: (cfg, v) => shopOutfitOk(cfg.gender, v),
        hairId: (cfg, v) => shopHairOk(cfg.gender, v),
        weaponSkin: (cfg, v) => shopWeaponOk(cfg.classId, v)
      };
      const youEditing = () => active() && currentForgeTab === 0;
      function tryInfo(key, value, cfg) {
        if (key === 'outfitId') {
          const o = (OUTFITS[cfg.gender] || [])[value] || {};
          return o.gacha ? { kind: 'gacha', wheel: 'outfit', name: o.name } : { kind: 'shop', shopId: `outfit:${cfg.gender}:${value}`, name: o.name };
        }
        if (key === 'hairId') return { kind: 'shop', shopId: `hair:${cfg.gender}:${value}`, name: ((HAIRSTYLES[cfg.gender] || [])[value] || {}).name };
        const n = ((WEAPON_SKIN_NAMES[cfg.classId] || [])[value]) || '';
        return isGachaWeapon(cfg.classId, value) ? { kind: 'gacha', wheel: 'weapon', name: n } : { kind: 'shop', shopId: `weapon:${cfg.classId}:${value}`, name: n };
      }
      function previewCfg() {
        const cfg = fighterConfigs[currentForgeTab];
        const t = CZ.try;
        if (!t || t.fx || currentForgeTab !== 0) return cfg;
        const out = { ...cfg, [t.key]: t.value };
        if (t.key === 'outfitId' && t.kind === 'gacha' && typeof GACHA_OUTFIT_PRESETS !== 'undefined')
          Object.assign(out, GACHA_OUTFIT_PRESETS[(cfg.gender === 'FEMALE' ? 'F' : 'M') + t.value] || {});
        return out;
      }
      function startTry(t) {
        CZ.try = t;
        if (!t.fx && typeof forgeGachaPreview !== 'undefined') forgeGachaPreview = null;
        turntableDummy.applyConfig(previewCfg());
        renderForgeUI();
      }
      window.czStopTry = function () {
        if (CZ.try && CZ.try.fx && typeof forgeGachaPreview !== 'undefined') forgeGachaPreview = null;
        CZ.try = null;
        turntableDummy.applyConfig(fighterConfigs[currentForgeTab]);
        if (typeof sfx !== 'undefined') sfx.play('ui');
        renderForgeUI();
      };
      function markTry() {
        const t = CZ.try;
        if (t && t.fx && !(typeof forgeGachaPreview !== 'undefined' && forgeGachaPreview && forgeGachaPreview.kind === t.fx && forgeGachaPreview.id === t.value)) CZ.try = null;
        const btn = $('enterArenaBtn');
        if (btn) {
          const label = !CZ.try ? CZ.doneLabel : CZ.try.kind === 'shop' ? `🛒 BUY · ${CZ.try.price} 🪙` : '🎰 PULL';
          if (btn.textContent !== label) btn.textContent = label;
          btn.classList.toggle('cz-buy', !!CZ.try && CZ.try.kind === 'shop');
          btn.classList.toggle('cz-pull', !!CZ.try && CZ.try.kind === 'gacha');
        }
        let bar = $('czTryBar');
        if (!bar) {
          const bottom = document.querySelector('#forgeOverlay .fg-stage-bottom');
          if (!bottom) return;
          bottom.insertAdjacentHTML('beforebegin', '<div class="cz-trybar hidden" id="czTryBar"></div>');
          bar = $('czTryBar');
        }
        if (!CZ.try) { bar.classList.add('hidden'); return; }
        const t2 = CZ.try;
        const where = t2.kind === 'shop' ? 'Buy it in the Shop' : t2.wheel === 'weapon' ? 'Win it on the Weapon Wheel' : 'Win it on the Gacha Wheel';
        bar.innerHTML = `<i>👁</i><div><small>Preview</small><b>${esc(t2.name || '')}</b><span>You don't own this yet · ${where}</span></div>
          <button onclick="czStopTry()" title="Stop previewing">✕</button>`;
        bar.classList.remove('hidden');
      }
      const _ufc = updateFighterConfig;
      updateFighterConfig = function (key, value, silent) {
        if (youEditing()) {
          const cfg = fighterConfigs[0];
          if (OWN[key] && !OWN[key](cfg, value)) {
            const info = tryInfo(key, value, cfg);
            if (!silent && typeof sfx !== 'undefined') sfx.play('ui');
            startTry({ key, value, ...info, price: info.shopId ? ((shopItem(info.shopId) || {}).price) : undefined });
            return;
          }
          if (CZ.try && (CZ.try.key === key || key === 'gender' || (key === 'classId' && CZ.try.key === 'weaponSkin'))) CZ.try = null;
        }
        const r = _ufc.apply(this, arguments);
        if (youEditing() && CZ.try && !CZ.try.fx) turntableDummy.applyConfig(previewCfg());
        markTry();
        return r;
      };
      if (typeof gachaPick === 'function') {
        const _gp = gachaPick;
        gachaPick = function (kind, id) {
          const r = _gp.apply(this, arguments);
          if (currentForgeTab === 0) {
            if (id && !gachaOwns(kind, id)) {
              const it = (GACHA_FX[kind] || []).find(i => i.id === id) || {};
              CZ.try = { key: GACHA_FX_KEYS[kind], value: id, kind: 'gacha', wheel: 'outfit', fx: kind, name: it.name };
              turntableDummy.applyConfig(fighterConfigs[0]);
            } else if (CZ.try && CZ.try.fx === kind) CZ.try = null;
          }
          markTry();
          return r;
        };
      }
      // DONE -> BUY / PULL while trying something on
      window.czGetIt = function () {
        const t = CZ.try;
        if (!t) return;
        CZ.pending = { ...t, gender: fighterConfigs[0].gender, classId: fighterConfigs[0].classId, section: typeof forgeSection !== 'undefined' ? forgeSection : 'BUILD',
          look: ($('forgeOverlay') || {}).dataset ? $('forgeOverlay').dataset.look : 'outfit', ret: typeof forgeReturnTo !== 'undefined' ? forgeReturnTo : 'TITLE' };
        CZ.try = null;
        if (typeof forgeGachaPreview !== 'undefined') forgeGachaPreview = null;
        if (t.kind === 'shop') openShop(t.shopId, 'FORGE');
        else { openGacha('FORGE'); if (typeof gachaKind !== 'undefined' && gachaKind !== t.wheel) { gachaKind = t.wheel; renderGachaPanel(); } }
      };
      const _done = forgeDone;
      forgeDone = function () { if (youEditing() && CZ.try) return czGetIt(); return _done.apply(this, arguments); };
      const _back = forgeBack;
      forgeBack = function () { CZ.try = null; CZ.pending = null; return _back.apply(this, arguments); };
      const _tab = selectForgeTab;
      selectForgeTab = function () { CZ.try = null; return _tab.apply(this, arguments); };
      const _rnd = randomizeCurrentFighter;
      randomizeCurrentFighter = function () { CZ.try = null; return _rnd.apply(this, arguments); };
      // the gacha screen can return to Customize
      if (typeof closeGacha === 'function') {
        const _cg = closeGacha;
        closeGacha = function () {
          if (typeof gachaReturn === 'undefined' || gachaReturn !== 'FORGE') return _cg.apply(this, arguments);
          if (gachaWheel.spinning) return;
          if (gachaPicker.open) gachaClosePicker();
          gachaReturn = 'TITLE';
          if (typeof sfx !== 'undefined') sfx.play('ui');
          _setShown('gachaScreen', false);
          openForge(0, (CZ.pending && CZ.pending.ret) || 'TITLE');
        };
      }

      // open / close
      const _open = openForge;
      openForge = function () {
        CZ.pose = 'STAND'; CZ.zoom = 0; CZ.vel = 0; CZ.k = 0; CZ.fy = 0;
        turntableAngle = Math.PI * 0.65;
        CZ.try = null;
        const r = _open.apply(this, arguments);
        const btn = $('enterArenaBtn'); if (btn) CZ.doneLabel = btn.textContent;
        // back from the Shop / Gacha: wear it if you got it, otherwise show the preview again
        const pd = CZ.pending; CZ.pending = null;
        if (pd && currentForgeTab === 0 && fighterConfigs[0].gender === pd.gender && fighterConfigs[0].classId === pd.classId) {
          if (pd.look && $('forgeOverlay')) $('forgeOverlay').dataset.look = pd.look;
          if (typeof selectForgeSection === 'function' && pd.section) selectForgeSection(pd.section);
          const owned = pd.fx ? gachaOwns(pd.fx, pd.value) : OWN[pd.key](fighterConfigs[0], pd.value);
          if (pd.fx) gachaPick(pd.fx, pd.value);
          else if (owned) { if (fighterConfigs[0][pd.key] !== pd.value) updateFighterConfig(pd.key, pd.value); }
          else updateFighterConfig(pd.key, pd.value, true);
        }
        markZoom(); renderPoseMenu();
        const m = $('czPoseMenu'); if (m) m.classList.add('hidden');
        decorate();
        return r;
      };

      // ============================================================ GUIDE ====
      const STAT_INFO = {
        HP: 'How much damage you can take.', Power: "Multiplies all the damage you deal. Healing isn't affected.",
        'Atk Spd': 'How fast your basic attacks swing, hit and chain into the next one.', Speed: 'How fast you move.',
        Reach: 'How far your basic attacks hit.', Ultimate: 'How fast your Ultimate meter fills.'
      };
      const KEYS = [
        ['Movement', [[['WASD'], 'Move', 'Run in any direction.'], [['Mouse'], 'Aim', 'Your attacks and skills go toward the cursor.'],
          [['Space'], 'Jump', 'Jump. Right after you launch someone it becomes Chase.'], [['Shift'], 'Dash', 'A quick dash: invincible for 0.3s, 0.8s cooldown.']]],
        ['Attack', [[['LMB'], 'Attack ×4', 'Your basic combo, up to four hits.'], [['LMB×3', '→', 'RMB', 'or', 'E'], 'Launch', 'Ends the combo with a launch that sends the enemy flying up.'],
          [['C'], 'Throw', 'Grabs an enemy who is guarding or parrying and launches them. Against anyone else it misses.']]],
        ['Air combos', [[['Space'], 'Chase', 'After a launch: leap after the enemy.'], [['LMB'], 'Dunk', 'During a Chase: slam the enemy into the ground.'],
          [['RMB×3', '→', 'LMB'], 'Air Finisher', 'During a Chase: three air hits, then LMB for the Air Finisher.']]],
        ['Defense', [[['RMB'], 'Guard', 'A short guard (about 0.5s). Guarded hits only chip a little HP.'], [['RMB'], 'Parry', 'A hit that lands in the first 0.2s of your guard is parried.'],
          [['X'], 'Combo Break', 'Only while you are being comboed: pushes the attacker away. 12s cooldown.']]],
        ['Skills', [[['Q'], 'Special skill', 'Your class special (see Classes).'], [['Z'], 'Second skill', 'Your class second skill (see Classes).'],
          [['R'], 'Ultimate', 'When your Ultimate meter is full.']]],
        ['System', [[['Esc'], 'Close the shop or the gacha', ''], [['V'], 'Switch between 2D and 3D', ''], [['G'], 'Graphics quality', ''], [['F3'], 'Performance overlay', ''],
          [['[', ']'], 'Previous / next combo trial', 'In Training']]]
      ];
      function buildGuide() {
        if ($('guideScreen')) return;
        const el = document.createElement('div');
        el.id = 'guideScreen'; el.className = 'hidden';
        el.innerHTML = `
          <div class="gd-head">
            <button class="cz-pill" onclick="closeGuide()">← Back</button>
            <div class="gd-title">GUIDE</div>
            <div class="gd-tabs"><button data-g="CLASSES" onclick="guideTab('CLASSES')">Classes</button><button data-g="CONTROLS" onclick="guideTab('CONTROLS')">Controls</button></div>
            <div style="flex:1"></div>
            <button onclick="toggleGameLang()" class="lang-btn cz-pill">🌐 EN</button>
          </div>
          <div class="gd-body" id="gdBody"></div>`;
        document.body.appendChild(el);
        // title menu button, after Customize
        const row = document.querySelector('#titleScreen .title-menu-row');
        if (row && !row.querySelector('.menu-btn-guide')) row.insertAdjacentHTML('beforeend', `
          <button onclick="openGuide()" class="menu-btn menu-btn-guide">
            <span class="tm-icon">📖</span>
            <span class="tm-text"><span class="menu-btn-title">Guide</span><span class="menu-btn-sub">Classes & controls</span></span>
          </button>`);
      }
      function statRows(c) {
        const hp = Math.round(2000 * (c.hpMult || 1));
        const pct = m => (m >= 1 ? '+' : '−') + Math.round(Math.abs(m - 1) * 100) + '%';
        const row = (label, v, col, val) => {
          const p = Math.round(Math.max(0.08, Math.min(1, v)) * 100);
          return `<div class="gd-stat"><span>${label}</span><div class="bar"><div style="width:${p}%;background:${col}"></div></div><b>${val}</b><p>${STAT_INFO[label]}</p></div>`;
        };
        return row('HP', (hp - 1700) / 900, '#f59e0b', hp) + row('Power', (c.dmgMult - 0.9) / 0.38, '#fb7185', pct(c.dmgMult)) +
          row('Atk Spd', ((c.atkSpeed || 1) - 0.7) / 0.55, '#c084fc', pct(c.atkSpeed || 1)) + row('Speed', (c.speedMult - 0.86) / 0.36, '#34d399', pct(c.speedMult)) +
          row('Reach', Math.sqrt(Math.max(0, c.range - 90) / 220), '#38bdf8', c.range) + row('Ultimate', ((c.ultCharge || 1) - 0.55) / 0.55, '#facc15', pct(c.ultCharge || 1));
      }
      function renderClasses() {
        const body = $('gdBody');
        body.className = 'gd-body';
        const id = CZ.gcls || fighterConfigs[0].classId || CLASSES[0].id;
        const c = CLASSES.find(k => k.id === id) || CLASSES[0];
        const icon = k => (typeof CLASS_ICONS !== 'undefined' && CLASS_ICONS[k]) || '⚔️';
        const role = k => (typeof CLASS_ROLE !== 'undefined' && CLASS_ROLE[k]) || '';
        const q = (typeof CLASS_Q !== 'undefined' && CLASS_Q[c.id]) || ['Special', '', 0];
        const z = typeof Z_INFO !== 'undefined' && Z_INFO[c.id];
        const ult = (typeof ULT_INFO !== 'undefined' && ULT_INFO[c.id]) || { name: 'Ultimate', desc: '', icon: '✹' };
        const ws = (typeof WEAPON_SKIN_NAMES !== 'undefined' && WEAPON_SKIN_NAMES[c.id]) || [c.weapon];
        const look = { ...fighterConfigs[0], classId: c.id, weaponSkin: 0 };
        body.innerHTML = `
          <div class="gd-list">${CLASSES.map(k => `<button class="gd-cls ${k.id === c.id ? 'on' : ''}" onclick="guideClass('${k.id}')"><i>${icon(k.id)}</i><span><b>${esc(k.name)}</b><small>${esc(role(k.id))}</small></span></button>`).join('')}</div>
          <div class="gd-detail">
            <div class="gd-card">
              <div class="gd-name">${icon(c.id)} ${esc(c.name)}</div>
              <div class="gd-role">${esc(role(c.id))} · ${esc(c.weapon)}</div>
              <div class="gd-sec">Stats</div>${statRows(c)}
              <div class="gd-sec">Skills</div>
              <div class="gd-move"><kbd>LMB</kbd><div><b>Basic attacks</b><p>Up to four hits; LMB ×3 → RMB ends it with a launch.</p></div></div>
              <div class="gd-move"><kbd>Q</kbd><div><b>${esc(q[0])}</b><span class="cd">${q[2]}s</span><p>${esc(q[1])}</p></div></div>
              ${z ? `<div class="gd-move"><kbd>Z</kbd><div><b>${z.icon || ''} ${esc(z.name)}</b><span class="cd">${z.cd}s</span><p>${esc(z.desc)}</p></div></div>` : ''}
              <div class="gd-move"><kbd>R</kbd><div><b>${ult.icon || ''} ${esc(ult.name)}</b><p>${esc(ult.desc)}</p></div></div>
              <div class="gd-sec">Weapon styles</div><div class="gd-chips">${ws.map(n => `<span>${esc(n)}</span>`).join('')}</div>
            </div>
            <div>
              <div class="gd-art">${thumbImg('class', look, '')}</div>
              <button class="donghua-btn fg-done" style="width:100%;margin-top:12px;height:48px;border-radius:14px;font-family:Teko,sans-serif;font-size:24px;letter-spacing:.1em" onclick="guideUse('${c.id}')">Use this class</button>
              <div class="gd-sec">Soul perks</div>
              <p style="margin:0;font-size:12.5px;color:#94a3b8">Pick one in Customize; every perk works with every class.</p>
              ${(typeof PERKS !== 'undefined' ? PERKS : []).map(p => `<div class="gd-perk"><b>${esc(p.name)}</b><span>${esc(p.desc)}</span></div>`).join('')}
            </div>
          </div>`;
      }
      function renderKeys() {
        const body = $('gdBody');
        body.className = 'gd-body keys';
        const kb = keys => keys.map(k => (k === '→' || k === 'or') ? `<span>${k}</span>` : `<kbd>${esc(k)}</kbd>`).join('');
        body.innerHTML = `<div class="gd-keys">${KEYS.map(([h, rows]) => `<div class="gd-card"><h3>${h}</h3>${rows.map(([keys, name, desc]) =>
          `<div class="gd-key"><div>${kb(keys)}</div><div><b>${name}</b>${desc ? `<p>${desc}</p>` : ''}</div></div>`).join('')}</div>`).join('')}</div>`;
      }
      window.guideTab = function (t) {
        CZ.gtab = t;
        document.querySelectorAll('#guideScreen .gd-tabs button').forEach(b => b.classList.toggle('on', b.dataset.g === t));
        if (t === 'CONTROLS') renderKeys(); else renderClasses();
      };
      window.guideClass = function (id) { CZ.gcls = id; if (typeof sfx !== 'undefined') sfx.play('ui'); renderClasses(); };
      window.guideUse = function (id) {
        $('guideScreen').classList.add('hidden');
        openForge(0, 'TITLE');
        updateFighterConfig('classId', id);
      };
      window.openGuide = function () {
        buildGuide();
        hideAllScreens();
        if (typeof enterMenuScene === 'function') enterMenuScene();
        uiScreen = 'GUIDE';
        $('guideScreen').classList.remove('hidden');
        guideTab(CZ.gtab || 'CLASSES');
        if (typeof sfx !== 'undefined') sfx.play('ui');
      };
      window.closeGuide = function () { $('guideScreen').classList.add('hidden'); openTitle(); };
      const _hide = hideAllScreens;
      hideAllScreens = function () { const g = $('guideScreen'); if (g) g.classList.add('hidden'); return _hide.apply(this, arguments); };
      document.addEventListener('keydown', e => { if (e.code === 'Escape' && typeof uiScreen !== 'undefined' && uiScreen === 'GUIDE') closeGuide(); });

      build();
      buildGuide();
      try { if (typeof renderForgeUI === 'function' && typeof fighterConfigs !== 'undefined') decorate(); } catch (e) { /* first render comes later */ }
    })();
