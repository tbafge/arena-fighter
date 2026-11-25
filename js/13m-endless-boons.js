    // ============================================================================
    // 13M. ENDLESS BOONS (Shapes Land Endless only)
    //   After every cleared round the Endless prompt offers 3 random boons; picking one starts the next round. Boons
    //   stack for the rest of the run (f.boons on your fighter; reset when a run starts). Cash out still ends the run.
    //   The offer is rolled with simRand inside the sim (the prompt opens from pvePreFrame) and kept on pveRun.
    // ============================================================================
    const ENDLESS_BOONS = [
      { id: 'POWER',  icon: '🗡️', name: 'Sharpened Edge', desc: '+10% damage', max: 5 },
      { id: 'VITAL',  icon: '❤️', name: 'Vitality',       desc: '+15% max HP (healed now)', max: 5 },
      { id: 'SWIFT',  icon: '🍃', name: 'Swift Feet',     desc: '+8% move speed', max: 4 },
      { id: 'HASTE',  icon: '⚡', name: 'Quick Hands',    desc: '+10% attack speed', max: 4 },
      { id: 'SPIRIT', icon: '🌀', name: 'Spirit Well',    desc: 'Ultimate charges 20% faster', max: 4 },
      { id: 'FOCUS',  icon: '⏳', name: 'Focus',          desc: 'Skill (Q) recharges 20% faster', max: 3 },
      { id: 'IRON',   icon: '🛡️', name: 'Iron Skin',      desc: 'Take 8% less damage', max: 4 },
      { id: 'LEECH',  icon: '🩸', name: 'Lifesteal',      desc: 'Heal 4% of the damage you deal', max: 3 },
      { id: 'MEND',   icon: '💚', name: 'Second Wind',    desc: 'Heal 40% HP now', max: 99 }
    ];
    const BOON_BY_ID = Object.fromEntries(ENDLESS_BOONS.map(b => [b.id, b]));

    function boonRollOffer(me) {
      const pool = ENDLESS_BOONS.filter(b => boonCount(me, b.id) < b.max && (b.id !== 'MEND' || me.hp < me.maxHp * 0.85));
      const out = [];
      while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(simRand() * pool.length), 1)[0].id);
      return out;
    }
    function boonApply(f, id) {
      f.boons = f.boons || {};
      f.boons[id] = (f.boons[id] || 0) + 1;
      if (id === 'VITAL') {
        const add = Math.round((Math.round(2000 * (f.classObj.hpMult || 1)) + f.perkObj.hpBonus) * 0.15);
        f.maxHp += add; f.hp = Math.min(f.maxHp, f.hp + add);
      }
      if (id === 'MEND') healFighter(f, f.maxHp * 0.4, 'SECOND WIND');
      fighterBaseStats(f);
      const b = BOON_BY_ID[id];
      spawnCallout(f.x, f.y, f.z + 60, `${b.icon} ${b.name.toUpperCase()}`, '#fde68a', 1.2);
    }
    function boonListHtml(f) {
      const ids = ENDLESS_BOONS.filter(b => boonCount(f, b.id) && b.id !== 'MEND');
      if (!ids.length) return '';
      return `<div class="pep-have">${ids.map(b => `<span title="${b.name}: ${b.desc}">${b.icon}${boonCount(f, b.id) > 1 ? '×' + boonCount(f, b.id) : ''}</span>`).join('')}</div>`;
    }

    // Endless prompt with the boon draft (replaces the plain "next round" button)
    pveEndlessPrompt = function (show) {
      let el = document.getElementById('pveEndlessPrompt');
      if (!show) { if (el) el.classList.add('hidden'); return; }
      if (!el) { el = document.createElement('div'); el.id = 'pveEndlessPrompt'; el.className = 'pve-endless-prompt donghua-panel'; document.body.appendChild(el); }
      const me = fighterPool[0];
      if (!pveRun.boonOffer || pveRun.boonOffer.round !== pveRun.round) pveRun.boonOffer = { round: pveRun.round, ids: boonRollOffer(me) };
      const next = pveRun.round + 1, preview = pveEndlessWave(next), n = preview.waves[0].reduce((a, b) => a + b, 0);
      const cards = pveRun.boonOffer.ids.map((id, k) => {
        const b = BOON_BY_ID[id], have = boonCount(me, id);
        return `<button class="pep-boon" onclick="pveEndlessPick(${k})"><span class="pb-icon">${b.icon}</span><b>${b.name}</b><small>${b.desc}</small>${have && id !== 'MEND' ? `<i>×${have} → ×${have + 1}</i>` : ''}</button>`;
      }).join('');
      el.innerHTML = `<div class="pep-kicker">Endless</div><h3 class="font-cinzel">ROUND ${pveRun.round} CLEARED</h3>
        <p>Coins this run: <b>${pveRun.coins} 🪙</b></p>
        <div class="pep-pick">Pick a boon for round ${next} <small>(${n} shapes)</small></div>
        <div class="pep-boons">${cards}</div>
        ${boonListHtml(me)}
        <div class="pep-btns"><button class="pep-stop" onclick="pveEndlessStop()">💰 Cash out</button></div>`;
      el.classList.remove('hidden');
    };
    function pveEndlessPick(k) {
      if (!pveRun || !pveRun.awaitChoice || pveRun.done || !pveRun.boonOffer) return;
      const id = pveRun.boonOffer.ids[k];
      if (!id) return;
      boonApply(fighterPool[0], id);
      pveEndlessContinue();
    }
