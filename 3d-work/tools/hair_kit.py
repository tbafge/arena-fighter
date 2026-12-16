# Procedural anime hair for the combat body.
# Space = stored body space of the VRoid section: x right, y up (neck base 0,
# head top ~19), z forward. (The game squashes everything above the brows by
# 10% after decoding, the same for the head and every hairstyle.)
#
# A style is built from:
#   - a cap: the scalp, inflated a little and darkened, so no skin shows
#     between locks;
#   - locks: tapered, flattened clumps swept along guide paths. Paths over the
#     head are written in shell coordinates (direction from the head centre +
#     offset above the scalp), so a lock can arch over the skull with volume;
#     free ends are Catmull-Rom splines in 3D, pushed out of the head and body;
#   - accessories (gold, pearl, crystal, ribbon...) with their own materials.
# Output = the game's hair style record list (see export()).
import json, base64, math, numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter

HAIR, GOLD, PEARL, JADE, DYE, VELVET, DARK, ACCENT = 4, 5, 12, 15, 11, 18, 13, 21


def unit(v):
    v = np.asarray(v, float)
    return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)


def catmull(P, n_per=6):
    """Catmull-Rom through points P."""
    P = np.asarray(P, float)
    if len(P) < 3:
        return np.array([P[0] + (P[-1] - P[0]) * t for t in np.linspace(0, 1, n_per * (len(P) - 1) + 1)])
    Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]])
    out = []
    for i in range(1, len(Q) - 2):
        p0, p1, p2, p3 = Q[i - 1], Q[i], Q[i + 1], Q[i + 2]
        for t in np.linspace(0, 1, n_per, endpoint=False):
            t2, t3 = t * t, t * t * t
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3))
    out.append(P[-1])
    return np.array(out)


def resample(P, K):
    P = np.asarray(P, float)
    seg = np.linalg.norm(np.diff(P, axis=0), axis=1)
    s = np.r_[0, np.cumsum(seg)]
    t = np.linspace(0, s[-1], K)
    return np.stack([np.interp(t, s, P[:, k]) for k in range(3)], 1)


def arclen(P):
    return float(np.sum(np.linalg.norm(np.diff(P, axis=0), axis=1)))


