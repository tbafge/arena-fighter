# VRoid-style hair: leaf-shaped, slightly curved sheet locks fanned out from a
# whorl or a part line, heavily overlapped, with volume, and tips that flick
# away from the head. Geometry only (numpy); Blender bakes the shading depth
# (tools/leaf_bake.py) and leaf_export.py writes the game record.
import math, numpy as np
from hair_kit import Head, unit, resample, arclen, catmull


def leaf_profile(t, r0=0.12, peak=0.5, tip_pow=1.35):
    if t < peak:
        x = t / peak
        return r0 + (1 - r0) * (x * (2 - x)) ** 0.8
    x = (t - peak) / (1 - peak)
    return max(0.0, math.cos(0.5 * math.pi * x)) ** tip_pow


class LeafHair:
    def __init__(self, head, seed=1):
        self.H = head
        self.rng = np.random.default_rng(seed)
        self.V, self.F, self.attr = [], [], []     # attr: lock, t, s, top, layer, flow, mat
        self.n = 0
        self.lock_id = 0

    # ------------------------------------------------------------ guides --
    def path(self, root, tip, offs, bias=0.0, n=18, flick=0.0, flick_from=0.7, extend=None, push=0.5, body_off=1.2):
        """over-the-shell path from root (phi, th) to tip (phi, th); offs sampled
        along it; flick lifts the end away from the head; extend = free 3D
        points to continue past the shell (long hair)."""
        H = self.H
        r = H.dir(*root); a = H.dir(*tip)
        om = math.acos(float(np.clip(np.dot(r, a), -1, 1)))
        t = np.linspace(0, 1, n)
        D = []
        for tt in t:
            d = r if om < 1e-4 else (math.sin((1 - tt) * om) * r + math.sin(tt * om) * a) / math.sin(om)
            D.append(unit(d + bias * math.sin(math.pi * tt) * np.array([0, 1.0, 0])))
        o = np.interp(t, np.linspace(0, 1, len(offs)), offs)
        x = np.clip((t - flick_from) / (1 - flick_from), 0, 1)
        o = o + flick * x ** 2
        P = H.shell(np.array(D), o)
        if extend is not None:
            tail = catmull(np.vstack([P[-2:], np.asarray(extend, float)]), 5)[5:]
            tail = H.push_out(tail, push, body_off)
            P = np.vstack([P, tail])
        return P

    def bend(self, P, amount, start=0.55):
        """swing the end of a lock sideways (S-curves, like hand-made hair)"""
        P = resample(P, max(12, len(P)))
        T = unit(np.gradient(P, axis=0))
        out = P.copy()
        for k in range(len(P)):
            t = k / (len(P) - 1)
            x = max(0.0, (t - start) / (1 - start))
            n = self.H.normal_at(P[k]) if np.linalg.norm(P[k] - self.H.c) < 13 else unit(P[k] - self.H.c)
            side = unit(np.cross(T[k], n))
            out[k] = P[k] + side * amount * x * x
        return out

    # -------------------------------------------------------------- lock --
    def leaf(self, path, W, layer=1, curv=0.2, thick=0.22, r0=0.12, peak=0.5, tip_pow=1.35, flow=0.06, flow_from=0.4,
             up=None, M=5, K=None, mat=4, twist=0.0, profile=None):
        H = self.H
        P = np.asarray(path, float)
        L = arclen(P)
        K = K or int(np.clip(L / 0.85 + 3, 10, 24))
        P = resample(P, K)
        T = unit(np.gradient(P, axis=0))
        rings, verts, at = [], [], []
        u_prev = None
        sT = np.linspace(-1, 1, M)
        sB = np.linspace(1, -1, M)[1:-1]
        lid = self.lock_id; self.lock_id += 1
        for k in range(K):
            t = k / (K - 1)
            if up is None:
                nrm = H.normal_at(P[k]) if np.linalg.norm(P[k] - H.c) < 13 else unit(P[k] - H.c)
            else:
                nrm = unit(up(P[k]) if callable(up) else up)
            u = unit(np.cross(T[k], nrm))
            if u_prev is not None:
                if np.dot(u, u_prev) < 0:
                    u = -u
                u = unit(0.6 * u + 0.4 * (u_prev - np.dot(u_prev, T[k]) * T[k]))
            u_prev = u
            v = unit(np.cross(u, T[k]))
            if np.dot(v, nrm) < 0:
                v = -v
            if twist:
                a = twist * t
                u, v = u * math.cos(a) + v * math.sin(a), v * math.cos(a) - u * math.sin(a)
            a = profile(t) if profile else leaf_profile(t, r0, peak, tip_pow)
            w = W * a
            if k == K - 1 or w < 1e-3:
                rings.append([len(verts)]); verts.append(P[k]); at.append((lid, t, 0.0, 1, layer)); break
            ring = []
            for s in sT:
                ring.append(len(verts)); verts.append(P[k] + u * s * w + v * (curv * w * (1 - s * s)))
                at.append((lid, t, s, 1, layer))
            th = thick * min(1.0, a * 1.6)
            for s in sB:
                ring.append(len(verts)); verts.append(P[k] + u * s * w * 0.94 + v * (curv * w * (1 - s * s) - th * (1 - s * s) ** 0.5))
                at.append((lid, t, s, 0, layer))
            rings.append(ring)
        tris = []
        for k in range(len(rings) - 1):
            r0_, r1_ = rings[k], rings[k + 1]
            m = len(r0_)
            for i in range(m):
                a0, a1 = r0_[i], r0_[(i + 1) % m]
                if len(r1_) == 1:
                    tris.append((a0, a1, r1_[0]))
                else:
                    b0, b1 = r1_[i], r1_[(i + 1) % m]
                    tris += [(a0, a1, b1), (a0, b1, b0)]
        c0 = len(verts); verts.append(P[0] - T[0] * 0.05); at.append((lid, 0.0, 0.0, 0, layer))
        m = len(rings[0])
        for i in range(m):
            tris.append((c0, rings[0][(i + 1) % m], rings[0][i]))
        verts = np.array(verts); tris = np.array(tris)
        # outward winding: the top face must face along +v
        fn = np.cross(verts[tris[:, 1]] - verts[tris[:, 0]], verts[tris[:, 2]] - verts[tris[:, 0]])
        ctr = verts[tris].mean(1)
        mid = P[np.clip(np.round(np.array([a[1] for a in at])[tris[:, 0]] * (K - 1)).astype(int), 0, K - 1)]
        if np.mean(np.sum(fn * (ctr - mid), 1)) < 0:
            tris = tris[:, [0, 2, 1]]
        at = np.array(at, float)
        fl = flow * np.clip((at[:, 1] - flow_from) / (1 - flow_from), 0, 1) ** 1.5
        self.V.append(verts); self.F.append(tris + self.n)
        self.attr.append(np.c_[at, fl, np.full(len(verts), mat)])
        self.n += len(verts)
        return P

    def mesh(self, V, F, mat, layer=3, flow=0.0):
        V = np.asarray(V, float); F = np.asarray(F, int)
        at = np.zeros((len(V), 7)); at[:, 0] = -1; at[:, 3] = 1; at[:, 4] = layer; at[:, 5] = flow; at[:, 6] = mat
        self.V.append(V); self.F.append(F + self.n); self.attr.append(at); self.n += len(V)

    def absorb(self, S, layer=3):
        """take the pieces built with a hair_kit Style (accessories, braids)"""
        base = 0                      # Style stores indices offset by its running count
        for v, t, m, fl in zip(S.V, S.T, S.mat, S.flow):
            self.mesh(v, np.asarray(t, int) - base, int(m[0]), layer=layer, flow=0.0)
            self.attr[-1][:, 5] = fl
            base += len(v)

    # ------------------------------------------------------------ extras --
    def to_point(self, root, target, offs, n=18, bias=0.0, end_off=None):
        """over-the-shell path from root (phi, th) that ends exactly at a 3D point
        (a tie, a bun): gathered hair"""
        H = self.H
        d = unit(np.asarray(target, float) - H.c)
        th = math.degrees(math.asin(np.clip(d[1], -1, 1))); ph = math.degrees(math.atan2(d[0], d[2]))
        P = self.path(root, (ph, th), offs, bias=bias, n=n)
        # blend the last third onto the exact target
        k = len(P); w = np.clip((np.arange(k) / (k - 1) - 0.6) / 0.4, 0, 1)[:, None] ** 2
        return P * (1 - w) + np.asarray(target, float) * w

    def wave(self, P, amp, wl=6.0, phase=0.0, grow=1.0):
        P = resample(P, max(14, int(arclen(P) / 0.6)))
        T = unit(np.gradient(P, axis=0))
        s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
        out = P.copy()
        for k in range(len(P)):
            n = self.H.normal_at(P[k]) if np.linalg.norm(P[k] - self.H.c) < 13 else unit(P[k] - self.H.c)
            side = unit(np.cross(T[k], n))
            t = s[k] / (s[-1] + 1e-9)
            out[k] = P[k] + side * amp * (t ** grow) * math.sin(2 * math.pi * s[k] / wl + phase)
        return out

    def tail(self, centre, n_locks, W, radius, flow=0.4, flow_from=0.15, layer=1, spread=1.0, tone_jit=0.0,
             r0=0.35, peak=0.35, tip_pow=1.2, plane=None, curv=0.24):
        """a ponytail / twin tail: leaf locks arranged round a centre line, facing
        outward, gathered at the tie and fanning toward the tips. plane = a vector:
        flatten the bundle across it (blade-shaped tails)."""
        C = resample(np.asarray(centre, float), 40)
        T = unit(np.gradient(C, axis=0))
        ref = np.array([1.0, 0, 0]) if abs(T[0][0]) < 0.8 else np.array([0, 0, 1.0])
        u = unit(np.cross(T[0], ref))
        frames = []
        for k in range(len(C)):
            u = unit(u - np.dot(u, T[k]) * T[k]); frames.append((u, np.cross(T[k], u)))
        t = np.linspace(0, 1, len(C))
        rad = radius * (0.55 + 0.45 * np.sin(np.pi * np.clip(t * 1.3, 0, 1))) * (1 + 0.6 * spread * t ** 2)
        out = []
        for i in range(n_locks):
            a = 2 * math.pi * i / n_locks + self.rng.uniform(-0.2, 0.2)
            P = []
            for k in range(len(C)):
                uu, ww = frames[k]
                d = uu * math.cos(a) + ww * math.sin(a)
                if plane is not None:
                    pl = unit(np.asarray(plane, float)); d = unit(d - 0.65 * np.dot(d, pl) * pl)
                P.append(C[k] + d * rad[k])
            P = np.array(P)
            P[-6:] += self.rng.normal(0, 0.25, 3) * np.linspace(0, 1, 6)[:, None]

            def up(p, C=C):
                k = int(np.argmin(np.linalg.norm(C - p, axis=1)))
                return unit(p - C[k]) if np.linalg.norm(p - C[k]) > 1e-3 else frames[k][0]
            out.append(self.leaf(P, W * self.rng.uniform(0.9, 1.1), layer=layer, curv=curv, flow=flow, flow_from=flow_from,
                                 up=up, r0=r0, peak=peak, tip_pow=tip_pow))
        return out

    def bun(self, c, R, axis, n=7, turns=0.9, W=None, layer=2):
        """a bun wound from leaf locks round a squashed sphere"""
        axis = unit(axis); c = np.asarray(c, float)
        ref = np.array([0, 0, 1.0]) if abs(axis[2]) < 0.9 else np.array([1.0, 0, 0])
        u = unit(np.cross(axis, ref)); w = np.cross(axis, u)
        W = W or R * 0.85
        for i in range(n):
            a0 = 2 * math.pi * i / n
            P = []
            for k in range(30):
                t = k / 29
                lat = math.radians(-60 + 140 * t)
                ang = a0 + turns * 2 * math.pi * t
                P.append(c + R * (math.cos(lat) * (u * math.cos(ang) + w * math.sin(ang)) + 0.85 * math.sin(lat) * axis))
            self.leaf(np.array(P), W, layer=layer, curv=0.3, flow=0.0, up=lambda p, c=c: unit(p - c), r0=0.5, peak=0.4, tip_pow=1.1)

    def save(self, path):
        V = np.vstack(self.V); F = np.vstack(self.F); A = np.vstack(self.attr)
        np.savez(path, v=V, f=F, attr=A)
        print(path, 'verts', len(V), 'tris', len(F), 'locks', self.lock_id, 'bbox', V.min(0).round(1), V.max(0).round(1))


