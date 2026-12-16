# Lamellar War General (male outfit 8) - Blender build on the sculpted male body.
# Lamellar cuirass with heart-protecting mirror on leather cross-straps, metal
# gorget over the under-robe collar, lamellar shoulder guards, wide war belt
# with gold lion-head buckle, sash knotted at the hip, armoured tassets over a
# split under-robe skirt, under-robe sleeves, vambraces, trousers, tall boots.
# usage: bvenv/bin/python lamellar_blender.py base0.npz buff.npz OUTDIR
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
# part -> (dye code, name); 29 = lining
PARTS = {1: (24, 'lamellar'), 2: (24, 'gold'), 3: (24, 'plates'), 4: (25, 'robe'), 5: (27, 'leather'),
         6: (26, 'trousers'), 7: (27, 'boots'), 8: (24, 'mirror'), 9: (25, 'sash')}

neck_cover = (REG == 'neck') & ((BH > 5) | (np.abs(P0[:, 0]) > 4.5))


def plate_grid(rows, thickness, part, region):
    k = len(rows[0]); v = np.vstack(rows); f = []
    for r in range(len(rows) - 1):
        for i in range(k - 1):
            a = r * k + i; f.append((a, a + 1, a + 1 + k, a + k))
    ob = link('Plate', v, f); so = ob.modifiers.new('solid', 'SOLIDIFY'); so.thickness = thickness
    pv, pt = evaluate(ob); add(pv, pt, part, region); return pv


# ====================================== cuirass + under-robe skirt (one shell) ==
skirt = [(48, 12.4, 10.2, 0.6), (56, 13.4, 11.0, 0.6), (66, 14.4, 11.8, 0.6), (78, 15.2, 12.4, 0.6), (90, 15.8, 12.8, 0.6), (99, 16.0, 13.0, 0.6)]


def kill(c):
    h_ = -c[1]
    return h_ > 50 and abs(c[0]) < 0.9 + (h_ - 50) * 0.11       # front and back slits


v, t = gk.make_shell(BF, REG, (REG == 'torso') | neck_cover, 1.7, relax_n=16, hem=skirt, kill=kill)
cen_h = -v[t].mean(1)[:, 1]
pid = np.where(cen_h < 47, 1, 4)
add(v, t, pid, np.where(-v[:, 1] < 44, 'torso', 'robe'))
cu_v, cu_t = v, t
ckd = kdtree.KDTree(len(v))
for i, p in enumerate(v):
    ckd.insert(Vector(p), i)
ckd.balance()


def on_shell(p, lift):
    _, j, d = ckd.find(Vector(p))
    _, k, _ = gk.body_kd.find(Vector(v[j]))
    return v[j] + BN[k] * lift


for loop in boundary_loops(t):
    path = smooth_path(v[loop + [loop[0]]], 2)
    pv, pt = tube(path, 0.32, 4); add(pv, pt, 2, np.where(-pv[:, 1] < 44, 'torso', 'robe'))
# lamellar hem line at the waist
ring = np.array([on_shell(p, 0.25) for p in ellipse(0, -46.8, 0.6, 12.6, 10.4, 40)])
pv, pt = tube(np.vstack([ring, ring[:1]]), 0.3, 4); add(pv, pt, 2, 'torso')

# ================================================================ sleeves ==
for s in (-1, 1):
    r = gk.fitted_sleeve(cu_v, cu_t, s, REG, BH, 40.0, margin=1.3, flare=1.4, P0=P0)
    if r:
        sv, st, cuff = r; add(sv, st, 4, 'arm')
        pv, pt = tube(np.vstack([cuff, cuff[:1]]), 0.34, 4); add(pv, pt, 2, 'arm')

# ======================================================= gorget + collar ==
ncol = BP[(REG == 'neck') & (np.abs(P0[:, 0]) < 5.6) & (BH > 0.5) & (BH < 6)]
czc = (ncol[:, 2].min() + ncol[:, 2].max()) / 2
rx0 = np.abs(ncol[:, 0]).max() + 1.1; rz0 = (ncol[:, 2].max() - ncol[:, 2].min()) / 2 + 1.1
robe_c = [ellipse(0, -hh, czc, rx0 * sc, rz0 * sc, 32) for hh, sc in ((5.5, 1.08), (2.2, 1.0))]
gv, gf = ring_loft(robe_c, closed_ends=False)
obr = link('Collar', gv, gf); so = obr.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.4; so.offset = 1
pv, pt = evaluate(obr); add(pv, pt, 4, 'neck')
gor = [ellipse(0, -hh, czc, rx0 * sc, rz0 * sc, 32) for hh, sc in ((10.0, 1.95), (7.6, 1.45), (5.0, 1.22))]
gv, gf = ring_loft(gor, closed_ends=False)
obg = link('Gorget', gv, gf); so = obg.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.55; so.offset = 1
pv, pt = evaluate(obg); add(pv, pt, 3, 'neck')
for rr in (gor[0], gor[-1]):
    pv, pt = tube(np.vstack([rr, rr[:1]]), 0.3, 4); add(pv, pt, 2, 'neck')

