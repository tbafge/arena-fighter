    // ============================================================================
    // 16. ONLINE — rooms + direct (peer-to-peer) connections, wired into the Battle · Multiplayer screen (13k)
    //   Matchmaker: server/worker.js on Cloudflare (same address as the game). It only handles room codes, who is
    //   in the room, the host's settings and the start message, and passes WebRTC "signals" between players.
    //   Fights: every pair of players is connected DIRECTLY (WebRTC data channel, unordered / no retransmits, like
    //   UDP); js/15-netplay.js runs rollback over it. STUN / TURN from /api/ice (Cloudflare).
    //   Works when the game is served from its own site (not from a claude.ai artifact or a local file).
    // ============================================================================
    const ONLINE_MAX = 4;
    const online = {
      ws: null, id: 0, host: 0, players: [], settings: null, started: false,
      peers: new Map(),            // other player id -> { pc, dc, open, rtt, pending: [] }
      ice: null, sentProfile: '', sentSettings: '', wantCreate: false, lastHeard: {}, ending: false
    };

    function onlineAvailable() {
      return /^https?:$/.test(location.protocol) && !/claude\.ai$|claudeusercontent\.com$|anthropic\.com$/.test(location.hostname);
    }
    function onlineWsBase() { return location.origin.replace(/^http/, 'ws'); }
    function onlineMe() { return online.players.find(p => p.id === online.id) || null; }
    function onlineIsHost() { return online.id && online.host === online.id; }
    function onlineMySeat() { const me = onlineMe(); return me ? me.seat : 0; }
    function onlineViewSeat() { return Math.max(0, onlineMySeat()); } // cards are drawn from your seat (spectators: seat 0)
    function onlineHumanAt(seat) { return online.players.find(p => p.seat === seat) || null; }
    function onlineSeated() { return online.players.filter(p => p.seat >= 0); }
    function onlineSpectators() { return online.players.filter(p => p.seat < 0); }
    function onlineAmSpectator() { const me = onlineMe(); return !!(me && me.seat < 0); }
    function onlineConnected() { return !!(online.ws && online.ws.readyState === 1 && online.id); }

    async function onlineIceServers() {
      if (online.ice) return online.ice;
      try { const r = await fetch('/api/ice', { cache: 'no-store' }); online.ice = (await r.json()).iceServers; }
      catch (e) { online.ice = [{ urls: 'stun:stun.cloudflare.com:3478' }]; }
      return online.ice;
    }

    // ---------- room connection ----------
    function onlineConnect(code, create) {
      onlineLeave(true);
      online.wantCreate = !!create;
      onlineRoomCode = code;
      const name = (fighterConfigs[0].name || 'PLAYER').slice(0, 24);
      const url = `${onlineWsBase()}/ws?room=${code}&create=${create ? 1 : 0}&v=${encodeURIComponent(GAME_VERSION)}&name=${encodeURIComponent(name)}${acct.token ? '&token=' + acct.token : ''}`;
      let ws;
      try { ws = new WebSocket(url); } catch (e) { onlineToast('⚠️ Could not reach the online server'); return; }
      online.ws = ws;
      onlineIceServers();
      ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (err) { return; } onlineOnServer(m); };
      ws.onclose = () => {
        if (online.ws !== ws) return;
        online.ws = null; online.id = 0; online.players = [];
        if (battleOnline && !online.ending) onlineToast('⚠️ Disconnected from the room');
        refreshSetupScreen();
      };
    }

    // close everything (keepRoomFlag: we are about to connect somewhere else)
    function onlineLeave(keepRoomFlag) {
      online.ending = true;
      if (netSession) netStop();
      if (specSession) specStop();
      onlineMatchSetup = null;
      for (const id of [...online.peers.keys()]) onlineClosePeer(id);
      if (online.ws) { try { online.ws.close(); } catch (e) { /* ignore */ } }
      online.ws = null; online.id = 0; online.host = 0; online.players = []; online.settings = null; online.started = false;
      online.sentProfile = ''; online.sentSettings = '';
      localSlot = 0;
      simHuman[0] = true; simHuman[1] = simHuman[2] = simHuman[3] = false; // back to offline: you are slot 0
      online.ending = false;
      if (!keepRoomFlag) battleOnline = false;
    }

    function onlineSend(obj) { if (online.ws && online.ws.readyState === 1) online.ws.send(JSON.stringify(obj)); }

    function onlineOnServer(m) {
      switch (m.t) {
        case 'welcome':
          online.id = m.id; online.host = m.host;
          onlineSendProfile(true);
          break;
        case 'room': {
          online.host = m.host; online.players = m.players.slice().sort((a, b) => a.seat - b.seat); online.started = m.started;
          if (!onlineIsHost() && m.settings) onlineApplySettings(m.settings);
          online.settings = m.settings;
          // connect to everyone we are not connected to yet; drop people who left
          // direct connections only between seated players (spectators get the match through the room server)
          const iSit = !onlineAmSpectator();
          const ids = new Set(iSit ? onlineSeated().map(p => p.id) : []);
          for (const id of [...online.peers.keys()]) if (!ids.has(id)) onlineClosePeer(id);
          for (const p of onlineSeated()) if (iSit && p.id !== online.id && !online.peers.has(p.id)) onlineMakePeer(p.id);
          if (netSession === null && !specSession) localSlot = Math.max(0, onlineMySeat()); // the setup screen is drawn from your seat
          // host: a seat a person sat down in is no longer a bot seat
          if (onlineIsHost()) for (const p of onlineSeated()) if (p.seat > 0 && onlineSlots[p.seat] === 'BOT') onlineSlots[p.seat] = 'WAIT';
          if (onlineIsHost()) onlineSendSettings();
          if (uiScreen === 'SETUP' && battleOnline) refreshSetupScreen();
          break;
        }
        case 'left': onlineClosePeer(m.id); break;
        case 'signal': onlineOnSignal(m.from, m.data); break;
        case 'start': onlineBeginMatch(m.setup); break;
        case 'feed': if (specSession) specReceive(m); break;
        case 'ended': if (specSession) { specStop(); onlineMatchSetup = null; openSetup(); } break;
        case 'error': {
          const msgs = {
            'no-room': '❓ Room not found', 'full': '🚪 That room is full', 'started': '⚔️ That room is in a match right now',
            'version': `⬆️ That room runs v${m.roomVersion || '?'} — you have v${GAME_VERSION}. Reload the page to update`,
            'taken': ''
          };
          if (m.code === 'taken' && online.wantCreate) { setTimeout(() => onlineConnect(_newRoomCode(), true), 50); return; }
          onlineToast(msgs[m.code] || ('⚠️ ' + m.code));
          // back to a room of your own
          if (m.code !== 'taken') setTimeout(() => { if (battleOnline && !onlineConnected()) onlineConnect(_newRoomCode(), true); }, 100);
          break;
        }
      }
    }

    function onlineSendProfile(force) {
      const cfg = Object.assign({}, fighterConfigs[0]);
      const me = onlineMe();
      const links = [...online.peers.values()].filter(p => p.open).length;
      const s = JSON.stringify({ cfg, links });
      if (!force && s === online.sentProfile) return;
      online.sentProfile = s;
      onlineSend({ t: 'profile', cfg, name: cfg.name, links });
    }

    // host: the room settings everybody sees (mode, arena, bots, difficulty)
    function onlineCollectSettings() {
      return { is2v2, ffa: isFFA, arena: currentArena, time: arenaTime[currentArena], arenaRandom, difficulty: aiDifficulty,
        bots: { 1: onlineSlots[1] === 'BOT', 2: onlineSlots[2] === 'BOT', 3: onlineSlots[3] === 'BOT' } };
    }
    function onlineSendSettings() {
      if (!onlineIsHost()) return;
      const st = onlineCollectSettings();
      const s = JSON.stringify(st);
      if (s === online.sentSettings) return;
      online.sentSettings = s;
      onlineSend({ t: 'settings', settings: st });
    }
    function onlineApplySettings(st) {
      is2v2 = !!st.is2v2;
      isFFA = is2v2 && !!st.ffa;
      aiDifficulty = st.difficulty || aiDifficulty;
      arenaRandom = !!st.arenaRandom;
      if (!arenaRandom && st.arena) { arenaTime[st.arena] = st.time || 'DAY'; if (currentArena !== st.arena) setArena(st.arena); }
      for (const s of [1, 2, 3]) onlineSlots[s] = st.bots && st.bots[s] ? 'BOT' : 'WAIT';
    }

    // ---------- direct connections (WebRTC) ----------
    function onlineMakePeer(otherId) {
      const peer = { id: otherId, pc: null, dc: null, open: false, rtt: 0, pending: [], ready: false };
      online.peers.set(otherId, peer);
      onlineIceServers().then(iceServers => {
        if (online.peers.get(otherId) !== peer) return;
        const pc = new RTCPeerConnection({ iceServers });
        peer.pc = pc;
        pc.onicecandidate = e => { if (e.candidate) onlineSend({ t: 'signal', to: otherId, data: { c: e.candidate } }); };
        pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(pc.connectionState)) onlinePeerLost(otherId); };
        if (online.id < otherId) { // the lower id makes the offer
          onlineSetupChannel(peer, pc.createDataChannel('game', { ordered: false, maxRetransmits: 0 }));
          pc.createOffer().then(o => pc.setLocalDescription(o)).then(() => onlineSend({ t: 'signal', to: otherId, data: { sdp: pc.localDescription } }));
        } else {
          pc.ondatachannel = e => onlineSetupChannel(peer, e.channel);
        }
        peer.ready = true;
        const queued = peer.pending; peer.pending = [];
        for (const d of queued) onlineOnSignal(otherId, d);
      });
      return peer;
    }

    async function onlineOnSignal(from, data) {
      const peer = online.peers.get(from) || onlineMakePeer(from);
      if (!peer.ready) { peer.pending.push(data); return; }
      const pc = peer.pc;
      try {
        if (data.sdp) {
          await pc.setRemoteDescription(data.sdp);
          if (data.sdp.type === 'offer') {
            await pc.setLocalDescription(await pc.createAnswer());
            onlineSend({ t: 'signal', to: from, data: { sdp: pc.localDescription } });
          }
          for (const c of peer.pendingIce || []) await pc.addIceCandidate(c).catch(() => {});
          peer.pendingIce = [];
        } else if (data.c) {
          if (pc.remoteDescription) await pc.addIceCandidate(data.c).catch(() => {});
          else (peer.pendingIce || (peer.pendingIce = [])).push(data.c);
        }
      } catch (e) { console.warn('signal', e); }
    }

    function onlineSetupChannel(peer, dc) {
      peer.dc = dc;
      dc.onopen = () => { peer.open = true; onlineSendProfile(); if (uiScreen === 'SETUP' && battleOnline) refreshSetupScreen(); };
      dc.onclose = () => { peer.open = false; onlinePeerLost(peer.id); };
      dc.onmessage = e => {
        let m; try { m = JSON.parse(e.data); } catch (err) { return; }
        if (m.t === 'ping') { try { dc.send(JSON.stringify({ t: 'pong', ts: m.ts })); } catch (err) { /* closing */ } return; }
        if (m.t === 'pong') { // median of the last 9 round trips (first samples while pages load are noisy)
          const s = peer.samples || (peer.samples = []);
          s.push(performance.now() - m.ts); if (s.length > 9) s.shift();
          peer.rtt = s.slice().sort((a, b) => a - b)[s.length >> 1];
          return;
        }
        online.lastHeard[peer.id] = performance.now();
        if (netSession && onlineMatchSetup && m.m === onlineMatchSetup.seed) netReceive(m);
      };
    }

    function onlineClosePeer(id) {
      const p = online.peers.get(id);
      if (!p) return;
      online.peers.delete(id);
      try { if (p.dc) p.dc.close(); } catch (e) { /* ignore */ }
      try { if (p.pc) p.pc.close(); } catch (e) { /* ignore */ }
    }

    function onlinePeerLost(id) {
      const p = online.peers.get(id);
      if (p) p.open = false;
      if (netSession && gameState !== 'MATCH_OVER') onlineMatchAborted('🔌 A player lost connection — match ended');
      else if (uiScreen === 'SETUP' && battleOnline) refreshSetupScreen();
    }

    // everybody's inputs go to everybody (2v2 = each player connected to the other 3)
    function onlineSendAll(msg) {
      msg.m = onlineMatchSetup ? onlineMatchSetup.seed : 0;
      const s = JSON.stringify(msg);
      for (const p of online.peers.values()) if (p.open) { try { p.dc.send(s); } catch (e) { /* buffer full / closing */ } }
    }

    function onlineMaxRtt() {
      let r = 0;
      for (const p of online.peers.values()) if (p.open && p.rtt) r = Math.max(r, p.rtt);
      return r;
    }

    // spectator feed: our own FINAL inputs (frame now+delay, never change) to the room server, ~10 times a second.
    // Nobody waits for this: the room relays it to spectators, who watch 1 s behind (16c)
    setInterval(() => {
      const n = netSession;
      if (!n || !onlineMatchSetup || !onlineConnected()) return;
      const f0 = (online.feedSent || 0) + 1;
      const ins = [];
      for (let f = f0; n.local.has(f) && ins.length < 600; f++) ins.push(n.local.get(f));
      if (!ins.length) return;
      onlineSend({ t: 'feed', m: onlineMatchSetup.seed, f0, in: ins });
      online.feedSent = f0 + ins.length - 1;
    }, 100);

    // ping every peer twice a second (lobby + match), and watch for silent players during a match
    setInterval(() => {
      if (!online.peers.size) return;
      const s = JSON.stringify({ t: 'ping', ts: performance.now() });
      for (const p of online.peers.values()) if (p.open) { try { p.dc.send(s); } catch (e) { /* ignore */ } }
      if (netSession && onlineMatchSetup && gameState !== 'MATCH_OVER') {
        const now = performance.now();
        for (const p of online.players) {
          if (p.id === online.id || !onlineMatchSetup.humans.includes(p.seat)) continue;
          const t = online.lastHeard[p.id] || onlineMatchSetup.startedAt;
          // a frozen background tab is a pause, not a disconnect: everyone waits up to 30 s for that player
          if (now - t > 30000) { onlineMatchAborted('🔌 A player stopped responding — match ended'); break; }
        }
      }
      onlineWaitBanner();
      if (uiScreen === 'SETUP' && battleOnline) onlineRefreshPings();
    }, 500);

    // "Waiting for NAME…" while the match is paused for someone (frozen tab, hiccup) for more than ~1/3 s
    function onlineWaitBanner() {
      let el = document.getElementById('netWaitBanner');
      const n = netSession;
      const show = !!(n && onlineMatchSetup && gameState !== 'MATCH_OVER' && (n.stallRun || 0) > 20 && n.waitingFor !== null);
      if (!show) { if (el) el.classList.remove('on'); return; }
      if (!el) { el = document.createElement('div'); el.id = 'netWaitBanner'; el.className = 'gacha-toast'; document.body.appendChild(el); }
      const h = onlineHumanAt(n.waitingFor);
      el.textContent = `⏳ Waiting for ${h ? h.name : 'a player'}…`;
      el.classList.add('on');
    }

    // ---------- starting a match ----------
    function onlineActiveSeats() { return is2v2 ? [0, 1, 2, 3] : [0, 1]; }
    function onlineSeatState(seat) {
      if (onlineHumanAt(seat)) return 'HUMAN';
      return is2v2 && seat !== 0 && onlineSlots[seat] === 'BOT' ? 'BOT' : 'WAIT';
    }
    function onlineEveryoneLinked() {
      const humans = onlineSeated().filter(p => onlineActiveSeats().includes(p.seat));
      const need = humans.length - 1;
      return humans.every(p => p.id === online.id ? [...online.peers.values()].filter(x => x.open).length >= need : (p.links || 0) >= need);
    }
    function onlineCanStart() {
      if (!onlineConnected() || !onlineIsHost()) return false;
      if (onlineSeated().some(p => !onlineActiveSeats().includes(p.seat))) return false; // someone has no seat in this mode
      if (!onlineActiveSeats().every(s => onlineSeatState(s) !== 'WAIT')) return false;
      return onlineEveryoneLinked() && onlineEveryoneReady();
    }
    // every player except the host pressed "I'm ready" (the host's ready = pressing Begin)
    function onlineEveryoneReady() { return onlineSeated().every(p => p.id === online.host || p.ready); }
    function onlineToggleReady() {
      const me = onlineMe();
      if (!me || onlineIsHost() || netSession || me.seat < 0) return;
      sfx.play('ui');
      onlineSend({ t: 'ready', on: !me.ready });
    }

    function onlineHostStart() {
      if (!onlineCanStart()) { onlineToast('⏳ Waiting for players to join'); return; }
      let arena = currentArena, time = arenaTime[currentArena];
      if (arenaRandom) { arena = _pick(SETUP_ARENAS); time = Math.random() < 0.5 ? 'DAY' : 'NIGHT'; }
      const configs = {}, humans = [];
      const used = onlineSeated().map(p => p.name);
      for (const seat of onlineActiveSeats()) {
        const h = onlineHumanAt(seat);
        if (h) { configs[seat] = h.cfg; humans.push(seat); continue; }
        const cfg = randomizeFighterConfig({ name: '' });
        let name = _pick(RANDOM_BOT_NAMES), tries = 0;
        while (used.includes(name) && tries++ < 20) name = _pick(RANDOM_BOT_NAMES);
        cfg.name = name; used.push(name);
        configs[seat] = cfg;
      }
      const setup = { seed: newMatchSeed() || 1, is2v2, ffa: isFFA, arena, time, difficulty: aiDifficulty, humans, configs, version: GAME_VERSION };
      onlineSend({ t: 'start', setup });
    }

    function onlineBeginMatch(setup) {
      if (!setup || setup.version !== GAME_VERSION) { onlineToast('⬆️ Different game version — reload the page to update'); return; }
      if (netSession) netStop();
      const modal = document.getElementById('victoryModal'); if (modal) { modal.classList.add('hidden'); modal.classList.remove('flex'); }
      setup.startedAt = performance.now();
      online.lastHeard = {};
      onlineMatchSetup = setup;
      gameMode = 'AI';
      is2v2 = !!setup.is2v2;
      isFFA = is2v2 && !!setup.ffa;
      aiDifficulty = setup.difficulty;
      arenaTime[setup.arena] = setup.time;
      setArena(setup.arena);
      nextMatchSeed = setup.seed;
      const seat = onlineMySeat();
      online.feedSent = 0;
      if (seat < 0 || !setup.humans.includes(seat)) { specStart(setup); return; } // watching (16c)
      if (setup.humans.length <= 1) {
        // only you + bots: nothing to sync (no input delay, no peers), but it still records your inputs for spectators
        startMatch();
        netStart({ localSlot: seat, humans: setup.humans, delay: 0, send: () => {} });
        return;
      }
      startMatch();                                   // frame 0 of the match...
      netStart({ localSlot: seat, humans: setup.humans, delay: netAutoDelay(onlineMaxRtt() || 60), // ...same JS task
        send: onlineSendAll,
        onDesync: d => { if (!online.desyncWarned) { online.desyncWarned = true; onlineToast('⚠️ Connection out of sync'); } console.warn('desync', d); } });
      online.desyncWarned = false;
    }

    function onlineMatchAborted(text) {
      if (!netSession) return;
      netStop();
      onlineMatchSetup = null;
      onlineToast(text);
      if (onlineIsHost()) onlineSend({ t: 'ended' });
      openSetup();
    }

    // leaving a match back to the room (Match Setup / Esc), rematch from the victory screen
    function onlineEndMatchToRoom() {
      if (netSession) netStop();
      if (specSession) specStop();
      onlineMatchSetup = null;
      localSlot = Math.max(0, onlineMySeat());
      if (onlineIsHost()) onlineSend({ t: 'ended' });
    }

    // move yourself to a free seat (card d on screen = seat d XOR your seat)
    function onlineTakeSeat(d) {
      if (!onlineConnected() || online.started || netSession) return;
      const seat = d ^ onlineViewSeat();
      if (onlineHumanAt(seat)) return;
      sfx.play('ui');
      onlineSend({ t: 'seat', seat });
    }

    // host, 2v2: pick a seat card, then another one -> the two seats trade places (people and bot / empty seats)
    let onlineSwapPick = null; // absolute seat picked first
    function onlineSwapClick(d) {
      if (!onlineConnected() || !onlineIsHost() || !is2v2 || netSession) return;
      const seat = d ^ onlineViewSeat();
      sfx.play('ui');
      if (onlineSwapPick === null) { onlineSwapPick = seat; refreshSetupScreen(); return; }
      const a = onlineSwapPick; onlineSwapPick = null;
      if (a !== seat) {
        // bot flags travel with their seat's contents (seat 0 never holds a bot)
        const ba = a > 0 && onlineSlots[a] === 'BOT', bb = seat > 0 && onlineSlots[seat] === 'BOT';
        if (a > 0) onlineSlots[a] = bb ? 'BOT' : 'WAIT';
        if (seat > 0) onlineSlots[seat] = ba ? 'BOT' : 'WAIT';
        onlineSend({ t: 'swap', a, b: seat });
      }
      refreshSetupScreen();
    }

    // host: person -> seat (-1 = spectators; a taken seat swaps the two). Anyone may move THEMSELVES to the spectators.
    function onlineMove(id, seat) {
      if (!onlineConnected() || netSession || specSession) return;
      sfx.play('ui');
      if (id === online.id && seat === -1 && !onlineIsHost()) { onlineSend({ t: 'seat', seat: -1 }); return; }
      if (!onlineIsHost()) { onlineToast('👑 Only the host can move players'); return; }
      if (seat > 0 && onlineSlots[seat] === 'BOT') onlineSlots[seat] = 'WAIT'; // a person replaces the bot
      onlineSend({ t: 'move', id, seat });
    }
    const ONLINE_SEAT_NAMES = { 0: 'Blue 1', 2: 'Blue 2', 1: 'Red 1', 3: 'Red 2' };
    const ONLINE_FFA_SEAT_NAMES = { 0: 'Player 1', 1: 'Player 2', 2: 'Player 3', 3: 'Player 4' };
    function onlineRenderSpectators() {
      const panel = document.getElementById('onlineRoomPanel');
      if (!panel) return;
      let box = document.getElementById('onlineSpecBox');
      if (!box) { box = document.createElement('div'); box.id = 'onlineSpecBox'; box.className = 'online-spec'; panel.appendChild(box); }
      const specs = onlineSpectators(), host = onlineIsHost();
      if (!onlineConnected() || !specs.length) { box.innerHTML = ''; box.classList.add('hidden'); return; }
      box.classList.remove('hidden');
      const seats = onlineActiveSeats();
      box.innerHTML = `<div class="online-room-label">👁 Spectators (${specs.length})</div>` + specs.map(p => {
        const me = p.id === online.id;
        let btns = '';
        if (host) btns = seats.map(s => `<button class="bot-btn" onclick="onlineMove(${p.id}, ${s})">${onlineHumanAt(s) ? '⇄' : '→'} ${isFFA ? ONLINE_FFA_SEAT_NAMES[s] : is2v2 ? ONLINE_SEAT_NAMES[s] : (s === 0 ? 'Player 1' : 'Player 2')}</button>`).join('');
        return `<div class="online-spec-row"><span class="online-spec-name">${_escHtml(p.name)}${p.id === online.host ? ' 👑' : ''}${me ? ' (you)' : ''}</span><span class="online-spec-btns">${btns}</span></div>`;
      }).join('') + (onlineAmSpectator() ? `<div class="online-room-hint">You'll watch the match 1 s behind live. Take a free seat to play.</div>` : '');
    }
    function _escHtml(t) { return String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }

    // ---------- Multiplayer screen ----------
    function onlineRefreshPings() {
      for (let d = 0; d < 4; d++) {
        const seat = d ^ onlineViewSeat(), h = onlineHumanAt(seat);
        const el = document.getElementById('setupPerk-' + d);
        if (!el || !h || h.id === online.id || !onlineActiveSeats().includes(seat)) continue;
        if (onlineAmSpectator()) { el.textContent = '🎮 Player'; continue; } // spectators don't connect to the players
        const p = online.peers.get(h.id);
        el.textContent = p && p.open ? (p.rtt ? `📶 ${Math.round(p.rtt)} ms` : '📶 …') : '🔗 Connecting…';
      }
    }

    (function () {
      // Battle · Multiplayer: your own room, created on the server
      const _openOnline = openBattleOnline;
      openBattleOnline = function () {
        const r = _openOnline.apply(this, arguments);
        if (onlineAvailable()) onlineConnect(onlineRoomCode, true);
        return r;
      };
      onlineJoinRoom = function () {
        const inp = document.getElementById('onlineJoinInput');
        const code = (inp && inp.value || '').trim().toUpperCase();
        sfx.play('ui');
        if (!/^[A-HJ-NP-Z2-9]{5}$/.test(code)) { onlineToast('Enter a 5-character room code'); return; }
        if (!onlineAvailable()) { onlineToast('🌐 Online play works on the game website'); return; }
        if (code === onlineRoomCode && onlineConnected()) return;
        if (inp) inp.value = '';
        onlineConnect(code, false);
      };
      onlineSetSlot = function (slot, state) {
        if (!is2v2) return;
        if (onlineConnected() && !onlineIsHost()) { onlineToast('👑 Only the host can change this'); return; }
        onlineSlots[slot ^ onlineViewSeat()] = state; // the button is on a display card; seats are absolute
        sfx.play('ui');
        refreshSetupScreen();
      };
      // guests can't change the room's mode / arena / difficulty
      const guard = fnName => {
        const orig = window[fnName];
        window[fnName] = function () {
          if (battleOnline && onlineConnected() && !onlineIsHost()) { onlineToast('👑 Only the host can change this'); return; }
          if (fnName === 'setBattleMode' && battleOnline && !arguments[0] && online.players.length > 2) { onlineToast('👥 A 1v1 is for exactly 2 players'); return; }
          return orig.apply(this, arguments);
        };
      };
      ['setBattleMode', 'selectArenaCard', 'setArenaCardTime', 'selectRandomArena', 'setAiDifficulty'].forEach(guard);

      // seats: card d on screen = seat (d XOR your seat): card 0 is always you, card 2 your ally, cards 1 / 3 rivals
      const _refresh = refreshSetupScreen;
      refreshSetupScreen = function () {
        const r = _refresh.apply(this, arguments);
        if (!battleOnline || !onlineAvailable()) return r;
        const setText = (id, t) => { const el = document.getElementById(id); if (el) el.textContent = t; };
        const mine = onlineViewSeat(), host = onlineIsHost(), spectating = onlineAmSpectator();
        if (onlineConnected()) {
          onlineSendProfile();
          onlineSendSettings();
          const nSpec = onlineSpectators().length;
          setText('setupModeLabel', `Room ${onlineRoomCode} · ${isFFA ? 'Free-for-all' : is2v2 ? '2v2' : '1v1'} · ${onlineSeated().length}/${is2v2 ? 4 : 2} players` +
            (nSpec ? ` · 👁 ${nSpec}` : '') + (spectating ? ' · You are spectating' : '') + (host ? ' · You are the host' : ''));
        } else {
          setText('setupModeLabel', `Room ${onlineRoomCode} · Connecting…`);
        }
        const kind = d => { const st = onlineSeatState(d ^ mine); return st === 'BOT' ? 'Bot' : 'Player'; };
        const lab = (sel, t) => { const el = document.querySelector(sel); if (el) el.textContent = t; };
        lab('#fighterCard-2 .uppercase', isFFA ? `Rival 2 · ${kind(2)}` : `Your Ally · ${kind(2)}`);
        lab('#fighterCard-3 .uppercase', `${isFFA ? 'Rival 3' : 'Rival 2'} · ${kind(3)}`);
        setText('setupOppLabel', is2v2 ? `Rival 1 · ${kind(1)}` : 'Opponent · Player');
        setText('setupYouLabel', spectating ? (isFFA ? 'Player 1' : is2v2 ? 'Blue 1 · Player' : 'Player 1') : 'You');
        const edit = document.getElementById('setupEditBtn'); if (edit) edit.style.display = spectating ? 'none' : '';
        for (let d = spectating ? 0 : 1; d < (is2v2 ? 4 : 2); d++) {
          const seat = d ^ mine, h = onlineHumanAt(seat), st = onlineSeatState(seat);
          const card = document.getElementById('setupPortrait-' + d);
          const btns = document.getElementById('setupBotBtns-' + d);
          if (st === 'HUMAN' && h.cfg) {
            if (card) card.dataset.random = '';
            const cls = CLASSES.find(c => c.id === h.cfg.classId) || CLASSES[0];
            setText('setupName-' + d, h.name + (h.id === online.host ? ' 👑' : (h.ready ? ' ✅' : '')));
            setText('setupClass-' + d, `${cls.name} · ${cls.weapon}`);
            setText('setupPerk-' + d, '🔗 Connecting…');
            const pf = setupPreviewFighters[d]; pf.applyConfig(h.cfg); pf.facing = d % 2 === 0 ? Math.PI * 0.12 : Math.PI * 1.12;
            if (btns) btns.innerHTML = '';
          } else if (st === 'BOT') {
            if (card) card.dataset.random = '1';
            setText('setupName-' + d, '? ? ?');
            setText('setupClass-' + d, 'Random bot');
            setText('setupPerk-' + d, 'Generated when the match starts');
            if (btns) btns.innerHTML = `<button onclick="onlineTakeSeat(${d})" class="bot-btn">🪑 Sit here</button>` +
              (host ? `<button onclick="onlineSetSlot(${d}, 'WAIT')" class="bot-btn">✕ Remove bot</button>` : '<span class="bot-tag">🎲 Random</span>');
          } else {
            if (card) card.dataset.random = '1';
            setText('setupName-' + d, 'Waiting for player…');
            setText('setupClass-' + d, is2v2 ? 'A friend can join with your room code' : 'Share your room code');
            setText('setupPerk-' + d, '');
            if (btns) btns.innerHTML = (onlineConnected() ? `<button onclick="onlineTakeSeat(${d})" class="bot-btn">🪑 Sit here</button>` : '') +
              (host && is2v2 ? `<button onclick="onlineSetSlot(${d}, 'BOT')" class="bot-btn">🎲 Add random bot</button>` : '');
          }
        }
        // host swap buttons on every card (2v2): "⇄ Swap" -> then "⇄ Swap here" on the other card
        if (host && is2v2 && onlineConnected()) {
          for (let d = 0; d < 4; d++) {
            const btns = document.getElementById('setupBotBtns-' + d);
            if (!btns) continue;
            const seat = d ^ mine;
            const label = onlineSwapPick === null ? '⇄ Swap' : (onlineSwapPick === seat ? '✕ Cancel' : '⇄ Swap here');
            btns.insertAdjacentHTML('beforeend', `<button onclick="onlineSwapClick(${d})" class="bot-btn${onlineSwapPick === seat ? ' on' : ''}">${label}</button>`);
          }
        } else onlineSwapPick = null;
        // host: move a seated person to the spectators (their own card: anyone can choose to spectate)
        if (onlineConnected()) for (let d = 0; d < (is2v2 ? 4 : 2); d++) {
          const seat = d ^ mine, h = onlineHumanAt(seat), btns = document.getElementById('setupBotBtns-' + d);
          if (!h || !btns) continue;
          if (host && h.id !== online.id) btns.insertAdjacentHTML('beforeend', `<button onclick="onlineMove(${h.id}, -1)" class="bot-btn">👁 To spectators</button>`);
          else if (h.id === online.id) btns.insertAdjacentHTML('beforeend', `<button onclick="onlineMove(${h.id}, -1)" class="bot-btn">👁 Spectate</button>`);
        }
        onlineRenderSpectators();
        onlineRefreshPings();
        const start = document.getElementById('setupStartBtn');
        if (start && onlineConnected()) {
          if (!host && spectating) { // spectators: nothing to press, the match starts when the host begins
            start.disabled = true; start.classList.add('waiting');
            start.textContent = '👁 SPECTATING · THE MATCH STARTS WHEN THE HOST BEGINS';
          } else if (!host) { // guests: the big button is your Ready toggle
            const me = onlineMe(), r = !!(me && me.ready);
            start.disabled = false;
            start.classList.toggle('waiting', r);
            start.textContent = r ? '✅ READY TO FIGHT · WAITING FOR THE HOST' : "✋ I'M READY";
          } else {
            const ready = onlineCanStart();
            const seatsFull = onlineActiveSeats().every(s => onlineSeatState(s) !== 'WAIT');
            start.disabled = !ready;
            start.classList.toggle('waiting', !ready);
            start.textContent = ready ? (isFFA ? '⚔️ BEGIN FREE-FOR-ALL' : is2v2 ? '⚔️ BEGIN 2v2' : '⚔️ BEGIN DUEL')
              : (!seatsFull ? '⏳ WAITING FOR PLAYERS…' : (!onlineEveryoneLinked() ? '🔗 CONNECTING PLAYERS…' : '⏳ WAITING FOR EVERYONE TO BE READY…'));
          }
        }
        return r;
      };

      const _startBattle = startBattle;
      startBattle = function () {
        if (battleOnline && onlineAvailable() && onlineConnected()) { if (onlineIsHost()) onlineHostStart(); else onlineToggleReady(); return; }
        return _startBattle.apply(this, arguments);
      };
      const _rematch = rematch;
      rematch = function () {
        if (!onlineMatchSetup) return _rematch.apply(this, arguments);
        if (!onlineIsHost()) { onlineToast('⏳ Waiting for the host…'); return; }
        if (netSession) netStop();
        onlineMatchSetup = null;
        onlineHostStart();
      };
      const _vs = victorySecondary;
      victorySecondary = function () {
        if (onlineMatchSetup) { onlineEndMatchToRoom(); openSetup(); return; }
        return _vs.apply(this, arguments);
      };
      const _quit = quitMatch;
      quitMatch = function () { if (onlineMatchSetup) onlineEndMatchToRoom(); return _quit.apply(this, arguments); };
      // leaving the Multiplayer screen for the title / Battle (AI) / Training closes the room
      const _ot = openTitle;
      openTitle = function () { if (online.ws || netSession) onlineLeave(); return _ot.apply(this, arguments); };
      const _os = openSetup;
      openSetup = function (mode) { if (mode && mode !== 'AI' && (online.ws || netSession)) onlineLeave(); return _os.apply(this, arguments); };
      const _ob = openBattle;
      openBattle = function () { if (online.ws || netSession) onlineLeave(); return _ob.apply(this, arguments); };
      window.addEventListener('pagehide', () => onlineLeave());
    })();
