    // ============================================================================
    // 17. ACCOUNTS (name + PIN) — the hosted site only (server/accounts.js)
    //   Required on the hosted game: a login screen covers the title until you create an account or log in.
    //   The browser keeps a login token (localStorage 'afge_token'); clearing it just means logging in again.
    //   While logged in, the SERVER owns coins, owned items, gacha pity, Shapes Land progress, trials and saved
    //   fighters: shop purchases, gacha draws and payouts are requests to it, and nothing is saved locally.
    //   Creating an account imports this browser's local save ONCE ('afge_imported' marks it as used).
    //   Without a server (claude.ai preview, a file on disk) the game keeps its local save as before.
    // ============================================================================
    const ACCT_TOKEN_KEY = 'afge_token', ACCT_IMPORTED_KEY = 'afge_imported';
    const acct = { token: null, name: null, active: false, busy: false, mode: 'create', battleHtml: null, saveTimer: null };
    function acctEnabled() { return typeof onlineAvailable === 'function' && onlineAvailable(); }
    function acctActive() { return acct.active; }
    function _lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function _lsSet(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* storage blocked */ } }

    const ACCT_ERRORS = {
      'network': "Can't reach the server. Check your internet",
      'server': 'Server error, try again',
      'bad-name': 'Names need 3 to 16 letters or numbers',
      'bad-pin': 'The PIN must be 4 to 6 digits',
      'name-taken': 'That name is taken. Pick another one (or log in)',
      'wrong-pin': 'Wrong PIN',
      'no-account': 'No account with that name. Create it first',
      'locked': 'Too many wrong PINs. Wait a few minutes',
      'too-many': 'Too many new accounts from here. Try later',
      'coins': 'Not enough coins',
      'owned': 'You already own that',
      'too-fast': 'Too fast, try again in a moment',
      'auth': 'Logged out. Please log in again'
    };
    const acctErrText = code => ACCT_ERRORS[code] || ACCT_ERRORS.server;

    async function acctCall(path, body, keepalive) {
      try {
        const headers = { 'content-type': 'application/json' };
        if (acct.token) headers.Authorization = 'Bearer ' + acct.token;
        const r = await fetch(path, { method: body === undefined ? 'GET' : 'POST', headers, body: body === undefined ? undefined : JSON.stringify(body), keepalive: !!keepalive });
        const j = await r.json().catch(() => ({ error: 'server' }));
        if (!r.ok && !j.error) j.error = 'server';
        if (j.error === 'auth' && acct.active) acctLoggedOut();
        return j;
      } catch (e) { return { error: 'network' }; }
    }

    // ---------- server profile -> the game ----------
    function acctApplyProfile(p, withFighters) {
      if (!p) return;
      pveCoins = Math.max(0, p.coins | 0);
      pveCleared = Object.assign({}, (p.pve && p.pve.cleared) || {});
      shopOwned = new Set(Array.isArray(p.owned) ? p.owned : []);
      if (p.gacha) gachaState = gachaCleanState(p.gacha);
      trials.done = Object.assign({}, p.trials || {});
      if (withFighters && p.fighters) loadProfile(p.fighters);
      acctLockName();
      if (shopSanitizeYou() || withFighters) turntableDummy.applyConfig(fighterConfigs[0]);
      updateCoinBadges();
    }
    // this browser's progress (loaded from localStorage at startup), sent once when creating an account
    function acctLocalImport() {
      const fighters = { v: 1, fighters: fighterConfigs };
      if (_lsGet(ACCT_IMPORTED_KEY)) return { fighters };
      return { coins: pveCoins, owned: [...shopOwned], gacha: gachaState, pve: { cleared: pveCleared }, trials: trials.done, fighters };
    }

    // ---------- your fighter's name = your account name (not editable in Customize while logged in) ----------
    function acctLockName() {
      if (!acct.active || !acct.name) return;
      const n = acct.name.toUpperCase().slice(0, 24);
      if (fighterConfigs[0].name !== n) { fighterConfigs[0].name = n; if (fighterPool[0]) fighterPool[0].applyConfig(fighterConfigs[0]); }
    }
    (function () {
      const render = renderForgeUI;
      renderForgeUI = function () {
        acctLockName();
        const r = render.apply(this, arguments);
        const nameIn = document.getElementById('fighterNameInput');
        if (nameIn) {
          const locked = acct.active && currentForgeTab === 0;
          nameIn.readOnly = locked;
          nameIn.classList.toggle('locked', locked);
          nameIn.title = locked ? 'Your name is your account name' : '';
          if (locked) nameIn.value = fighterConfigs[0].name;
        }
        return r;
      };
      const update = updateFighterConfig;
      updateFighterConfig = function (key) {
        if (key === 'name' && acct.active && currentForgeTab === 0) { acctLockName(); return; }
        return update.apply(this, arguments);
      };
    })();

    // ---------- while logged in: saves go to the server, never to localStorage ----------
    (function () {
      for (const fn of ['pveSave', 'shopSaveOwned', 'gachaSaveState']) {
        const local = window[fn];
        window[fn] = function () { if (!acct.active) return local.apply(this, arguments); };
      }
      const localProfile = saveProfile;
      saveProfile = function (now) {
        if (!acct.active) return localProfile(now);
        if (now) { clearTimeout(acct.saveTimer); acct.saveTimer = null; acctCall('/api/account/save', { fighters: { v: 1, fighters: fighterConfigs } }, true); return; }
        if (!acct.saveTimer) acct.saveTimer = setTimeout(() => { acct.saveTimer = null; acctCall('/api/account/save', { fighters: { v: 1, fighters: fighterConfigs } }); }, 1500);
      };
      window.addEventListener('pagehide', () => { if (acct.active && acct.saveTimer) saveProfile(true); });
      const localTrials = trialsSaveDone;
      trialsSaveDone = function () { if (!acct.active) return localTrials(); acctCall('/api/account/save', { trials: trials.done }); };
    })();

    // ---------- shop / gacha / payouts ----------
    async function acctBuy(id) {
      if (acct.busy) return false;
      acct.busy = true;
      const r = await acctCall('/api/shop/buy', { id });
      acct.busy = false;
      if (r.error) { onlineToast('⚠️ ' + tr(acctErrText(r.error))); return false; }
      acctApplyProfile(r.profile);
      return true;
    }
    async function acctPick(kind, id) {
      if (acct.busy) return false;
      acct.busy = true;
      const r = await acctCall('/api/gacha/pick', { kind, id });
      acct.busy = false;
      if (r.error) { onlineToast('⚠️ ' + tr(acctErrText(r.error))); return false; }
      acctApplyProfile(r.profile);
      return true;
    }
    async function acctDraw(n, wheel) {
      acct.busy = true; renderGachaPanel();
      const r = await acctCall('/api/gacha/draw', { n, wheel });
      acct.busy = false;
      if (r.error) { onlineToast('⚠️ ' + tr(acctErrText(r.error))); return null; }
      acctApplyProfile(r.profile);
      return r.results.map(gachaDescribe);
    }
    function acctBattleHtml(win, r) {
      const label = win ? 'victory' : 'good fight';
      if (r.error) return `+0 🪙 <small>${r.error === 'too-fast' ? 'no coins: match too short' : 'coins not saved: ' + acctErrText(r.error)}</small>`;
      if (r.capped) return `+0 🪙 <small>daily coin limit reached · wallet ${pveCoins.toLocaleString()}</small>`;
      return `+${r.coins} 🪙 <small>${label} · wallet ${pveCoins.toLocaleString()}</small>`;
    }
    async function acctPayBattle(win) {
      acct.battleHtml = null;
      const key = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      const r = await acctCall('/api/pay/battle', { win: !!win, key });
      if (r.profile) acctApplyProfile(r.profile);
      acct.battleHtml = acctBattleHtml(win, r);
      const mc = document.getElementById('victoryCoins'), modal = document.getElementById('victoryModal');
      if (mc && modal && !modal.classList.contains('hidden')) mc.innerHTML = acct.battleHtml;
    }
    async function acctPayPve(stage, clear, coins, extra) {
      const run = pveRun;
      const r = await acctCall('/api/pay/pve', Object.assign({ stage, clear: !!clear, coins }, extra || {}));
      if (r.profile) acctApplyProfile(r.profile);
      if (!run || !run.result) return;
      if (r.result) Object.assign(run.result, { bonus: r.result.bonus, first: r.result.first, firstClear: r.result.firstClear, total: r.result.total, before: r.result.before, after: r.result.after });
      else Object.assign(run.result, { total: 0, after: run.result.before, bonus: 0, first: 0 });
      const el = document.getElementById('pveResults');
      if (run === pveRun && el && getComputedStyle(el).display !== 'none' && !el.classList.contains('hidden')) renderPveResults();
    }

    // ---------- login screen ----------
    function acctInjectUI() {
      if (document.getElementById('acctOverlay')) return;
      const st = document.createElement('style');
      st.textContent = `
        #acctOverlay { position: fixed; inset: 0; z-index: 9000; display: flex; align-items: center; justify-content: center; padding: 16px;
          background: radial-gradient(ellipse at 50% 30%, rgba(76,29,149,.55), rgba(5,3,15,.94) 70%); backdrop-filter: blur(3px); font-family: inherit; }
        #acctOverlay.off { display: none; }
        .acct-card { width: min(380px, 100%); background: linear-gradient(180deg, #1c1433, #120c22); border: 1px solid rgba(250,204,21,.35);
          border-radius: 18px; padding: 26px 24px 20px; box-shadow: 0 20px 60px rgba(0,0,0,.6), 0 0 0 1px rgba(255,255,255,.04) inset; color: #ede9fe; text-align: center; }
        .acct-card h2 { font-size: 22px; font-weight: 900; letter-spacing: .04em; color: #fde68a; margin: 4px 0 2px; }
        .acct-sub { font-size: 13px; color: #a5a1c4; margin-bottom: 16px; }
        .acct-tabs { display: flex; gap: 6px; background: rgba(0,0,0,.3); padding: 4px; border-radius: 12px; margin-bottom: 14px; }
        .acct-tabs button { flex: 1; background: transparent; border: 0; padding: 8px 0; border-radius: 9px; font-weight: 800; font-size: 13px; color: #a5a1c4; }
        .acct-tabs button.on { background: #fbbf24; color: #1c1433; }
        .acct-card label { display: block; text-align: left; font-size: 12px; font-weight: 800; color: #c4b5fd; letter-spacing: .06em; margin: 10px 0 4px; }
        .acct-card input { width: 100%; padding: 11px 12px; border-radius: 10px; background: #0b0717; border: 1px solid #3b2d63; color: #fff; font-size: 16px; outline: none; }
        .acct-card input:focus { border-color: #fbbf24; }
        #acctPin:not(:placeholder-shown) { letter-spacing: .4em; }
        #acctGo { width: 100%; border: 0; margin-top: 16px; padding: 12px 0; border-radius: 12px; font-weight: 900; font-size: 15px; letter-spacing: .05em;
          background: linear-gradient(180deg, #fcd34d, #f59e0b); color: #1c1433; }
        #acctGo:disabled { opacity: .55; }
        #acctErr { min-height: 18px; margin-top: 10px; font-size: 13px; font-weight: 700; color: #fca5a5; }
        .acct-note { font-size: 12px; color: #8f8ab0; line-height: 1.45; margin-top: 6px; }
        .acct-note b { color: #fde68a; }
        #acctMsg { padding: 18px 0 6px; font-size: 15px; color: #ddd6fe; }
        #acctMsg button { border: 0; margin-top: 14px; padding: 9px 22px; border-radius: 10px; background: #fbbf24; color: #1c1433; font-weight: 900; }
        .acct-lang { margin-top: 14px; }
        #acctChip { max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        #acctChip.confirm { background: #b91c1c; color: #fff; }`;
      document.head.appendChild(st);
      const ov = document.createElement('div');
      ov.id = 'acctOverlay';
      ov.innerHTML = `
        <div class="acct-card">
          <div style="font-size:34px">⚔️</div>
          <h2 style="margin-bottom:16px">Welcome</h2>
          <div id="acctForm">
            <div class="acct-tabs"><button id="acctTabCreate" onclick="acctSetMode('create')">New account</button><button id="acctTabLogin" onclick="acctSetMode('login')">Log in</button></div>
            <label for="acctName">NAME</label>
            <input id="acctName" maxlength="16" autocomplete="username" spellcheck="false" placeholder="Your name">
            <label for="acctPin">PIN</label>
            <input id="acctPin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="current-password" placeholder="PIN (4 to 6 digits)">
            <button id="acctGo" onclick="acctSubmit()">Create account</button>
            <div id="acctErr"></div>
            <div class="acct-note" id="acctNote"></div>
          </div>
          <div id="acctMsg"></div>
          <div class="acct-lang"><button onclick="toggleGameLang()" class="lang-btn title-chip">🌐 EN</button></div>
        </div>`;
      document.body.appendChild(ov);
      document.querySelectorAll('.lang-btn').forEach(b => { b.textContent = gameLang === 'es' ? '🌐 ES' : '🌐 EN'; });
      document.getElementById('acctPin').addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6); });
      // while the login screen is up, the game behind it gets no keys (typing a name must not trigger hotkeys)
      for (const type of ['keydown', 'keyup']) {
        window.addEventListener(type, e => {
          if (!acctOverlayOpen()) return;
          e.stopImmediatePropagation();
          if (type === 'keydown' && e.key === 'Enter' && document.getElementById('acctForm').style.display !== 'none') acctSubmit();
        }, true);
      }
    }
    function acctOverlayOpen() { const ov = document.getElementById('acctOverlay'); return !!ov && !ov.classList.contains('off'); }
    function acctShow(state, msg) { // state: 'form' | 'msg' | 'off'
      acctInjectUI();
      const ov = document.getElementById('acctOverlay');
      ov.classList.toggle('off', state === 'off');
      document.getElementById('acctForm').style.display = state === 'form' ? '' : 'none';
      const m = document.getElementById('acctMsg');
      m.style.display = state === 'msg' ? '' : 'none';
      if (state === 'msg') m.innerHTML = msg;
      if (state === 'form') { acctSetMode(acct.mode); setTimeout(() => { const n = document.getElementById('acctName'); if (n) (n.value ? document.getElementById('acctPin') : n).focus(); }, 50); }
    }
    function acctSetMode(mode) {
      acct.mode = mode;
      document.getElementById('acctTabCreate').classList.toggle('on', mode === 'create');
      document.getElementById('acctTabLogin').classList.toggle('on', mode === 'login');
      document.getElementById('acctGo').textContent = mode === 'create' ? 'Create account' : 'Log in';
      document.getElementById('acctPin').autocomplete = mode === 'create' ? 'new-password' : 'current-password';
      document.getElementById('acctErr').textContent = '';
      const hasLocal = !_lsGet(ACCT_IMPORTED_KEY) && (pveCoins > 0 || shopOwned.size > 0 || Object.keys(pveCleared).length > 0);
      document.getElementById('acctNote').innerHTML = mode === 'create'
        ? `<b>Write your PIN down.</b> Your name + PIN is how you get your progress back on any PC.` + (hasLocal ? `<br>This browser's progress comes with you into the new account.` : '')
        : `Same name + PIN as on your other PC. Forgot your PIN? Ask the game's owner to reset it.`;
    }
    async function acctSubmit() {
      if (acct.busy) return;
      const name = document.getElementById('acctName').value.trim().replace(/\s+/g, ' ');
      const pin = document.getElementById('acctPin').value;
      const err = document.getElementById('acctErr'), go = document.getElementById('acctGo');
      if (!/^[A-Za-z0-9 _.\-]{3,16}$/.test(name)) { err.textContent = acctErrText('bad-name'); return; }
      if (!/^[0-9]{4,6}$/.test(pin)) { err.textContent = acctErrText('bad-pin'); return; }
      acct.busy = true; go.disabled = true; err.textContent = '';
      const create = acct.mode === 'create';
      const r = await acctCall(create ? '/api/account/create' : '/api/account/login', create ? { name, pin, import: acctLocalImport() } : { name, pin });
      acct.busy = false; go.disabled = false;
      if (r.error) {
        err.textContent = r.error === 'locked' && r.retryIn ? `Too many wrong PINs. Wait ${Math.ceil(r.retryIn / 60)} min` : acctErrText(r.error);
        if (r.error === 'wrong-pin') document.getElementById('acctPin').value = '';
        return;
      }
      if (create) _lsSet(ACCT_IMPORTED_KEY, '1');
      acctLoggedIn(r.token, r.profile);
    }
    function acctLoggedIn(token, profile) {
      acct.token = token; acct.name = profile.name; acct.active = true;
      _lsSet(ACCT_TOKEN_KEY, token);
      acctApplyProfile(profile, true);
      if (!profile.fighters) saveProfile(true); // a new account with no saved fighters keeps the current ones
      acctShow('off');
      acctUpdateChip();
      if (typeof renderForgeUI === 'function' && uiScreen === 'FORGE') renderForgeUI();
    }
    function acctLoggedOut() { // the server no longer knows this token (PIN reset, too many browsers): log in again
      acct.active = false; acct.token = null;
      _lsSet(ACCT_TOKEN_KEY, null);
      location.reload();
    }
    function acctUpdateChip() {
      let chip = document.getElementById('acctChip');
      if (!chip) {
        const bar = document.querySelector('.title-topbar-right');
        if (!bar) return;
        chip = document.createElement('button');
        chip.id = 'acctChip'; chip.className = 'title-chip'; chip.title = 'Your account (click to log out)';
        chip.onclick = acctChipClick;
        bar.insertBefore(chip, bar.firstChild);
      }
      chip.classList.remove('confirm');
      chip.textContent = '👤 ' + acct.name;
    }
    function acctChipClick() {
      const chip = document.getElementById('acctChip');
      if (!chip.classList.contains('confirm')) {
        chip.classList.add('confirm'); chip.textContent = 'Log out?';
        clearTimeout(chip._t); chip._t = setTimeout(acctUpdateChip, 2600);
        return;
      }
      if (acct.saveTimer) saveProfile(true);
      acctCall('/api/account/logout', {}, true);
      acct.active = false;
      _lsSet(ACCT_TOKEN_KEY, null);
      setTimeout(() => location.reload(), 150);
    }

    async function acctBoot() {
      if (!acctEnabled()) return; // no server: local save, no accounts
      const token = _lsGet(ACCT_TOKEN_KEY);
      if (!token) { acctShow('form'); return; }
      acctShow('msg', 'Connecting…');
      acct.token = token;
      const r = await acctCall('/api/account/me');
      if (r.profile) { acctLoggedIn(token, r.profile); return; }
      if (r.error === 'auth') { acct.token = null; _lsSet(ACCT_TOKEN_KEY, null); acct.mode = 'login'; acctShow('form'); return; }
      acct.token = null;
      acctShow('msg', `${acctErrText(r.error)}<br><button onclick="acctBoot()">Retry</button>`);
    }
    (function () {
      const boot = window.onload;
      window.onload = function () { if (boot) boot.apply(this, arguments); acctBoot(); };
    })();