# ================================================= shoulder lames (3 rows) ==
for s in (-1, 1):
    # project onto the arm (and shoulder top) only: the whole-body nearest point put the
    # front/back edges of the lowest lame on the chest and folded them out into a slab
    sel = np.where(((REG == 'arm') | ((REG == 'neck') & (np.abs(BP[:, 0]) > 9.0))) & (np.sign(BP[:, 0]) == s))[0]
    akd = kdtree.KDTree(len(sel))
    for j_, ii in enumerate(sel):
        akd.insert(Vector(BP[ii]), j_)
    akd.balance()
    for i, (dh, width, lift) in enumerate(((8.0, 6.6, 1.4), (11.5, 6.0, 1.7), (15.0, 5.4, 2.0))):   # hug the arm (wide, high lames stabbed the chest in stance)
        rows = []
        for u in np.linspace(0, 1, 4):
            hh = dh + u * 4.6; row = []
            for q in np.linspace(-1, 1, 6):
                p = np.array([s * (14.6 + u * 2.2 + i * 0.9), -hh, q * width * 0.5])
                _, j_, _ = akd.find(Vector(p)); k = sel[j_]
                d = np.dot(p - BP[k], BN[k]); p = p + BN[k] * (lift - d)
                row.append(p)
            rows.append(np.array(row))
        pv = plate_grid(rows, 0.4, 3, 'arm')
        edge = rows[-1]
        tv, tt = tube(edge, 0.26, 3); add(tv, tt, 2, 'arm')

# ======================================== mirror plate on leather cross-straps ==
zc = cu_v[(np.abs(cu_v[:, 0]) < 3) & (np.abs(-cu_v[:, 1] - 20) < 2) & (cu_v[:, 2] > 0)][:, 2].max()
mc = np.array([0.0, -20.0, zc + 0.45])
disc = [ellipse(0, 0, 0, 3.9, 3.9, 24) for _ in range(2)]
th = np.linspace(0, 2 * np.pi, 24, endpoint=False)
front = np.c_[3.9 * np.cos(th), 3.9 * np.sin(th), np.full(24, 0.35)] + mc
back = np.c_[3.9 * np.cos(th), 3.9 * np.sin(th), np.full(24, -0.2)] + mc
mv, mf = ring_loft([back, front]); add(mv, tris_of(mf), 8, 'torso')
pv, pt = tube(np.vstack([front, front[:1]]), 0.34, 4); add(pv, pt, 2, 'torso')
pv, pt = tube(np.vstack([(front - mc) * 0.62 + mc + [0, 0, 0.05], ((front - mc) * 0.62 + mc)[:1]]), 0.16, 3); add(pv, pt, 2, 'torso')


def strap(points, width=1.5, lift=0.9, part=5, region='torso'):   # lift clears the scale layer (was 0.35: straps showed as broken dashes)
    pts = smooth_path(np.array([on_shell(p, lift) for p in points]), 2)
    rows = []
    for i in range(len(pts)):
        tng = pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]; tng /= np.linalg.norm(tng) + 1e-9
        _, k, _ = gk.body_kd.find(Vector(pts[i])); n = BN[k]
        bv = np.cross(n, tng); bv /= np.linalg.norm(bv) + 1e-9
        rows.append(np.array([pts[i] - bv * width / 2, pts[i] + bv * width / 2]))
    return plate_grid(rows, 0.3, part, region)


for s in (-1, 1):
    strap([[s * 9.5, -8.0, -2.0], [s * 8.8, -9.5, 4.0], [s * 6.5, -13.0, 7.0], [s * 3.6, -17.4, 8.0]])
    strap([[s * 4.2, -20.0, 8.0], [s * 8.5, -20.5, 6.0], [s * 11.0, -21.0, 0.0], [s * 8.0, -21.0, -6.0], [s * 2.0, -21.0, -7.5]])
    strap([[s * 9.5, -8.0, -2.0], [s * 7.5, -12.0, -6.5], [s * 3.0, -20.0, -7.5]])
pv, pt = sphere([0, -21.0, -7.0 - 1.2], 1.4, (1, 1, 0.5), 8, 5); add(pv, pt, 8, 'torso')

# ================================================== war belt, buckle, sash ==
band = cu_v[np.abs(-cu_v[:, 1] - 45) < 2]
brx = np.abs(band[:, 0]).max() + 0.6; bz0, bz1 = band[:, 2].min() - 0.6, band[:, 2].max() + 0.6
bcz = (bz0 + bz1) / 2; brz = (bz1 - bz0) / 2
belt = [ellipse(0, -hh, bcz, brx + g, brz + g, 40) for hh, g in ((42.2, 0), (43.6, 0.4), (46.6, 0.4), (48.0, 0))]
bv_, bf_ = ring_loft(belt, closed_ends=False)
obb = link('Belt', bv_, bf_); so = obb.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.6; so.offset = -1
pv, pt = evaluate(obb); add(pv, pt, 5, 'torso')
for hh in (42.4, 47.8):
    rr = ellipse(0, -hh, bcz, brx + 0.5, brz + 0.5, 40)
    pv, pt = tube(np.vstack([rr, rr[:1]]), 0.25, 3); add(pv, pt, 2, 'torso')
