# Kung-Fu Tang Top (female outfit 11) - Blender build on the female body.
# Sleeveless fitted top, tall mandarin collar, diagonal pipa opening with piping
# and frog knots, tunic hem with side slits, sash with tails, loose pants
# gathered at the ankle, cloth shoes with white soles.
# usage: bvenv/bin/python tangtop_blender.py base1.npz OUTDIR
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
PARTS = {1: (24, 'top'), 2: (24, 'gold'), 3: (25, 'sash'), 4: (26, 'pants'), 5: (27, 'shoe'), 6: (27, 'sole')}
neck_cover = (REG == 'neck') & ((BH > 5) | (np.abs(BP[:, 0]) > 4.0))

# ========================================================== loose pants ==
rings_l = [[ellipse(0, -hh, 0.6, 9.6, 7.4, 32) for hh in (42, 46, 50)]]
for s in (-1, 1):
    rr = []
    for hh, cx, rx in ((50, 6.0, 8.4), (60, 7.6, 8.6), (72, 8.8, 8.2), (84, 9.6, 7.6), (96, 10.4, 6.8), (106, 11.0, 6.0), (113, 11.3, 5.0), (116, 11.4, 4.2), (118.5, 11.5, 4.5)):
        rr.append(ellipse(s * cx, -hh, 0.5, rx, rx * 0.95, 24))
    rings_l.append(rr)
lv, lt = gk.loft_closed_remesh(rings_l, voxel=0.5, decimate=0.035, displace=0.8)
lv = body_push(lv, 0.4)
add(lv, lt, 4, np.where(-lv[:, 1] < 44, 'torso', 'leg'))
pfn = np.cross(lv[lt[:, 1]] - lv[lt[:, 0]], lv[lt[:, 2]] - lv[lt[:, 0]]); pvn = np.zeros_like(lv)
for k_ in range(3):
    np.add.at(pvn, lt[:, k_], pfn)
pvn /= np.linalg.norm(pvn, axis=1, keepdims=True) + 1e-9
pkd = kdtree.KDTree(len(lv))
for i, p in enumerate(lv):
    pkd.insert(Vector(p), i)
pkd.balance()


# ================================================= fitted top + tunic hem ==
hem = [(49, 10.9, 8.2, 0.6), (54, 12.6, 8.6, 0.5), (58.5, 13.6, 8.9, 0.5)]


def kill(c):
    h_ = -c[1]; a = math.atan2(c[0], c[2] - 0.5)
    return h_ > 48.5 and abs(abs(a) - math.pi / 2) < 0.07 + 0.08 * (h_ - 48.5)   # side slits


v, t = gk.make_shell(BF, REG, (REG == 'torso') | neck_cover, 0.55, relax_n=5, hem=hem, kill=kill, subsurf=False)
# the tunic hem hangs over the loose pants
for i in range(len(v)):
    if -v[i, 1] > 45:
        _, j, _ = pkd.find(Vector(v[i])); d = np.dot(v[i] - lv[j], pvn[j])
        if d < 0.7:
            v[i] += (0.7 - d) * pvn[j]
add(v, t, 1, np.where(-v[:, 1] < 44, 'torso', 'skirt2'))
tv_, tt_ = v, t
tkd = kdtree.KDTree(len(v))
for i, p in enumerate(v):
    tkd.insert(Vector(p), i)
tkd.balance()


def on_top(x, y, lift):
    near = tkd.find_n(Vector((x, y, 8.0)), 5)
    w = np.array([1 / (d + 0.05) for _, _, d in near]); zz = np.array([v[j][2] for _, j, _ in near])
    return float((w @ zz) / w.sum()) + lift


for loop in boundary_loops(t):
    pv, pt = tube(smooth_path(v[loop + [loop[0]]], 2), 0.28, 4)
    add(pv, pt, 2, np.where(-pv[:, 1] < 44, 'torso', 'skirt2'))
diag = np.array([[x_, -(3.6 + 10.2 * (x_ / 8.3) ** 1.4), 0] for x_ in np.linspace(0.6, 8.3, 14)])
diag[:, 2] = [on_top(x_, y_, 0.3) for x_, y_, _ in diag]
pv, pt = tube(smooth_path(diag, 2), 0.3, 4); add(pv, pt, 2, 'torso')
for x_ in (2.3, 4.9, 7.4):
    y_ = -(3.6 + 10.2 * (x_ / 8.3) ** 1.4); z_ = on_top(x_, y_, 0.55)
    pv, pt = sphere([x_, y_, z_], 0.48, (1, 1, 0.8), 6, 4); add(pv, pt, 2, 'torso')
    for dx in (-1, 1):
        th = np.linspace(0, 2 * np.pi, 14)
        lp = np.c_[x_ + dx * (1.1 + 0.8 * np.cos(th)), y_ - dx * 0.45 + 0.45 * np.sin(th), np.zeros(14)]
        lp[:, 2] = [on_top(a_, b_, 0.4) for a_, b_, _ in lp]
        pv, pt = tube(lp, 0.16, 3); add(pv, pt, 2, 'torso')

