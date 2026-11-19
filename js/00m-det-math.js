    // ============================================================================
    // 00M. DETERMINISTIC MATH (online step 1)
    //   Math.sin / cos / atan2 / hypot are "implementation-approximated" in JavaScript: two browsers (or two
    //   versions of one) may return results that differ in the last bit, and rollback netcode needs every
    //   computer to produce the exact same match. These are ports of the standard fdlibm algorithms using only
    //   + - * / and sqrt, which IEEE-754 makes bit-exact everywhere.
    //   withDetMath(fn) swaps them into Math while fn runs (sim steps + match setup, see 14z); drawing keeps the
    //   native (faster) versions.
    // ============================================================================
    const _PIO2_1 = 1.57079632673412561417e+00, _PIO2_1T = 6.07710050650619224932e-11,
      _PIO2_2 = 6.07710050630396597660e-11, _PIO2_2T = 2.02226624879595063154e-21, _INVPIO2 = 6.36619772367581382433e-01;
    let _rem0 = 0, _rem1 = 0;
    // x = n * pi/2 + (_rem0 + _rem1); returns n (Cody-Waite, 2 rounds: accurate for |x| up to ~1e9)
    function _remPio2(x) {
      const n = Math.floor(x * _INVPIO2 + 0.5);
      let r = x - n * _PIO2_1, w = n * _PIO2_1T;
      const t = r;
      w = n * _PIO2_2; r = t - w;
      w = n * _PIO2_2T - ((t - r) - w);
      _rem0 = r - w; _rem1 = (r - _rem0) - w;
      return n;
    }
    function _kSin(x, y, iy) {
      const z = x * x, v = z * x;
      const r = 8.33333333332248946124e-03 + z * (-1.98412698298579493134e-04 + z * (2.75573137070700676789e-06 +
        z * (-2.50507602534068634195e-08 + z * 1.58969099521155010221e-10)));
      if (iy === 0) return x + v * (-1.66666666666666324348e-01 + z * r);
      return x - ((z * (0.5 * y - v * r) - y) - v * -1.66666666666666324348e-01);
    }
    function _kCos(x, y) {
      const z = x * x;
      const r = z * (4.16666666666666019037e-02 + z * (-1.38888888888741095749e-03 + z * (2.48015872894767294178e-05 +
        z * (-2.75573143513906633035e-07 + z * (2.08757232129817482790e-09 + z * -1.13596475577881948265e-11)))));
      const hz = 0.5 * z, w = 1 - hz;
      return w + (((1 - w) - hz) + (z * r - x * y));
    }
    function detSin(x) {
      if (!(x - x === 0)) return NaN; // NaN / +-Infinity
      if (Math.abs(x) <= 0.7853981633974483) return _kSin(x, 0, 0);
      const n = _remPio2(x) & 3;
      if (n === 0) return _kSin(_rem0, _rem1, 1);
      if (n === 1) return _kCos(_rem0, _rem1);
      if (n === 2) return -_kSin(_rem0, _rem1, 1);
      return -_kCos(_rem0, _rem1);
    }
    function detCos(x) {
      if (!(x - x === 0)) return NaN;
      if (Math.abs(x) <= 0.7853981633974483) return _kCos(x, 0);
      const n = _remPio2(x) & 3;
      if (n === 0) return _kCos(_rem0, _rem1);
      if (n === 1) return -_kSin(_rem0, _rem1, 1);
      if (n === 2) return -_kCos(_rem0, _rem1);
      return _kSin(_rem0, _rem1, 1);
    }
    const _ATANHI = [4.63647609000806093515e-01, 7.85398163397448278999e-01, 9.82793723247329054082e-01, 1.57079632679489655800e+00];
    const _ATANLO = [2.26987774529616870924e-17, 3.06161699786838301793e-17, 1.39033110312309984516e-17, 6.12323399573676603587e-17];
    const _AT = [3.33333333333329318027e-01, -1.99999999998764832476e-01, 1.42857142725034663711e-01, -1.11111104054623557880e-01,
      9.09088713343650656196e-02, -7.69187620504482999495e-02, 6.66107313738753120669e-02, -5.83357013379057348645e-02,
      4.97687799461593236017e-02, -3.65315727442169155270e-02, 1.62858201153657823623e-02];
    function detAtan(x) {
      if (x !== x) return NaN;
      const neg = x < 0;
      let ax = neg ? -x : x, id;
      if (ax >= 7.378697629483821e19) return neg ? -(_ATANHI[3] + _ATANLO[3]) : _ATANHI[3] + _ATANLO[3]; // 2^66
      if (ax < 0.4375) {
        if (ax < 7.450580596923828e-9) return x; // 2^-27
        id = -1;
      } else if (ax < 1.1875) {
        if (ax < 0.6875) { id = 0; ax = (2 * ax - 1) / (2 + ax); } else { id = 1; ax = (ax - 1) / (ax + 1); }
      } else if (ax < 2.4375) { id = 2; ax = (ax - 1.5) / (1 + 1.5 * ax); } else { id = 3; ax = -1 / ax; }
      const z = ax * ax, w = z * z;
      const s1 = z * (_AT[0] + w * (_AT[2] + w * (_AT[4] + w * (_AT[6] + w * (_AT[8] + w * _AT[10])))));
      const s2 = w * (_AT[1] + w * (_AT[3] + w * (_AT[5] + w * (_AT[7] + w * _AT[9]))));
      if (id < 0) { const r = ax - ax * (s1 + s2); return neg ? -r : r; }
      const r = _ATANHI[id] - ((ax * (s1 + s2) - _ATANLO[id]) - ax);
      return neg ? -r : r;
    }
    const _PI = 3.1415926535897931160e+00, _PI_LO = 1.2246467991473531772e-16, _PI_2 = 1.5707963267948965580e+00;
    function detAtan2(y, x) {
      if (x !== x || y !== y) return NaN;
      if (y === 0) { // +-0
        if (x > 0 || (x === 0 && 1 / x > 0)) return y;
        return 1 / y > 0 ? _PI : -_PI;
      }
      if (x === 0) return y > 0 ? _PI_2 : -_PI_2;
      if (!(x - x === 0) || !(y - y === 0)) return _nativeMath.atan2(y, x); // infinities: exact constants anyway
      const r = Math.abs(y / x);
      let z;
      if (r > 1.152921504606847e18) { z = _PI_2 + 0.5 * _PI_LO; return y > 0 ? z : -z; } // |y/x| > 2^60: straight up/down
      else if (x < 0 && r < 8.673617379884035e-19) z = 0;       // |y/x| < 2^-60, x < 0
      else z = detAtan(r);
      if (x > 0) return y > 0 ? z : -z;
      return y > 0 ? _PI - (z - _PI_LO) : (z - _PI_LO) - _PI;
    }
    function detHypot(a, b, c) {
      if (arguments.length <= 2) { const x = +a || 0, y = +b || 0; return Math.sqrt(x * x + y * y); }
      let s = 0;
      for (let i = 0; i < arguments.length; i++) { const v = +arguments[i]; s += v * v; }
      return Math.sqrt(s);
    }

    const _nativeMath = { sin: Math.sin, cos: Math.cos, atan2: Math.atan2, hypot: Math.hypot };
    const _detMath = { sin: detSin, cos: detCos, atan2: detAtan2, hypot: detHypot };
    let _detDepth = 0;
    function withDetMath(fn) {
      const wrapped = function () {
        if (_detDepth++ === 0) Object.assign(Math, _detMath);
        try { return fn.apply(this, arguments); }
        finally { if (--_detDepth === 0) Object.assign(Math, _nativeMath); }
      };
      wrapped.__inner = fn;
      return wrapped;
    }
