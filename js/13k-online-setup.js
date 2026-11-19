    // ============================================================================
    // 13K. BATTLE (MULTIPLAYER) — PLACEHOLDER until the online work (ONLINE_PLAN.md) exists.
    //   Same setup screen as Battle (AI), plus a room panel: your room code (copy), a "join a room" field, and
    //   per-slot state: every other slot WAITS for a player. 2v2 only: an empty slot can be filled with a random
    //   bot (and emptied again). The match can start once no slot is waiting for a player (so 2v2 with 3 bots
    //   runs locally today; 1v1 needs a real opponent = not possible yet). Joining shows "coming soon".
    // ============================================================================
    let battleOnline = false;
    let onlineRoomCode = '';
    const onlineSlots = { 1: 'WAIT', 2: 'WAIT', 3: 'WAIT' }; // 'WAIT' (a player can join) | 'BOT'
    const _ROOM_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O, 1/I

    function _newRoomCode() { let c = ''; for (let i = 0; i < 5; i++) c += _ROOM_CHARS[Math.floor(Math.random() * _ROOM_CHARS.length)]; return c; }
    function onlineActiveSlots() { return is2v2 ? [1, 2, 3] : [1]; }
    function onlineSeat(s) { return is2v2 ? onlineSlots[s] : 'WAIT'; } // 1v1 always needs a real opponent
    function onlineReady() { return onlineActiveSlots().every(s => onlineSeat(s) === 'BOT'); }
    function onlineToast(text) {
      let el = document.getElementById('onlineToast');
      if (!el) { el = document.createElement('div'); el.id = 'onlineToast'; el.className = 'gacha-toast'; document.body.appendChild(el); }
      el.textContent = text; el.classList.add('on');
      clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 2600);
    }

    function openBattleOnline() {
      battleOnline = true;
      onlineRoomCode = _newRoomCode();
      onlineSlots[1] = onlineSlots[2] = onlineSlots[3] = 'WAIT';
      opponentSource = 'MIXED';
      botRandom[1] = botRandom[2] = botRandom[3] = true;
      arenaRandom = true;
      openSetup('AI', null, true); // multiplayer defaults to 2v2 (bots can fill seats there)
    }
    function onlineSetSlot(slot, state) {
      if (!is2v2) return;
      onlineSlots[slot] = state;
      sfx.play('ui');
      refreshSetupScreen();
    }
    function onlineCopyCode() {
      try { navigator.clipboard.writeText(onlineRoomCode); } catch (e) { /* clipboard blocked */ }
      sfx.play('ui');
      onlineToast(`📋 Room code ${onlineRoomCode} copied`);
    }
    function onlineJoinRoom() {
      const inp = document.getElementById('onlineJoinInput');
      const code = (inp && inp.value || '').trim().toUpperCase();
      sfx.play('ui');
      onlineToast(code.length < 5 ? 'Enter a 5-character room code' : '🌐 Online play is coming soon');
    }

    (function () {
      // the room panel lives at the top of the FIGHTERS column
      const sec = document.getElementById('battleModeRow') && document.getElementById('battleModeRow').closest('section');
      if (sec) {
        const panel = document.createElement('div');
        panel.id = 'onlineRoomPanel';
        panel.className = 'online-room hidden';
        panel.innerHTML = `
          <div class="online-room-row">
            <div><div class="online-room-label">Your room code</div><div id="onlineRoomCode" class="online-room-code">-----</div></div>
            <button class="bot-btn" onclick="onlineCopyCode()">📋 Copy</button>
          </div>
          <div class="online-room-hint">Share it with your friends so they can join.</div>
          <div class="online-join">
            <input id="onlineJoinInput" maxlength="5" placeholder="Friend's code" autocomplete="off" spellcheck="false" />
            <button class="bot-btn" onclick="onlineJoinRoom()">Join room</button>
          </div>`;
        sec.insertBefore(panel, sec.children[1]);
      }

      // Battle (AI), Training and the title end the multiplayer room; openSetup() with no mode (back from
      // Customize, after a match) keeps it
      const _openSetup = openSetup;
      openSetup = function (mode) { if (mode && mode !== 'AI') battleOnline = false; return _openSetup.apply(this, arguments); };
      const _ob = openBattle;
      openBattle = function () { battleOnline = false; return _ob.apply(this, arguments); };
      const _ot = openTitle;
      openTitle = function () { battleOnline = false; return _ot.apply(this, arguments); };

      const _refresh = refreshSetupScreen;
      refreshSetupScreen = function () {
        const r = _refresh.apply(this, arguments);
        const panel = document.getElementById('onlineRoomPanel');
        if (panel) panel.classList.toggle('hidden', !battleOnline);
        const ss = document.getElementById('setupScreen'); if (ss) ss.classList.toggle('setup-online', battleOnline);
        if (!battleOnline) { // Battle (AI): the start button is always available
          const st = document.getElementById('setupStartBtn'); if (st) { st.disabled = false; st.classList.remove('waiting'); }
          return r;
        }
        const setText = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
        setText('onlineRoomCode', onlineRoomCode);
        setText('setupTitle', 'BATTLE · MULTIPLAYER');
        setText('setupModeLabel', `Room ${onlineRoomCode} · ${is2v2 ? '2v2' : '1v1'} · Best of 3`);
        // seat labels
        const lab = (sel, t) => { const el = document.querySelector(sel); if (el) el.textContent = t; };
        lab('#fighterCard-2 .uppercase', onlineSeat(2) === 'BOT' ? 'Your Ally · Bot' : 'Your Ally · Player');
        lab('#fighterCard-3 .uppercase', onlineSeat(3) === 'BOT' ? 'Rival 2 · Bot' : 'Rival 2 · Player');
        setText('setupOppLabel', is2v2 ? (onlineSeat(1) === 'BOT' ? 'Rival 1 · Bot' : 'Rival 1 · Player') : 'Opponent · Player');
        for (const s of onlineActiveSlots()) {
          const card = document.getElementById('setupPortrait-' + s);
          if (card) card.dataset.random = '1';
          const btns = document.getElementById('setupBotBtns-' + s);
          if (onlineSeat(s) === 'WAIT') {
            setText('setupName-' + s, 'Waiting for player…');
            setText('setupClass-' + s, is2v2 ? 'A friend can join with your room code' : 'Share your room code');
            setText('setupPerk-' + s, '');
            if (btns) btns.innerHTML = is2v2 ? `<button onclick="onlineSetSlot(${s}, 'BOT')" class="bot-btn">🎲 Add random bot</button>` : '';
          } else {
            setText('setupName-' + s, '? ? ?');
            setText('setupClass-' + s, 'Random bot');
            setText('setupPerk-' + s, 'Generated when the match starts');
            if (btns) btns.innerHTML = `<button onclick="onlineSetSlot(${s}, 'WAIT')" class="bot-btn">✕ Remove bot</button><span class="bot-tag">🎲 Random</span>`;
          }
        }
        const start = document.getElementById('setupStartBtn');
        if (start) {
          const ready = onlineReady();
          start.disabled = !ready;
          start.classList.toggle('waiting', !ready);
          start.textContent = ready ? (is2v2 ? '⚔️ BEGIN 2v2' : '⚔️ BEGIN DUEL') : '⏳ WAITING FOR PLAYERS…';
        }
        return r;
      };

      const _startBattle = startBattle;
      startBattle = function () {
        if (battleOnline) {
          if (!onlineReady()) { onlineToast('⏳ Waiting for players to join'); return; }
          for (const s of [1, 2, 3]) botRandom[s] = true; // every filled seat is a random bot for now
        }
        return _startBattle.apply(this, arguments);
      };
      // after a multiplayer match, "Match Setup" goes back to the same room
      const _victory = victorySecondary;
      victorySecondary = function () { if (battleOnline) { openSetup(); return; } return _victory.apply(this, arguments); };
    })();
