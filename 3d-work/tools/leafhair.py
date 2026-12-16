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
             up=None, M=5, K=None, mat=4, twist=0.0):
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
            a = leaf_profile(t, r0, peak, tip_pow)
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

    def save(self, path):
        V = np.vstack(self.V); F = np.vstack(self.F); A = np.vstack(self.attr)
        np.savez(path, v=V, f=F, attr=A)
        print(path, 'verts', len(V), 'tris', len(F), 'locks', self.lock_id, 'bbox', V.min(0).round(1), V.max(0).round(1))
