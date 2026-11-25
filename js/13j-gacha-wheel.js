    // ============================================================================
    // 13J. GACHA WHEELS ("Celestial Wheel"): an OUTFIT wheel and a WEAPON wheel, 15 coins per draw (x10 = 150).
    //   Odds (both): 0.8% the big prize (an outfit / a weapon OF YOUR CHOICE), 30% one of the 12 effects / titles / idle poses (male + female)
    //   (uniform), 69.2% nothing. Pity per wheel: the 60th draw without the big prize gives it; the counter resets
    //   whenever it drops. Winning the big prize gives a "pick": you choose which unowned outfit / weapon you get,
    //   with a preview (picks are saved until used). If you already own every one, it refunds like a duplicate.
    //   Duplicates refund 5 coins. State: localStorage 'afge_gacha' {pity, total, wpity, wtotal, pickO, pickW}
    //   (on the hosted site the account server keeps it and does the draws: server/accounts.js).
    // ============================================================================
    const GACHA_COST = 15, GACHA_PITY = 60, GACHA_DUP_REFUND = 5;
    const GACHA_ODDS = { BIG: 0.8, FX: 30 }; // percent; the rest is nothing
    const GACHA_OUTFIT_LIST = ['gacha:outfit:MALE:12', 'gacha:outfit:FEMALE:12', 'gacha:outfit:MALE:13', 'gacha:outfit:FEMALE:13'];
    const GACHA_WEAPON_LIST = Object.keys(GACHA_WEAPONS).map(c => `gacha:weapon:${c}:${GACHA_WEAPON_STYLE}`);
    const gachaBigList = kind => kind === 'weapon' ? GACHA_WEAPON_LIST : GACHA_OUTFIT_LIST;
    let gachaKind = 'outfit'; // which wheel is shown
    function gachaFreshState() { return { pity: 0, total: 0, wpity: 0, wtotal: 0, pickO: 0, pickW: 0 }; }
    function gachaCleanState(g) {
      const s = gachaFreshState();
      if (g && typeof g === 'object') for (const k in s) s[k] = Math.max(0, g[k] | 0);
      s.pity = Math.min(GACHA_PITY - 1, s.pity); s.wpity = Math.min(GACHA_PITY - 1, s.wpity);
      return s;
    }
    let gachaState = gachaFreshState();
    try { const g = JSON.parse(localStorage.getItem('afge_gacha') || 'null'); if (g && Number.isInteger(g.pity)) gachaState = gachaCleanState(g); } catch (e) { /* fresh */ }
    function gachaSaveState() { try { localStorage.setItem('afge_gacha', JSON.stringify(gachaState)); } catch (e) { /* storage blocked */ } }
    const gachaPityKey = kind => kind === 'weapon' ? 'wpity' : 'pity';
    const gachaPickKey = kind => kind === 'weapon' ? 'pickW' : 'pickO';

    function gachaFxPool() {
      const out = [];
      for (const kind of ['trail', 'spark', 'title', 'pose']) GACHA_FX[kind].forEach(it => out.push({ id: `gacha:${kind}:${it.id}`, name: it.gender ? `${it.name} (${it.gender === 'MALE' ? 'M' : 'F'})` : it.name, kind }));
      return out;
    }
    const GACHA_KIND_LABEL = { trail: 'Dash Trail', spark: 'Hit Sparks', title: 'Title', pose: 'Idle Pose' };
    // name + subtitle of a big prize id
    function gachaItemInfo(id) {
      const p = id.split(':');
      if (p[1] === 'outfit') { const o = OUTFITS[p[2]][+p[3]]; return { name: o.name, sub: `${p[2] === 'MALE' ? 'Male' : 'Female'} outfit` }; }
      const cls = CLASSES.find(c => c.id === p[2]) || { name: p[2], weapon: 'Weapon' };
      return { name: WEAPON_SKIN_NAMES[p[2]][+p[3]], sub: `${cls.name} weapon` };
    }

    // One draw (coins already paid). Returns { tier: 'BIG'|'FX'|'NONE', id, name, sub, dup, pity }
    function gachaRollOne(kind) {
      const pk = gachaPityKey(kind);
      let tier, pity = false;
      if (gachaState[pk] >= GACHA_PITY - 1) { pity = true; tier = 'BIG'; }
      else { const r = Math.random() * 100; tier = r < GACHA_ODDS.BIG ? 'BIG' : r < GACHA_ODDS.BIG + GACHA_ODDS.FX ? 'FX' : 'NONE'; }
      gachaState[kind === 'weapon' ? 'wtotal' : 'total']++;
      if (tier === 'NONE') { gachaState[pk]++; return { tier, name: 'Nothing', sub: 'Better luck next spin' }; }
      if (tier === 'FX') {
        const pool = gachaFxPool(), it = pool[Math.floor(Math.random() * pool.length)];
        gachaState[pk]++;
        const dup = shopOwns(it.id);
        if (dup) pveCoins += GACHA_DUP_REFUND; else shopOwned.add(it.id);
        return { tier, id: it.id, name: it.name, sub: GACHA_KIND_LABEL[it.kind], dup, pity };
      }
      gachaState[pk] = 0;
      return gachaBigWin(kind, pity);
    }
    // the big prize: a pick if anything is left to choose (counting picks not used yet), else a refund
    function gachaBigWin(kind, pity) {
      const left = gachaBigList(kind).filter(id => !shopOwns(id)).length - gachaState[gachaPickKey(kind)];
      const what = kind === 'weapon' ? 'Weapon' : 'Outfit';
      if (left > 0) { gachaState[gachaPickKey(kind)]++; return { tier: 'BIG', kind, pick: true, name: `${what} of your choice!`, sub: 'Choose it after the spin', pity }; }
      pveCoins += GACHA_DUP_REFUND;
      return { tier: 'BIG', kind, dup: true, name: `${what} of your choice`, sub: 'You own them all', pity };
    }

    function gachaDraw(n) {
      if (gachaWheel.spinning || acct.busy || gachaPicker.open) return null;
      const cost = GACHA_COST * n;
      if (pveCoins < cost) { sfx.play('ui'); return null; }
      const kind = gachaKind;
      if (acctActive()) { acctDraw(n, kind).then(results => { if (results) _gachaShow(results); else renderGachaPanel(); }); return null; }
      pveCoins -= cost;
      const results = [];
      for (let i = 0; i < n; i++) results.push(gachaRollOne(kind));
      shopSaveOwned(); pveSave(); gachaSaveState();
      return _gachaShow(results);
    }
    // a server draw result {tier, id, dup, pity, pick} -> what the wheel shows
    function gachaDescribe(r) {
      if (r.tier === 'NONE') return { tier: 'NONE', name: 'Nothing', sub: 'Better luck next spin' };
      if (r.tier === 'FX') { const it = gachaFxPool().find(x => x.id === r.id) || { name: r.id, kind: 'title' }; return Object.assign({}, r, { name: it.name, sub: GACHA_KIND_LABEL[it.kind] }); }
      const what = r.kind === 'weapon' ? 'Weapon' : 'Outfit';
      return Object.assign({}, r, r.pick ? { name: `${what} of your choice!`, sub: 'Choose it after the spin' } : { name: `${what} of your choice`, sub: 'You own them all' });
    }
    function _gachaShow(results) {
      updateCoinBadges();
      const rank = { BIG: 3, FX: 2, NONE: 1 };
      const best = results.reduce((a, b) => rank[b.tier] > rank[a.tier] ? b : a, results[0]);
      gachaStartSpin(best, results);
      return results;
    }

    // ---------- choosing the prize (picker with a live preview) ----------
    const gachaPicker = { open: false, kind: 'outfit', sel: null };
    function gachaOpenPicker(kind) {
      const list = gachaBigList(kind).filter(id => !shopOwns(id));
      if (!list.length || !gachaState[gachaPickKey(kind)]) return;
      Object.assign(gachaPicker, { open: true, kind, sel: list[0] });
      let ov = document.getElementById('gachaPicker');
      if (!ov) { ov = document.createElement('div'); ov.id = 'gachaPicker'; ov.className = 'gacha-picker pointer-events-auto'; document.getElementById('gachaScreen').appendChild(ov); }
      ov.classList.remove('hidden');
      renderGachaPicker();
    }
    function renderGachaPicker() {
      const ov = document.getElementById('gachaPicker'); if (!ov) return;
      const kind = gachaPicker.kind, list = gachaBigList(kind);
      ov.innerHTML = `<div class="gp-card donghua-panel">
        <h3 class="font-cinzel">${kind === 'weapon' ? 'CHOOSE YOUR WEAPON' : 'CHOOSE YOUR OUTFIT'}</h3>
        <div class="gp-body"><canvas id="gachaPickCanvas" width="360" height="420"></canvas>
          <div class="gp-list ${kind === 'weapon' ? 'grid2' : ''}">${list.map(id => { const info = gachaItemInfo(id), own = shopOwns(id);
            return `<button class="gp-item ${gachaPicker.sel === id ? 'on' : ''}" ${own ? 'disabled' : ''} onclick="gachaPickSelect('${id}')"><b>${info.name}</b><small>${own ? 'Owned' : info.sub}</small></button>`; }).join('')}</div></div>
        <button class="shop-buy gp-claim" onclick="gachaClaim()" ${acct.busy ? 'disabled' : ''}>Claim ${gachaItemInfo(gachaPicker.sel).name}</button>
        <small class="gp-note">You can also close this and choose later: the prize stays saved.</small>
        <button class="gp-close" onclick="gachaClosePicker()">✕</button></div>`;
    }
    function gachaPickSelect(id) { gachaPicker.sel = id; sfx.play('ui'); renderGachaPicker(); }
    function gachaClosePicker() { gachaPicker.open = false; const ov = document.getElementById('gachaPicker'); if (ov) ov.classList.add('hidden'); renderGachaPanel(); }
    async function gachaClaim() {
      const kind = gachaPicker.kind, id = gachaPicker.sel, pk = gachaPickKey(kind);
      if (!id || shopOwns(id) || !gachaState[pk]) return;
      if (acctActive()) { if (!(await acctPick(kind, id))) return; }
      else { gachaState[pk]--; shopOwned.add(id); shopSaveOwned(); gachaSaveState(); }
      sfx.play('gong');
      gachaClosePicker();
      document.getElementById('gachaResults').innerHTML = `<div class="gacha-res out" style="opacity:1"><span class="gr-icon">${kind === 'weapon' ? '⚔️' : '👘'}</span>
        <span class="gr-body"><b>${gachaItemInfo(id).name}</b><small>${gachaItemInfo(id).sub}</small></span><span class="gr-tag new">NEW!</span></div>
        <button class="gacha-equip" onclick="gachaToCustomize()">Equip in Customize →</button>`;
      if (gachaState[pk]) gachaOpenPicker(kind);
    }
    // the preview: your fighter wearing / holding the selected prize
    let _gachaPickFighter = null, _gachaPickKey = '';
    function drawGachaPicker() {
      if (!gachaPicker.open) return;
      const c = document.getElementById('gachaPickCanvas'); if (!c) return;
      const id = gachaPicker.sel, p = id.split(':');
      if (_gachaPickKey !== id) {
        const cfg = Object.assign({}, fighterConfigs[0]);
        if (p[1] === 'outfit') Object.assign(cfg, { gender: p[2], outfitId: +p[3], hairId: Math.min(cfg.hairId, HAIRSTYLES[p[2]].length - 1) }, GACHA_OUTFIT_PRESETS[(p[2] === 'MALE' ? 'M' : 'F') + p[3]] || {});
        else Object.assign(cfg, { classId: p[2], weaponSkin: +p[3] });
        _gachaPickFighter = new Fighter(0, cfg); _gachaPickFighter.blinkTimer = 100; _gachaPickKey = id;
      }
      const f = _gachaPickFighter, now = performance.now();
      f.animTime = now / 16.7; f.facing = Math.PI * 0.15 + Math.sin(now * 0.0006) * 0.5;
      updateSmoothRigKinematics(f, 'IDLE');
      const g = c.getContext('2d');
      g.clearRect(0, 0, c.width, c.height);
      const bg = g.createRadialGradient(180, 240, 20, 180, 240, 260); bg.addColorStop(0, 'rgba(168,85,247,0.35)'); bg.addColorStop(1, 'rgba(12,9,22,0)');
      g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.ellipse(180, 395, 80, 14, 0, 0, Math.PI * 2); g.fill();
      drawDonghuaFighter(g, f, 180, 395, 3.0, false);
    }

    // ---------- the wheel (canvas) ----------
    // Visual slices (not to scale: the 1% outfits would be invisible); landing slice = the drawn tier
    const GACHA_SLICES = [
      { tier: 'NONE', w: 1.1 }, { tier: 'FX', w: 1.0 }, { tier: 'BIG', w: 0.6 }, { tier: 'NONE', w: 1.1 }, { tier: 'FX', w: 1.0 },
      { tier: 'NONE', w: 1.1 }, { tier: 'BIG', w: 0.6 }, { tier: 'FX', w: 1.0 }, { tier: 'NONE', w: 1.1 }, { tier: 'FX', w: 1.0 }
    ];
    const GACHA_TIER_STYLE = {
      NONE: { col: '#2a2140', col2: '#1d1730', label: 'Nothing', icon: '·' },
      FX: { col: '#5b21b6', col2: '#4c1d95', label: 'Effect', icon: '✨' },
      BIG: { col: '#be185d', col2: '#9d174d', label: 'Outfit', icon: '👘' }
    };
    function gachaTierStyle(tier) { // the big slice reads "Outfit" or "Weapon" depending on the wheel
      if (tier !== 'BIG') return GACHA_TIER_STYLE[tier];
      return gachaKind === 'weapon' ? { col: '#b45309', col2: '#92400e', label: 'Weapon', icon: '⚔️' } : GACHA_TIER_STYLE.BIG;
    }
    const gachaWheel = { angle: 0, spinning: false, from: 0, to: 0, t0: 0, dur: 0, pending: null, flash: 0 };

    function gachaStartSpin(best, results) {
      const total = GACHA_SLICES.reduce((a, s) => a + s.w, 0);
      let acc = 0; const spans = GACHA_SLICES.map(s => { const a0 = acc / total * Math.PI * 2; acc += s.w; return { s, a0, a1: acc / total * Math.PI * 2 }; });
      const cands = spans.filter(sp => sp.s.tier === best.tier);
      const sp = cands[Math.floor(Math.random() * cands.length)];
      const inside = sp.a0 + (sp.a1 - sp.a0) * (0.2 + Math.random() * 0.6);
      // pointer at the top (-PI/2): wheel angle so that `inside` sits under it, plus several full turns
      const base = -Math.PI / 2 - inside;
      let to = base;
      while (to < gachaWheel.angle + Math.PI * 8) to += Math.PI * 2;
      Object.assign(gachaWheel, { spinning: true, from: gachaWheel.angle, to, t0: performance.now(), dur: 3200, pending: { best, results } });
      document.getElementById('gachaResults').innerHTML = '';
      renderGachaPanel();
      sfx.play('chase');
    }
    function gachaFinishSpin() {
      const { best, results } = gachaWheel.pending;
      gachaWheel.spinning = false; gachaWheel.pending = null; gachaWheel.flash = performance.now();
      sfx.play(best.tier === 'BIG' ? 'gong' : best.tier === 'FX' ? 'justDunk' : 'ui');
      renderGachaResults(results);
      renderGachaPanel();
      if (results.some(r => r.pick)) setTimeout(() => { if (uiScreen === 'GACHA' && !gachaWheel.spinning) gachaOpenPicker(best.kind || gachaKind); }, 900);
    }

    function drawGachaWheel() {
      const c = document.getElementById('gachaWheelCanvas');
      if (!c || !c.clientWidth) return;
      const S = Math.round(c.clientWidth * (window.devicePixelRatio || 1));
      if (c.width !== S || c.height !== S) { c.width = S; c.height = S; }
      const g = c.getContext('2d'), R = S * 0.44, cx = S / 2, cy = S / 2 + S * 0.03, now = performance.now();
      if (gachaWheel.spinning) {
        const u = Math.min(1, (now - gachaWheel.t0) / gachaWheel.dur), e = 1 - Math.pow(1 - u, 4);
        gachaWheel.angle = gachaWheel.from + (gachaWheel.to - gachaWheel.from) * e;
        if (u >= 1) gachaFinishSpin();
      } else gachaWheel.angle += 0.0015; // idle drift
      g.clearRect(0, 0, S, S);
      // outer glow ring
      const glow = g.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.12);
      glow.addColorStop(0, 'rgba(250, 204, 21, 0.35)'); glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
      g.fillStyle = glow; g.beginPath(); g.arc(cx, cy, R * 1.12, 0, Math.PI * 2); g.fill();
      const total = GACHA_SLICES.reduce((a, s) => a + s.w, 0);
      let acc = 0;
      g.save(); g.translate(cx, cy); g.rotate(gachaWheel.angle);
      GACHA_SLICES.forEach((s, i) => {
        const a0 = acc / total * Math.PI * 2; acc += s.w; const a1 = acc / total * Math.PI * 2;
        const st = gachaTierStyle(s.tier);
        const sg = g.createRadialGradient(0, 0, R * 0.2, 0, 0, R);
        sg.addColorStop(0, st.col2); sg.addColorStop(1, st.col);
        g.fillStyle = sg;
        g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R, a0, a1); g.closePath(); g.fill();
        g.strokeStyle = '#facc15'; g.lineWidth = S * 0.006; g.stroke();
        // label
        g.save(); g.rotate((a0 + a1) / 2);
        g.textAlign = 'right'; g.textBaseline = 'middle';
        g.font = `${Math.round(S * 0.05)}px sans-serif`; g.fillText(st.icon, R * 0.92, 0);
        g.fillStyle = s.tier === 'NONE' ? 'rgba(203, 213, 225, 0.75)' : '#fff7ed';
        g.font = `800 ${Math.round(S * (s.tier === 'BIG' ? 0.03 : 0.032))}px "Rajdhani", sans-serif`;
        g.fillText(st.label.toUpperCase(), R * 0.78, 0);
        g.restore();
      });
      g.restore();
      // rim with studs
      g.strokeStyle = '#facc15'; g.lineWidth = S * 0.02; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = '#7c4a03'; g.lineWidth = S * 0.005; g.beginPath(); g.arc(cx, cy, R + S * 0.01, 0, Math.PI * 2); g.stroke();
      for (let i = 0; i < 24; i++) {
        const a = i / 24 * Math.PI * 2 + gachaWheel.angle;
        const lit = gachaWheel.spinning ? (Math.floor(now / 80) + i) % 3 === 0 : (Math.floor(now / 400) + i) % 2 === 0;
        g.fillStyle = lit ? '#fffbeb' : '#a16207';
        g.beginPath(); g.arc(cx + Math.cos(a) * R, cy + Math.sin(a) * R, S * 0.009, 0, Math.PI * 2); g.fill();
      }
      // hub
      const hub = g.createRadialGradient(cx - S * 0.02, cy - S * 0.02, 2, cx, cy, S * 0.09);
      hub.addColorStop(0, '#fff7cc'); hub.addColorStop(0.5, '#facc15'); hub.addColorStop(1, '#a16207');
      g.fillStyle = hub; g.beginPath(); g.arc(cx, cy, S * 0.085, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#3b2405'; g.lineWidth = S * 0.006; g.stroke();
      g.fillStyle = '#7c2d12'; g.font = `900 ${Math.round(S * 0.07)}px "Cinzel Decorative", serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('運', cx, cy + S * 0.004);
      // pointer at the top
      const py = cy - R - S * 0.02;
      g.fillStyle = '#ef4444'; g.strokeStyle = '#1b1424'; g.lineWidth = S * 0.006;
      g.beginPath(); g.moveTo(cx - S * 0.04, py - S * 0.05); g.lineTo(cx + S * 0.04, py - S * 0.05); g.lineTo(cx, py + S * 0.035); g.closePath(); g.fill(); g.stroke();
      // win flash
      const fl = (now - gachaWheel.flash) / 600;
      if (fl >= 0 && fl < 1) { g.fillStyle = `rgba(255, 251, 235, ${0.5 * (1 - fl)})`; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill(); }
    }

    // ---------- screen ----------
    let gachaReturn = 'TITLE';
    function openGacha(returnTo) {
      sfx.play('ui');
      gachaReturn = returnTo || 'TITLE';
      hideAllScreens();
      enterMenuScene();
      uiScreen = 'GACHA';
      _setShown('gachaScreen', true);
      document.getElementById('gachaResults').innerHTML = '<div class="gacha-hint">Spin to win effects, titles and an exclusive outfit or weapon of your choice. Gacha items are for your fighter only.</div>';
      renderGachaPanel();
    }
    function gachaSetKind(kind) {
      if (gachaWheel.spinning || acct.busy || gachaKind === kind) return;
      gachaKind = kind; sfx.play('ui');
      document.getElementById('gachaResults').innerHTML = '';
      renderGachaPanel();
    }
    function closeGacha() {
      if (gachaWheel.spinning) return;
      if (gachaPicker.open) gachaClosePicker();
      sfx.play('ui');
      _setShown('gachaScreen', false);
      if (gachaReturn === 'SHOP') openShop(); else openTitle(true);
    }
    function renderGachaPanel() {
      updateCoinBadges();
      const kind = gachaKind, what = kind === 'weapon' ? 'Weapon' : 'Outfit', pity = gachaState[gachaPityKey(kind)];
      const left = GACHA_PITY - pity;
      const pb = document.getElementById('gachaPityBar'); if (pb) pb.style.width = `${(pity / (GACHA_PITY - 1)) * 100}%`;
      const pt = document.getElementById('gachaPityText');
      if (pt) pt.textContent = left <= 1 ? `Next draw is a guaranteed ${what.toLowerCase()}!` : `${what} guaranteed within ${left} draws`;
      const big = gachaBigList(kind), owned = gachaFxPool().filter(i => shopOwns(i.id)).length + big.filter(id => shopOwns(id)).length;
      const oc = document.getElementById('gachaOwned'); if (oc) oc.textContent = `${owned}/${big.length + gachaFxPool().length} collected`;
      document.querySelectorAll('.gacha-tab').forEach(b => b.classList.toggle('on', b.dataset.kind === kind));
      const ttl = document.getElementById('gachaTitle'); if (ttl) ttl.textContent = kind === 'weapon' ? 'WEAPON WHEEL' : 'OUTFIT WHEEL';
      const tip = document.getElementById('gachaOddsBig'); if (tip) tip.textContent = `${kind === 'weapon' ? '⚔️ A weapon' : '👘 An outfit'} of your choice`;
      const tipN = document.getElementById('gachaOddsNote'); if (tipN) tipN.textContent = `${what} guaranteed by the 60th draw · duplicates refund 5 🪙`;
      const pick = gachaState[gachaPickKey(kind)], pb2 = document.getElementById('gachaPickBtn');
      if (pb2) { pb2.classList.toggle('hidden', !pick); pb2.textContent = `🎁 Choose your ${what.toLowerCase()} (${pick})`; }
      [['gachaBtn1', 1], ['gachaBtn10', 10]].forEach(([id, n]) => {
        const b = document.getElementById(id); if (!b) return;
        b.disabled = gachaWheel.spinning || acct.busy || pveCoins < GACHA_COST * n;
      });
      const back = document.getElementById('gachaBack'); if (back) back.disabled = gachaWheel.spinning;
      document.querySelectorAll('.gacha-tab').forEach(b => { b.disabled = gachaWheel.spinning || acct.busy; });
    }
    function renderGachaResults(results) {
      const box = document.getElementById('gachaResults');
      if (!box) return;
      const cls = { BIG: 'out', FX: 'fx', NONE: 'none' };
      box.innerHTML = results.map((r, i) => `<div class="gacha-res ${cls[r.tier]}" style="animation-delay:${i * 0.06}s">
        <span class="gr-icon">${r.tier === 'NONE' ? '·' : (r.tier === 'FX' ? '✨' : gachaTierStyle(r.tier).icon)}</span>
        <span class="gr-body"><b>${r.name}</b><small>${r.sub}${r.pity ? ' · pity' : ''}</small></span>
        ${r.tier === 'NONE' ? '' : (r.dup ? `<span class="gr-tag dup">Owned · +${GACHA_DUP_REFUND} 🪙</span>` : r.pick ? '<span class="gr-tag new">CHOOSE!</span>' : '<span class="gr-tag new">NEW!</span>')}
      </div>`).join('') + (results.some(r => r.tier === 'FX' && !r.dup) ? '<button class="gacha-equip" onclick="gachaToCustomize()">Equip in Customize →</button>' : '');
    }
    function gachaToCustomize() {
      _setShown('gachaScreen', false);
      openForge(0, 'TITLE');
      selectForgeSection(document.querySelector('#gachaResults .gacha-res.out .gr-tag.new') ? 'LOOK' : 'FX');
    }

    (function () {
      const _dmp = drawMenuPreviews;
      drawMenuPreviews = function () { if (uiScreen === 'GACHA') { drawGachaWheel(); drawGachaPicker(); } return _dmp.apply(this, arguments); };
      const _render = renderArenaAndScene;
      renderArenaAndScene = function (ctx, W, H) {
        if (gameState === 'MENU' && uiScreen === 'GACHA' && !menuPreviewCamera && typeof drawTitleBackdrop === 'function') { drawTitleBackdrop(ctx, W, H); return; }
        return _render.apply(this, arguments);
      };
      const _hide = hideAllScreens;
      hideAllScreens = function () { _hide(); _setShown('gachaScreen', false); };
      document.addEventListener('keydown', (e) => { if (uiScreen === 'GACHA' && e.code === 'Escape') closeGacha(); });
    })();
