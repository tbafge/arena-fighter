    // ============================================================================
    // 13J. GACHA WHEEL ("Celestial Wheel")
    //   15 coins per draw (x10 = 150). Odds: 1% Storm Fist (male outfit), 1% Seraph's Grace (female outfit),
    //   30% one of the 6 effects / titles (uniform), 68% nothing.
    //   Pity: the 60th draw without an outfit is a guaranteed outfit (an unowned one when possible); the counter
    //   resets whenever an outfit drops. Duplicates refund 5 coins. State: localStorage 'afge_gacha' {pity, total}.
    // ============================================================================
    const GACHA_COST = 15, GACHA_PITY = 60, GACHA_DUP_REFUND = 5;
    const GACHA_ODDS = { M: 1, F: 1, FX: 30 }; // percent; the rest is nothing
    let gachaState = { pity: 0, total: 0 };
    try { const g = JSON.parse(localStorage.getItem('afge_gacha') || 'null'); if (g && Number.isInteger(g.pity)) gachaState = { pity: Math.max(0, Math.min(GACHA_PITY - 1, g.pity)), total: g.total | 0 }; } catch (e) { /* fresh */ }
    function gachaSaveState() { try { localStorage.setItem('afge_gacha', JSON.stringify(gachaState)); } catch (e) { /* storage blocked */ } }

    const GACHA_OUTFIT_IDS = { M: 'gacha:outfit:MALE:12', F: 'gacha:outfit:FEMALE:12' };
    function gachaFxPool() {
      const out = [];
      for (const kind of ['trail', 'spark', 'title']) GACHA_FX[kind].forEach(it => out.push({ id: `gacha:${kind}:${it.id}`, name: it.name, kind }));
      return out;
    }
    const GACHA_KIND_LABEL = { trail: 'Dash Trail', spark: 'Hit Sparks', title: 'Title' };

    // One draw (coins already paid). Returns { tier: 'M'|'F'|'FX'|'NONE', id, name, sub, dup, pity }
    function gachaRollOne() {
      let tier, pity = false;
      if (gachaState.pity >= GACHA_PITY - 1) {
        pity = true;
        const unowned = ['M', 'F'].filter(t => !shopOwns(GACHA_OUTFIT_IDS[t]));
        const pool = unowned.length ? unowned : ['M', 'F'];
        tier = pool[Math.floor(Math.random() * pool.length)];
      } else {
        const r = Math.random() * 100;
        tier = r < GACHA_ODDS.M ? 'M' : r < GACHA_ODDS.M + GACHA_ODDS.F ? 'F' : r < GACHA_ODDS.M + GACHA_ODDS.F + GACHA_ODDS.FX ? 'FX' : 'NONE';
      }
      gachaState.total++;
      if (tier === 'NONE') { gachaState.pity++; return { tier, name: 'Nothing', sub: 'Better luck next spin' }; }
      let id, name, sub;
      if (tier === 'FX') {
        const pool = gachaFxPool(), it = pool[Math.floor(Math.random() * pool.length)];
        id = it.id; name = it.name; sub = GACHA_KIND_LABEL[it.kind];
        gachaState.pity++;
      } else {
        id = GACHA_OUTFIT_IDS[tier];
        const o = OUTFITS[tier === 'M' ? 'MALE' : 'FEMALE'][12];
        name = o.name; sub = `${tier === 'M' ? 'Male' : 'Female'} outfit`;
        gachaState.pity = 0;
      }
      const dup = shopOwns(id);
      if (dup) pveCoins += GACHA_DUP_REFUND; else shopOwned.add(id);
      return { tier, id, name, sub, dup, pity };
    }

    function gachaDraw(n) {
      if (gachaWheel.spinning || acct.busy) return null;
      const cost = GACHA_COST * n;
      if (pveCoins < cost) { sfx.play('ui'); return null; }
      if (acctActive()) { acctDraw(n).then(results => { if (results) _gachaShow(results); else renderGachaPanel(); }); return null; }
      pveCoins -= cost;
      const results = [];
      for (let i = 0; i < n; i++) results.push(gachaRollOne());
      shopSaveOwned(); pveSave(); gachaSaveState();
      return _gachaShow(results);
    }
    // a server draw result {tier, id, dup, pity} -> what the wheel shows
    function gachaDescribe(r) {
      if (r.tier === 'NONE') return { tier: 'NONE', name: 'Nothing', sub: 'Better luck next spin' };
      if (r.tier === 'FX') { const it = gachaFxPool().find(x => x.id === r.id) || { name: r.id, kind: 'title' }; return Object.assign({}, r, { name: it.name, sub: GACHA_KIND_LABEL[it.kind] }); }
      const o = OUTFITS[r.tier === 'M' ? 'MALE' : 'FEMALE'][12];
      return Object.assign({}, r, { name: o.name, sub: `${r.tier === 'M' ? 'Male' : 'Female'} outfit` });
    }
    function _gachaShow(results) {
      updateCoinBadges();
      const rank = { M: 3, F: 3, FX: 2, NONE: 1 };
      const best = results.reduce((a, b) => rank[b.tier] > rank[a.tier] ? b : a, results[0]);
      gachaStartSpin(best, results);
      return results;
    }

    // ---------- the wheel (canvas) ----------
    // Visual slices (not to scale: the 1% outfits would be invisible); landing slice = the drawn tier
    const GACHA_SLICES = [
      { tier: 'NONE', w: 1.1 }, { tier: 'FX', w: 1.0 }, { tier: 'M', w: 0.55 }, { tier: 'NONE', w: 1.1 }, { tier: 'FX', w: 1.0 },
      { tier: 'NONE', w: 1.1 }, { tier: 'F', w: 0.55 }, { tier: 'FX', w: 1.0 }, { tier: 'NONE', w: 1.1 }, { tier: 'FX', w: 1.0 }
    ];
    const GACHA_TIER_STYLE = {
      NONE: { col: '#2a2140', col2: '#1d1730', label: 'Nothing', icon: '·' },
      FX: { col: '#5b21b6', col2: '#4c1d95', label: 'Effect', icon: '✨' },
      M: { col: '#b45309', col2: '#92400e', label: 'Storm Fist', icon: '👊' },
      F: { col: '#be185d', col2: '#9d174d', label: "Seraph's Grace", icon: '😇' }
    };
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
      sfx.play(best.tier === 'M' || best.tier === 'F' ? 'gong' : best.tier === 'FX' ? 'justDunk' : 'ui');
      renderGachaResults(results);
      renderGachaPanel();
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
        const st = GACHA_TIER_STYLE[s.tier];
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
        g.font = `800 ${Math.round(S * (s.tier === 'M' || s.tier === 'F' ? 0.026 : 0.032))}px "Rajdhani", sans-serif`;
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
      document.getElementById('gachaResults').innerHTML = '<div class="gacha-hint">Spin to win effects, titles and exclusive outfits. Gacha items are for your fighter only.</div>';
      renderGachaPanel();
    }
    function closeGacha() {
      if (gachaWheel.spinning) return;
      sfx.play('ui');
      _setShown('gachaScreen', false);
      if (gachaReturn === 'SHOP') openShop(); else openTitle(true);
    }
    function renderGachaPanel() {
      updateCoinBadges();
      const left = GACHA_PITY - gachaState.pity;
      const pb = document.getElementById('gachaPityBar'); if (pb) pb.style.width = `${(gachaState.pity / (GACHA_PITY - 1)) * 100}%`;
      const pt = document.getElementById('gachaPityText');
      if (pt) pt.textContent = left <= 1 ? 'Next draw is a guaranteed outfit!' : `Outfit guaranteed within ${left} draws`;
      const owned = gachaFxPool().filter(i => shopOwns(i.id)).length + ['M', 'F'].filter(t => shopOwns(GACHA_OUTFIT_IDS[t])).length;
      const oc = document.getElementById('gachaOwned'); if (oc) oc.textContent = `${owned}/8 collected`;
      [['gachaBtn1', 1], ['gachaBtn10', 10]].forEach(([id, n]) => {
        const b = document.getElementById(id); if (!b) return;
        b.disabled = gachaWheel.spinning || acct.busy || pveCoins < GACHA_COST * n;
      });
      const back = document.getElementById('gachaBack'); if (back) back.disabled = gachaWheel.spinning;
    }
    function renderGachaResults(results) {
      const box = document.getElementById('gachaResults');
      if (!box) return;
      const cls = { M: 'out', F: 'out', FX: 'fx', NONE: 'none' };
      box.innerHTML = results.map((r, i) => `<div class="gacha-res ${cls[r.tier]}" style="animation-delay:${i * 0.06}s">
        <span class="gr-icon">${r.tier === 'NONE' ? '·' : (r.tier === 'FX' ? '✨' : GACHA_TIER_STYLE[r.tier].icon)}</span>
        <span class="gr-body"><b>${r.name}</b><small>${r.sub}${r.pity ? ' · pity' : ''}</small></span>
        ${r.tier === 'NONE' ? '' : (r.dup ? `<span class="gr-tag dup">Owned · +${GACHA_DUP_REFUND} 🪙</span>` : '<span class="gr-tag new">NEW!</span>')}
      </div>`).join('') + (results.some(r => r.tier !== 'NONE' && !r.dup) ? '<button class="gacha-equip" onclick="gachaToCustomize()">Equip in Customize →</button>' : '');
    }
    function gachaToCustomize() {
      _setShown('gachaScreen', false);
      openForge(0, 'TITLE');
      selectForgeSection(document.querySelector('#gachaResults .gacha-res.out .gr-tag.new') ? 'LOOK' : 'FX');
    }

    (function () {
      const _dmp = drawMenuPreviews;
      drawMenuPreviews = function () { if (uiScreen === 'GACHA') drawGachaWheel(); return _dmp.apply(this, arguments); };
      const _render = renderArenaAndScene;
      renderArenaAndScene = function (ctx, W, H) {
        if (gameState === 'MENU' && uiScreen === 'GACHA' && !menuPreviewCamera && typeof drawTitleBackdrop === 'function') { drawTitleBackdrop(ctx, W, H); return; }
        return _render.apply(this, arguments);
      };
      const _hide = hideAllScreens;
      hideAllScreens = function () { _hide(); _setShown('gachaScreen', false); };
      document.addEventListener('keydown', (e) => { if (uiScreen === 'GACHA' && e.code === 'Escape') closeGacha(); });
    })();