fz = bcz + brz + 0.9
pv, pt = sphere([0, -45.1, fz], 1.0, (2.6, 2.5, 1.0), 12, 8); add(pv, pt, 2, 'torso')            # lion-head buckle
pv, pt = sphere([0, -43.9, fz + 0.7], 1.0, (1.1, 0.8, 0.6), 8, 5); add(pv, pt, 2, 'torso')
# sash knot at the left hip with two tails
kp = np.array([-brx + 0.3, -47.5, bcz + brz * 0.55])
pv, pt = sphere(kp, 1.2, (1.0, 1.1, 0.8), 8, 6); add(pv, pt, 9, 'torso')
for dx, length in ((0.0, 16.0), (1.4, 13.0)):
    rows = []
    for u in np.linspace(0, 1, 7):
        hh = 48.5 + u * length; x = kp[0] - 1.0 - u * 1.5 + dx * 0.3; z = kp[2] + dx - u * 0.8
        w = 1.4 * (1 + 0.4 * u)
        rows.append(np.array([[x - 0.3, -hh, z - w], [x + 0.3, -hh, z + w]]))
    plate_grid(rows, 0.3, 9, 'robe')

# ======================================= tassets: lamellar plates over the thighs ==
for s in (-1, 1):
    rows = []
    for u in np.linspace(0, 1, 6):
        hh = 48.0 + u * 24.0; row = []
        for q in np.linspace(-1, 1, 7):
            a = s * (math.pi / 2) + q * (0.95 + 0.25 * u)
            rx = brx + 1.0 + u * 2.2; rz = brz + 1.0 + u * 2.0
            row.append([rx * math.sin(a), -hh, bcz + rz * math.cos(a)])
        rows.append(np.array(row))
    plate_grid(rows, 0.45, 3, 'leg')
    tv, tt = tube(smooth_path(rows[-1], 1), 0.3, 3); add(tv, tt, 2, 'leg')

# =============================================================== trousers ==
rings_l = [[ellipse(0, -hh, 0.7, 10.0, 8.0, 32) for hh in (40, 44, 48)]]
for s in (-1, 1):
    rr = []
    for hh, cx, rx in ((48, 6.4, 8.6), (60, 8.6, 8.6), (75, 10.0, 8.0), (88, 11.0, 7.4), (100, 12.0, 6.6), (110, 13.0, 6.0), (116, 13.6, 5.6)):
        rr.append(ellipse(s * cx, -hh, 0.6, rx, rx * 0.96, 24))
    rings_l.append(rr)
tv, tt = gk.loft_closed_remesh(rings_l, voxel=0.55, decimate=0.035, displace=0.6)
add(tv, tt, 6, np.where(-tv[:, 1] < 44, 'torso', 'leg'))

# ============================================== tall boots with upturned toes ==
for s in (-1, 1):
    shin = [ellipse(s * (11.0 + 3.0 * np.clip((hh - 88) / 32, 0, 1)), -hh, 0.5, r, r * 1.05, 20)
            for hh, r in ((94, 6.2), (100, 6.0), (108, 5.6), (116, 5.2), (122, 5.0), (127, 4.9))]
    foot = gk.foot_rings(s, 14.0)
    foot[-1][:, 1] += 1.2    # upturned toe
    kv, kt = gk.loft_closed_remesh([shin, foot], voxel=0.5, decimate=0.07)
    kv[:, 1] = np.maximum(kv[:, 1], -132.0); add(kv, kt, 7, 'leg')
    pv, pt = tube(np.vstack([shin[0], shin[0][:1]]), 0.36, 4); add(pv, pt, 2, 'leg')

# ============================================================== vambraces ==
for s in (-1, 1):
    side = (REG == 'arm') & (np.sign(P0[:, 0]) == s)
    rings = []
    for hh in np.arange(34.0, 45.6, 2.3):
        q = BP[side & (np.abs(BH - hh) < 1.0)]
        c = (q.min(0) + q.max(0)) / 2; r_ = (q.max(0) - q.min(0)) / 2
        rings.append(ellipse(c[0], c[1], c[2], r_[0] + 1.6, r_[2] + 1.6, 18))
    gv, gf = ring_loft(rings, closed_ends=False)
    obv = link('Vambrace', gv, gf); so = obv.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.5
    pv, pt = evaluate(obv); pv = body_push(pv, 0.6); add(pv, pt, 3, 'arm')
    for rr in (rings[0], rings[-1]):
        pv, pt = tube(np.vstack([rr, rr[:1]]), 0.32, 4); add(pv, pt, 2, 'arm')


def covered_fn(V, T):
    cov = (REG == 'torso') | neck_cover | (REG == 'leg') | ((REG == 'neck') & (BH > 2.0))
    cov |= (REG == 'arm') & (BH < 40.5)
    return cov


gk.finish(OUTDIR, PARTS, BF, covered_fn, TEX=1024, extra={'brx': np.array([brx, brz, bcz])})
