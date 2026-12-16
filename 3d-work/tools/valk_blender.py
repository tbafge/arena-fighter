# Astral Valkyrie (female outfit 3) - Blender build on the female body.
# Long-sleeved bodysuit and tights; polished winged cuirass (V-point plastron,
# engraved wing lines, faceted glowing core gem in a gold bezel), gorget,
# winged pauldrons with three feather blades, forearm bracers, a flared
# pleated battle skirt with silver side tassets, armoured greaves with knee
# cops over heeled boots. Metal pieces take the lining colour, trims are gold.
# usage: bvenv/bin/python valk_blender.py base1.npz OUTDIR
import sys, os, math, numpy as np, bpy
sys.path.insert(0, os.path.dirname(__file__))
from mathutils import Vector, kdtree
from mathutils.bvhtree import BVHTree
import garment_kit as gk
from garment_kit import link, evaluate, tris_of, add, body_push, ring_loft, ellipse, tube, sphere, boundary_loops, smooth_path

BASE, OUTDIR = sys.argv[-2:]
os.makedirs(OUTDIR, exist_ok=True)
b = np.load(BASE, allow_pickle=True)
BP, BN, REG, BF = b['p'].astype(float), b['n'].astype(float), b['reg'], b['faces'].astype(int)
BH = -BP[:, 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
gk.setup(bpy.context.scene, BP, BN)
PARTS = {1: (24, 'suit'), 2: (29, 'cuirass'), 3: (24, 'gold'), 4: (11, 'gem'), 5: (25, 'skirt'), 6: (26, 'tights'),
         7: (27, 'boots'), 8: (29, 'pauldron'), 9: (29, 'bracer'), 10: (29, 'greave'), 11: (24, 'tasset')}
shoulders = (REG == 'neck') & ((np.abs(BP[:, 0]) > 4.5) | (BP[:, 2] < -1.5))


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


def arm_section(s, h_, extra, N=18, h0=12, h1=46):
    arm = (REG == 'arm') & (np.sign(BP[:, 0]) == s) & (BH > h0) & (BH < h1)
    q = BP[arm]; c0 = q.mean(0)
    d = np.linalg.svd(q - c0)[2][0]; d = d if d[1] < 0 else -d
    tt = (np.array([0, -h_, 0]) - c0)[1] / d[1]
    proj = (q - c0) @ d; sel = np.abs(proj - tt) < 0.9
    cc = q[sel].mean(0); rad = np.linalg.norm((q[sel] - cc) - np.outer((q[sel] - cc) @ d, d), axis=1)
    u = np.cross(d, [0, 0, 1.0]); u /= np.linalg.norm(u); w = np.cross(d, u)
    a = np.linspace(-np.pi, np.pi, N, endpoint=False)
    return cc + (np.percentile(rad, 92) + extra) * (np.outer(np.cos(a), u) + np.outer(np.sin(a), w))


def solid(name, v, f, th, off=0.0):
    ob = link(name, v, f); so = ob.modifiers.new('solid', 'SOLIDIFY'); so.thickness = th; so.offset = off
    return evaluate(ob)


def shin_c(s, hh):
    t_ = np.clip((hh - 88) / 32, 0, 1)
    return np.array([s * (9.5 + 2.0 * t_), -hh, 0.3]), 5.0 - 1.5 * t_


# ================================================== bodysuit + tights ==
sv_, st_ = gk.make_shell(BF, REG, (REG == 'torso') | shoulders | ((REG == 'arm') & (BH < 44.6)), 0.32, relax_n=3)
add(sv_, st_, 1, np.where((np.abs(sv_[:, 0]) > 9.5) & (-sv_[:, 1] > 6), 'arm', 'torso'))
tv_, tt_ = gk.make_shell(BF, REG, (REG == 'leg') & (BH < 90.5), 0.25, relax_n=3)
add(tv_, tt_, 6, 'leg')

# ===================================================== battle skirt ==
body = (REG == 'torso') | (REG == 'leg')
HS = [30.6, 32.6, 35.5, 39.0, 42.5, 46.0, 49.5, 53.0]
MG = [0.75, 0.9, 1.15, 1.4, 1.7, 2.0, 2.3, 2.6]
rings, prx, prz = [], 0, 0
a = np.linspace(0, 2 * np.pi, 72, endpoint=False)
SK = []
for k, (hh, mg) in enumerate(zip(HS, MG)):
    q = BP[body & (np.abs(BH - hh) < 1.2)]
    cz = (q[:, 2].min() + q[:, 2].max()) / 2 + 0.2
    rx = max(np.abs(q[:, 0]).max() + mg, prx); rz = max((q[:, 2].max() - q[:, 2].min()) / 2 + mg * 0.6, prz)   # shallow front-to-back
    prx, prz = rx, rz
    pl = 1 + 0.035 * np.cos(18 * a) * np.clip((hh - 33) / 14, 0, 1)
    SK.append((hh, cz, rx, rz))
    rings.append(np.c_[rx * pl * np.sin(a), np.full(72, -hh), cz + rz * pl * np.cos(a)])
skv, skf = ring_loft(rings, closed_ends=False)
skv, skt = solid('Skirt', skv, skf, 0.35, -1)
add(skv, skt, 5, np.where(-skv[:, 1] < 40, 'torso', 'skirt2'))
hem = rings[-1]; c = hem.mean(0)
pv, pt = tube(np.vstack([hem, hem[:1]]), 0.3, 4); add(pv, pt, 3, 'skirt2')
# ===================================================== winged cuirass ==
def cuirass_kill(c):
    h_ = -c[1]
    bottom = (30.8 - abs(c[0]) * 1.2) if c[2] > 0 else 25.0
    return h_ > bottom


cv_, ct_ = gk.make_shell(BF, REG, REG == 'torso', 1.1, relax_n=9, kill=cuirass_kill)
add(cv_, ct_, 2, 'torso')
c_kd = kd_of(cv_); c_n = vnormals(cv_, ct_)
c_bvh = BVHTree.FromPolygons([tuple(p) for p in cv_], [tuple(f) for f in ct_])
for loop in boundary_loops(ct_):                       # gold rolled edges
    path = smooth_path(cv_[loop + [loop[0]]], 3)
    pv, pt = tube(path, 0.34, 5); add(pv, pt, 3, 'torso')
# core gem in a gold bezel at the sternum
hit = c_bvh.ray_cast(Vector((0.0, -13.6, 30.0)), Vector((0, 0, -1.0)))
gc = np.array(hit[0]); gn = np.array(hit[1]); gn = gn if gn[2] > 0 else -gn
pv, pt = sphere(gc + gn * 0.7, 1.55, (1, 1.15, 0.7), 6, 4); add(pv, pt, 4, 'torso')
ring = ellipse(gc[0], gc[1], gc[2] + 0.5, 2.0, 0.01, 20)
ring = np.c_[gc[0] + 2.0 * np.sin(np.linspace(0, 2 * np.pi, 20, endpoint=False)), gc[1] + 2.25 * np.cos(np.linspace(0, 2 * np.pi, 20, endpoint=False)), np.full(20, gc[2] + 0.45)]
pv, pt = tube(np.vstack([ring, ring[:1]]), 0.3, 5); add(pv, pt, 3, 'torso')

# =========================================================== gorget ==
ncol = BP[(REG == 'neck') & (np.abs(BP[:, 0]) < 4.5) & (BH > 0.5) & (BH < 6)]
czc = (ncol[:, 2].min() + ncol[:, 2].max()) / 2
rx0 = np.abs(ncol[:, 0]).max() + 0.6; rz0 = (ncol[:, 2].max() - ncol[:, 2].min()) / 2 + 0.6
ang = np.linspace(0, 2 * np.pi, 36, endpoint=False)
rows = [np.c_[rx0 * sc * np.sin(ang), np.full(36, -hh), czc + rz0 * sc * np.cos(ang)] for hh, sc in ((7.4, 1.42), (5.2, 1.14), (3.2, 1.0))]
gv, gf = ring_loft(rows, closed_ends=False)
pv, pt = solid('Gorget', gv, gf, 0.45, 1); add(pv, pt, 2, np.where(-pv[:, 1] < 4, 'neck', 'torso'))
for r_ in (rows[0], rows[-1]):
    c = r_.mean(0); rr = c + (r_ - c) * 1.03
    pv, pt = tube(np.vstack([rr, rr[:1]]), 0.26, 4); add(pv, pt, 3, 'neck')



def sk_at(hh, aa, lift):
    hh_ = np.clip(hh, HS[0], HS[-1])
    cz = np.interp(hh_, HS, [s_[1] for s_ in SK]); rx = np.interp(hh_, HS, [s_[2] for s_ in SK]); rz = np.interp(hh_, HS, [s_[3] for s_ in SK])
    return np.array([(rx + lift) * math.sin(aa), -hh, cz + (rz + lift) * math.cos(aa)])


# silver side tassets: two overlapping lames per hip
for s in (-1, 1):
    for (h0, h1, lift, span) in ((31.0, 41.0, 0.75, 0.4), (38.0, 48.5, 1.25, 0.45)):
        hs_ = np.linspace(h0, h1, 8)
        grid = []
        for hh in hs_:
            tt_ = (hh - h0) / (h1 - h0)
            wspan = span * (0.55 + 0.45 * math.sin(min(tt_ * 1.4, 1.0) * math.pi / 2)) * (1 - 0.55 * max(tt_ - 0.8, 0) / 0.2)
            hh2 = hh + (1 - np.cos(np.linspace(-1, 1, 9) * math.pi / 2)) * 0 if False else hh
            grid.append([sk_at(hh + (0.9 * (1 - math.cos(u_ * math.pi / 2)) if tt_ > 0.99 else 0), s * (math.pi / 2) + u_ * wspan, lift + 0.25 * tt_) for u_ in np.linspace(-1, 1, 9)])
        grid = np.array(grid)
        R_, C_ = grid.shape[:2]
        ff = [(r * C_ + cc, r * C_ + cc + 1, (r + 1) * C_ + cc + 1, (r + 1) * C_ + cc) for r in range(R_ - 1) for cc in range(C_ - 1)]
        pv, pt = solid('Tasset', grid.reshape(-1, 3), ff, 0.35)
        add(pv, pt, 11, np.where(-pv[:, 1] < 40, 'torso', 'skirt2'))
        edge = np.vstack([grid[:, 0], grid[-1, 1:], grid[::-1, -1][1:]])
        pv, pt = tube(smooth_path(edge, 1), 0.22, 4); add(pv, pt, 3, np.where(-pv[:, 1] < 40, 'torso', 'skirt2'))

# ================================================ winged pauldrons ==
for s in (-1, 1):
    arm = (REG == 'arm') & (np.sign(BP[:, 0]) == s) & (BH > 6) & (BH < 12)
    q = BP[arm]; top = q[np.argmin(-q[:, 1])] if len(q) else np.array([s * 12.0, -7.0, 0])
    cen = np.array([s * 13.0, -8.6, 0.0])
    # dome: an ellipsoid cap tilted down and out, its inside buried in the shoulder
    pv, pt = sphere(cen, 1.0, (4.4, 2.6, 4.9), 14, 9)
    tilt = math.radians(28) * s
    R = np.array([[math.cos(tilt), -math.sin(tilt), 0], [math.sin(tilt), math.cos(tilt), 0], [0, 0, 1]])
    pv = (pv - cen) @ R.T + cen
    pv = body_push(pv, 0.9)
    add(pv, pt, 8, 'arm')
    rim = np.array([cen + R @ np.array([4.45 * math.cos(t_), -0.4, 4.95 * math.sin(t_)]) for t_ in np.linspace(0, 2 * np.pi, 26)])
    rim = body_push(rim, 1.0)
    pv, pt = tube(rim, 0.26, 4); add(pv, pt, 3, 'arm')
    pv, pt = sphere(cen + R @ np.array([0, 2.7, 0.8]), 0.62, (1, 1, 1), 6, 4); add(pv, pt, 4, 'arm')
    # three feather blades sweeping back and down
    for k in range(3):
        root = cen + R @ np.array([1.4 + 0.5 * k, 1.3 - 0.9 * k, -2.2 - 0.6 * k])
        tip = root + np.array([s * (2.4 + 0.6 * k), -(5.5 + 1.6 * k), -(4.4 + 0.8 * k)])
        mid = (root + tip) / 2 + np.array([s * 1.0, 0.8, -0.6])
        spine = smooth_path(np.array([root, mid, tip]), 2)
        spine = np.array([np.interp(np.linspace(0, 1, 9), np.linspace(0, 1, len(spine)), spine[:, j]) for j in range(3)]).T
        wid = np.sin(np.linspace(0.15, 1, 9) * math.pi) * (1.5 - 0.15 * k) + 0.05
        side = np.array([0.0, -0.35, 1.0]); side /= np.linalg.norm(side)
        out = np.array([s * 1.0, 0.2, 0.0])
        vv = []
        for i, p in enumerate(spine):
            tng = spine[min(i + 1, 8)] - spine[max(i - 1, 0)]; tng /= np.linalg.norm(tng)
            bvec = np.cross(tng, out); bvec /= np.linalg.norm(bvec) + 1e-9
            vv += [p - bvec * wid[i] * 0.35, p + bvec * wid[i]]
        vv = np.array(vv); ff = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(8)]
        pv, pt = solid('Feather', vv, ff, 0.3)
        add(pv, pt, 8, 'arm')
        pv, pt = tube(vv[1::2], 0.13, 3); add(pv, pt, 3, 'arm')

