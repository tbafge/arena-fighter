    // ============================================================================
    // 13C. COMBO TRIALS (Training mode only)
    //   Each class has 5 trials: a list of steps to land in order within one combo. Progress is read from the
    //   player's own fighter every game step (hits = the combo counter going up, plus the state it happened in;
    //   moves = entering a state; Q = the special going on cooldown), so no combat code needs to know about it.
    //   A dropped combo (combo counter back to 0) or 5 seconds without progress resets the current trial
    //   ("loose" trials, e.g. the Gunner's ranged one, only use the 5-second limit).
    // ============================================================================
    // Step kinds:  h: hit landed while in that state ('DUNK' = any dunk hit, 'ULT' = any ultimate hit), n = how many
    //              e: entered that state      q: used the class special (Q)      u: used the ultimate (R)
    //              full: your HP is full      shield: you have a shield      stay: stay inside your healing field until it fades
    // Trial options: loose = no reset on a dropped combo (5s idle limit only); startHp = your HP when the trial starts
    const _LMB3 = [{ h: 'ATTACK1', t: 'LMB' }, { h: 'ATTACK2', t: 'LMB' }, { h: 'ATTACK3', t: 'LMB' }];
    const _LAUNCH = { h: 'HEAVY_LAUNCH', t: 'RMB · Launch' };
    const _CHASE = { e: 'CHASE_LEAP', t: 'Space · Chase' };
    const _DUNK = { h: 'DUNK', t: 'LMB · Dunk' };
    const _COMMON = [
      { name: 'Basic Chain', tip: 'Four LMB hits in a row. The 4th hit knocks the enemy away.',
        steps: [..._LMB3, { h: 'ATTACK4', t: 'LMB · Knockback' }] },
      { name: 'Launch & Dunk', tip: 'LMB ×3, then RMB to launch. Press Space to Chase, then LMB to Dunk.',
        steps: [..._LMB3, _LAUNCH, _CHASE, _DUNK] },
      { name: 'Air Combo', tip: 'Launch, Chase with Space, then RMB ×3 in the air and LMB for the Air Finisher.',
        steps: [..._LMB3, _LAUNCH, _CHASE, { h: 'AIR_ATTACK1', t: 'RMB' }, { h: 'AIR_ATTACK2', t: 'RMB' },
          { h: 'AIR_ATTACK3', t: 'RMB' }, { h: 'AIR_FINISHER', t: 'LMB · Air Finisher' }] }
    ];
    const _ULT_FOLLOW = { name: 'Ultimate Combo', tip: 'Land your Ultimate (R), then LMB ×3 → RMB, Space to Chase and LMB to Dunk.',
      steps: [{ h: 'ULT', t: 'R · Ultimate' }, ..._LMB3, _LAUNCH, _CHASE, _DUNK] };
    const COMBO_TRIALS = {
      KENSEI: [..._COMMON,
        { name: 'Flash Step Dunk', tip: 'Q slashes through and launches. Space to Chase, then LMB to Dunk.', steps: [{ h: 'SPECIAL_DASH', t: 'Q · Flash Step' }, _CHASE, _DUNK] },
        { name: 'Ultimate Combo', tip: 'Your Ultimate ends in a launch: Space to Chase it, LMB to Dunk.', steps: [{ h: 'ULT', t: 'R · Ultimate' }, _CHASE, _DUNK] }],
      TITAN: [..._COMMON,
        { name: 'Iron Body', loose: true, tip: 'Press Q to raise your 30% HP Shield.', steps: [{ q: 1, t: 'Q · Shield' }, { shield: 1, t: 'Shield up' }] },
        { name: 'Second Wind', loose: true, startHp: 0.6, tip: 'You start at 60% HP. Press R: heal 35% at once with a 60% HP shield (4s), then regenerate back to full.',
          steps: [{ u: 1, t: 'R · Ultimate' }, { shield: 1, t: 'Shield up' }, { full: 1, t: 'Regenerate to full HP' }] }],
      ONMYO: [..._COMMON,
        { name: 'Stun & Launch', tip: 'Stun with the Q orb, walk in, then LMB ×3 → RMB.', steps: [{ h: 'SPECIAL_ORB', t: 'Q · Stun Orb' }, ..._LMB3, _LAUNCH] },
        _ULT_FOLLOW],
      MIKO: [..._COMMON,
        { name: 'Lift Slam Dunk', tip: 'Q slam lifts the enemy. Space to Chase, then LMB to Dunk.', steps: [{ h: 'SPECIAL_SLAM', t: 'Q · Lift Slam' }, _CHASE, _DUNK] },
        { name: 'Ultimate Combo', tip: 'All three Ultimate slams, then Space to Chase the lift and LMB to Dunk.', steps: [{ h: 'ULT', n: 3, t: 'R · 3 slams' }, _CHASE, _DUNK] }],
      MAGE: [..._COMMON,
        { name: 'Blink Strike', tip: 'Teleport next to the enemy with Q, then LMB ×3 → RMB.', steps: [{ q: 1, t: 'Q · Teleport' }, ..._LMB3, _LAUNCH] },
        _ULT_FOLLOW],
      CLERIC: [..._COMMON,
        { name: 'Prayer Circle', loose: true, startHp: 0.7, tip: 'Hold Q: a spinning ring heals you every 0.5s. Keep holding for 3 seconds, then let go.',
          steps: [{ chan: 180, t: 'Hold Q for 3s' }, { q: 1, t: 'Release Q' }] },
        { name: 'Divine Repel', loose: true, startHp: 0.7, tip: 'You start at 70% HP. Press R near the enemy so the wave hits them, then stay in your sanctuary until you are back to full.',
          steps: [{ h: 'ULT', t: 'R · Shockwave hits' }, { full: 1, t: 'Healed to full HP' }] }],
      WHIPPER: [..._COMMON,
        { name: 'Reel In', tip: 'Pull the enemy in with Q, then LMB ×3 → RMB, Space to Chase and LMB to Dunk.', steps: [{ h: 'SPECIAL_WHIP_PULL', t: 'Q · Whip Pull' }, ..._LMB3, _LAUNCH, _CHASE, _DUNK] },
        { name: 'Ultimate Flurry', tip: 'Ultimate (R) hooks the enemy, then mash LMB for the flurry.', steps: [{ h: 'ULT_WHIP_THROW', t: 'R · Hook' }, { h: 'ULT_WHIP_FLURRY', n: 6, t: 'LMB · Flurry ×6' }] }],
      GUNNER: [..._COMMON,
        { name: 'Push Back', loose: true, tip: 'Aim at the enemy and press Q: the Repulsor wave must hit and push them back.', steps: [{ h: 'SPECIAL_REPULSE', t: 'Q · Repulsor hits' }] },
        _ULT_FOLLOW]
      ,REAPER: [..._COMMON,
        { name: "Reaper's Step", tip: 'Q teleports behind the enemy and strikes. Space to Chase, then LMB to Dunk.', steps: [{ h: 'SPECIAL_REAP', t: "Q · Reaper's Step" }, _CHASE, _DUNK] },
        { name: 'Harvest Moon', loose: true, tip: 'Press R, then LMB ×3 → RMB (ranged) to float the enemy. Repeat once more, then LMB ×3 while they float: three crashing finishers.',
          steps: [{ u: 1, t: 'R · Harvest Moon' }, { fl: 1, n: 3, t: 'Float ×2 → LMB ×3 finishers' }] }]
      ,FAN: [..._COMMON,
        { name: 'Whirlwind', loose: true, tip: 'Get close and press Q: the fan circles you and blows the enemy away.', steps: [{ h: 'SPECIAL_FANSPIN', t: 'Q · Whirlwind hits' }] },
        { name: 'Gale Scar', loose: true, tip: 'Press R to throw the fan through the enemy, then press R again within 2s: a whirlwind pulls them back in front of you.',
          steps: [{ h: 'ULT', t: 'R · Gale Scar hits' }, { h: 'ULT', t: 'R again · vortex pulls them in' }] }]
    };

    const trials = { idx: 0, step: 0, count: 0, idle: 0, cls: null, last: null, done: {}, flash: 0, clearedAt: 0 };
    try { trials.done = JSON.parse(localStorage.getItem('afge_trials') || '{}') || {}; } catch (e) { trials.done = {}; }

    function trialsSaveDone() { try { localStorage.setItem('afge_trials', JSON.stringify(trials.done)); } catch (e) { /* storage blocked */ } }
    function trialList() { return COMBO_TRIALS[fighters[0].classObj.id] || COMBO_TRIALS.KENSEI; }
    function currentTrial() { return trialList()[trials.idx]; }

    function _stepMatches(st, ev) {
      if (st.h) return ev.type === 'hit' && (st.h === 'DUNK' ? ev.state.startsWith('DUNK') : st.h === 'ULT' ? ev.state.startsWith('ULT_') : ev.state === st.h);
      if (st.e) return ev.type === 'enter' && ev.state === st.e;
      if (st.q) return ev.type === 'special';
      if (st.u) return ev.type === 'enter' && ev.state.startsWith('ULT_');
      if (st.full || st.shield || st.stay || st.chan) return ev.type === 'cond';
      if (st.fl) return ev.type === 'float';
      return false;
    }

    // Steps that are conditions checked every frame rather than events
    function _trialConditions(f) {
      const tr = currentTrial();
      const st = tr && tr.steps[trials.step];
      if (!st) return;
      if (st.full && f.hp >= f.maxHp - 0.5) _trialEvent({ type: 'cond' });
      else if (st.shield && f.shieldHp > 0) _trialEvent({ type: 'cond' });
      else if (st.chan && f.clericChannelOn) { trials.idle = 0; if (f.clericChannel >= st.chan) _trialEvent({ type: 'cond' }); }
      else if (st.stay) {
        const fd = healingFields.find(h => h.ownerSlot === f.slot);
        if (fd) {
          trials.idle = 0;
          if (Math.hypot(f.x - fd.x, f.y - fd.y) > fd.radius) { resetTrialProgress(false, 'You left the field, try again'); return; }
          trials.stayOn = true;
          const pct = Math.floor((1 - fd.life / fd.maxLife) * 100);
          if (pct !== trials.stayPct) { trials.stayPct = pct; renderTrialPanel(); }
        } else if (trials.stayOn) {
          trials.stayOn = false;
          _trialEvent({ type: 'cond' });   // the field faded while you were inside it
        }
      }
    }

    function resetTrialProgress(silent, why) {
      const had = trials.step > 0 || trials.count > 0;
      trials.step = 0; trials.count = 0; trials.idle = 0; trials.stayOn = false; trials.stayPct = 0;
      applyTrialStartHp();
      if (had && !silent) { trials.flash = -40; trials.failWhy = why || 'Combo dropped, try again'; renderTrialPanel(); }
    }
    // Trials that start at reduced HP (healing trials); every other trial puts you back at full HP
    function applyTrialStartHp() {
      const f = fighters[0];
      if (!f || gameMode !== 'TRAINING') return;
      const tr = currentTrial();
      f.hp = Math.round(f.maxHp * (tr && tr.startHp ? tr.startHp : 1));
      f.displayDamageHp = f.hp;
      f.shieldHp = 0; f.shieldTimer = 0;
    }

    function selectTrial(delta) {
      const n = trialList().length;
      trials.idx = (trials.idx + delta + n) % n;
      resetTrialProgress(true);
      trials.flash = 0;
      if (typeof sfx !== 'undefined') sfx.play('ui');
      renderTrialPanel();
    }

    function _trialEvent(ev) {
      const tr = currentTrial();
      if (!tr || trials.step >= tr.steps.length) return;
      const st = tr.steps[trials.step];
      if (!_stepMatches(st, ev)) return;
      trials.count++;
      trials.idle = 0;
      if (trials.count < (st.n || 1)) { renderTrialPanel(); return; }
      trials.count = 0;
      trials.step++;
      if (trials.step >= tr.steps.length) {
        const key = fighters[0].classObj.id + ':' + trials.idx;
        trials.done[key] = true;
        trialsSaveDone();
        trials.flash = 90;
        trials.clearedAt = 90;
        showCenterBanner(tr.name, 'TRIAL CLEAR!', 1300);
        sfx.play('gong');
      } else {
        sfx.play('ui');
      }
      renderTrialPanel();
    }

    // Called every game step (from updateGamePhysics)
    function updateComboTrials() {
      const panel = document.getElementById('trialPanel');
      const show = gameMode === 'TRAINING' && uiScreen === 'MATCH' && fighters[0];
      if (panel) panel.classList.toggle('hidden', !show);
      if (!show) { trials.last = null; return; }
      const f = fighters[0];
      if (trials.cls !== f.classObj.id) { trials.cls = f.classObj.id; trials.idx = 0; resetTrialProgress(true); renderTrialPanel(); }
      const L = trials.last;
      if (!L) { resetTrialProgress(true); renderTrialPanel(); } // entering Training: apply the trial's start HP
      if (L) {
        const tr = currentTrial();
        // Trial cleared: show it for a moment, then move on to the next one
        if (trials.clearedAt > 0) {
          trials.clearedAt--;
          if (trials.clearedAt === 0) { if (trials.idx < trialList().length - 1) selectTrial(1); else { resetTrialProgress(true); renderTrialPanel(); } }
        } else {
          _trialConditions(f);
          if (f.state !== L.state) _trialEvent({ type: 'enter', state: f.state });
          if (f.specialCooldown > L.specialCooldown) _trialEvent({ type: 'special' });
          if ((f.reaperFloatsGiven || 0) > L.floats) _trialEvent({ type: 'float' });
          if (f.comboCounter > L.combo) for (let k = L.combo; k < f.comboCounter; k++) _trialEvent({ type: 'hit', state: f.state });
          if (trials.step > 0 && trials.step < tr.steps.length) {
            if (L.combo > 0 && f.comboCounter === 0 && !tr.loose) resetTrialProgress(false); // combo dropped
            else if (++trials.idle > 300) resetTrialProgress(false);               // 5s without progress
          }
        }
      }
      if (trials.flash < 0 && ++trials.flash === 0) renderTrialPanel();
      trials.last = { state: f.state, combo: f.comboCounter, specialCooldown: f.specialCooldown || 0, floats: f.reaperFloatsGiven || 0 };
    }

    function renderTrialPanel() {
      const panel = document.getElementById('trialPanel');
      if (!panel || !fighters[0]) return;
      const list = trialList(), tr = list[trials.idx], cls = fighters[0].classObj.id;
      const cleared = trials.step >= tr.steps.length;
      document.getElementById('trialTitle').textContent = `Trial ${trials.idx + 1}/${list.length}: ${tr.name}`;
      document.getElementById('trialTip').textContent = tr.tip;
      document.getElementById('trialDots').innerHTML = list.map((t, i) =>
        `<span class="trial-dot${trials.done[cls + ':' + i] ? ' done' : ''}${i === trials.idx ? ' cur' : ''}" title="${t.name}"></span>`).join('');
      document.getElementById('trialSteps').innerHTML = tr.steps.map((st, i) => {
        const state = i < trials.step ? 'ok' : (i === trials.step && !cleared ? 'now' : '');
        const cnt = i === trials.step && st.n ? ` <span class="trial-count">${trials.count}/${st.n}</span>`
          : (i === trials.step && st.stay && trials.stayOn ? ` <span class="trial-count">${trials.stayPct}%</span>` : '');
        return `<li class="${state}"><span class="trial-mark">${i < trials.step ? '✓' : i + 1}</span>${st.t}${cnt}</li>`;
      }).join('');
      const status = document.getElementById('trialStatus');
      status.textContent = cleared ? 'CLEARED!' : trials.flash < 0 ? trials.failWhy : (trials.done[cls + ':' + trials.idx] ? 'Cleared before ✓' : '');
      status.className = 'trial-status' + (cleared ? ' clear' : trials.flash < 0 ? ' fail' : '');
    }

    // [ and ] switch trials in Training
    window.addEventListener('keydown', (e) => {
      if (gameMode !== 'TRAINING' || uiScreen !== 'MATCH' || e.repeat) return;
      if (e.code === 'BracketLeft') selectTrial(-1);
      else if (e.code === 'BracketRight') selectTrial(1);
    });