# ===================================================== tall mandarin collar ==
ncol = BP[(REG == 'neck') & (np.abs(BP[:, 0]) < 5.2) & (BH > 0.5) & (BH < 6)]
czc = (ncol[:, 2].min() + ncol[:, 2].max()) / 2
rx0 = np.abs(ncol[:, 0]).max() + 0.8; rz0 = (ncol[:, 2].max() - ncol[:, 2].min()) / 2 + 0.8
k = 36; ang = np.linspace(np.radians(13), np.radians(347), k)
front_d = np.minimum(ang, 2 * np.pi - ang)
round_top = 0.9 + 1.9 * (1 - np.clip((front_d - np.radians(13)) / np.radians(34), 0, 1)) ** 2
rows = []
for f_ in np.linspace(0, 1, 3):
    hh = 6.8 + (round_top - 6.8) * f_; sc = 1.06 - 0.12 * f_
    rows.append(np.c_[rx0 * sc * np.sin(ang), -hh, czc + rz0 * sc * np.cos(ang)])
cv = np.vstack(rows); cf = []
for r in range(len(rows) - 1):
    for i in range(k - 1):
        a = r * k + i; cf.append((a, a + 1, a + 1 + k, a + k))
obc = link('Collar', cv, cf); so = obc.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.5; so.offset = 1
pv, pt = evaluate(obc); add(pv, pt, 1, 'neck')
edge = np.vstack([[rows[i][0] for i in range(3)][::-1], rows[-1][1:-1], [rows[i][-1] for i in range(3)]])
pv, pt = tube(smooth_path(edge, 2), 0.26, 4); add(pv, pt, 2, 'neck')

# ============================================================ sash + tails ==
band = v[np.abs(-v[:, 1] - 46) < 2]
brx = np.abs(band[:, 0]).max() + 0.5; bz0, bz1 = band[:, 2].min() - 0.5, band[:, 2].max() + 0.5
bcz = (bz0 + bz1) / 2; brz = (bz1 - bz0) / 2
sr = []
for hh in np.linspace(43.2, 48.6, 5):
    g = 0.7 * math.sin(math.pi * (hh - 43.2) / 5.4); a = np.linspace(0, 2 * np.pi, 40, endpoint=False)
    fold = 0.22 * np.sin(a * 8 + hh * 1.9)
    sr.append(np.c_[(brx + g + fold) * np.sin(a), np.full(40, -hh), bcz + (brz + g + fold) * np.cos(a)])
sv, sf = ring_loft(sr, closed_ends=False)
obs = link('Sash', sv, sf); so = obs.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.45; so.offset = -1
pv, pt = evaluate(obs); add(pv, pt, 3, 'torso')
kp = np.array([brx * 0.62, -46.0, bcz + brz * 0.86 + 0.8])
pv, pt = sphere(kp, 1.0, (1.2, 1.1, 0.8), 8, 6); add(pv, pt, 3, 'torso')
for dx, L in ((0.0, 15.0), (1.6, 12.0)):
    rows = []
    for u in np.linspace(0, 1, 7):
        hh = 47.0 + u * L; x = kp[0] + dx + 0.6 * u; z = kp[2] - 0.6 * u
        w = 1.1 * (1 + 0.5 * u)
        rows.append(np.array([[x - w, -hh, z + 0.1 * math.sin(u * 7)], [x + w, -hh, z]]))
    tv, tf = np.vstack(rows), [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(rows) - 1)]
    obt = link('Tail', tv, tf); so = obt.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.3
    pv, pt = evaluate(obt); add(pv, pt, 3, 'robe')

# ============================================================ cloth shoes ==
for s in (-1, 1):
    shin = [ellipse(s * 11.5, -hh, 0.3, r, r * 1.04, 18) for hh, r in ((116, 4.1), (120, 4.0), (125, 4.0))]
    kv, kt = gk.loft_closed_remesh([shin, gk.foot_rings(s, 11.5, scale=0.86, toe_len=10.6)], voxel=0.45, decimate=0.08)
    kv[:, 1] = np.maximum(kv[:, 1], -132.0)
    pid = np.where(kv[kt][:, :, 1].min(1) < -130.7, 6, 5)
    add(kv, kt, pid, 'leg')


def covered_fn(V, T):
    return (REG == 'torso') | neck_cover | (REG == 'leg') | ((REG == 'neck') & (BH > 1.2))


gk.finish(OUTDIR, PARTS, BF, covered_fn, TEX=1024)
