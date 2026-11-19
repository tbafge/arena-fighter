    // ============================================================================
    // 2. ISOMETRIC PROJECTION ENGINE & ARENA CONSTANTS
    // ============================================================================
    const COS30 = Math.cos(Math.PI / 6); // ~0.8660254
    const SIN30 = 0.5;
    const Z_SCALE = 0.85;
    const ARENA_RADIUS = 750;
    const SHRINE_HALF_W = 800; // Rectangular Shrine Arena Half-Width (X: -800..800)
    const SHRINE_HALF_H = 620; // Rectangular Shrine Arena Half-Height (Y: -620..620)

    function toIso(x, y, z = 0) {
      return {
        isoX: (x - y) * COS30,
        isoY: (x + y) * SIN30 - z * Z_SCALE
      };
    }

    function fromIsoFloor(isoX, isoY) {
      const a = isoX / COS30;
      const b = isoY / SIN30;
      return {
        x: (a + b) * 0.5,
        y: (b - a) * 0.5
      };
    }

