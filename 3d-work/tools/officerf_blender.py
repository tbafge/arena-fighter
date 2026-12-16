# Officer Greatcoat (female outfit 10) - Blender build on the female body.
# Fitted double-breasted greatcoat flaring to the knee (open below the belt),
# red stand collar, gold aiguillette, fringed epaulettes, cinched leather belt,
# fitted sleeves with gold cuffs, white gloves (offset of the real hands),
# breeches and tall riding boots.
# usage: bvenv/bin/python officerf_blender.py base1.npz OUTDIR
import sys, os, math, numpy as np, bpy
sys.path.insert(0, os.path.dirname(__file__))
from mathutils import Vector, kdtree
import garment_kit as gk
from garment_kit import link, evaluate, tris_of, add, body_push, ring_loft, ellipse, tube, sphere, boundary_loops, smooth_path

BASE, OUTDIR = sys.argv[-2:]
os.makedirs(OUTDIR, exist_ok=True)
b = np.load(BASE, allow_pickle=True)
BP, BN, REG, BF = b['p'].astype(float), b['n'].astype(float), b['reg'], b['faces'].astype(int)
BH = -BP[:, 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
gk.setup(bpy.context.scene, BP, BN)
PARTS = {1: (24, 'coat'), 2: (24, 'gold'), 3: (25, 'collar'), 4: (27, 'belt'), 5: (29, 'glove'),
         6: (26, 'breeches'), 7: (27, 'boots')}
neck_cover = (REG == 'neck') & ((BH > 5) | (np.abs(BP[:, 0]) > 4.0))

# =============================================== breeches (built first) ==
rings_l = [[ellipse(0, -hh, 0.6, 8.7, 6.6, 32) for hh in (44.5, 47, 50)]]
for s in (-1, 1):
    side = (REG == 'leg') & (np.sign(BP[:, 0]) == s)
    rr = []
    for hh in (48, 55, 62, 70, 78, 86):
        q = BP[side & (np.abs(BH - hh) < 1.5)]
        c = (q.min(0) + q.max(0)) / 2; r_ = (q.max(0) - q.min(0)) / 2
        bulge = 1.0 + 0.6 * math.sin(math.pi * np.clip((hh - 50) / 30, 0, 1))      # riding-breeches flare
        rr.append(ellipse(c[0], -hh, c[2], r_[0] + 0.6 + bulge, r_[2] + 0.6 + bulge * 0.6, 24))
    for hh in (92, 98):
        tt = (hh - 88) / 32; rr.append(ellipse(s * (9.5 + 2.0 * tt), -hh, 0.3, 4.6, 4.6, 24))
    rings_l.append(rr)
lv, lt = gk.loft_closed_remesh(rings_l, voxel=0.5, decimate=0.045)
lv = body_push(lv, 0.4)
add(lv, lt, 6, np.where(-lv[:, 1] < 44, 'torso', 'leg'))
pfn = np.cross(lv[lt[:, 1]] - lv[lt[:, 0]], lv[lt[:, 2]] - lv[lt[:, 0]]); pvn = np.zeros_like(lv)
for k_ in range(3):
    np.add.at(pvn, lt[:, k_], pfn)
pvn /= np.linalg.norm(pvn, axis=1, keepdims=True) + 1e-9
pkd = kdtree.KDTree(len(lv))
for i, p in enumerate(lv):
    pkd.insert(Vector(p), i)
pkd.balance()

# ================================================================== coat ==
hem = [(50, 11.2, 8.4, 0.5), (60, 13.4, 9.4, 0.5), (72, 15.0, 10.4, 0.4), (84, 16.0, 11.0, 0.3), (92, 16.4, 11.2, 0.3)]


def kill(c):
    h_ = -c[1]
    return c[2] > 0 and h_ > 47.5 and abs(c[0] - 1.2) < 0.6 + (h_ - 47.5) * 0.2


v, t = gk.make_shell(BF, REG, (REG == 'torso') | neck_cover, 0.85, relax_n=6, hem=hem, kill=kill)
for i in range(len(v)):
    if -v[i, 1] > 45:
        _, j, _ = pkd.find(Vector(v[i])); d = np.dot(v[i] - lv[j], pvn[j])
        if d < 0.7:
            v[i] += (0.7 - d) * pvn[j]
add(v, t, 1, np.where(-v[:, 1] < 44, 'torso', 'robe'))
cv_, ct_ = v, t
ckd = kdtree.KDTree(len(v))
for i, p in enumerate(v):
    ckd.insert(Vector(p), i)
ckd.balance()


def on_coat(x, y, lift, front=True):
    near = ckd.find_n(Vector((x, y, 9.0 if front else -9.0)), 5)
    w = np.array([1 / (d + 0.05) for _, _, d in near]); zz = np.array([v[j][2] for _, j, _ in near])
    return np.array([x, y, float((w @ zz) / w.sum()) + (lift if front else -lift)])


for loop in boundary_loops(t):
    pv, pt = tube(smooth_path(v[loop + [loop[0]]], 2), 0.28, 4)
    add(pv, pt, 2, np.where(-pv[:, 1] < 44, 'torso', 'robe'))
# double-breasted buttons
for hh in (13.5, 19.5, 25.5, 31.5, 37.5):
    for bx in (-3.3, 3.3):
        pv, pt = sphere(on_coat(bx, -hh, 0.45), 0.52, (1, 1, 0.7), 6, 4); add(pv, pt, 2, 'torso')

# ================================================================ sleeves ==
for s in (-1, 1):
    r = gk.fitted_sleeve(cv_, ct_, s, REG, BH, 44.0, margin=0.8, flare=0.5)
    if r:
        sv, st, cuff = r; add(sv, st, 1, 'arm')
        c = cuff.mean(0)
        for sc, dy in ((1.07, 0.0), (1.07, 1.4)):
            ring = c + (cuff - c) * sc + [0, dy, 0]
            pv, pt = tube(np.vstack([ring, ring[:1]]), 0.3, 4); add(pv, pt, 2, 'arm')

# ======================================================== red stand collar ==
ncol = BP[(REG == 'neck') & (np.abs(BP[:, 0]) < 5.2) & (BH > 0.5) & (BH < 6)]
czc = (ncol[:, 2].min() + ncol[:, 2].max()) / 2
rx0 = np.abs(ncol[:, 0]).max() + 0.9; rz0 = (ncol[:, 2].max() - ncol[:, 2].min()) / 2 + 0.9
ang = np.linspace(np.radians(16), np.radians(344), 34)
rows = [np.c_[rx0 * sc * np.sin(ang), np.full(34, -hh), czc + rz0 * sc * np.cos(ang)] for hh, sc in ((7.6, 1.16), (4.6, 1.06), (1.6, 1.02))]
gv = np.vstack(rows); gf = []
for r_ in range(2):
    for i in range(33):
        a = r_ * 34 + i; gf.append((a, a + 1, a + 35, a + 34))
obc = link('Collar', gv, gf); so = obc.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.5; so.offset = 1
pv, pt = evaluate(obc); add(pv, pt, 3, 'neck')
pv, pt = tube(smooth_path(np.vstack([rows[0][0], rows[1][0], rows[2]] + [rows[1][-1], rows[0][-1]]), 1), 0.26, 4); add(pv, pt, 2, 'neck')

# ============================================ fringed epaulettes ==
for s in (-1, 1):
    rows = []
    for u in np.linspace(0, 1, 4):
        row = []
        for q in np.linspace(-1, 1, 5):
            p = np.array([s * (6.0 + 7.0 * u), -8.0 - 1.6 * u, q * (2.4 + 0.8 * u)])
            _, k, _ = ckd.find(Vector(p)); p = v[k] + np.array([0, 0.9, 0]) * 0
            _, kb, _ = gk.body_kd.find(Vector(p)); p = p + BN[kb] * 0.5
            row.append(p)
        rows.append(np.array(row))
    k_ = 5; ev = np.vstack(rows); ef = []
    for r_ in range(3):
        for i in range(4):
            a = r_ * k_ + i; ef.append((a, a + 1, a + 1 + k_, a + k_))
    obe = link('Epaulette', ev, ef); so = obe.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.45
    pv, pt = evaluate(obe); add(pv, pt, 2, 'arm')
    for p in rows[-1]:
        strand = np.array([p, p + [s * 0.4, -1.4, 0], p + [s * 0.6, -2.8, 0]])
        pv, pt = tube(strand, 0.16, 3); add(pv, pt, 2, 'arm')

# ========================================================== aiguillette ==
start = on_coat(9.8, -9.5, 0.6)
end = on_coat(3.3, -19.5, 0.6)
for droop, lift in ((3.0, 0.7), (5.2, 0.9)):
    pts = []
    for u in np.linspace(0, 1, 14):
        p = start * (1 - u) + end * u
        p = p + [0, -droop * math.sin(math.pi * u), 0]
        pts.append(on_coat(p[0], p[1], lift))
    pv, pt = tube(smooth_path(np.array(pts), 2), 0.24, 4); add(pv, pt, 2, 'torso')
for dx in (0.0, 0.8):
    tip = on_coat(9.4 + dx, -12.0, 0.7)
    pv, pt = tube(np.array([tip, tip + [0.1, -2.6, 0.2]]), 0.22, 4); add(pv, pt, 2, 'torso')
    pv, pt = sphere(tip + [0.1, -3.0, 0.2], 0.4, (1, 1.6, 1), 6, 4); add(pv, pt, 2, 'torso')

# ======================================================== cinched belt ==
band = v[np.abs(-v[:, 1] - 43.5) < 1.6]
brx = np.abs(band[:, 0]).max() + 0.5; bz0, bz1 = band[:, 2].min() - 0.5, band[:, 2].max() + 0.5
bcz = (bz0 + bz1) / 2; brz = (bz1 - bz0) / 2
belt = [ellipse(0, -hh, bcz, brx + g, brz + g, 40) for hh, g in ((42.0, 0), (42.8, 0.3), (44.6, 0.3), (45.4, 0))]
bv_, bf_ = ring_loft(belt, closed_ends=False)
obb = link('Belt', bv_, bf_); so = obb.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.5; so.offset = -1
pv, pt = evaluate(obb); add(pv, pt, 4, 'torso')
bk = np.array([0.0, -43.7, bcz + brz + 0.7])
fr = np.array([[-1.3, 1.1], [1.3, 1.1], [1.3, -1.1], [-1.3, -1.1]])
frame = np.c_[fr[:, 0], fr[:, 1], np.zeros(4)] + bk
pv, pt = tube(frame, 0.28, 4, closed=True); add(pv, pt, 2, 'torso')

# ===================================== white gloves: offset of the real hands ==
hand = np.isin(REG, ['Finger', 'Thumb']) | ((REG == 'arm') & (BH > 43.5))
fm = hand[BF].all(1); used = np.unique(BF[fm]); rm_ = -np.ones(len(BP), int); rm_[used] = np.arange(len(used))
gvv = BP[used] + BN[used] * 0.28
add(gvv, rm_[BF[fm]], 5, REG[used])

# ===================================================== tall riding boots ==
for s in (-1, 1):
    shin = []
    for hh, r in ((83, 7.0), (88, 6.4), (96, 5.5), (104, 4.9), (112, 4.3), (118, 4.0), (124, 4.0)):
        tt = np.clip((hh - 88) / 32, 0, 1); shin.append(ellipse(s * (9.5 + 2.0 * tt), -hh, 0.4, r, r * 1.05, 20))
    kv, kt = gk.loft_closed_remesh([shin, gk.foot_rings(s, 11.5, scale=0.86, toe_len=10.8, heel_top=-121.5)], voxel=0.45, decimate=0.07)
    kv[:, 1] = np.maximum(kv[:, 1], -132.0); add(kv, kt, 7, 'leg')
    top = shin[0] + (shin[0] - shin[0].mean(0)) * 0.05
    pv, pt = tube(np.vstack([top, top[:1]]), 0.34, 4); add(pv, pt, 7, 'leg')


def covered_fn(V, T):
    cov = (REG == 'torso') | neck_cover | (REG == 'leg') | ((REG == 'neck') & (BH > 1.4))
    cov |= np.isin(REG, ['arm', 'Finger', 'Thumb'])          # sleeves + gloves cover the arm and hand
    return cov


gk.finish(OUTDIR, PARTS, BF, covered_fn, TEX=1024)
