    // ============================================================================
    // 13L. CHARACTER PRESETS (Customize > ⭐ Presets): save the current character (body, class, weapon style, perk,
    //   outfit, hairstyle, colours, gacha effects / idle pose) into up to PRESET_MAX named slots and load it back
    //   with one click. Never the name (that is yours / your account's). Stored with your saved fighters
    //   (localStorage, or the account when logged in: 13g / 17), so presets follow you to any PC.
    //   Loading checks ownership like everything else: a shop / gacha item you don't own (any more) falls back
    //   to the default and you are told what changed.
    // ============================================================================
    let _presetRenaming = -1;
    let _presetDummy = null;

    function _presetSummary(p) {
      const c = p.cfg, g = c.gender || 'MALE';
      const cls = (CLASSES.find(x => x.id === c.classId) || {}).name || '';
      const of = ((OUTFITS[g] || [])[c.outfitId] || {}).name || '';
      return `${g === 'FEMALE' ? '♀' : '♂'} ${cls}${of ? ' · ' + of : ''}`;
    }

    function presetSave(i) {
      const cfg = fighterConfigs[currentForgeTab];
      const prev = fighterPresets[i];
      const name = prev ? prev.name : `Preset ${i + 1}`;
      fighterPresets[i] = { name, cfg: presetCleanCfg(cfg, 0) };
      sfx.play('ui');
      _presetToast(prev ? `💾 Saved over “${name}”` : `💾 Saved as “${name}”`);
      saveProfile(true);
      renderPresetSection();
    }
    function presetLoad(i) {
      const p = fighterPresets[i];
      if (!p) return;
      const slot = currentForgeTab, cfg = fighterConfigs[slot];
      const before = JSON.stringify(cfg);
      Object.assign(cfg, presetCleanCfg(p.cfg, slot));
      _clampProfile(cfg, _profileDefaults[slot]);
      // ownership: you only wear what you own (bots may wear shop items; gacha items are yours only)
      const want = Object.assign({}, cfg);
      if (slot === 0 && typeof shopSanitizeYou === 'function') shopSanitizeYou();
      if (typeof gachaSanitize === 'function') gachaSanitize();
      const lost = Object.keys(want).filter(k => want[k] !== cfg[k]);
      fighterPool[slot].applyConfig(cfg);
      turntableDummy.applyConfig(cfg);
      sfx.play('ui');
      if (lost.length) _presetToast(`⭐ Loaded “${p.name}” · 🔒 ${lost.length === 1 ? 'one item you don’t own was' : lost.length + ' items you don’t own were'} set to default`);
      else if (JSON.stringify(cfg) !== before) _presetToast(`⭐ Loaded “${p.name}”`);
      renderForgeUI();
    }
    function presetDelete(i) {
      if (!fighterPresets[i]) return;
      const n = fighterPresets[i].name;
      fighterPresets.splice(i, 1);
      sfx.play('ui');
      _presetToast(`🗑 Deleted “${n}”`);
      saveProfile(true);
      renderPresetSection();
    }
    function presetRename(i) { _presetRenaming = i; renderPresetSection(); const el = document.getElementById('presetNameIn'); if (el) { el.focus(); el.select(); } }
    function presetRenameDone(i, value, keep) {
      const p = fighterPresets[i];
      if (p && keep !== false) { const v = String(value || '').trim().slice(0, 20); if (v) p.name = v; saveProfile(true); }
      _presetRenaming = -1;
      renderPresetSection();
    }
    function _presetToast(t) { if (typeof _gachaToast === 'function') _gachaToast(t); }
    function _presetEsc(t) { return String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }

    // a small portrait of a preset (drawn once per render, not every frame)
    function _presetPortrait(canvas, cfg) {
      if (!canvas) return;
      const g = canvas.getContext('2d');
      g.clearRect(0, 0, canvas.width, canvas.height);
      const full = Object.assign({}, fighterConfigs[0], cfg, { name: '' });
      if (!_presetDummy) _presetDummy = new Fighter(0, full);
      _presetDummy.applyConfig(full);
      _presetDummy.facing = Math.PI * 0.12; _presetDummy.blinkTimer = 100; _presetDummy.animTime = 40; _presetDummy.hairSway = 0.08;
      for (let k = 0; k < 40; k++) updateSmoothRigKinematics(_presetDummy, 'IDLE');
      try { drawDonghuaFighter(g, _presetDummy, canvas.width * 0.5, canvas.height * 1.55, canvas.height / 66, false); } catch (e) { /* preview only */ }
    }

    function renderPresetSection() {
      const box = document.getElementById('presetSection');
      if (!box) return;
      const who = currentForgeTab === 0 ? 'your fighter' : `this bot`;
      let html = `<div class="fg-row"><span class="fg-label">Character Presets</span><span class="fg-tag amber">${fighterPresets.length}/${PRESET_MAX}</span></div>
        <div class="fg-desc">Save ${who}'s whole look and build, then load it back any time. Your name never changes.</div>
        <div class="preset-list">`;
      fighterPresets.forEach((p, i) => {
        const nameHtml = _presetRenaming === i
          ? `<input id="presetNameIn" class="fg-input preset-name-in" maxlength="20" value="${_presetEsc(p.name)}"
               onkeydown="if (event.key === 'Enter') presetRenameDone(${i}, this.value); if (event.key === 'Escape') presetRenameDone(${i}, '', false);"
               onblur="presetRenameDone(${i}, this.value)">`
          : `<div class="preset-name" title="Rename" onclick="presetRename(${i})">${_presetEsc(p.name)} <span class="preset-pen">✎</span></div>`;
        html += `<div class="preset-card">
            <canvas class="preset-pic" id="presetPic-${i}" width="64" height="84"></canvas>
            <div class="preset-info">${nameHtml}<div class="preset-sub">${_presetEsc(_presetSummary(p))}</div>
              <div class="preset-btns">
                <button class="bot-btn on" onclick="presetLoad(${i})">⭐ Load</button>
                <button class="bot-btn" onclick="presetSave(${i})" title="Save the current character over this preset">💾 Overwrite</button>
                <button class="bot-btn" onclick="presetDelete(${i})" title="Delete">🗑</button>
              </div></div></div>`;
      });
      if (fighterPresets.length < PRESET_MAX)
        html += `<button class="preset-new" onclick="presetSave(${fighterPresets.length})">＋ Save current character as a new preset</button>`;
      html += '</div>';
      box.innerHTML = html;
      fighterPresets.forEach((p, i) => _presetPortrait(document.getElementById('presetPic-' + i), p.cfg));
    }

    (function () {
      const _render = renderForgeUI;
      renderForgeUI = function () { const r = _render.apply(this, arguments); if (forgeSection === 'PRESETS') renderPresetSection(); return r; };
      const _sec = selectForgeSection;
      selectForgeSection = function (sec) { const r = _sec.apply(this, arguments); if (sec === 'PRESETS') renderPresetSection(); return r; };
    })();
