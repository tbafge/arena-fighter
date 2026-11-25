    // ============================================================================
    // 13N. FREE-FOR-ALL HUD
    //   Four equal player panels (you first), two on each side of the scoreboard, each in its own fixed colour per seat.
    //   The same colour is used for that fighter's floor ring / name tag in the arena (fighterRingColor, 05b).
    // ============================================================================
    const FFA_COLORS = ['#38bdf8', '#fb7185', '#a3e635', '#fbbf24']; // seat 0..3: blue, rose, lime, amber

    function ffaHudOrder() { return [localSlot].concat([0, 1, 2, 3].filter(s => s !== localSlot && fighters[s])); }

    function ffaHudBuild() {
      const sides = document.querySelectorAll('#combatHud .hud-side');
      if (sides.length < 2 || document.getElementById('hudFfa0')) return;
      [0, 1].forEach(k => {
        const col = document.createElement('div');
        col.className = 'hud-ffa-col'; col.id = 'hudFfaCol' + k;
        col.innerHTML = [0, 1].map(j => {
          const n = k * 2 + j;
          return `<div class="hud-ffa" id="hudFfa${n}">
            <div class="hf-head"><span class="hf-name" id="hudFfaName${n}"></span><span class="hf-class" id="hudFfaClass${n}"></span><span class="hf-stars" id="hudFfaStars${n}"></span></div>
            <div class="hf-bar"><div class="hf-dmg" id="hudFfaDmg${n}"></div><div class="hf-hp" id="hudFfaHp${n}"></div><div class="hf-shield" id="hudFfaShield${n}"></div><span class="hf-hptext" id="hudFfaHpText${n}"></span></div>
            <div class="hf-spirit"><div id="hudFfaSpirit${n}"></div></div>
          </div>`;
        }).join('');
        sides[k].insertBefore(col, sides[k].firstChild);
      });
    }

    function updateFfaHud() {
      ffaHudBuild();
      const order = ffaHudOrder();
      for (let n = 0; n < 4; n++) {
        const box = document.getElementById('hudFfa' + n);
        if (!box) continue;
        const f = fighters[order[n]];
        box.style.display = f ? '' : 'none';
        if (!f) continue;
        const col = FFA_COLORS[f.slot] || '#e2e8f0', ko = f.state === 'KO';
        box.style.setProperty('--fc', col);
        box.classList.toggle('ko', ko);
        box.classList.toggle('me', f.slot === localSlot);
        const set = (id, t) => { const el = document.getElementById(id + n); if (el && el.textContent !== t) el.textContent = t; };
        set('hudFfaName', (ko ? '💀 ' : '') + f.name + (f.slot === localSlot ? ' (YOU)' : ''));
        set('hudFfaClass', f.classObj.name.split(' ')[0]);
        set('hudFfaStars', '★'.repeat(f.roundsWon || 0) + '☆'.repeat(Math.max(0, 2 - (f.roundsWon || 0))));
        set('hudFfaHpText', f.shieldHp > 0 ? `${Math.max(0, Math.round(f.hp))} (+${f.shieldHp})` : `${Math.max(0, Math.round(f.hp))} / ${f.maxHp}`);
        document.getElementById('hudFfaHp' + n).style.width = `${Math.max(0, f.hp / f.maxHp) * 100}%`;
        document.getElementById('hudFfaDmg' + n).style.width = `${Math.max(0, (f.displayDamageHp || 0) / f.maxHp) * 100}%`;
        document.getElementById('hudFfaShield' + n).style.width = `${Math.min(1, f.shieldHp / f.maxHp) * 100}%`;
        const sp = document.getElementById('hudFfaSpirit' + n);
        sp.style.width = `${f.spirit}%`; sp.classList.toggle('full', f.spirit >= ULT_COST);
      }
    }

    (function () {
      const _hud = updateCombatHud;
      updateCombatHud = function () {
        const r = _hud.apply(this, arguments);
        const hud = document.getElementById('combatHud');
        if (hud) hud.classList.toggle('ffa', !!isFFA && gameMode !== 'PVE');
        if (isFFA && gameMode !== 'PVE' && fighters.length === 4) updateFfaHud();
        return r;
      };
      // free-for-all: each fighter's ring / name tag in its seat colour
      const _ring = fighterRingColor;
      fighterRingColor = function (f) { return isFFA && f && FFA_COLORS[f.slot] ? FFA_COLORS[f.slot] : _ring.apply(this, arguments); };
    })();