# ======================================================= bracers ==
for s in (-1, 1):
    rr = [arm_section(s, hh, ex, N=20, h0=30, h1=46) for hh, ex in ((35.2, 1.05), (37.5, 0.85), (40.5, 0.72), (43.6, 0.72))]
    v_, f_ = ring_loft(rr, closed_ends=False)
    pv, pt = solid('Bracer', v_, f_, 0.35, 1); add(pv, pt, 9, 'arm')
    for r_ in (rr[0], rr[-1]):
        c = r_.mean(0); r2 = c + (r_ - c) * 1.06
        pv, pt = tube(np.vstack([r2, r2[:1]]), 0.22, 4); add(pv, pt, 3, 'arm')
    mid = rr[1]; c = mid.mean(0); o = mid[np.argmax((mid - c) @ np.array([s * 1.0, 0, 0.4]))]
    pv, pt = sphere(o + (o - c) / np.linalg.norm(o - c) * 0.5, 0.55, (1, 1, 1), 6, 4); add(pv, pt, 4, 'arm')

# ============================ knee boots, front shin plates and knee cops ==
for s in (-1, 1):
    br = []
    for hh in (83.5, 88, 94, 100, 106, 112, 117.5, 121.5):
        if hh < 89:
            q = BP[(REG == 'leg') & (np.sign(BP[:, 0]) == s) & (np.abs(BH - hh) < 1.2)]
            c = (q.min(0) + q.max(0)) / 2; rx_, rz_ = (q.max(0) - q.min(0))[0] / 2, (q.max(0) - q.min(0))[2] / 2
        else:
            c, r_ = shin_c(s, hh); rx_, rz_ = r_ * 0.86, r_ * 0.9
        br.append((hh, c, rx_ + 0.45, rz_ + 0.45))
    rings = []
    for z, top, bot, half in ((-4.2, -119.5, -127.5, 3.1), (-1.5, -119.0, -128.3, 3.4), (2.0, -122.0, -129.8, 3.5),
                              (5.5, -126.0, -131.4, 3.3), (8.6, -128.6, -132.0, 2.8), (10.6, -130.0, -132.0, 1.9)):
        aa = np.linspace(0, 2 * np.pi, 18, endpoint=False); cy = (top + bot) / 2; ry = (top - bot) / 2
        rings.append(np.c_[s * 11.5 + half * np.cos(aa), cy + ry * np.sin(aa), np.full(18, z)])
    shaft = [ellipse(c[0], -hh, c[2] + 0.25, rx_, rz_, 22) for hh, c, rx_, rz_ in br]
    kv, kt = gk.loft_closed_remesh([shaft, rings], voxel=0.42, decimate=0.1)
    add(kv, kt, 7, 'leg')
    heel = [np.c_[s * 11.5 + 0.9 * np.cos(a_), np.full(10, yy), -3.6 + 0.9 * np.sin(a_)] for yy in (-127.6, -132.0)
            for a_ in [np.linspace(0, 2 * np.pi, 10, endpoint=False)]]
    hv, hf = ring_loft(heel); add(hv, tris_of(hf), 7, 'leg')
    top_r = shaft[0]; c = top_r.mean(0)
    pv, pt = tube(np.vstack([c + (top_r - c) * 1.04, c + (top_r[:1] - c) * 1.04]), 0.3, 4); add(pv, pt, 3, 'leg')
    # front shin plate: half shell over the boot from below the knee to the instep
    grid = []
    for hh, c, rx_, rz_ in br[1:]:
        span = np.interp(hh, [88, 100, 117.5, 121.5], [1.25, 1.15, 1.0, 0.7])
        aa = np.linspace(-span, span, 11)
        grid.append(np.c_[c[0] + (rx_ + 0.55) * np.sin(aa), np.full(11, -hh), c[2] + 0.25 + (rz_ + 0.6) * np.cos(aa)])
    grid = np.array(grid); R_, C_ = grid.shape[:2]
    ff = [(r * C_ + cc, r * C_ + cc + 1, (r + 1) * C_ + cc + 1, (r + 1) * C_ + cc) for r in range(R_ - 1) for cc in range(C_ - 1)]
    pv, pt = solid('Greave', grid.reshape(-1, 3), ff, 0.4, -1); add(pv, pt, 10, 'leg')
    edge = np.vstack([grid[:, 0], grid[-1, 1:], grid[::-1, -1][1:], grid[0, ::-1][1:]])
    pv, pt = tube(smooth_path(edge, 1), 0.2, 4); add(pv, pt, 3, 'leg')
    # knee cop with a glowing stud
    hh, c, rx_, rz_ = br[1]
    kc = np.array([c[0], -hh + 1.2, c[2] + 0.25 + rz_ + 0.75])
    pv, pt = sphere(kc, 1.0, (3.0, 3.3, 1.5), 12, 8); add(pv, pt, 10, 'leg')
    rim = np.c_[kc[0] + 3.05 * np.sin(np.linspace(0, 2 * np.pi, 22)), kc[1] + 3.35 * np.cos(np.linspace(0, 2 * np.pi, 22)), np.full(22, kc[2] - 0.2)]
    pv, pt = tube(rim, 0.2, 4); add(pv, pt, 3, 'leg')
    pv, pt = sphere(kc + [0, 0.2, 1.4], 0.55, (1, 1, 1), 6, 4); add(pv, pt, 4, 'leg')


def covered_fn(V, T):
    cov = (REG == 'torso') | shoulders | (REG == 'leg') | ((REG == 'arm') & (BH < 44.4))
    cov |= (REG == 'neck') & (BH > 4.6)
    return cov


gk.finish(OUTDIR, PARTS, BF, covered_fn, TEX=1024)
