# Jianghu Wanderer (male outfit 9) - Blender build on the sculpted male body.
# Short cross-collar travel jacket flaring over the hips (inner robe in the V,
# wide collar band sweeping to the right hip), rolled sleeves, twisted rope belt
# with knot and frayed cords, wine gourd on a red cord, long scarf with a tail
# over the shoulder, loose trousers, calf wraps, cloth boots.
# usage: bvenv/bin/python wanderer_blender.py base0.npz buff.npz OUTDIR
import sys, os, math, numpy as np, bpy
sys.path.insert(0, os.path.dirname(__file__))
from mathutils import Vector, kdtree
import garment_kit as gk
from garment_kit import link, evaluate, tris_of, add, body_push, ring_loft, ellipse, tube, sphere, boundary_loops, smooth_path

BASE, MORPH, OUTDIR = sys.argv[-3:]
os.makedirs(OUTDIR, exist_ok=True)
b = np.load(BASE, allow_pickle=True); mo = np.load(MORPH)
BP, BN, REG, BF = mo['p'], mo['n'], b['reg'], b['faces'].astype(int)
P0 = b['p']; BH = -P0[:, 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
gk.setup(bpy.context.scene, BP, BN)
PARTS = {1: (24, 'jacket'), 2: (29, 'inner'), 3: (29, 'band'), 4: (25, 'scarf'), 5: (24, 'rope'),
         6: (26, 'trousers'), 7: (27, 'boots'), 8: (25, 'wraps'), 9: (24, 'gourd'), 10: (25, 'cord')}
neck_cover = (REG == 'neck') & ((BH > 5) | (np.abs(P0[:, 0]) > 4.5))


def vw(h):
    return 0.4 + 3.4 * np.clip((20.0 - h) / 19.0, 0, 1)


def strip(points, width, lift, part, region, thick=0.35):
    pts = smooth_path(np.array(points, float), 2)
    rows = []
    for i in range(len(pts)):
        tng = pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]; tng /= np.linalg.norm(tng) + 1e-9
        _, k, _ = gk.body_kd.find(Vector(pts[i])); n = BN[k]
        bv = np.cross(n, tng); bv /= np.linalg.norm(bv) + 1e-9
        p = pts[i] + n * lift
        rows.append(np.array([p - bv * width / 2, p + bv * width / 2]))
    k_ = 2; v = np.vstack(rows); f = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(rows) - 1)]
    ob = link('Strip', v, f); so = ob.modifiers.new('solid', 'SOLIDIFY'); so.thickness = thick
    pv, pt = evaluate(ob); add(pv, pt, part, region); return pts


# ============================================== jacket with flared skirt ==
hem = [(49, 12.6, 10.2, 0.7), (54, 13.6, 10.9, 0.7), (59, 14.6, 11.6, 0.7), (63, 15.2, 12.0, 0.7)]


def kill(c):
    h_ = -c[1]
    return (c[2] > 0 and 1.2 < h_ < 20 and abs(c[0]) < vw(h_)) or (c[2] > 0 and h_ > 48 and abs(c[0] - 6.5) < 0.6 + (h_ - 48) * 0.25)


v, t = gk.make_shell(BF, REG, (REG == 'torso') | neck_cover, 1.35, relax_n=14, hem=hem, kill=kill)
add(v, t, 1, np.where(-v[:, 1] < 44, 'torso', 'robe'))
jv, jt = v, t
jkd = kdtree.KDTree(len(v))
for i, p in enumerate(v):
    jkd.insert(Vector(p), i)
jkd.balance()


def on_jacket(x, h_, front=True, lift=0.3):
    near = jkd.find_n(Vector((x, -h_, 10.0 if front else -10.0)), 1)
    _, j, _ = near[0]
    cand = [jv[jj] for _, jj, _ in jkd.find_n(Vector((x, -h_, jv[j][2])), 6)]
    z = np.mean([c[2] for c in cand])
    _, k, _ = gk.body_kd.find(Vector((x, -h_, z)))
    return np.array([x, -h_, z]) + BN[k] * lift