class Head:
    def __init__(self, base_npz, female):
        b = np.load(base_npz, allow_pickle=True)
        self.female = female
        self.P, self.N, self.REG, self.F, self.M = b['p'].astype(float), b['n'].astype(float), b['reg'], b['faces'].astype(int), b['m']
        hm = self.REG == 'head'
        self.hidx = np.where(hm)[0]
        self.hp, self.hn = self.P[hm], self.N[hm]
        self.htree = cKDTree(self.hp)
        bm = np.isin(self.REG, ['torso', 'neck', 'arm'])
        self.bp, self.bn = self.P[bm], self.N[bm]
        self.btree = cKDTree(self.bp)
        self.c = np.array([0.0, 9.6, -1.2 if female else -0.8])
        self._grid()

    # shell grid: radius of the head along each direction from the centre
    def _grid(self):
        self.ph = np.radians(np.arange(-180, 181, 3.0))
        self.th = np.radians(np.arange(-75, 90.1, 3.0))
        PH, TH = np.meshgrid(self.ph, self.th, indexing='ij')
        D = np.stack([np.sin(PH) * np.cos(TH), np.sin(TH), np.cos(PH) * np.cos(TH)], -1)
        R = np.full(PH.shape, np.nan)
        for s in np.arange(16, 2, -0.1):
            q = self.c + D * s
            dd, _ = self.htree.query(q.reshape(-1, 3))
            hit = (dd.reshape(PH.shape) < 0.5) & np.isnan(R)
            R[hit] = s
        miss = np.isnan(R)
        if miss.any():
            from scipy.ndimage import distance_transform_edt
            idx = distance_transform_edt(miss, return_distances=False, return_indices=True)
            R = R[tuple(idx)]
        R = gaussian_filter(R, (1.2, 1.2), mode=('wrap', 'nearest'))
        self.R = R
        S = self.c + D * R[..., None]
        dph = np.gradient(S, axis=0)
        dth = np.gradient(S, axis=1)
        cr = np.cross(dph, dth)
        Nn = unit(cr)
        Nn = np.where((np.sum(Nn * D, -1) < 0)[..., None], -Nn, Nn)
        bad = ~np.isfinite(Nn).all(-1) | (np.linalg.norm(cr, axis=-1) < 1e-6)
        Nn[bad] = D[bad]
        self.S, self.SN, self.D = S, unit(0.5 * Nn + 0.5 * D), D

    def _lookup(self, d):
        d = unit(d)
        phi = np.arctan2(d[..., 0], d[..., 2])
        th = np.arcsin(np.clip(d[..., 1], -1, 1))
        fi = np.clip((phi - self.ph[0]) / (self.ph[1] - self.ph[0]), 0, len(self.ph) - 1.001)
        fj = np.clip((th - self.th[0]) / (self.th[1] - self.th[0]), 0, len(self.th) - 1.001)
        i0 = np.floor(fi).astype(int); j0 = np.floor(fj).astype(int)
        a = (fi - i0)[..., None]; b = (fj - j0)[..., None]

        def bl(G):
            return (G[i0, j0] * (1 - a) * (1 - b) + G[i0 + 1, j0] * a * (1 - b) + G[i0, j0 + 1] * (1 - a) * b + G[i0 + 1, j0 + 1] * a * b)
        return bl(self.S), unit(bl(self.SN))

    def dir(self, phi, th):
        p, t = math.radians(phi), math.radians(th)
        return np.array([math.sin(p) * math.cos(t), math.sin(t), math.cos(p) * math.cos(t)])

    def on(self, phi, th, off=0.0):
        s, n = self._lookup(self.dir(phi, th))
        return s + n * off

    def shell(self, dirs, offs):
        s, n = self._lookup(np.asarray(dirs))
        return s + n * np.asarray(offs)[:, None]

    def normal_at(self, p):
        _, n = self._lookup(np.asarray(p) - self.c)
        return n

    def push_out(self, P, off=0.3, body_off=0.6, body=True):
        P = np.array(P, float)
        for k in range(len(P)):
            p = P[k]
            for _ in range(2):
                dd, i = self.htree.query(p)
                if dd < off + 3:
                    sd = np.dot(p - self.hp[i], self.hn[i])
                    if sd < off:
                        p = p + self.hn[i] * (off - sd)
                if body:
                    dd, j = self.btree.query(p)
                    if dd < body_off + 4:
                        sd = np.dot(p - self.bp[j], self.bn[j])
                        if sd < body_off:
                            p = p + self.bn[j] * (body_off - sd)
            P[k] = p
        return P


