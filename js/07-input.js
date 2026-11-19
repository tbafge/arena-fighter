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

    const canvas = document.getElementById('gameCanvas');

    canvas.addEventListener('mousemove', (e) => {
      mouse.screenX = e.clientX;
      mouse.screenY = e.clientY;
    });

    canvas.addEventListener('mousedown', (e) => {
      if (gameState !== 'PLAYING') return;
      if (e.button === 0) {
        mouse.leftDown = true;
        triggerPlayerAction(0, 'ATTACK');
      } else if (e.button === 2) {
        mouse.rightDown = true;
        triggerPlayerAction(0, 'GUARD');
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) mouse.leftDown = false;
      if (e.button === 2) mouse.rightDown = false;
    });

    function handleDiscreteKeyPress(code) {
      if (gameState !== 'PLAYING') return;

      // Player 1 discrete triggers
      if (code === 'KeyQ') triggerPlayerAction(0, 'SPECIAL');
      if (code === 'KeyE') triggerPlayerAction(0, 'HEAVY_LAUNCH');
      if (code === 'KeyX') triggerPlayerAction(0, 'COMBO_BREAK');
      if (code === 'KeyC') triggerPlayerAction(0, 'THROW'); // universal throw: breaks Guard / Parry
      if (code === 'KeyR') triggerPlayerAction(0, 'ULTIMATE'); // Guard/Parry is RMB only
      if (code === 'ShiftLeft') triggerPlayerAction(0, 'DASH');
      if (code === 'Space') triggerPlayerAction(0, 'JUMP');

      // Player 1 directional input toward launched target also triggers Chase Pursuit
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(code)) {
        checkDirectionalChaseOrWallTech(0);
      }
    }

    function getMoveVector(slot) {
      let dx = 0, dy = 0;
      if (slot === 0) {
        // Screen-space WASD mapped cleanly into isometric world axes
        let sx = 0, sy = 0;
        if (keys['KeyW']) sy -= 1;
        if (keys['KeyS']) sy += 1;
        if (keys['KeyA']) sx -= 1;
        if (keys['KeyD']) sx += 1;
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
