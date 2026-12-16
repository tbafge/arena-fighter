# Helpers for the premium (gacha) outfits: projection onto surfaces, filigree,
# feathers, cabochon gems, star outlines, arm / shin frames. Game units.
import math, numpy as np, bpy
from mathutils import Vector, kdtree
from mathutils.bvhtree import BVHTree
import garment_kit as gk
from garment_kit import link, evaluate, add, ring_loft, tube, smooth_path


def kd_of(v):
    kd = kdtree.KDTree(len(v))
    for i, p in enumerate(v):
        kd.insert(Vector(p), i)
    kd.balance(); return kd


def vnormals(v, t):
    fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); vn = np.zeros_like(v)
    for k in range(3):
        np.add.at(vn, t[:, k], fn)
    return vn / (np.linalg.norm(vn, axis=1, keepdims=True) + 1e-9)


def push_out_of(v, ov, ot, margin, sel, reach=2.5):
    kd = kd_of(ov); on = vnormals(ov, ot); v = v.copy()
    for i in np.where(sel)[0]:
        _, j, dist = kd.find(Vector(v[i])); d = np.dot(v[i] - ov[j], on[j])
        if dist < reach and d < margin:
            v[i] += (margin - d) * on[j]
    return v


def solid(name, v, f, th, off=0.0):
    ob = link(name, v, f); so = ob.modifiers.new('solid', 'SOLIDIFY'); so.thickness = th; so.offset = off
    return evaluate(ob)


def strip_faces(n):
    return [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n - 1)]


def grid_faces(R, C):
    return [(r * C + c, r * C + c + 1, (r + 1) * C + c + 1, (r + 1) * C + c) for r in range(R - 1) for c in range(C - 1)]


class Surface:
    """ray-cast projection onto a mesh (front: rays travel -z; back: +z)"""
    def __init__(self, v, t):
        self.v, self.t = v, t
        self.bvh = BVHTree.FromPolygons([tuple(p) for p in v], [tuple(f) for f in t])

    def at(self, x, h, lift=0.0, back=False):
        o = Vector((x, -h, -40.0 if back else 40.0)); d = Vector((0, 0, 1.0 if back else -1.0))
        hit = self.bvh.ray_cast(o, d)
        if hit[0] is None:
            return None
        n = np.array(hit[1]); n = n if (n[2] < 0) == back else -n
        return np.array(hit[0]) + n * lift

    def radial(self, h, ang, cz=0.5, lift=0.0):
        """ray from outside toward the vertical axis at height h, angle ang (0 = front, +x = pi/2)"""
        d = np.array([math.sin(ang), 0.0, math.cos(ang)])
        o = np.array([0.0, -h, cz]) + d * 40
        hit = self.bvh.ray_cast(Vector(o), Vector(-d))
        if hit[0] is None:
            return None
        n = np.array(hit[1]); n = n if np.dot(n, d) > 0 else -n
        return np.array(hit[0]) + n * lift

    def nearest(self, p, lift=0.0):
        q, n, _, _ = self.bvh.find_nearest(Vector(p))
        n = np.array(n); d = np.array(p) - np.array(q)
        if np.dot(n, d) < 0:
            n = -n
        return np.array(q) + n * lift


def project_path(surf, pts_xh, lift, back=False, smooth=2):
    P = []
    for x, h in pts_xh:
        p = surf.at(x, h, lift, back)
        if p is not None:
            P.append(p)
    P = np.array(P)
    return smooth_path(P, smooth) if len(P) > 3 else P


def bezier(p0, p1, p2, p3, n=12):
    t = np.linspace(0, 1, n)[:, None]
    return (1 - t) ** 3 * np.array(p0) + 3 * (1 - t) ** 2 * t * np.array(p1) + 3 * (1 - t) * t ** 2 * np.array(p2) + t ** 3 * np.array(p3)


def scroll_xh(x0, h0, s, size=3.0, curl=1.0):
    """an S/C filigree scroll in (x, h) from (x0, h0) curling outward on side s"""
    a = bezier((x0, h0), (x0 + s * size * 0.9, h0 - size * 0.5), (x0 + s * size * 1.25, h0 + size * 0.55), (x0 + s * size * 0.55, h0 + size * 0.7), 14)
    ang = np.linspace(0, 1.6 * math.pi * curl, 10)
    c = np.array([x0 + s * size * 0.55, h0 + size * 0.38])
    r = np.linspace(size * 0.32, size * 0.08, 10)
    spiral = np.c_[c[0] + s * r * np.sin(ang + math.pi * 0.0) * -1, c[1] + r * np.cos(ang)]
    return np.vstack([a, spiral[1:]])


def heart_outline(n=28):
    t = np.linspace(0, 2 * math.pi, n, endpoint=False)
    x = 16 * np.sin(t) ** 3
    y = 13 * np.cos(t) - 5 * np.cos(2 * t) - 2 * np.cos(3 * t) - np.cos(4 * t)
    return np.c_[x / 17.0, y / 17.0]          # roughly unit size, point down


def star_outline(points=5, inner=0.45, n_per=2):
    pts = []
    for k in range(points * 2):
        r = 1.0 if k % 2 == 0 else inner
        a = k * math.pi / points
        pts.append((r * math.sin(a), r * math.cos(a)))
    return np.array(pts)