def slerp_dirs(keys, n):
    K = unit(np.asarray(keys, float))
    return unit(catmull(K * 10.0, max(2, n // max(1, len(K) - 1))))


class Style:
    def __init__(self, head, seed=7):
        self.H = head
        self.V, self.T, self.tone, self.flow, self.mat, self.reg = [], [], [], [], [], []
        self.n = 0
        self.rng = np.random.default_rng(seed)

    def _add(self, v, t, tone, flow, mat, reg=None):
        v = np.asarray(v, float)
        t = np.asarray(t, int).reshape(-1, 3)
        self.V.append(v); self.T.append(t + self.n)
        self.tone.append(np.array(np.broadcast_to(tone, len(v)), float))
        self.flow.append(np.array(np.broadcast_to(flow, len(v)), float))
        self.mat.append(np.full(len(v), mat, int))
        self.reg.append(np.array(np.broadcast_to('head' if reg is None else reg, len(v)), dtype=object))
        self.n += len(v)
        return len(self.V) - 1

    # ------------------------------------------------------------ guides --
    def over(self, keys, offs, n=14):
        """path over the head: keys = [(phi, th) or unit vec], offs = offsets along it"""
        D = [self.H.dir(*k) if len(k) == 2 else k for k in keys]
        dirs = slerp_dirs(D, n)
        t = np.linspace(0, 1, len(dirs))
        kt = np.linspace(0, 1, len(offs))
        o = np.interp(t, kt, offs)
        return self.H.shell(dirs, o)

    def toward(self, phi, th, target, offs, bias=0.2, n=16, frac=1.0, tip_lift=0.0, jit=0.0, axis=(0, 1.0, 0)):
        """path over the shell from the root (phi, th) toward a target direction
        (great circle, bowed along 'axis' by 'bias'). frac < 1 stops early: the
        lock ends in a point, lifted by tip_lift (layered anime locks)."""
        r = self.H.dir(phi, th)
        a = unit(np.asarray(target, float) + self.rng.normal(0, jit, 3))
        om = math.acos(float(np.clip(np.dot(r, a), -1, 1)))
        t = np.linspace(0, frac, n)
        D = []
        for tt in t:
            d = r if om < 1e-3 else (math.sin((1 - tt) * om) * r + math.sin(tt * om) * a) / math.sin(om)
            D.append(unit(d + bias * math.sin(math.pi * tt) * np.asarray(axis)))
        o = np.interp(t, np.linspace(0, 1, len(offs)), offs)
        if tip_lift:
            x = np.clip((t - 0.5 * frac) / (0.5 * frac + 1e-9), 0, 1)
            o = o + tip_lift * x * x
        return self.H.shell(np.array(D), o)

    def then(self, path, pts, n_per=5, push=0.35, body_off=0.8):
        """continue a path with a free spline through 3D points"""
        P = np.asarray(path, float)
        tail = catmull(np.vstack([P[-2:], np.asarray(pts, float)]), n_per)[n_per:]
        tail = self.H.push_out(tail, push, body_off)
        return np.vstack([P, tail])

    # ------------------------------------------------------------- locks --
    def lock(self, path, width, thick=0.5, segs=4, tone=0.0, flow=0.06, taper=1.25, tip=0.0, belly=0.18,
             mat=HAIR, up=None, K=None, root=-0.24, flow_pow=1.6, twist=0.0, flow_start=0.0, reg=None,
             w_profile=None, curl=0.0, cap_root=True, shine=(0.18, 0.42), shine_amt=0.3, soft_root=0.0):
        """flattened tapered clump; width = half-width at the root. up = 'outward'
        reference (vector or callable p->vec; default: the head shell normal)."""
        P = np.asarray(path, float)
        L = arclen(P)
        K = K or int(np.clip(L / 1.0 + 4, 6, 22))
        P = resample(P, K)
        T = unit(np.gradient(P, axis=0))
        t_ = np.linspace(0, 1, K)
        verts, rings = [], []
        u = None
        for k in range(K):
            if up is None:
                nrm = self.H.normal_at(P[k]) if np.linalg.norm(P[k] - self.H.c) < 14 else unit(P[k] - self.H.c)
            else:
                nrm = unit(up(P[k]) if callable(up) else up)
            uk = unit(np.cross(T[k], nrm))
            if u is not None and np.dot(uk, u) < 0:
                uk = -uk
            if u is not None:
                uk = unit(0.55 * uk + 0.45 * (u - np.dot(u, T[k]) * T[k]))
            u = uk
            if twist:
                vv0 = np.cross(T[k], u); a = twist * t_[k]
                u2 = u * math.cos(a) + vv0 * math.sin(a)
            else:
                u2 = u
            vv = unit(np.cross(u2, T[k]))
            if w_profile is not None:
                w = width * w_profile(t_[k])
            else:
                w = width * (1 - t_[k] ** taper) * (1 + belly * math.sin(math.pi * min(1, t_[k] * 1.8)))
            w = w + tip * t_[k]
            if soft_root:
                w *= soft_root + (1 - soft_root) * min(1.0, t_[k] / 0.18) ** 0.7
            if k == K - 1 and tip == 0:
                rings.append([len(verts)]); verts.append(P[k]); continue
            a = np.linspace(0, 2 * np.pi, segs, endpoint=False)
            cw, sw = np.cos(a), np.sin(a)
            ring = P[k] + np.outer(cw * w, u2) + np.outer(sw * max(w, 0.05) * thick - curl * w * cw ** 2, vv)
            rings.append(list(range(len(verts), len(verts) + segs))); verts.extend(ring)
        tris = []
        for k in range(K - 1):
            r0, r1 = rings[k], rings[k + 1]
            for i in range(segs):
                a0, a1 = r0[i], r0[(i + 1) % segs]
                if len(r1) == 1:
                    tris.append((a0, r1[0], a1))
                else:
                    b0, b1 = r1[i], r1[(i + 1) % segs]
                    tris += [(a0, b1, a1), (a0, b0, b1)]
        capped = cap_root and len(rings[0]) > 1
        if capped:
            c0 = len(verts); verts.append(P[0] - T[0] * 0.05)
            r0 = rings[0]
            for i in range(segs):
                tris.append((c0, r0[(i + 1) % segs], r0[i]))
        verts = np.array(verts)
        tt = np.concatenate([[t_[k]] * len(rings[k]) for k in range(K)] + ([[0.0]] if capped else []))
        ang = np.concatenate([np.linspace(0, 2 * np.pi, len(r), endpoint=False) if len(r) > 1 else [np.pi / 2] for r in rings] + ([[np.pi / 2]] if capped else []))
        crest = np.sin(ang)
        ph = self.rng.uniform(0, 6.28)
        tn = (tone + self.rng.normal(0, 0.065) + root * (1 - tt) ** 2.5 + 0.11 * crest - 0.1 * np.abs(np.cos(ang))
              + 0.04 * np.sin(tt * 9 + ph))
        if shine:
            # a short highlight streak on the crest: together they read as a
            # broken anime 'angel ring' across the locks
            hc = self.rng.uniform(*shine); hw = self.rng.uniform(0.045, 0.085)
            tn = tn + shine_amt * np.exp(-((tt - hc) / hw) ** 2) * np.clip(crest + 0.2, 0, 1)
        fl = flow * np.clip((tt - flow_start) / (1 - flow_start + 1e-9), 0, 1) ** flow_pow
        self._add(verts, tris, np.clip(tn, -0.3, 0.3), fl, mat, reg)
        return P

    def bundle(self, path, width, n=3, spread=0.7, jitter=0.25, **kw):
        """several clumps sharing one guide, spread across its width"""
        P = resample(path, max(8, int(arclen(path) / 0.8)))
        T = unit(np.gradient(P, axis=0))
        out = []
        for i in range(n):
            s = (i - (n - 1) / 2) / max(1, (n - 1) / 2) if n > 1 else 0
            Q = P.copy()
            for k in range(len(P)):
                nrm = self.H.normal_at(P[k]) if np.linalg.norm(P[k] - self.H.c) < 14 else unit(P[k] - self.H.c)
                side = unit(np.cross(T[k], nrm))
                t = k / (len(P) - 1)
                Q[k] = P[k] + side * s * width * spread * (1 - 0.7 * t) + nrm * (abs(s) * -0.25 + self.rng.normal(0, 0.05)) * min(1, t * 4)
            Q[-1] += self.rng.normal(0, jitter, 3)
            out.append(self.lock(Q, width / n * 1.55 * (1 - 0.2 * abs(s)), **kw))
        return out

    # --------------------------------------------------------------- cap --
    def cap(self, keep_fn, off=0.22, tone=-0.26):
        H = self.H
        hp = H.hp
        keep = keep_fn(hp, H.M[H.hidx])
        loc = -np.ones(len(H.P), int); loc[H.hidx[keep]] = np.arange(keep.sum())
        F = H.F[(loc[H.F] >= 0).all(1)]
        v = hp[keep] + H.hn[keep] * off
        tn = tone + 0.04 * np.sin(hp[keep, 0] * 1.7) * np.cos(hp[keep, 2] * 1.3)
        self._add(v, loc[F], tn, 0.0, HAIR, 'head')

    def cap_grid(self, hairline, off=0.4, tone=-0.26, dphi=4.0, rows=16, top=90.0, fade=0.06, edge_off=None, push=0.3, tone_fn=None):
        """scalp cap as a smooth grid from the hairline up to the crown, so its
        edge follows the hairline exactly (no stair-steps from the head mesh)"""
        H = self.H
        phis = np.arange(-180, 180, dphi)
        nphi = len(phis)
        V = []
        tn = []
        for j in range(rows + 1):
            f = j / rows
            for ph in phis:
                hl = hairline(ph)
                th = hl + (top - hl) * (f ** 0.85)
                o = off if edge_off is None else edge_off + (off - edge_off) * min(1, f * 4)
                V.append(H.on(ph, min(th, 89.5), o))
                tn.append(tone + fade * f + (tone_fn(ph, th) if tone_fn else 0.0))
        V = np.array(V)
        V = H.push_out(V, push, 0.3, body=False)
        tris = []
        for j in range(rows):
            for i in range(nphi):
                a0, a1 = j * nphi + i, j * nphi + (i + 1) % nphi
                b0, b1 = a0 + nphi, a1 + nphi
                tris += [(a0, a1, b1), (a0, b1, b0)]
        # orient outward
        T = np.array(tris)
        fn = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
        if np.mean(np.sum(fn * (V[T[:, 0]] - H.c), 1)) < 0:
            T = T[:, [0, 2, 1]]
        self._add(V, T, np.array(tn), 0.0, HAIR, 'head')

    # -------------------------------------------------------- primitives --
    def tube(self, path, r, mat, segs=8, tone=0.0, flow=0.0, closed=False, reg=None, cap=True):
        P = np.asarray(path, float)
        n0 = len(P)
        if closed:
            T = unit(np.roll(P, -1, 0) - np.roll(P, 1, 0))
        else:
            T = unit(np.gradient(P, axis=0))
        ref = np.array([0, 1.0, 0]) if abs(T[0][1]) < 0.9 else np.array([1.0, 0, 0])
        u = unit(np.cross(T[0], ref))
        verts = []
        rr = np.broadcast_to(r, n0)
        a = np.linspace(0, 2 * np.pi, segs, endpoint=False)
        for k in range(n0):
            u = unit(u - np.dot(u, T[k]) * T[k]); w = np.cross(T[k], u)
            verts.extend(P[k] + np.outer(np.cos(a) * rr[k], u) + np.outer(np.sin(a) * rr[k], w))
        tris = []
        for k in (range(n0) if closed else range(n0 - 1)):
            k1 = (k + 1) % n0
            for i in range(segs):
                a0, a1 = k * segs + i, k * segs + (i + 1) % segs
                b0, b1 = k1 * segs + i, k1 * segs + (i + 1) % segs
                tris += [(a0, a1, b1), (a0, b1, b0)]
        capped = not closed and cap
        if capped:
            c0 = len(verts); verts.append(P[0]); c1 = len(verts); verts.append(P[-1])
            for i in range(segs):
                tris.append((c0, (i + 1) % segs, i))
                tris.append((c1, (n0 - 1) * segs + i, (n0 - 1) * segs + (i + 1) % segs))
        if np.isscalar(flow):
            fl = flow
        else:
            fl = np.repeat(np.asarray(flow, float), segs)
            if capped:
                fl = np.r_[fl, flow[0], flow[-1]]
        return self._add(np.array(verts), tris, tone, fl, mat, reg)

    def sphere(self, c, r, mat, scale=(1, 1, 1), u=12, v=8, tone=0.0, flow=0.0, reg=None, R=None):
        c = np.asarray(c, float)
        R = np.eye(3) if R is None else np.asarray(R)
        verts = [c + R @ np.array([0, r * scale[1], 0])]
        for i in range(1, v):
            th = math.pi * i / v
            for j in range(u):
                ph = 2 * math.pi * j / u
                verts.append(c + R @ np.array([r * scale[0] * math.sin(th) * math.cos(ph), r * scale[1] * math.cos(th), r * scale[2] * math.sin(th) * math.sin(ph)]))
        verts.append(c - R @ np.array([0, r * scale[1], 0]))
        tris = []
        for j in range(u):
            tris.append((0, 1 + (j + 1) % u, 1 + j))
        for i in range(v - 2):
            for j in range(u):
                a = 1 + i * u + j; b_ = 1 + i * u + (j + 1) % u
                tris += [(a, b_, b_ + u), (a, b_ + u, a + u)]
        last = len(verts) - 1; base = 1 + (v - 2) * u
        for j in range(u):
            tris.append((last, base + j, base + (j + 1) % u))
        return self._add(np.array(verts), tris, tone, flow, mat, reg)

    def ring(self, c, axis, R, r, mat, segs=18, rs=6, tone=0.0, flow=0.0, reg=None):
        axis = unit(axis)
        ref = np.array([0, 1.0, 0]) if abs(axis[1]) < 0.9 else np.array([1.0, 0, 0])
        u = unit(np.cross(axis, ref)); w = np.cross(axis, u)
        a = np.linspace(0, 2 * np.pi, segs, endpoint=False)
        pts = np.asarray(c) + R * (np.outer(np.cos(a), u) + np.outer(np.sin(a), w))
        return self.tube(pts, r, mat, rs, tone, flow, closed=True, reg=reg)

    def braid(self, path, r, tone=0.0, flow=0.2, pitch=2.0, reg=None, up=None):
        """three-strand braid along a guide: lens clumps that weave over each other"""
        P = resample(path, max(30, int(arclen(path) * 3)))
        T = unit(np.gradient(P, axis=0))
        L = arclen(P)
        n0 = unit(up if up is not None else np.cross(T[0], [1.0, 0, 0]))
        frames = []
        u = unit(n0 - np.dot(n0, T[0]) * T[0])
        for k in range(len(P)):
            u = unit(u - np.dot(u, T[k]) * T[k]); frames.append((u, np.cross(T[k], u)))
        s = np.linspace(0, L, len(P))
        F0 = frames
        for j in range(3):
            pts = []
            for k in range(len(P)):
                ph = 2 * math.pi * (s[k] / pitch) + j * 2 * math.pi / 3
                taper = 1 - 0.45 * (s[k] / L) ** 2
                u, w = frames[k]
                pts.append(P[k] + (u * math.sin(ph) * 0.55 + w * math.cos(2 * ph) * 0.2) * r * taper)
            pts = np.array(pts)
            # each strand's 'outward' = the braid's local w axis (face the viewer)
            def upf(p, P=P, F0=F0):
                k = int(np.argmin(np.linalg.norm(P - p, axis=1))); return F0[k][1]
            self.lock(pts, r * 0.5, thick=0.6, tone=tone + (j - 1) * 0.035, flow=flow, taper=4, belly=0.0,
                      root=-0.06, K=max(10, int(L * 2.4)), reg=reg, up=upf, flow_pow=1.2,
                      w_profile=lambda t: (1 - 0.45 * t ** 2))

    # ------------------------------------------------------------ export --
    def export(self, path_json, name, back_below=-1.0):
        V = np.vstack(self.V); T = np.vstack([t for t in self.T if len(t)])
        tone = np.concatenate(self.tone); flow = np.concatenate(self.flow); mat = np.concatenate(self.mat)
        reg = np.concatenate(self.reg)
        # anything hanging below the neck base rides the chest/spine
        reg = np.where((reg == 'head') & (V[:, 1] < back_below), 'hairback', reg)
        fn = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
        N = np.zeros_like(V)
        for k in range(3):
            np.add.at(N, T[:, k], fn)
        N = unit(N)
        order = np.r_[np.where(reg == 'head')[0], np.where(reg != 'head')[0]]
        inv = np.empty(len(V), int); inv[order] = np.arange(len(V))
        m = len(V); assert m < 65536, m
        rec = np.zeros((m, 10), np.uint8)
        rec[:, 0:6] = np.round(V[order] * 160).astype('<i2').view(np.uint8).reshape(m, 6)
        rec[:, 6:9] = np.round(N[order] * 126).astype(np.int8).view(np.uint8)
        rec[:, 9] = np.round(np.clip(flow[order], 0, 1) * 127).astype(np.uint8)
        idx = inv[T].astype('<u2').ravel()
        tones = np.round(np.clip(tone[order], -0.3, 0.3) * 100).astype(np.int8)
        mats = mat[order].astype(np.uint8)
        nh = int((reg == 'head').sum())
        spans = [['head', nh]] + ([['hairback', m - nh]] if m > nh else [])
        style = [m * 10, base64.b64encode(rec.tobytes() + idx.tobytes()).decode(), base64.b64encode(tones.tobytes()).decode(),
                 base64.b64encode(mats.tobytes()).decode(), spans]
        json.dump(style, open(path_json, 'w'))
        np.savez(path_json.replace('.json', '.npz'), v=V, t=T, mat=mat, tone=tone, flow=flow, reg=reg.astype(str))
        print(name, 'verts', m, 'tris', len(T), 'head', nh, 'back', m - nh, 'bbox', V.min(0).round(1), V.max(0).round(1))


# ---------------------------------------------------------------- helpers --
def wrap180(phi):
    return abs(((phi + 180) % 360) - 180)


def cap_mask(H, hairline, ear=True, min_y=1.5, extra=None, margin=1.2):
    """scalp mask from a hairline function hairline(phi) -> min elevation"""
    def keep(p, m):
        d = p - H.c
        phi = np.degrees(np.arctan2(d[:, 0], d[:, 2]))
        th = np.degrees(np.arcsin(np.clip(d[:, 1] / np.linalg.norm(d, axis=1), -1, 1)))
        hl = np.array([hairline(f) for f in phi])
        # the cap stops just above the hairline, tucked under the lock roots
        k = (th > hl + margin) & (p[:, 1] > min_y)
        if ear:
            k &= ~((np.abs(p[:, 0]) > 6.6) & (p[:, 1] < 11.2) & (p[:, 1] > 4.6) & (p[:, 2] > -4.4))
        if extra is not None:
            k &= extra(p, phi, th)
        return k
    return keep


def fall(S, phi, th, tip_phi, tip_th, offs, bias=0.0, n=16, tip_lift=0.0, jit=0.02):
    """crown-to-tip lock over the shell (tip below the hairline: bangs, sides)"""
    return S.toward(phi, th, S.H.dir(tip_phi, tip_th), offs, bias=bias, n=n, tip_lift=tip_lift, jit=jit)


def hang(S, path_over, pts, body_off=2.2, n_per=5, push=0.6):
    """continue an over-the-head path with free points (long hair), kept clear
    of the body (and so of collars) by body_off"""
    return S.then(path_over, pts, n_per=n_per, push=push, body_off=body_off)


def bun(S, c, r, axis, turns=2.6, locks=7, tone=0.0, seed_phase=0.0, flatten=0.8, mat=HAIR):
    """coiled bun: locks wound in a spiral over a squashed sphere"""
    axis = unit(axis)
    ref = np.array([0, 0, 1.0]) if abs(axis[2]) < 0.9 else np.array([1.0, 0, 0])
    u = unit(np.cross(axis, ref)); w = np.cross(axis, u)
    c = np.asarray(c, float)
    for i in range(locks):
        a0 = seed_phase + 2 * math.pi * i / locks
        pts = []
        N = 40
        for k in range(N):
            t = k / (N - 1)
            lat = -1.05 + 2.0 * t                      # from the base to the top of the bun
            ang = a0 + turns * 2 * math.pi * t * 0.5
            rr = r * math.cos(lat * math.pi / 2 * 0.92)
            pts.append(c + axis * r * flatten * math.sin(lat * math.pi / 2) + (u * math.cos(ang) + w * math.sin(ang)) * (rr + 0.25))
        pts = np.array(pts)
        S.lock(pts, r * 0.62, thick=0.55, tone=tone + 0.04 * (i % 2), flow=0.0, up=lambda p, c=c: unit(p - c),
               w_profile=lambda t: (0.7 + 0.3 * math.sin(math.pi * t)) * (1 - 0.85 * t ** 3), root=-0.05, shine=(0.3, 0.6), K=30)
    S.sphere(c, r * 0.88, HAIR, scale=(1, flatten, 1) if abs(axis[1]) > 0.9 else (1, 1, 1), tone=tone - 0.18)


def bow(S, c, size, mat=DYE, facing=(0, 0, -1.0), tilt=0.0, tails=1.0):
    """butterfly ribbon bow: knot, two loops, two tails"""
    c = np.asarray(c, float)
    f = unit(facing)
    side = unit(np.cross([0, 1.0, 0], f))
    if tilt:
        up0 = np.array([0, 1.0, 0])
        side = unit(side * math.cos(tilt) + up0 * math.sin(tilt))
    up = unit(np.cross(f, side))
    S.sphere(c, size * 0.32, mat, scale=(1.2, 1, 0.9))
    for s in (-1, 1):
        pts = []
        for k in range(26):
            a = 2 * math.pi * k / 25
            # teardrop loop out to the side
            x = size * (0.55 + 0.55 * (1 - math.cos(a))) * 0.95
            y = size * 0.55 * math.sin(a) * (0.6 + 0.4 * (1 - math.cos(a)) / 2)
            pts.append(c + side * s * x * 0.9 + up * (y + 0.12 * size * (1 - math.cos(a))) + f * 0.15 * size * math.sin(a / 2))
        pts = np.array(pts)
        S.lock(pts, size * 0.42, thick=0.18, tone=0.0, flow=0.04, mat=mat, up=f,
               w_profile=lambda t: 0.55 + 0.45 * math.sin(math.pi * t), K=26, root=0.0, shine=None, cap_root=False)
        if tails:
            tl = [c, c + side * s * size * 0.35 - up * size * 0.6, c + side * s * size * 0.65 - up * size * 1.5 * tails,
                  c + side * s * size * 0.55 - up * size * 2.4 * tails + f * 0.3]
            P = catmull(np.array(tl), 6)
            S.lock(P, size * 0.3, thick=0.15, tone=0.0, flow=0.18, mat=mat, up=f,
                   w_profile=lambda t: 0.8 + 0.35 * t, K=14, root=0.0, shine=None, cap_root=False)


def wavy(S, P, amp, wl=4.0, phase=0.0, grow=1.0, normal_amp=0.0):
    """add a sideways wave along a path (amplitude grows toward the tip)"""
    P = resample(P, max(10, int(arclen(P) / 0.6)))
    T = unit(np.gradient(P, axis=0))
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    out = P.copy()
    for k in range(len(P)):
        n = S.H.normal_at(P[k]) if np.linalg.norm(P[k] - S.H.c) < 14 else unit(P[k] - S.H.c)
        side = unit(np.cross(T[k], n))
        t = s[k] / (s[-1] + 1e-9)
        a = amp * (t ** grow if grow else 1.0)
        out[k] = P[k] + side * a * math.sin(2 * math.pi * s[k] / wl + phase) + n * normal_amp * a * math.cos(2 * math.pi * s[k] / wl + phase)
    return out
