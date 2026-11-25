    // ============================================================================
    // 16B. NEW VERSION CHECK (hosted site only): build.py writes dist/site/version.json with GAME_VERSION. The game
    //   fetches it as soon as the page opens, every 60 s, and whenever the tab comes back into focus. If the deployed version differs
    //   from the one running here, a full-screen "New version available · Reload" screen appears (same look as the
    //   "Window too small" one). It waits until you are out of a fight (never pops up mid-match).
    // ============================================================================
    const versionCheck = { latest: null, shown: false };
    async function checkGameVersion() {
      if (typeof onlineAvailable !== 'function' || !onlineAvailable()) return; // claude.ai preview / file: nothing to compare
      try {
        const r = await fetch('/version.json?t=' + Date.now(), { cache: 'no-store' });
        if (!r.ok) return;
        const v = (await r.json()).version;
        if (typeof v === 'string' && v && v !== GAME_VERSION) {
          versionCheck.latest = v; // always the newest deployed version, also while the screen is already up
          const vv = document.getElementById('vsVers');
          if (versionCheck.shown && vv) vv.textContent = `You have v${GAME_VERSION} · new: v${v}`;
        }
      } catch (e) { /* offline: try again later */ }
      showVersionScreenIfIdle();
    }
    // Reload straight into the newest page: ask the server what's live right now, then load the page with that version
    // in the address so no cache along the way can hand back an older copy (keeps the other address options, e.g. ?desktop).
    async function versionReload() {
      let v = versionCheck.latest || '';
      try { const r = await fetch('/version.json?t=' + Date.now(), { cache: 'no-store' }); if (r.ok) v = (await r.json()).version || v; } catch (e) {}
      const u = new URL(location.href); u.searchParams.set('v', v || Date.now()); u.hash = '';
      location.replace(u.toString());
    }
    function versionScreenBusy() { // don't interrupt a fight in progress
      return typeof uiScreen !== 'undefined' && uiScreen === 'MATCH' && typeof gameState !== 'undefined' && gameState !== 'MATCH_OVER';
    }
    function showVersionScreenIfIdle() {
      if (!versionCheck.latest || versionCheck.shown || versionScreenBusy()) return;
      versionCheck.shown = true;
      const el = document.getElementById('versionScreen');
      if (!el) return;
      document.getElementById('vsVers').textContent = `You have v${GAME_VERSION} · new: v${versionCheck.latest}`;
      el.classList.add('on');
    }
    (function () {
      checkGameVersion(); // right away on opening the page (the fetch runs while the rest loads)
      setInterval(checkGameVersion, 60000);
      setInterval(showVersionScreenIfIdle, 2000); // found mid-match: show it once the match is over
      document.addEventListener('visibilitychange', () => { if (!document.hidden) checkGameVersion(); });
      window.addEventListener('focus', checkGameVersion);
      // a room refusing us for a different version also triggers a check
      if (typeof onlineToast === 'function') {
        const toast = onlineToast;
        onlineToast = function (text) { const r = toast.apply(this, arguments); if (/v\d/.test(String(text))) checkGameVersion(); return r; };
      }
    })();
