    // ============================================================================
    // 12K. DAY / NIGHT VARIANTS FOR EVERY ARENA
    //   Shrine: Night (original) / Day      Forest: Day (original) / Night
    //   Beach:  Day = Sunset (original) / Night
    // ============================================================================
    const arenaTime = { SHRINE: 'NIGHT', FOREST: 'DAY', BEACH: 'DAY', CITY: 'NIGHT', SHAPES: 'DAY', WASTELAND: 'DAY' }; // each arena remembers its own setting

    function getTimeOfDay() { return arenaTime[currentArena] || 'DAY'; }
    function isNightNow() { return getTimeOfDay() === 'NIGHT'; }

    function setTimeOfDay(t) {
      arenaTime[currentArena] = t === 'NIGHT' ? 'NIGHT' : 'DAY';
      sfx.play('ui');
      updateTimeOfDayButtons();
    }

    function updateTimeOfDayButtons() {
      const night = isNightNow();
      const dayBtn = document.getElementById('timeDayBtn');
      const nightBtn = document.getElementById('timeNightBtn');
      const base = 'px-2.5 py-1 rounded-md text-xs font-bold tracking-wider uppercase transition ';
      if (dayBtn) dayBtn.className = base + (night ? 'text-slate-300 hover:text-white' : 'bg-amber-300 text-slate-950');
      if (nightBtn) nightBtn.className = base + (night ? 'bg-indigo-400 text-slate-950' : 'text-slate-300 hover:text-white');
    }

    // Banner title for the current arena + time of day
    function getArenaDuelTitle() {
      const titles = {
        SHRINE: { NIGHT: 'HEAVENLY SHRINE DUEL', DAY: 'SUNLIT SHRINE DUEL' },
        FOREST: { DAY: 'VERDANT SPIRIT GROVE DUEL', NIGHT: 'MOONLIT SPIRIT GROVE DUEL' },
        BEACH: { DAY: 'SUNSET TIDE COVE DUEL', NIGHT: 'MOONLIT TIDE COVE DUEL' },
        CITY: { DAY: 'HIGH-NOON CROSSING DUEL', NIGHT: 'NEON CROSSING DUEL' },
        SHAPES: { DAY: 'SHAPES LAND', NIGHT: 'SHAPES LAND' },
        WASTELAND: { DAY: 'SCORCHED WASTELANDS DUEL', NIGHT: 'ASHEN WASTELANDS DUEL' }
      };
      return (titles[currentArena] || titles.SHRINE)[getTimeOfDay()];
    }

    // --------------------------------------------------------------------------
    // FLOOR LIGHTING GRADE
    // The floor is rendered into an offscreen layer, re-lit with blend fills, then masked back to its own
    // pixels (so the sky behind it is untouched) and composited onto the main canvas.
    // --------------------------------------------------------------------------
    const FLOOR_GRADES = {
      SHRINE_DAY: [
        { op: 'screen', color: 'rgba(118, 112, 106, 0.8)' },     // lift the dark stone into daylight
        { op: 'overlay', color: 'rgba(255, 226, 180, 0.45)' },   // warm sunlight, restores contrast
        { op: 'multiply', color: 'rgb(246, 240, 232)' }          // keep whites from blowing out
      ],
      FOREST_NIGHT: [
        { op: 'saturation', color: 'rgba(128, 128, 128, 0.35)' }, // night drains some colour
        { op: 'multiply', color: 'rgb(92, 112, 168)' },           // moonlit blue
        { op: 'soft-light', color: 'rgba(40, 60, 120, 0.45)' }
      ],
      BEACH_NIGHT: [
        { op: 'saturation', color: 'rgba(128, 128, 128, 0.7)' }, // sunset orange -> neutral sand
        { op: 'multiply', color: 'rgb(132, 146, 205)' },          // silver-blue moonlight
        { op: 'overlay', color: 'rgba(170, 190, 255, 0.18)' }
      ]
    };
    function getFloorGrade() {
      const key = currentArena + '_' + getTimeOfDay();
      return FLOOR_GRADES[key] || null;
    }

    // --------------------------------------------------------------------------
    // PER-COLOUR GRADING (replaces the old per-frame full-screen relight)
    // Every grade step is "fill the whole layer with colour S at alpha a using blend mode B". On an opaque pixel
    // that is a pure function of the pixel's colour: out = (1 - a) * C + a * B(C, S). So instead of relighting the
    // finished floor every frame, the same maths is applied to each colour as it is set (fillStyle, strokeStyle,
    // shadowColor, gradient stops) while the floor is drawn: the floor gets its own day / night colours, like the
    // City arena, at no per-frame cost.
    // --------------------------------------------------------------------------
    let _colorGrade = null;                       // active grade function (only during the floor pass)
    const _parseCtx = document.createElement('canvas').getContext('2d');
    const _fillDesc = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'fillStyle'); // native, unpatched
    const _parsed = new Map();
    function _parseColor(str) {
      let v = _parsed.get(str);
      if (v) return v;
      _fillDesc.set.call(_parseCtx, '#000'); _fillDesc.set.call(_parseCtx, str);
      const n = _fillDesc.get.call(_parseCtx);              // '#rrggbb' or 'rgba(r, g, b, a)'
      if (n[0] === '#') v = [parseInt(n.slice(1, 3), 16), parseInt(n.slice(3, 5), 16), parseInt(n.slice(5, 7), 16), 1];
      else { const m = n.match(/[\d.]+/g).map(Number); v = [m[0], m[1], m[2], m.length > 3 ? m[3] : 1]; }
      if (_parsed.size > 4000) _parsed.clear();
      _parsed.set(str, v);
      return v;
    }
    const _lum = (c) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
    function _clipColor(c) {
      const l = _lum(c), n = Math.min(c[0], c[1], c[2]), x = Math.max(c[0], c[1], c[2]);
      if (n < 0) c = c.map(v => l + (v - l) * l / (l - n));
      if (x > 1) c = c.map(v => l + (v - l) * (1 - l) / (x - l));
      return c;
    }
    const _setLum = (c, l) => { const d = l - _lum(c); return _clipColor([c[0] + d, c[1] + d, c[2] + d]); };
    const _sat = (c) => Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]);
    function _setSat(c, s) {
      const mx = Math.max(c[0], c[1], c[2]), mn = Math.min(c[0], c[1], c[2]);
      if (mx <= mn) return [0, 0, 0];
      return c.map(v => (v - mn) * s / (mx - mn));
    }
    const _soft = (b, s) => {
      if (s <= 0.5) return b - (1 - 2 * s) * b * (1 - b);
      const d = b <= 0.25 ? ((16 * b - 12) * b + 4) * b : Math.sqrt(b);
      return b + (2 * s - 1) * (d - b);
    };
    const _BLEND = {
      'screen': (b, s) => b.map((v, i) => v + s[i] - v * s[i]),
      'multiply': (b, s) => b.map((v, i) => v * s[i]),
      'overlay': (b, s) => b.map((v, i) => v <= 0.5 ? 2 * v * s[i] : 1 - 2 * (1 - v) * (1 - s[i])),
      'soft-light': (b, s) => b.map((v, i) => _soft(v, s[i])),
      'saturation': (b, s) => _setLum(_setSat(b, _sat(s)), _lum(b))
    };
    const _gradeFns = new Map();
    function _gradeFnFor(grade) {
      let fn = _gradeFns.get(grade);
      if (fn) return fn;
      const steps = grade.map(g => { const c = _parseColor(g.color); return { blend: _BLEND[g.op], s: [c[0] / 255, c[1] / 255, c[2] / 255], a: c[3] }; });
      const cache = new Map();
      fn = (str) => {
        if (typeof str !== 'string') return str;
        let out = cache.get(str);
        if (out) return out;
        const c = _parseColor(str);
        let col = [c[0] / 255, c[1] / 255, c[2] / 255];
        for (const st of steps) { const b = st.blend(col, st.s); col = col.map((v, i) => (1 - st.a) * v + st.a * b[i]); }
        const to = (v) => Math.round(Math.max(0, Math.min(1, v)) * 255);
        out = `rgba(${to(col[0])}, ${to(col[1])}, ${to(col[2])}, ${c[3]})`;
        if (cache.size > 4000) cache.clear();
        cache.set(str, out);
        return out;
      };
      _gradeFns.set(grade, fn);
      return fn;
    }
    // Install once: colour setters and gradient stops pass through the active grade
    (function () {
      const P = CanvasRenderingContext2D.prototype;
      for (const prop of ['fillStyle', 'strokeStyle', 'shadowColor']) {
        const d = Object.getOwnPropertyDescriptor(P, prop);
        Object.defineProperty(P, prop, { configurable: true, enumerable: d.enumerable, get: d.get, set(v) { d.set.call(this, _colorGrade && typeof v === 'string' ? _colorGrade(v) : v); } });
      }
      const add = CanvasGradient.prototype.addColorStop;
      CanvasGradient.prototype.addColorStop = function (o, c) { return add.call(this, o, _colorGrade ? _colorGrade(c) : c); };
    })();
    // Run draw() with the current time-of-day grade applied to every colour it uses
    function withFloorGrade(draw) {
      const grade = getFloorGrade();
      if (!grade) { draw(); return; }
      const prev = _colorGrade;
      _colorGrade = _gradeFnFor(grade);
      try { draw(); } finally { _colorGrade = prev; }
    }

    // Draws the arena floor (already inside the camera transform on ctx), lit for the current time of day
    function drawArenaFloorLit(ctx, drawFloor) {
      withFloorGrade(() => drawFloor(ctx));
    }

    // Soft night vignette over the scene (drawn before callouts so the text stays crisp)
    function drawNightVignette(ctx) {
      if (!isNightNow()) return;
      const W = ctx.canvas.width, H = ctx.canvas.height;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.32, W / 2, H / 2, Math.max(W, H) * 0.75);
      g.addColorStop(0, 'rgba(6, 8, 30, 0)');
      g.addColorStop(1, currentArena === 'FOREST' ? 'rgba(2, 10, 18, 0.55)' : 'rgba(6, 8, 30, 0.5)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    function _dnRand(seed) {
      const x = Math.sin(seed * 91.7 + 17.3) * 43758.5453;
      return x - Math.floor(x);
    }

    // --------------------------------------------------------------------------
    // SHRINE BY DAY: clear blue sky, sun, cumulus clouds, misty peaks & a sea of clouds below
    // --------------------------------------------------------------------------
    function drawShrineDayBackdrop(ctx, W, H) {
      const now = Date.now() * 0.001;
      const hz = H * 0.56;
      const sky = ctx.createLinearGradient(0, 0, 0, hz);
      sky.addColorStop(0, '#2f7fcc');
      sky.addColorStop(0.45, '#6db6e8');
      sky.addColorStop(0.85, '#cde8f4');
      sky.addColorStop(1, '#f5ead6');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, hz + 2);

      // Sun with a soft bloom
      const sx = W * 0.8, sy = H * 0.15;
      const bloom = ctx.createRadialGradient(sx, sy, 10, sx, sy, Math.max(W, H) * 0.35);
      bloom.addColorStop(0, 'rgba(255, 252, 230, 0.95)');
      bloom.addColorStop(0.12, 'rgba(255, 245, 205, 0.55)');
      bloom.addColorStop(1, 'rgba(255, 240, 200, 0)');
      ctx.fillStyle = bloom;
      ctx.fillRect(0, 0, W, hz + 2);
      ctx.fillStyle = '#fffdf2';
      ctx.beginPath(); ctx.arc(sx, sy, Math.min(W, H) * 0.045, 0, Math.PI * 2); ctx.fill();

      // Drifting cumulus clouds
      const clouds = [
        { x: 0.1, y: 0.12, s: 1.0, sp: 5 }, { x: 0.45, y: 0.2, s: 1.3, sp: 7 }, { x: 0.7, y: 0.32, s: 0.8, sp: 9 },
        { x: 0.25, y: 0.34, s: 0.7, sp: 6 }, { x: 0.9, y: 0.08, s: 0.9, sp: 4 }
      ];
      for (const c of clouds) {
        const span = W * 1.4;
        const cx = ((c.x * W + now * c.sp) % span + span) % span - W * 0.2;
        const cy = H * c.y, s = c.s * Math.min(W, H) / 820;
        ctx.fillStyle = 'rgba(176, 198, 228, 0.9)';
        ctx.beginPath(); ctx.ellipse(cx, cy + 16 * s, 92 * s, 20 * s, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        for (const [dx, dy, r] of [[-50, 4, 30], [-15, -14, 40], [25, -6, 34], [60, 6, 26], [0, 8, 44]]) {
          ctx.beginPath(); ctx.arc(cx + dx * s, cy + dy * s, r * s, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = 'rgba(214, 226, 244, 0.85)';
        ctx.beginPath(); ctx.ellipse(cx, cy + 12 * s, 84 * s, 12 * s, 0, 0, Math.PI * 2); ctx.fill();
      }

      // Layered misty mountain ranges with a pagoda on the middle ridge
      const ridge = (baseY, amp, freq, phase, color) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, hz + 2);
        for (let x = 0; x <= W; x += 12) {
          const u = x / W;
          const y = baseY - amp * (0.55 + 0.45 * Math.sin(u * freq + phase)) * (0.6 + 0.4 * Math.sin(u * freq * 2.3 + phase * 1.7));
          ctx.lineTo(x, y);
        }
        ctx.lineTo(W, hz + 2);
        ctx.closePath(); ctx.fill();
      };
      ridge(hz, H * 0.2, 7, 0.8, '#b7cde2');
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fillRect(0, hz - H * 0.09, W, H * 0.09);
      ridge(hz, H * 0.14, 5, 2.1, '#8faecb');
      // pagoda silhouette
      const px = W * 0.3, py = hz - H * 0.12;
      ctx.fillStyle = '#6f8fb0';
      for (let k = 0; k < 4; k++) {
        const w = 34 - k * 6, y = py - k * 14;
        ctx.beginPath(); ctx.moveTo(px - w, y); ctx.lineTo(px + w, y); ctx.lineTo(px + w * 0.55, y - 7); ctx.lineTo(px - w * 0.55, y - 7); ctx.closePath(); ctx.fill();
        ctx.fillRect(px - w * 0.4, y, w * 0.8, 8);
      }
      ctx.fillRect(px - 1.5, py - 70, 3, 16);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.fillRect(0, hz - H * 0.05, W, H * 0.05);
      ridge(hz, H * 0.07, 9, 4.0, '#7597bb');

      // Sea of clouds below the floating shrine
      const below = ctx.createLinearGradient(0, hz, 0, H);
      below.addColorStop(0, '#eef4fa');
      below.addColorStop(0.5, '#cfdeee');
      below.addColorStop(1, '#a9c0da');
      ctx.fillStyle = below;
      ctx.fillRect(0, hz, W, H - hz);
      for (let i = 0; i < 26; i++) {
        const bx = ((_dnRand(i) * W * 1.3 + now * (4 + (i % 4))) % (W * 1.3)) - W * 0.15;
        const by = hz + 10 + _dnRand(i + 50) * (H - hz);
        const r = 30 + _dnRand(i + 80) * 60;
        ctx.fillStyle = i % 2 ? 'rgba(255, 255, 255, 0.7)' : 'rgba(190, 208, 230, 0.55)';
        ctx.beginPath(); ctx.ellipse(bx, by, r * 1.8, r * 0.5, 0, 0, Math.PI * 2); ctx.fill();
      }
    }

    // --------------------------------------------------------------------------
    // SPIRIT GROVE BY NIGHT: moon behind the canopy, blue moonbeams, silhouetted trees & fireflies
    // --------------------------------------------------------------------------
    function drawForestNightBackdrop(ctx, W, H) {
      const now = Date.now() * 0.001;
      const sky = ctx.createRadialGradient(W * 0.62, H * 0.18, 20, W * 0.5, H * 0.5, Math.max(W, H) * 0.9);
      sky.addColorStop(0, '#1d3a52');
      sky.addColorStop(0.3, '#0f2436');
      sky.addColorStop(0.7, '#071521');
      sky.addColorStop(1, '#030a10');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // Stars peeking through
      for (let i = 0; i < 60; i++) {
        ctx.globalAlpha = 0.2 + 0.4 * (0.5 + 0.5 * Math.sin(now * 1.3 + i * 2.1));
        ctx.fillStyle = '#dbe8ff';
        ctx.fillRect(_dnRand(i + 300) * W, _dnRand(i + 400) * H * 0.45, 1.5, 1.5);
      }
      ctx.globalAlpha = 1;

      // Moon
      const mx = W * 0.64, my = H * 0.17, mr = Math.min(W, H) * 0.06;
      const halo = ctx.createRadialGradient(mx, my, mr, mx, my, mr * 6);
      halo.addColorStop(0, 'rgba(200, 225, 255, 0.45)');
      halo.addColorStop(1, 'rgba(120, 160, 220, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(mx, my, mr * 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#eef4ff';
      ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(170, 190, 220, 0.45)';
      for (const [dx, dy, r] of [[-0.3, -0.2, 0.22], [0.25, 0.15, 0.16], [-0.05, 0.4, 0.12]]) {
        ctx.beginPath(); ctx.arc(mx + dx * mr, my + dy * mr, r * mr, 0, Math.PI * 2); ctx.fill();
      }

      // Canopy silhouettes framing the top, tall trunks at the sides
      ctx.fillStyle = '#04100c';
      for (let i = 0; i < 9; i++) {
        const cx = (i / 8) * W + Math.sin(i * 3.1) * 40;
        const r = 90 + _dnRand(i + 600) * 80;
        if (Math.abs(cx - mx) < mr * 3 && i % 2) continue; // leave the moon visible
        ctx.beginPath(); ctx.ellipse(cx, -20 + _dnRand(i + 650) * 40, r * 1.3, r * 0.8, 0, 0, Math.PI * 2); ctx.fill();
      }
      for (const [x, w] of [[0.04, 46], [0.13, 28], [0.9, 52], [0.97, 30]]) {
        ctx.fillRect(W * x - w / 2, 0, w, H);
      }

      // Diagonal moonbeams
      for (let r = 0; r < 4; r++) {
        const rx = W * (0.38 + r * 0.12) + Math.sin(now * 0.3 + r) * 18;
        const g = ctx.createLinearGradient(rx, 0, rx - 120, H * 0.8);
        g.addColorStop(0, 'rgba(190, 215, 255, 0.10)');
        g.addColorStop(1, 'rgba(120, 160, 230, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(rx - 30, 0); ctx.lineTo(rx + 30, 0);
        ctx.lineTo(rx - 90, H * 0.8); ctx.lineTo(rx - 200, H * 0.8);
        ctx.closePath(); ctx.fill();
      }

      // Fireflies drifting in the dark
      for (let i = 0; i < 45; i++) {
        const fx = (_dnRand(i + 700) * W + Math.sin(now * 0.5 + i) * 30);
        const fy = (_dnRand(i + 800) * H + Math.cos(now * 0.4 + i * 1.3) * 20);
        const p = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(now * 2.2 + i * 1.7));
        const g = ctx.createRadialGradient(fx, fy, 0.5, fx, fy, 7);
        g.addColorStop(0, `rgba(240, 255, 170, ${p})`);
        g.addColorStop(1, 'rgba(120, 220, 120, 0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(fx, fy, 7, 0, Math.PI * 2); ctx.fill();
      }
    }

    // --------------------------------------------------------------------------
    // TIDE COVE BY NIGHT: starry sky, Milky Way, full moon and a silver moon path on the sea
    // --------------------------------------------------------------------------
    function drawBeachNightBackdrop(ctx, W, H) {
      const now = Date.now() * 0.001;
      const hz = H * 0.42;
      const sky = ctx.createLinearGradient(0, 0, 0, hz);
      sky.addColorStop(0, '#04061a');
      sky.addColorStop(0.45, '#0b1440');
      sky.addColorStop(0.85, '#1e2c68');
      sky.addColorStop(1, '#34437e');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, hz + 2);

      // Milky Way band
      ctx.save();
      ctx.translate(W * 0.5, hz * 0.45);
      ctx.rotate(-0.35);
      const band = ctx.createLinearGradient(0, -hz * 0.18, 0, hz * 0.18);
      band.addColorStop(0, 'rgba(160, 150, 230, 0)');
      band.addColorStop(0.5, 'rgba(190, 180, 255, 0.16)');
      band.addColorStop(1, 'rgba(160, 150, 230, 0)');
      ctx.fillStyle = band;
      ctx.fillRect(-W, -hz * 0.18, W * 2, hz * 0.36);
      for (let i = 0; i < 160; i++) {
        ctx.globalAlpha = 0.25 + _dnRand(i + 1000) * 0.5;
        ctx.fillStyle = '#e8e6ff';
        ctx.fillRect((_dnRand(i + 1100) - 0.5) * W * 1.6, (_dnRand(i + 1200) - 0.5) * hz * 0.3, 1.2, 1.2);
      }
      ctx.restore();
      // Stars
      for (let i = 0; i < 120; i++) {
        ctx.globalAlpha = 0.3 + 0.5 * (0.5 + 0.5 * Math.sin(now * 1.5 + i * 1.9));
        ctx.fillStyle = i % 9 === 0 ? '#ffe9c4' : '#f2f5ff';
        const s = i % 13 === 0 ? 2.2 : 1.4;
        ctx.fillRect(_dnRand(i + 1300) * W, _dnRand(i + 1400) * hz * 0.92, s, s);
      }
      ctx.globalAlpha = 1;

      // Full moon low over the water
      const mx = W * 0.5, my = hz - H * 0.15, mr = Math.min(W, H) * 0.065;
      const halo = ctx.createRadialGradient(mx, my, mr, mx, my, mr * 7);
      halo.addColorStop(0, 'rgba(225, 232, 255, 0.5)');
      halo.addColorStop(1, 'rgba(150, 170, 240, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(mx, my, mr * 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f6f3e8';
      ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(190, 196, 215, 0.5)';
      for (const [dx, dy, r] of [[-0.35, -0.15, 0.2], [0.2, 0.25, 0.15], [0.3, -0.35, 0.1], [-0.1, 0.45, 0.09]]) {
        ctx.beginPath(); ctx.arc(mx + dx * mr, my + dy * mr, r * mr, 0, Math.PI * 2); ctx.fill();
      }

      // Thin night clouds with silver edges
      for (const c of [{ x: 0.2, y: 0.22, w: 0.3 }, { x: 0.75, y: 0.3, w: 0.36 }, { x: 0.5, y: 0.12, w: 0.22 }]) {
        const span = W * 1.4;
        const cx = ((c.x * W + now * 5) % span + span) % span - W * 0.2;
        const cy = hz * c.y / 0.42, cw = W * c.w;
        ctx.fillStyle = 'rgba(20, 28, 70, 0.75)';
        ctx.beginPath(); ctx.ellipse(cx, cy, cw * 0.5, H * 0.016, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(200, 210, 255, 0.35)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(cx, cy - 1, cw * 0.48, H * 0.014, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
      }

      // Distant island silhouettes
      ctx.fillStyle = '#080d26';
      for (const is of [{ x: 0.12, w: 0.2, h: 0.045 }, { x: 0.86, w: 0.26, h: 0.06 }, { x: 0.68, w: 0.08, h: 0.02 }]) {
        const ix = W * is.x, iw = W * is.w, ih = H * is.h;
        ctx.beginPath();
        ctx.moveTo(ix - iw / 2, hz + 1);
        ctx.bezierCurveTo(ix - iw * 0.3, hz - ih, ix + iw * 0.1, hz - ih * 1.2, ix + iw / 2, hz + 1);
        ctx.closePath(); ctx.fill();
      }

      // Night sea + silver moon path + bioluminescent sparkles
      const sea = ctx.createLinearGradient(0, hz, 0, H);
      sea.addColorStop(0, '#2c3c7a');
      sea.addColorStop(0.25, '#18245a');
      sea.addColorStop(1, '#070b22');
      ctx.fillStyle = sea;
      ctx.fillRect(0, hz, W, H - hz);
      for (let i = 0; i < 32; i++) {
        const t = i / 32;
        const y = hz + 3 + Math.pow(t, 1.5) * (H - hz) * 0.85;
        const wBase = mr * (0.6 + t * 2.6);
        const flick = 0.5 + 0.5 * Math.sin(now * 2.6 + i * 2.1);
        const off = Math.sin(now * 1.1 + i) * wBase * 0.25;
        ctx.globalAlpha = (1 - t) * 0.6 * flick + 0.06;
        ctx.fillStyle = i % 3 === 0 ? '#ffffff' : '#c9d4ff';
        ctx.fillRect(mx - wBase / 2 + off, y, wBase * (0.4 + 0.6 * flick), 2 + t * 3);
      }
      for (let i = 0; i < 60; i++) {
        const gx = _dnRand(i + 1500) * W, gy = hz + 8 + _dnRand(i + 1600) * (H - hz);
        ctx.globalAlpha = Math.max(0, Math.sin(now * 1.7 + i * 2.7)) * 0.7;
        ctx.fillStyle = '#7ff0ff';
        ctx.beginPath(); ctx.arc(gx, gy, 1.6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