def gem(center, normal, up, outline, size, depth, part, region, bezel_part=None, bezel_r=0.2):
    """cabochon / faceted gem from a 2D outline (u right, v up) facing `normal`"""
    n = np.array(normal, float); n /= np.linalg.norm(n)
    u = np.cross(up, n); u /= np.linalg.norm(u); w = np.cross(n, u)
    O = np.array(outline) * size
    ring0 = np.array([center + u * a + w * b for a, b in O])
    ring1 = np.array([center + (u * a + w * b) * 0.62 + n * depth * 0.7 for a, b in O])
    back = np.array([center + (u * a + w * b) * 0.9 - n * depth * 0.4 for a, b in O])
    v, f = ring_loft([back, ring0, ring1], closed_ends=False)
    m = len(O); top = len(v); bot = top + 1
    v = np.vstack([v, center + n * depth, center - n * depth * 0.4])
    for i in range(m):
        f.append((2 * m + i, 2 * m + (i + 1) % m, top))
        f.append(((i + 1) % m, i, bot))
    add(v, gk.tris_of(f), part, region)
    if bezel_part is not None:
        pv, pt = tube(np.vstack([ring0, ring0[:1]]) + n * 0.05, bezel_r, 4); add(pv, pt, bezel_part, region)
    return ring0


def feather(root, direction, normal, length, width, part, tip_part, region, curl=0.0, twist=0.0, n=10, th=0.0, tip_frac=0.2, shape='round'):
    """a soft feather: spine from root along `direction`, flat in the plane with `normal`.
    shape 'round' = rounded tip (overlapping wing / hem feathers), 'pointed' = tapered.
    th 0 = single-sided (the fighter material is double-sided). The last `tip_frac` of the
    length is a separate part (gold-tipped feathers)."""
    d = np.array(direction, float); d /= np.linalg.norm(d)
    nrm = np.array(normal, float); nrm -= d * np.dot(nrm, d); nrm /= np.linalg.norm(nrm)
    side = np.cross(nrm, d)
    t = np.linspace(0, 1, n)
    if shape == 'round':
        tt = t ** 0.8
        prof = np.sqrt(np.clip(1 - ((tt - 0.55) / 0.55) ** 2, 0, 1)) ** 0.7
        prof = np.maximum(prof, 0.16 * (1 - t))
    else:
        prof = np.sin(np.clip(t * 1.05, 0, 1) ** 0.75 * math.pi) * 0.85 + 0.15 * (t < 0.9)
        prof[0] = 0.18
    prof[-1] = min(prof[-1], 0.05)
    rows = []
    for i, ti in enumerate(t):
        c = root + d * length * ti + nrm * curl * length * ti * ti
        sd = side * math.cos(twist * ti) + nrm * math.sin(twist * ti)
        wv = width * prof[i]
        rows.append(np.array([c - sd * wv * 0.55, c + nrm * 0.1 * width * prof[i], c + sd * wv * 0.45]))
    V = np.vstack(rows)
    k = int(round((1 - tip_frac) * (n - 1)))
    quads = lambda r0, r1: [(r * 3 + c, r * 3 + c + 1, (r + 1) * 3 + c + 1, (r + 1) * 3 + c) for r in range(r0, r1) for c in range(2)]
    for faces, pid in ((quads(0, k), part), (quads(k, n - 1), tip_part)):
        if not faces:
            continue
        if th > 0:
            pv, pt = solid('Feather', V, faces, th)
        else:
            used = sorted({i for f in faces for i in f}); rm = {o: i for i, o in enumerate(used)}
            pv, pt = V[used], gk.tris_of([tuple(rm[i] for i in f) for f in faces])
        add(pv, pt, pid, region)


def arm_section(BP, BH, REG, s, h_, extra, N=18, h0=12, h1=46, sign_src=None):
    src = BP if sign_src is None else sign_src
    arm = (REG == 'arm') & (np.sign(src[:, 0]) == s) & (BH > h0) & (BH < h1)
    q = BP[arm]; c0 = q.mean(0)
    d = np.linalg.svd(q - c0)[2][0]; d = d if d[1] < 0 else -d
    tt = (np.array([0, -h_, 0]) - c0)[1] / d[1]
    proj = (q - c0) @ d; sel = np.abs(proj - tt) < 0.9
    cc = q[sel].mean(0); rad = np.linalg.norm((q[sel] - cc) - np.outer((q[sel] - cc) @ d, d), axis=1)
    u = np.cross(d, [0, 0, 1.0]); u /= np.linalg.norm(u); w = np.cross(d, u)
    a = np.linspace(-np.pi, np.pi, N, endpoint=False)
    r = np.percentile(rad, 92) + extra
    return cc + r * (np.outer(np.cos(a), u) + np.outer(np.sin(a), w)), cc, r, d, u, w


def shin_f(s, hh):
    t_ = np.clip((hh - 88) / 32, 0, 1)
    return np.array([s * (9.5 + 2.0 * t_), -hh, 0.3]), 5.0 - 1.5 * t_


def shin_m(s, hh):
    t_ = np.clip((hh - 88) / 32, 0, 1)
    return np.array([s * (11.0 + 3.0 * t_), -hh, 0.5]), 5.0 - 1.3 * t_
