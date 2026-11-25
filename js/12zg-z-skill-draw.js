    // ============================================================================
    // 12ZG. Z SKILL DRAWING HOOK (loaded after the fighter drawing code)
    // ============================================================================
    (function () {
      // Hammer Toss: the hammer leaves Miko's hand while it flies (the drawing code checks this)
      const _dr = drawDonghuaFighter;
      drawDonghuaFighter = function (ctx, f) {
        const prev = _zDrawing; _zDrawing = f;
        try { return _dr.apply(this, arguments); } finally { _zDrawing = prev; }
      };
    })();
