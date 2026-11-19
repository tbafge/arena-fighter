    // ============================================================================
    // 13F. DEVICE GATE: the game is for desktop (keyboard + mouse; console browsers later).
    //   - Phones / tablets (user agent, iPadOS, touch-only pointer): "Desktop only" screen.
    //   - Any window that is too small or in portrait (also catches DevTools device emulation, whatever
    //     user agent it reports): "Window too small" screen until it is made bigger.
    //   Checked at load and again on every resize / orientation / pointer change.
    //   Xbox / PlayStation browsers count as desktop. ?desktop in the URL bypasses everything (testing).
    // ============================================================================
    const GATE_MIN_W = 800, GATE_MIN_H = 480;
    function isUnsupportedDevice() {
      try {
        if (/[?&]desktop\b/.test(location.search)) return false;
        const ua = navigator.userAgent || '';
        if (/Xbox|PlayStation/i.test(ua)) return false;
        if (/Android|iPhone|iPad|iPod|Mobile|Silk|Kindle|BlackBerry|Opera Mini|IEMobile/i.test(ua)) return true;
        if (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) return true; // iPadOS reports itself as a Mac
        // touch-only device without any mouse / trackpad
        return window.matchMedia('(pointer: coarse)').matches && !window.matchMedia('(any-pointer: fine)').matches;
      } catch (e) { return false; }
    }
    function gateReason() {
      if (/[?&]desktop\b/.test(location.search)) return null;
      if (isUnsupportedDevice()) return 'DEVICE';
      const w = window.innerWidth, h = window.innerHeight;
      if (w < GATE_MIN_W || h < GATE_MIN_H || h > w * 1.05) return 'WINDOW';
      return null;
    }
    let gateStarted = false;
    function applyGate() {
      const reason = gateReason();
      const el = document.getElementById('unsupportedScreen');
      if (!el) return reason;
      el.classList.toggle('on', !!reason);
      el.dataset.reason = reason || '';
      const h = document.getElementById('usHead'), m = document.getElementById('usMsg');
      if (reason === 'DEVICE') {
        h.textContent = 'Desktop only';
        m.textContent = "This game is played with a keyboard and mouse, so phones and tablets aren't supported. Open this link on a computer to play.";
      } else if (reason === 'WINDOW') {
        h.textContent = 'Window too small';
        m.textContent = `This game is made for desktop screens. Make the browser window bigger (at least ${GATE_MIN_W} × ${GATE_MIN_H}, landscape) to play.`;
      }
      return reason;
    }
    (function () {
      const _onload = window.onload;
      window.onload = function () {
        const reason = applyGate();
        if (reason === 'DEVICE') { hideAllScreens(); return; } // never start on a phone / tablet
        gateStarted = true;
        _onload && _onload.apply(this, arguments);
      };
      const recheck = () => {
        const reason = applyGate();
        // a window that grew back from a phone-sized emulation starts the game if it never started
        if (!reason && !gateStarted && document.readyState === 'complete') { gateStarted = true; _onload && _onload(); }
      };
      window.addEventListener('resize', recheck);
      window.addEventListener('orientationchange', recheck);
      try { window.matchMedia('(pointer: coarse)').addEventListener('change', recheck); } catch (e) { /* old browsers */ }
    })();
