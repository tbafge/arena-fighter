    // ============================================================================
    // 7. INPUT HANDLING (MOUSE 360° FLOOR RETICLE + KEYBOARD, SINGLE PLAYER)
    // ============================================================================
    const keys = {};
    const mouse = {
      screenX: window.innerWidth * 0.5,
      screenY: window.innerHeight * 0.5,
      worldX: 0,
      worldY: 0,
      leftDown: false,
      rightDown: false
    };

    // ---- Per-frame input records (determinism / online, ONLINE_PLAN.md section 4) ----
    // The simulation never reads the keyboard or mouse directly. Every fighter slot has an input record for the
    // current frame; the local keyboard + mouse only FILL the local player's record at the start of each sim step
    // (simGatherLocalInput), and online the other human slots' records will come from the network.
    //   move : WASD bits (screen directions)       ax, ay : aim point on the floor (world units, integers)
    //   held : buttons held this frame             press  : buttons pressed since the previous frame
    const IN_W = 1, IN_A = 2, IN_S = 4, IN_D = 8;
    const IN_HELD_Q = 1, IN_HELD_LMB = 2, IN_HELD_RMB = 4;
    // press bits, dispatched in this fixed order every frame
    const IN_PRESS_ACTIONS = ['ATTACK', 'GUARD', 'SPECIAL', 'HEAVY_LAUNCH', 'COMBO_BREAK', 'THROW', 'ULTIMATE', 'DASH', 'JUMP', 'SKILL2'];
    const IN_PRESS_DIR = 1 << IN_PRESS_ACTIONS.length; // a WASD key went down (Chase Pursuit / wall tech)
    function emptyInput() { return { move: 0, ax: 0, ay: 0, held: 0, press: 0 }; }
    const simInputs = [emptyInput(), emptyInput(), emptyInput(), emptyInput()];
    let localSlot = 0;                        // which fighter this computer controls
    const simHuman = [true, false, false, false]; // slots driven by input records (the rest are bots)
    function isHuman(f) { return !!simHuman[f.slot]; }
    let _localPress = 0;                      // presses collected by the event handlers since the last sim step

    function _pressBit(action) { return 1 << IN_PRESS_ACTIONS.indexOf(action); }
    const _KEY_ACTIONS = { KeyZ: 'SKILL2', KeyQ: 'SPECIAL', KeyE: 'HEAVY_LAUNCH', KeyX: 'COMBO_BREAK', KeyC: 'THROW', KeyR: 'ULTIMATE', ShiftLeft: 'DASH', Space: 'JUMP' };

    // Start of every sim step: build the local player's record for this frame
    function simGatherLocalInput() {
      const r = simInputs[localSlot];
      r.move = (keys['KeyW'] ? IN_W : 0) | (keys['KeyA'] ? IN_A : 0) | (keys['KeyS'] ? IN_S : 0) | (keys['KeyD'] ? IN_D : 0);
      r.ax = Math.round(mouse.worldX); r.ay = Math.round(mouse.worldY);
      r.held = (keys['KeyQ'] ? IN_HELD_Q : 0) | (mouse.leftDown ? IN_HELD_LMB : 0) | (mouse.rightDown ? IN_HELD_RMB : 0);
      r.press = _localPress;
      _localPress = 0;
    }
    // ...then fire the presses of every human slot, in slot order and a fixed action order
    function simDispatchPresses() {
      if (gameState !== 'PLAYING') return;
      for (let slot = 0; slot < 4; slot++) {
        if (!simHuman[slot] || !fighters[slot]) continue;
        const p = simInputs[slot].press;
        if (!p) continue;
        for (let i = 0; i < IN_PRESS_ACTIONS.length; i++) if (p & (1 << i)) triggerPlayerAction(slot, IN_PRESS_ACTIONS[i]);
        if (p & IN_PRESS_DIR) checkDirectionalChaseOrWallTech(slot);
      }
    }

    window.addEventListener('keydown', (e) => {
      const code = e.code;
      if (!keys[code]) {
        keys[code] = true;
        handleDiscreteKeyPress(code);
      }
      if (code === 'Space' && gameState === 'PLAYING') {
        e.preventDefault();
      }
    });

    window.addEventListener('keyup', (e) => {
      keys[e.code] = false;
    });
    // Alt-tab / switching tabs: the browser never sends the key-up, so let go of everything (no fighter walking on
    // by itself, no guard stuck on)
    function releaseAllInputs() {
      for (const k in keys) keys[k] = false;
      mouse.leftDown = false; mouse.rightDown = false;
    }
    window.addEventListener('blur', releaseAllInputs);
    document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAllInputs(); });

    const canvas = document.getElementById('gameCanvas');

    canvas.addEventListener('mousemove', (e) => {
      mouse.screenX = e.clientX;
      mouse.screenY = e.clientY;
    });

    canvas.addEventListener('mousedown', (e) => {
      if (gameState !== 'PLAYING') return;
      if (e.button === 0) {
        mouse.leftDown = true;
        _localPress |= _pressBit('ATTACK');
      } else if (e.button === 2) {
        mouse.rightDown = true;
        _localPress |= _pressBit('GUARD');
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) mouse.leftDown = false;
      if (e.button === 2) mouse.rightDown = false;
    });

    function handleDiscreteKeyPress(code) {
      if (gameState !== 'PLAYING') return;
      if (_KEY_ACTIONS[code]) _localPress |= _pressBit(_KEY_ACTIONS[code]);
      // a direction toward a launched target also triggers Chase Pursuit
      if (code === 'KeyW' || code === 'KeyA' || code === 'KeyS' || code === 'KeyD') _localPress |= IN_PRESS_DIR;
    }

    function getMoveVector(slot) {
      let dx = 0, dy = 0;
      if (simHuman[slot]) {
        // Screen-space WASD mapped cleanly into isometric world axes
        const m = simInputs[slot].move;
        let sx = 0, sy = 0;
        if (m & IN_W) sy -= 1;
        if (m & IN_S) sy += 1;
        if (m & IN_A) sx -= 1;
        if (m & IN_D) sx += 1;
        if (sx !== 0 || sy !== 0) {
          // Convert screen direction to isometric floor direction
          dx = sx * COS30 + sy * SIN30;
          dy = -sx * COS30 + sy * SIN30;
        }
      }
      const len = Math.hypot(dx, dy);
      if (len > 0.001) {
        return { x: dx / len, y: dy / len, active: true };
      }
      return { x: 0, y: 0, active: false };
    }