# inner robe in the V
im = (REG == 'torso') | neck_cover
inner = im & (P0[:, 2] > -1) & (BH > 0.5) & (BH < 21.5) & (np.abs(P0[:, 0]) < vw(BH) + 1.8)
fm = inner[BF].all(1); used = np.unique(BF[fm]); rm_ = -np.ones(len(BP), int); rm_[used] = np.arange(len(used))
iv = BP[used] + BN[used] * 0.9; it = rm_[BF[fm]]
add(iv, it, 2, 'torso')
# wide collar band: back of the neck, down the V, then sweeping to the right hip
path = []
for a in np.linspace(math.radians(200), math.radians(340), 9):        # behind the neck
    path.append([5.6 * math.sin(a), -4.0, -1.8 + 4.4 * math.cos(a)])
path = path[::-1]
for hh in np.linspace(5, 20, 7):
    path.insert(0, list(on_jacket(-vw(hh) - 0.9, hh, True, 0.2)))
path = path[::-1]
right = [list(on_jacket(vw(hh) + 0.9, hh, True, 0.2)) for hh in np.linspace(5, 19, 6)]
sweep = [list(on_jacket(0.4 + (hh - 20) * 0.45, hh, True, 0.25)) for hh in np.linspace(21, 46, 8)]
strip(path + sweep, 2.2, 0.3, 3, 'torso')
strip(right[::-1][:1] + right, 2.2, 0.3, 3, 'torso')
for loop in boundary_loops(t):
    pv, pt = tube(smooth_path(v[loop + [loop[0]]], 2), 0.26, 4)
    add(pv, pt, 1, np.where(-pv[:, 1] < 44, 'torso', 'robe'))

# ============================================================= sleeves ==
for s in (-1, 1):
    r = gk.fitted_sleeve(jv, jt, s, REG, BH, 39.0, margin=1.2, flare=1.0, P0=P0)
    if r:
        sv, st, cuff = r; add(sv, st, 1, 'arm')
        c = cuff.mean(0)
        roll = [c + (cuff - c) * sc + [0, dy, 0] for sc, dy in ((1.06, 0.6), (1.14, 0.0), (1.1, -1.4), (1.02, -1.8))]
        rv, rf = ring_loft(roll, closed_ends=False)
        obr = link('Roll', rv, rf); so = obr.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.35
        pv, pt = evaluate(obr); add(pv, pt, 2, 'arm')

# ============================================== rope belt, knot, frayed cords ==
band = jv[np.abs(-jv[:, 1] - 46) < 2]
brx = np.abs(band[:, 0]).max() + 0.55; bz0, bz1 = band[:, 2].min() - 0.55, band[:, 2].max() + 0.55
bcz = (bz0 + bz1) / 2; brz = (bz1 - bz0) / 2
for dy, ph in ((0.0, 0.0), (0.6, 1.6)):
    rr = ellipse(0, -46.0 - dy, bcz, brx + 0.1, brz + 0.1, 44)
    pv, pt = tube(np.vstack([rr, rr[:1]]), 0.5, 5); add(pv, pt, 5, 'torso')
kp = np.array([5.5, -46.4, bcz + brz + 0.6])
pv, pt = sphere(kp, 1.1, (1.2, 1.0, 0.8), 8, 6); add(pv, pt, 5, 'torso')
for dx, L in ((-0.5, 9.0), (0.6, 11.0)):
    cord = np.array([kp + [dx, -0.8, 0.1], kp + [dx * 1.4, -L * 0.5, 0.25], kp + [dx * 1.9, -L, 0.1]])
    pv, pt = tube(cord, 0.36, 4); add(pv, pt, 5, 'robe')
    for fx in (-0.25, 0, 0.25):
        tip = cord[-1]; fr = np.array([tip, tip + [fx, -1.6, 0.05 * fx]])
        pv, pt = tube(fr, 0.14, 3); add(pv, pt, 5, 'robe')

# =================================================== wine gourd at the hip ==
gp = np.array([-20.2, -54.0, bcz + 3.4])
for c, r_, sc in ((gp, 1.6, (1, 1, 1)), (gp + [0, 2.4, 0], 1.1, (1, 1.05, 1)), (gp + [0, 3.8, 0], 0.5, (1, 1.3, 1))):
    pv, pt = sphere(c, r_, sc, 10, 7); add(pv, pt, 9, 'robe')