def ribbon_bow(L, c, size, facing, mat=11, tails=1.0, tilt=0.0):
    """butterfly bow: a knot, two puffy teardrop loops (front and back ribbon
    pressed together), two hanging tails with notched ends"""
    f = unit(np.asarray(facing, float)); c = np.asarray(c, float)
    side = unit(np.cross([0, 1.0, 0], f)); up = unit(np.cross(f, side))
    if tilt:
        side, up = side * math.cos(tilt) + up * math.sin(tilt), up * math.cos(tilt) - side * math.sin(tilt)

    def loop(t):
        if t < 0.55:
            return 0.28 + 0.72 * math.sin(0.5 * math.pi * t / 0.55)
        x = (t - 0.55) / 0.45
        return max(0.0, 1 - x * x) ** 0.5

    for s_ in (-1, 1):
        pts = [c, c + size * (side * s_ * 0.9 + up * 0.25 + f * 0.15), c + size * (side * s_ * 1.9 + up * 0.45 + f * 0.1),
               c + size * (side * s_ * 2.4 + up * 0.35)]
        L.leaf(catmull(np.array(pts), 6), 0.95 * size, layer=3, curv=0.38, thick=0.45 * size, flow=0.03, up=f, mat=mat,
               profile=loop, K=18)
        if tails:
            pts = [c - up * 0.2 * size, c + size * (side * s_ * 0.5 - up * 1.2), c + size * (side * s_ * 0.9 - up * 2.5 * tails) + f * 0.3]
            L.leaf(catmull(np.array(pts), 6), 0.42 * size, layer=3, curv=0.12, thick=0.1, flow=0.2, up=f, mat=mat,
                   profile=lambda t: 0.8 + 0.3 * t if t < 0.9 else 1.1 * (1 - t) / 0.1 + 0.25, K=16)
    L.leaf(np.array([c - up * 0.42 * size + f * 0.1, c + f * 0.3, c + up * 0.42 * size + f * 0.1]), 0.45 * size, layer=3,
           curv=0.35, thick=0.4 * size, up=f, mat=mat, profile=lambda t: 1.0 if t < 0.85 else 0.6, K=6)


def torus(c, axis, R, r, segs=20, rs=6):
    axis = unit(axis); u = unit(np.cross(axis, [0, 1.0, 0]) if abs(axis[1]) < 0.9 else np.cross(axis, [1.0, 0, 0])); w = np.cross(axis, u)
    V, F = [], []
    c = np.asarray(c, float)
    for i in range(segs):
        a = 2 * math.pi * i / segs
        cc = c + R * (u * math.cos(a) + w * math.sin(a)); dd = unit(cc - c)
        for k in range(rs):
            b = 2 * math.pi * k / rs
            V.append(cc + r * (dd * math.cos(b) + axis * math.sin(b)))
    for i in range(segs):
        for k in range(rs):
            a0 = i * rs + k; a1 = i * rs + (k + 1) % rs; b0 = ((i + 1) % segs) * rs + k; b1 = ((i + 1) % segs) * rs + (k + 1) % rs
            F += [(a0, b0, b1), (a0, b1, a1)]
    return np.array(V), np.array(F)
