    // ============================================================================
    // 00V. GAME VERSION
    //   Bump GAME_VERSION on every release (live push). Shown on the title screen; the online lobby will send it
    //   when joining a room and refuse matches between different versions (rollback needs identical code).
    // ============================================================================
    const GAME_VERSION = '0.99';
    document.addEventListener('DOMContentLoaded', () => {
      const el = document.getElementById('gameVersion');
      if (el) el.textContent = 'v' + GAME_VERSION;
    });