cord = np.array([gp + [0, 4.4, 0], gp + [1.0, 6.2, 0.2], [-brx - 0.2, -46.6, bcz + 3.0]])
pv, pt = tube(cord, 0.18, 3); add(pv, pt, 10, 'robe')
ring_ = ellipse(gp[0], gp[1] + 1.4, gp[2], 1.25, 1.25, 12)
pv, pt = tube(np.vstack([ring_, ring_[:1]]), 0.16, 3); add(pv, pt, 10, 'robe')

# =========================================== long scarf with a shoulder tail ==
ncol = BP[(REG == 'neck') & (np.abs(P0[:, 0]) < 5.6) & (BH > 0.5) & (BH < 6)]
czc = (ncol[:, 2].min() + ncol[:, 2].max()) / 2
rx0 = np.abs(ncol[:, 0]).max() + 1.9; rz0 = (ncol[:, 2].max() - ncol[:, 2].min()) / 2 + 1.9
for hh, sc, ph in ((5.4, 1.12, 0.0), (3.2, 1.0, 1.4)):
    a = np.linspace(0, 2 * np.pi, 28, endpoint=False)
    rr = np.c_[rx0 * sc * np.sin(a), -hh + 0.4 * np.sin(a * 2 + ph), czc + rz0 * sc * np.cos(a)]
    pv, pt = tube(np.vstack([rr, rr[:1]]), 1.25, 6); add(pv, pt, 4, 'neck')
# tail: over the right shoulder, down the back
tail = [[4.0, -6.0, -4.0], [7.0, -7.5, -6.2], [8.0, -14, -7.0], [7.6, -22, -7.3], [7.2, -30, -7.0], [7.0, -38, -6.4]]
strip(tail, 3.2, 0.9, 4, 'torso', 0.4)
front = [[-3.2, -6.5, 5.0], [-4.0, -10, 7.4], [-4.6, -15, 8.6], [-5.0, -20, 9.0]]
strip(front, 2.8, 0.9, 4, 'torso', 0.4)

# ===================================================== trousers + wraps ==
rings_l = [[ellipse(0, -hh, 0.7, 10.6, 8.6, 32) for hh in (40, 44, 48)]]
for s in (-1, 1):
    rr = []
    for hh, cx, rx in ((48, 6.6, 9.4), (58, 8.4, 9.6), (70, 9.6, 9.4), (82, 10.6, 8.8), (94, 11.8, 8.0), (104, 12.8, 6.8), (110, 13.4, 5.6), (114, 13.7, 5.2)):
        rr.append(ellipse(s * cx, -hh, 0.6, rx, rx * 0.95, 24))
    rings_l.append(rr)
tv, tt = gk.loft_closed_remesh(rings_l, voxel=0.55, decimate=0.04, displace=0.9)
add(tv, tt, 6, np.where(-tv[:, 1] < 44, 'torso', 'leg'))
for s in (-1, 1):
    for direction in (1, -1):
        n = 28; hh = np.linspace(102, 117, n); a = direction * np.linspace(0, 2 * np.pi * 1.6, n)
        r = np.interp(hh, [100, 110, 117], [7.4, 5.9, 5.4]) + 0.4; cx = np.interp(hh, [100, 117], [12.6, 13.8])
        c = np.c_[s * cx + r * np.sin(a), -hh, 0.6 + r * np.cos(a)]
        bv = np.vstack([c + [0, 0.7, 0], c - [0, 0.7, 0]]); bf = [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)]
        obw = link('Wrap', bv, bf); pv, pt = evaluate(obw); add(pv, pt, 8, 'leg')

# ============================================================ cloth boots ==
for s in (-1, 1):
    shin = [ellipse(s * 13.9, -hh, 0.4, r, r * 1.04, 18) for hh, r in ((112, 5.3), (117, 5.0), (122, 4.9), (127, 4.8))]
    kv, kt = gk.loft_closed_remesh([shin, gk.foot_rings(s, 14.0)], voxel=0.5, decimate=0.08)
    kv[:, 1] = np.maximum(kv[:, 1], -132.0); add(kv, kt, 7, 'leg')


def covered_fn(V, T):
    cov = (REG == 'torso') | neck_cover | (REG == 'leg') | ((REG == 'neck') & (BH > 1.8))
    cov |= (REG == 'arm') & (BH < 39.5)
    return cov


gk.finish(OUTDIR, PARTS, BF, covered_fn, TEX=1024)
