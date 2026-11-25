    // ============================================================================
    // 13G. PROFILE: your fighter + your bots' designs are saved in the browser (localStorage 'afge_fighters')
    //   and come back after a reload. Every value is checked on load (unknown class / perk / out-of-range
    //   outfit, hair or weapon style / bad colour -> that field keeps its default), so an old or broken save
    //   can never break the game. Saved after every change in Customize and when the page closes.
    // ============================================================================
    const PROFILE_KEY = 'afge_fighters';
    // character presets (13l): saved looks / builds, stored with the fighters (same save, same account sync)
    const PRESET_MAX = 8;
    let fighterPresets = [];
    function profileBlob() { return { v: 1, fighters: fighterConfigs, presets: fighterPresets }; }
    // a preset's design, checked like a saved fighter (never its name: that is the player's / account's)
    function presetCleanCfg(src, slot) {
      const out = {};
      if (!src || typeof src !== 'object') return out;
      for (const key of Object.keys(_profileDefaults[slot || 0])) {
        if (key === 'name' || !(key in src)) continue;
        if (_validProfileValue(fighterConfigs[slot || 0], key, src[key])) out[key] = src[key];
      }
      return out;
    }
    const _profileDefaults = fighterConfigs.map(c => Object.assign({}, c));

    function _validProfileValue(cfg, key, v) {
      const def = _profileDefaults[0][key];
      if (def === undefined || typeof v !== typeof def) return false;
      if (key === 'name') return v.length > 0 && v.length <= 24;
      if (key === 'gender') return v === 'MALE' || v === 'FEMALE';
      if (key === 'classId') return CLASSES.some(c => c.id === v);
      if (key === 'perkId') return PERKS.some(p => p.id === v);
      if (/Color$/.test(key)) return /^#[0-9a-fA-F]{6}$/.test(v);
      if (typeof v === 'number' && (!Number.isInteger(v) || v < 0)) return false;
      return true;
    }
    // ranges that depend on the gender / class (checked after the whole config is merged)
    function _clampProfile(cfg, def) {
      const outfits = OUTFITS[cfg.gender] || [], hairs = HAIRSTYLES[cfg.gender] || [];
      if (!(cfg.outfitId < outfits.length)) cfg.outfitId = def.gender === cfg.gender ? def.outfitId : 0;
      if (!(cfg.hairId < hairs.length)) cfg.hairId = def.gender === cfg.gender ? def.hairId : 0;
      const skins = (typeof WEAPON_SKINS !== 'undefined' && WEAPON_SKINS[cfg.classId]) ? WEAPON_SKINS[cfg.classId].length : 0;
      if (!(cfg.weaponSkin <= skins)) cfg.weaponSkin = 0;
    }

    function loadProfile(fromAccount) {
      let saved = fromAccount === undefined ? null : fromAccount;
      if (fromAccount === undefined) try { saved = JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null'); } catch (e) { saved = null; }
      if (!saved || !Array.isArray(saved.fighters)) return false;
      if (Array.isArray(saved.presets)) fighterPresets = saved.presets.slice(0, PRESET_MAX)
        .filter(p => p && typeof p === 'object' && typeof p.name === 'string')
        .map(p => ({ name: p.name.slice(0, 20), cfg: presetCleanCfg(p.cfg, 0) }));
      saved.fighters.slice(0, fighterConfigs.length).forEach((s, i) => {
        if (!s || typeof s !== 'object') return;
        const cfg = fighterConfigs[i];
        for (const key of Object.keys(_profileDefaults[i])) {
          if (key in s && _validProfileValue(cfg, key, s[key])) cfg[key] = s[key];
        }
        _clampProfile(cfg, _profileDefaults[i]);
        fighterPool[i].applyConfig(cfg);
      });
      return true;
    }

    let _profileSaveTimer = null;
    function saveProfile(now) {
      const write = () => {
        _profileSaveTimer = null;
        try { localStorage.setItem(PROFILE_KEY, JSON.stringify(profileBlob())); } catch (e) { /* storage blocked */ }
      };
      if (now) { if (_profileSaveTimer) clearTimeout(_profileSaveTimer); write(); return; }
      if (!_profileSaveTimer) _profileSaveTimer = setTimeout(write, 300); // colour pickers fire many times a second
    }

    (function () {
      loadProfile();
      turntableDummy.applyConfig(fighterConfigs[0]);
      // every Customize change ends in renderForgeUI (updateFighterConfig, randomize, tab switch)
      const _render = renderForgeUI;
      renderForgeUI = function () { const r = _render.apply(this, arguments); saveProfile(); return r; };
      window.addEventListener('pagehide', () => { if (_profileSaveTimer) saveProfile(true); });
    })();
