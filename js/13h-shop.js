    // ============================================================================
    // 13H. SHOP (coins from Shapes Land)
    //   Free starter set: outfits 0-2 + hairstyles 0-2 per gender, every weapon's default style, every skin
    //   tone, the first 4 swatches of every other colour. Everything else is bought here (cosmetic only).
    //   Your fighter (slot 0) can only wear free + owned items. Bots (slots 1-3) may wear anything sold in the
    //   shop (later: never gacha items, item.src === 'gacha').
    //   Owned items: localStorage 'afge_owned'. Coins: pveCoins / pveSave() (13d).
    // ============================================================================
    const SHOP_OWNED_KEY = 'afge_owned';
    const SHOP_FREE_OUTFITS = 3, SHOP_FREE_HAIR = 3, SHOP_FREE_SWATCHES = 4;
    // Also free, beyond the first 3 of each list
    const SHOP_FREE_EXTRA = new Set([
      'outfit:FEMALE:8',  // Phoenix Battle Armor
      'outfit:FEMALE:5',  // Shrine Maiden Haori
      'outfit:MALE:4',    // Shinobi Shozoku
      'outfit:MALE:11',   // Kung-Fu Tang Vest
      'hair:FEMALE:3',    // Sleek Bob & Side-Clip
      'hair:MALE:3'       // Layered Curtain Fade
    ]);
    const SHOP_COLOR_KEYS = ['skinColor', 'eyeColor', 'hairColor', 'outfitColor', 'underShirtColor', 'secondaryColor', 'legwearColor', 'footwearColor', 'trimColor', 'glowColor'];
    let shopOwned = new Set();
    try { (JSON.parse(localStorage.getItem(SHOP_OWNED_KEY) || '[]') || []).forEach(id => { if (typeof id === 'string') shopOwned.add(id); }); } catch (e) { /* none */ }
    function shopSaveOwned() { try { localStorage.setItem(SHOP_OWNED_KEY, JSON.stringify([...shopOwned])); } catch (e) { /* storage blocked */ } }
    function shopOwns(id) { return shopOwned.has(id); }

    // ---------- Catalog ----------
    const SHOP_CATS = [
      { id: 'outfit', name: 'Outfits', icon: '👘' },
      { id: 'hair', name: 'Hair', icon: '💇' },
      { id: 'weapon', name: 'Weapons', icon: '⚔️' }
    ];
    let _shopCatalog = null;
    function shopCatalog() {
      if (_shopCatalog) return _shopCatalog;
      const items = [];
      for (const g of ['MALE', 'FEMALE']) {
        OUTFITS[g].forEach(o => { if (o.id >= SHOP_FREE_OUTFITS && !o.gacha && !SHOP_FREE_EXTRA.has(`outfit:${g}:${o.id}`)) items.push({ id: `outfit:${g}:${o.id}`, cat: 'outfit', gender: g, oid: o.id, name: o.name, desc: o.desc, price: o.id >= 8 ? 300 : 150 }); });
        HAIRSTYLES[g].forEach(h => { if (h.id >= SHOP_FREE_HAIR && !SHOP_FREE_EXTRA.has(`hair:${g}:${h.id}`)) items.push({ id: `hair:${g}:${h.id}`, cat: 'hair', gender: g, hid: h.id, name: h.name, desc: g === 'MALE' ? 'Hairstyle · male fighters' : 'Hairstyle · female fighters', price: h.id >= 7 ? 100 : 50 }); });
      }
      for (const c of CLASSES) {
        const names = (typeof WEAPON_SKIN_NAMES !== 'undefined' && WEAPON_SKIN_NAMES[c.id]) || [];
        names.forEach((n, i) => { if (i > 0 && !isGachaWeapon(c.id, i)) items.push({ id: `weapon:${c.id}:${i}`, cat: 'weapon', cls: c.id, ws: i, name: n, desc: `${c.weapon} style · ${c.name}`, price: 150 }); });
      }
      _shopCatalog = items;
      return items;
    }
    function shopItem(id) { return shopCatalog().find(i => i.id === id); }

    // ---------- What your fighter may wear ----------
    function shopOutfitOk(g, id) { if ((OUTFITS[g][id] || {}).gacha) return shopOwns(`gacha:outfit:${g}:${id}`); return id < SHOP_FREE_OUTFITS || SHOP_FREE_EXTRA.has(`outfit:${g}:${id}`) || shopOwns(`outfit:${g}:${id}`); }
    function shopHairOk(g, id) { return id < SHOP_FREE_HAIR || SHOP_FREE_EXTRA.has(`hair:${g}:${id}`) || shopOwns(`hair:${g}:${id}`); }
    function shopWeaponOk(cls, i) { if (isGachaWeapon(cls, i)) return shopOwns(`gacha:weapon:${cls}:${i}`); return !i || shopOwns(`weapon:${cls}:${i}`); }
    // Colours are entirely free (swatches + custom picker)
    function shopSwatchLocked(key, idx) { return false; }
    function shopColorOk(key, hex) { return true; }
    // Put anything your fighter is not allowed to wear back to a free choice
    function shopSanitizeYou() {
      const cfg = fighterConfigs[0];
      let changed = false;
      if (!shopOutfitOk(cfg.gender, cfg.outfitId)) { cfg.outfitId = 0; changed = true; }
      if (!shopHairOk(cfg.gender, cfg.hairId)) { cfg.hairId = 0; changed = true; }
      if (!shopWeaponOk(cfg.classId, cfg.weaponSkin)) { cfg.weaponSkin = 0; changed = true; }
      for (const key of SHOP_COLOR_KEYS) if (!shopColorOk(key, cfg[key])) { cfg[key] = SWATCHES[key][0]; changed = true; }
      if (changed) { fighterPool[0].applyConfig(cfg); if (typeof saveProfile === 'function') saveProfile(); }
      return changed;
    }

    // ---------- Customize: locks for your fighter ----------
    (function () {
      const _update = updateFighterConfig;
      updateFighterConfig = function (key, value, silent) {
        if (currentForgeTab === 0) {
          const cfg = fighterConfigs[0];
          if (key === 'outfitId' && !shopOutfitOk(cfg.gender, value)) { openShop(`outfit:${cfg.gender}:${value}`, 'FORGE'); return; }
          if (key === 'hairId' && !shopHairOk(cfg.gender, value)) { openShop(`hair:${cfg.gender}:${value}`, 'FORGE'); return; }
          if (key === 'weaponSkin' && !shopWeaponOk(cfg.classId, value)) { openShop(`weapon:${cfg.classId}:${value}`, 'FORGE'); return; }
          if (SHOP_COLOR_KEYS.includes(key) && !shopColorOk(key, value)) {
            const isSwatch = (SWATCHES[key] || []).some(h => h.toLowerCase() === String(value).toLowerCase());
            if (!silent) openShop(isSwatch ? 'color:palette' : 'color:picker', 'FORGE');
            renderForgeUI();
            return;
          }
        }
        const r = _update.apply(this, arguments);
        if (currentForgeTab === 0 && shopSanitizeYou()) { turntableDummy.applyConfig(fighterConfigs[0]); renderForgeUI(); }
        return r;
      };

      const _randomize = randomizeCurrentFighter;
      randomizeCurrentFighter = function () {
        const r = _randomize.apply(this, arguments);
        if (currentForgeTab !== 0) return r;
        // re-roll only among what you can wear
        const cfg = fighterConfigs[0];
        const pick = arr => arr[Math.floor(Math.random() * arr.length)];
        cfg.outfitId = pick(OUTFITS[cfg.gender].map(o => o.id).filter(id => shopOutfitOk(cfg.gender, id)));
        cfg.hairId = pick(HAIRSTYLES[cfg.gender].map(h => h.id).filter(id => shopHairOk(cfg.gender, id)));
        cfg.weaponSkin = pick([0, 1, 2].filter(i => i <= ((WEAPON_SKIN_NAMES[cfg.classId] || []).length - 1) && shopWeaponOk(cfg.classId, i)));
        for (const key of SHOP_COLOR_KEYS) cfg[key] = pick(SWATCHES[key].filter((h, i) => key === 'skinColor' || !shopSwatchLocked(key, i)));
        turntableDummy.applyConfig(cfg); fighterPool[0].applyConfig(cfg);
        renderForgeUI();
        return r;
      };

      // Decorate locked tiles / swatches / pickers after every Customize render
      const _render = renderForgeUI;
      renderForgeUI = function () {
        const r = _render.apply(this, arguments);
        const you = currentForgeTab === 0;
        const cfg = fighterConfigs[currentForgeTab];
        // Tiles read their item id from their onclick; order = starter kit first, then (for you) what you
        // bought, then what is still locked; each group keeps the original order
        const tileId = btn => { const m = /,\s*(\d+)\)/.exec(btn.getAttribute('onclick') || ''); return m ? +m[1] : -1; };
        const lockTiles = (containerId, freeFn, okFn, priceFn) => {
          const box = document.getElementById(containerId);
          if (!box) return;
          const tiles = [...box.children];
          const rank = btn => { const id = tileId(btn); return freeFn(id) ? 0 : (!you || okFn(id) ? 1 : 2); };
          tiles.map((btn, k) => ({ btn, k, r: rank(btn) })).sort((a, b) => a.r - b.r || a.k - b.k).forEach(t => box.appendChild(t.btn));
          tiles.forEach(btn => {
            const id = tileId(btn);
            const locked = you && !okFn(id);
            btn.classList.toggle('shop-locked', locked);
            let tag = btn.querySelector('.shop-lock');
            if (locked && !tag) { tag = document.createElement('span'); tag.className = 'shop-lock'; btn.appendChild(tag); }
            const price = priceFn(id);
            if (locked) tag.textContent = price === undefined ? '🎰' : `🔒 ${price}`;
            else if (tag) tag.remove();
          });
        };
        const g = cfg.gender;
        if (!you) { const ob = document.getElementById('outfitButtonsContainer'); if (ob) [...ob.children].forEach(btn => { if ((OUTFITS[g][tileId(btn)] || {}).gacha) btn.remove(); }); const wb = document.getElementById('weaponSkinButtonsContainer'); if (wb) [...wb.children].forEach((btn, i) => { if (isGachaWeapon(cfg.classId, i)) btn.remove(); }); }
        lockTiles('outfitButtonsContainer', id => id < SHOP_FREE_OUTFITS || SHOP_FREE_EXTRA.has(`outfit:${g}:${id}`), id => shopOutfitOk(g, id), id => (shopItem(`outfit:${g}:${id}`) || {}).price);
        lockTiles('hairButtonsContainer', id => id < SHOP_FREE_HAIR || SHOP_FREE_EXTRA.has(`hair:${g}:${id}`), id => shopHairOk(g, id), id => (shopItem(`hair:${g}:${id}`) || {}).price);
        lockTiles('weaponSkinButtonsContainer', id => id === 0, id => shopWeaponOk(cfg.classId, id), id => (shopItem(`weapon:${cfg.classId}:${id}`) || {}).price);
        for (const key of SHOP_COLOR_KEYS) {
          const box = document.getElementById('swatch-' + key);
          if (box) [...box.children].forEach((b, i) => b.classList.toggle('shop-locked', you && shopSwatchLocked(key, i)));
          const picker = document.getElementById('picker-' + key);
          if (picker) {
            const lockedPick = false; // colours are free
            picker.disabled = lockedPick;
            const label = picker.closest('label');
            if (label) {
              label.classList.toggle('shop-locked', lockedPick);
              label.title = lockedPick ? 'Custom colours: unlock the Custom Color Picker in the Shop' : '';
              label.onclick = lockedPick ? (e) => { e.preventDefault(); openShop('color:picker', 'FORGE'); } : null;
            }
          }
        }
        return r;
      };
      shopSanitizeYou();
    })();

    // ---------- Shop screen ----------
    var forgeStageX = 0.5;           // turntable x (fraction of the screen) while drawing the Forge stage
    let shopCat = 'outfit', shopSel = null, shopReturn = 'TITLE', shopConfirm = null, shopFilter = {};
    const _shopThumbs = new Map();
    let _shopThumbQueue = [];

    function openShop(focusId, returnTo) {
      sfx.play('ui');
      shopReturn = returnTo || 'TITLE';
      hideAllScreens();
      gameState = 'FORGE';
      uiScreen = 'SHOP';
      forgeStageX = 0.3;
      forgeZoom = false;
      _shopThumbs.clear();
      const you = fighterConfigs[0];
      shopFilter = { gender: you.gender, cls: you.classId };
      const it = focusId && shopItem(focusId);
      if (it) {
        shopCat = it.cat;
        if (it.gender) shopFilter.gender = it.gender;
        if (it.cls) shopFilter.cls = it.cls;
      }
      _setShown('shopScreen', true);
      shopSelect(it ? it.id : null);
      renderShop();
    }
    function closeShop() {
      sfx.play('ui');
      forgeStageX = 0.5;
      forgePose = 'IDLE'; turntableDummy.activeSlash = null;
      document.querySelectorAll('.pose-btn').forEach(btn => btn.classList.toggle('on', btn.id === 'pose-IDLE'));
      turntableDummy.applyConfig(fighterConfigs[0]);
      _setShown('shopScreen', false);
      if (shopReturn === 'FORGE') openForge(0, forgeReturnTo || 'TITLE'); else openTitle(true);
    }
    function shopSetCat(cat) { shopCat = cat; shopConfirm = null; sfx.play('ui'); shopSelect(null); renderShop(); }
    function shopSetFilter(k, v) { shopFilter[k] = v; shopConfirm = null; sfx.play('ui'); shopSelect(null); renderShop(); }

    function shopVisibleItems() {
      return shopCatalog().filter(i => i.cat === shopCat &&
        (!i.gender || i.gender === shopFilter.gender) && (!i.cls || i.cls === shopFilter.cls));
    }

    // The config your fighter would have wearing this item (preview + thumbnails)
    function shopPreviewCfg(it) {
      const cfg = Object.assign({}, fighterConfigs[0]);
      if (!it) return cfg;
      if (it.cat === 'outfit') { if (cfg.gender !== it.gender) { cfg.gender = it.gender; cfg.hairId = 0; } cfg.outfitId = it.oid; }
      if (it.cat === 'hair') { if (cfg.gender !== it.gender) { cfg.gender = it.gender; cfg.outfitId = 0; } cfg.hairId = it.hid; }
      if (it.cat === 'weapon') { cfg.classId = it.cls; cfg.weaponSkin = it.ws; }
      return cfg;
    }
    function shopSelect(id) {
      const vis = shopVisibleItems();
      shopSel = (id && shopItem(id)) ? id : (vis[0] && vis[0].id);
      shopConfirm = null;
      const it = shopItem(shopSel);
      turntableDummy.applyConfig(shopPreviewCfg(it));
      forgePose = it && it.cat === 'weapon' ? 'ATTACK' : 'IDLE';
      if (it && it.cat === 'weapon') setTimeout(() => { if (uiScreen === 'SHOP') setForgePose('ATTACK'); }, 50);
    }
    function shopPick(id) { sfx.play('ui'); shopSelect(id); renderShop(); }

    // Can your fighter equip it right now? (outfits / hair: same gender; weapon style: same class)
    function shopEquipState(it) {
      const you = fighterConfigs[0];
      if (it.cat === 'color') return { ok: false, why: 'Unlocked: use it in Customize → Colors' };
      if (it.gender && it.gender !== you.gender) return { ok: false, why: `For ${it.gender === 'MALE' ? 'male' : 'female'} fighters` };
      if (it.cls && it.cls !== you.classId) return { ok: false, why: `For ${CLASSES.find(c => c.id === it.cls).name}` };
      const on = (it.cat === 'outfit' && you.outfitId === it.oid) || (it.cat === 'hair' && you.hairId === it.hid) || (it.cat === 'weapon' && you.weaponSkin === it.ws);
      return { ok: !on, on };
    }
    function shopEquip(id) {
      const it = shopItem(id);
      if (!it || !shopOwns(id) || !shopEquipState(it).ok) return;
      const prev = currentForgeTab;
      currentForgeTab = 0;
      if (it.cat === 'outfit') updateFighterConfig('outfitId', it.oid, true);
      if (it.cat === 'hair') updateFighterConfig('hairId', it.hid, true);
      if (it.cat === 'weapon') updateFighterConfig('weaponSkin', it.ws, true);
      currentForgeTab = prev;
      if (typeof saveProfile === 'function') saveProfile(true);
      sfx.play('justDunk');
      turntableDummy.applyConfig(shopPreviewCfg(it));
      renderShop();
    }
    function shopBuy(id) {
      const it = shopItem(id);
      if (!it || shopOwns(id) || pveCoins < it.price) return;
      if (shopConfirm !== id) { shopConfirm = id; sfx.play('ui'); renderShop(); setTimeout(() => { if (shopConfirm === id) { shopConfirm = null; renderShop(); } }, 2600); return; }
      shopConfirm = null;
      if (acctActive()) { acctBuy(id).then(ok => { if (ok) _shopBought(id, it); else renderShop(); }); return; }
      pveCoins -= it.price;
      pveSave();
      shopOwned.add(id);
      shopSaveOwned();
      _shopBought(id, it);
    }
    function _shopBought(id, it) {
      updateCoinBadges();
      sfx.play('gong');
      if (shopEquipState(it).ok) shopEquip(id); // wear it right away when it fits your fighter
      const card = document.querySelector(`.shop-card[data-id="${id}"]`);
      renderShop();
      const fresh = document.querySelector(`.shop-card[data-id="${id}"]`);
      if (fresh) { fresh.classList.add('just-bought'); }
      const box = document.getElementById('shopDetail'); if (box) { box.classList.remove('bought-pop'); void box.offsetWidth; box.classList.add('bought-pop'); }
    }

    function renderShop() {
      updateCoinBadges();
      const tabs = document.getElementById('shopTabs');
      if (tabs) tabs.innerHTML = SHOP_CATS.map(c => {
        const items = shopCatalog().filter(i => i.cat === c.id), own = items.filter(i => shopOwns(i.id)).length;
        return `<button class="shop-tab ${c.id === shopCat ? 'on' : ''}" onclick="shopSetCat('${c.id}')">${c.icon} ${c.name}<small>${own}/${items.length}</small></button>`;
      }).join('');
      const filt = document.getElementById('shopFilters');
      if (filt) {
        if (shopCat === 'outfit' || shopCat === 'hair') {
          filt.innerHTML = ['MALE', 'FEMALE'].map(g => `<button class="shop-chip ${shopFilter.gender === g ? 'on' : ''}" onclick="shopSetFilter('gender','${g}')">${g === 'MALE' ? '♂ Male' : '♀ Female'}</button>`).join('');
        } else if (shopCat === 'weapon') {
          filt.innerHTML = CLASSES.map(c => `<button class="shop-chip icon ${shopFilter.cls === c.id ? 'on' : ''}" title="${c.name}" onclick="shopSetFilter('cls','${c.id}')">${CLASS_ICONS[c.id]}</button>`).join('');
        } else filt.innerHTML = '';
      }
      const grid = document.getElementById('shopGrid');
      const vis = shopVisibleItems();
      if (grid) {
        grid.innerHTML = vis.map(it => {
          const owned = shopOwns(it.id), eq = owned && shopEquipState(it).on;
          const badge = eq ? '<span class="shop-badge eq">Equipped</span>' : (owned ? '<span class="shop-badge own">Owned</span>' : `<span class="shop-price ${pveCoins < it.price ? 'poor' : ''}">🪙 ${it.price}</span>`);
          return `<button class="shop-card ${it.id === shopSel ? 'sel' : ''} ${owned ? 'owned' : ''}" data-id="${it.id}" onclick="shopPick('${it.id}')">
            <canvas class="shop-thumb" data-thumb="${it.id}" width="132" height="150"></canvas>
            <span class="shop-card-name">${it.name}</span>${badge}</button>`;
        }).join('');
        _shopThumbQueue = vis.map(i => i.id);
        _paintCachedThumbs();
      }
      const it = shopItem(shopSel);
      const det = document.getElementById('shopDetail');
      if (det && it) {
        const owned = shopOwns(it.id), st = shopEquipState(it), short = it.price - pveCoins;
        let btn;
        if (!owned) {
          btn = short > 0 ? `<button class="shop-buy" disabled>Need ${short} more 🪙</button>`
            : `<button class="shop-buy ${shopConfirm === it.id ? 'confirm' : ''}" onclick="shopBuy('${it.id}')">${shopConfirm === it.id ? `Confirm · 🪙 ${it.price}` : `Buy · 🪙 ${it.price}`}</button>`;
        } else if (st.on) btn = '<button class="shop-buy done" disabled>✓ Equipped</button>';
        else if (st.ok) btn = `<button class="shop-buy equip" onclick="shopEquip('${it.id}')">Equip</button>`;
        else btn = `<button class="shop-buy done" disabled>✓ Owned</button><div class="shop-why">${st.why}</div>`;
        det.innerHTML = `<div class="shop-det-cat">${SHOP_CATS.find(c => c.id === it.cat).icon} ${SHOP_CATS.find(c => c.id === it.cat).name}</div>
          <div class="shop-det-name">${it.name}</div><div class="shop-det-desc">${it.desc}</div>${btn}`;
      }
    }

    // Thumbnails: your fighter wearing the item, drawn a couple per frame and cached
    const _thumbFighter = new Fighter(0, fighterConfigs[0]);
    function _drawThumb(id) {
      const it = shopItem(id), c = document.createElement('canvas');
      c.width = 132; c.height = 150;
      const g = c.getContext('2d');
      if (it.cat === 'color') {
        const keys = SHOP_COLOR_KEYS.slice(1);
        if (it.id === 'color:palette') {
          keys.forEach((k, r) => SWATCHES[k].forEach((h, i) => { g.fillStyle = h; g.fillRect(10 + i * 11.2, 14 + r * 13.5, 10, 12); }));
        } else {
          for (let a = 0; a < 360; a += 3) { g.fillStyle = `hsl(${a}, 85%, 58%)`; g.beginPath(); g.moveTo(66, 75); g.arc(66, 75, 52, (a - 1) * Math.PI / 180, (a + 3) * Math.PI / 180); g.fill(); }
          const rg = g.createRadialGradient(66, 75, 0, 66, 75, 52); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = rg; g.beginPath(); g.arc(66, 75, 52, 0, Math.PI * 2); g.fill();
        }
        return c;
      }
      _thumbFighter.applyConfig(shopPreviewCfg(it));
      _thumbFighter.facing = Math.PI * 0.15;
      _thumbFighter.state = 'IDLE';
      for (let k = 0; k < 20; k++) updateSmoothRigKinematics(_thumbFighter, 'IDLE');
      const zoomWeapon = it.cat === 'weapon', zoomHair = it.cat === 'hair';
      const scale = zoomHair ? 2.3 : (zoomWeapon ? 1.25 : 1.5);
      const y = zoomHair ? 300 : (zoomWeapon ? 146 : 176);
      drawDonghuaFighter(g, _thumbFighter, 66, y, scale, false);
      return c;
    }
    function _paintCachedThumbs() {
      document.querySelectorAll('#shopGrid canvas[data-thumb]').forEach(cv => {
        const t = _shopThumbs.get(cv.dataset.thumb);
        if (t) { const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(t, 0, 0); }
      });
    }
    function shopTick() {
      if (uiScreen !== 'SHOP') return;
      let n = 0;
      while (_shopThumbQueue.length && n < 2) {
        const id = _shopThumbQueue.shift();
        if (_shopThumbs.has(id)) continue;
        _shopThumbs.set(id, _drawThumb(id));
        n++;
      }
      if (n) _paintCachedThumbs();
    }

    (function () {
      const _dmp = drawMenuPreviews;
      drawMenuPreviews = function () { shopTick(); return _dmp.apply(this, arguments); };
      const _hide = hideAllScreens;
      hideAllScreens = function () { _hide(); _setShown('shopScreen', false); forgeStageX = 0.5; };
      document.addEventListener('keydown', (e) => { if (uiScreen === 'SHOP' && e.code === 'Escape') closeShop(); });
    })();
