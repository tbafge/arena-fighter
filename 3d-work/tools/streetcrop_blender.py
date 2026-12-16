# Street Crop Jacket (female outfit 0) - Blender build on the female body.
# Strapless sport bustier (lining colour, ribbed band, glow stripe), cropped
# open bolero with a popped collar, fitted sleeves with glow piping and ribbed
# cuffs, bare midriff, high-waist shorts with a curved hem, tech belt with a
# glowing buckle and grommets, knee-high socks and chunky sneakers.
# usage: bvenv/bin/python streetcrop_blender.py base1.npz OUTDIR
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
PARTS = {1: (24, 'bolero'), 2: (29, 'bustier'), 3: (25, 'shorts'), 4: (13, 'belt'), 5: (11, 'glow'), 6: (26, 'socks'),
         7: (27, 'sneakers'), 8: (29, 'rib'), 9: (12, 'metal')}
shoulders = (REG == 'neck') & ((np.abs(BP[:, 0]) > 4.5) | (BP[:, 2] < -1.5))
BUST_TOP = lambda x, z: (11.8 + 0.9 * math.exp(-(x / 2.0) ** 2)) if z > 0 else 12.6
BUST_BOT = 23.6
SHORTS_TOP = 32.5

# ============================================================ sport bustier ==
v, t = gk.make_shell(BF, REG, REG == 'torso', 0.45, relax_n=5,
                     kill=lambda c: -c[1] < BUST_TOP(c[0], c[2]) or -c[1] > BUST_BOT)
add(v, t, 2, 'torso')
bv_, bt_ = v, t
bkd = kdtree.KDTree(len(v))
for i, p in enumerate(v):
    bkd.insert(Vector(p), i)
bkd.balance()
for loop in boundary_loops(t):                     # ribbed edges
    if -v[loop, 1].mean() > 18:
        pv, pt = tube(smooth_path(v[loop + [loop[0]]], 2), 0.5, 5); add(pv, pt, 8, 'torso')
    else:
        pv, pt = tube(smooth_path(v[loop + [loop[0]]], 2), 0.25, 4); add(pv, pt, 8, 'torso')
# glow stripe down the right cup
near = bkd.find_n(Vector((3.4, -14.0, 9.0)), 1)[0][1]
stripe = []
for hh in np.linspace(13.0, 22.5, 7):
    _, j, _ = bkd.find(Vector((3.5, -hh, 12.0)))
    cand = bkd.find_n(Vector((3.5, -hh, bv_[j][2])), 4)
    z = np.mean([bv_[jj][2] for _, jj, _ in cand])
    stripe.append([3.5, -hh, z + 0.3])
pv, pt = tube(smooth_path(np.array(stripe), 2), 0.18, 4); add(pv, pt, 5, 'torso')

# ========================================================= cropped bolero ==
def bolero_kill(c):
    h_ = -c[1]
    if h_ > 25.5:
        return True
    return c[2] > 0 and h_ > 3.5 and abs(c[0]) < 3.4 + (h_ - 3.5) * 0.2


v, t = gk.make_shell(BF, REG, (REG == 'torso') | shoulders, 1.0, relax_n=10, kill=bolero_kill)
add(v, t, 1, 'torso')
jv, jt = v, t
for loop in boundary_loops(t):                     # stitched edge piping (bolero colour)
    pv, pt = tube(smooth_path(v[loop + [loop[0]]], 2), 0.24, 4); add(pv, pt, 1, 'torso')
# popped collar round the back of the neck, flaring out at the top
ncol = BP[(REG == 'neck') & (np.abs(BP[:, 0]) < 5.0) & (BH > 0.5) & (BH < 6)]
czc = (ncol[:, 2].min() + ncol[:, 2].max()) / 2
rx0 = np.abs(ncol[:, 0]).max() + 1.0; rz0 = (ncol[:, 2].max() - ncol[:, 2].min()) / 2 + 1.0
ang = np.linspace(np.radians(60), np.radians(300), 30)
rows = [np.c_[rx0 * sc * np.sin(ang), np.full(30, -hh), czc + rz0 * sc * np.cos(ang)] for hh, sc in ((6.4, 1.02), (3.2, 1.14), (0.6, 1.34))]
gv = np.vstack(rows); gf = []
for r_ in range(2):
    for i in range(29):
        a = r_ * 30 + i; gf.append((a, a + 1, a + 31, a + 30))
obc = link('Collar', gv, gf); so = obc.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.4; so.offset = 1
pv, pt = evaluate(obc); add(pv, pt, 1, 'neck')
# sleeves with glow piping and ribbed cuffs
for s in (-1, 1):
    r = gk.fitted_sleeve(jv, jt, s, REG, BH, 42.0, margin=0.75, flare=0.35)
    if r:
        sv, st, cuff = r; add(sv, st, 1, 'arm')
        c = cuff.mean(0)
        rb = [c + (cuff - c) * sc + [0, dy, 0] for sc, dy in ((0.98, 0.4), (1.04, -0.2), (1.04, -2.4), (0.94, -2.9))]
        rv, rf = ring_loft(rb, closed_ends=False)
        obr = link('Rib', rv, rf); so = obr.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.3
        pv, pt = evaluate(obr); add(pv, pt, 8, 'arm')
        # glow piping along the outer side of the sleeve
        line = []
        for hh in np.linspace(14, 41.5, 10):
            q = sv[np.abs(-sv[:, 1] - hh) < 0.8]
            if len(q) < 3:
                continue
            k_ = np.argmax(q[:, 0] * s + q[:, 2] * 0.25); line.append(q[k_] + np.array([s * 0.15, 0, 0.05]))
        if len(line) > 3:
            pv, pt = tube(smooth_path(np.array(line), 2), 0.17, 4); add(pv, pt, 5, 'arm')

# ======================================================== high-waist shorts ==
tor = np.isin(REG, ['torso', 'leg'])
rings_w = []
for hh in (SHORTS_TOP, 36, 40, 44, 47.5):
    q = BP[tor & (np.abs(BH - min(hh, 44.5)) < 1.0)]
    c = (q.min(0) + q.max(0)) / 2; r_ = (q.max(0) - q.min(0)) / 2
    g = 0.55 + 0.25 * max(0.0, hh - 44)
    rings_w.append(ellipse(0, -hh, c[2], r_[0] + g, r_[2] + g, 36))
rings_l = [rings_w]
for s in (-1, 1):
    leg = (REG == 'leg') & (np.sign(BP[:, 0]) == s)
    rr = []
    for hh, mg in ((44, 0.8), (48, 0.9), (51, 1.0), (54, 1.1)):
        q = BP[leg & (np.abs(BH - hh) < 1.2)]
        c = (q.min(0) + q.max(0)) / 2; r_ = (q.max(0) - q.min(0)) / 2
        rr.append(ellipse(c[0], -hh, c[2], r_[0] + mg, r_[2] + mg, 26))
    rings_l.append(rr)
sv_, st_ = gk.loft_closed_remesh(rings_l, voxel=0.45, decimate=0.06)
sv_ = body_push(sv_, 0.45)


def hem(p):          # curved hem: higher on the outer thigh
    s = 1 if p[0] > 0 else -1
    out = max(0.0, (abs(p[0]) - 7.0) / 5.0)
    return 52.0 - 3.0 * min(out, 1.0) ** 1.2


cent = sv_[st_].mean(1)
keep = np.array([-c_[1] <= hem(c_) for c_ in cent])
st_ = st_[keep]
used = np.unique(st_); rm_ = -np.ones(len(sv_), int); rm_[used] = np.arange(len(used))
sv_, st_ = sv_[used], rm_[st_]
add(sv_, st_, 3, np.where(-sv_[:, 1] < 44, 'torso', 'leg'))
for loop in boundary_loops(st_):
    if -sv_[loop, 1].mean() > 45:
        pv, pt = tube(smooth_path(sv_[loop + [loop[0]]], 2), 0.3, 4); add(pv, pt, 3, 'leg')
# tech belt, glowing buckle, grommets
band = sv_[np.abs(-sv_[:, 1] - 35.0) < 1.2]
brx = np.abs(band[:, 0]).max() + 0.45; bz0, bz1 = band[:, 2].min() - 0.45, band[:, 2].max() + 0.45
bcz = (bz0 + bz1) / 2; brz = (bz1 - bz0) / 2
belt = [ellipse(0, -hh, bcz, brx + g, brz + g, 44) for hh, g in ((33.9, 0.2), (34.3, 0.4), (36.1, 0.4), (36.5, 0.2))]
bv2, bf2 = ring_loft(belt, closed_ends=False)
obb = link('Belt', bv2, bf2); so = obb.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.4; so.offset = -1
pv, pt = evaluate(obb); add(pv, pt, 4, 'torso')
bk = np.array([0.6, -35.2, bcz + brz + 0.75])
pv, pt = sphere(bk, 1.2, (1.25, 0.9, 0.35), 10, 6); add(pv, pt, 5, 'torso')
for a in (math.radians(-55), math.radians(-32), math.radians(40)):
    gp = np.array([brx * 1.04 * math.sin(a), -35.2, bcz + brz * 1.04 * math.cos(a)])
    pv, pt = sphere(gp, 0.32, (1, 1, 0.5), 6, 4); add(pv, pt, 9, 'torso')

# ================================================= knee-high socks ==
for s in (-1, 1):
    leg = (REG == 'leg') & (np.sign(BP[:, 0]) == s)
    rr = []
    for hh in (77, 82, 88):
        q = BP[leg & (np.abs(BH - hh) < 1.2)]
        c = (q.min(0) + q.max(0)) / 2; r_ = (q.max(0) - q.min(0)) / 2
        rr.append(ellipse(c[0], -hh, c[2], r_[0] + 0.18, r_[2] + 0.18, 24))
    for hh in (95, 103, 111, 118, 123):
        t_ = (hh - 88) / 32; cx = s * (9.5 + 2.0 * np.clip(t_, 0, 1)); r = 4.6 - 1.4 * np.clip(t_, 0, 1)
        rr.append(ellipse(cx, -hh, 0.3, r, r * 1.02, 24))
    sv3, sf3 = ring_loft(rr, closed_ends=True)
    obs = link('Sock', sv3, sf3)
    sm = obs.modifiers.new('smooth', 'SMOOTH'); sm.factor = 0.5; sm.iterations = 3
    pv, pt = evaluate(obs); add(pv, pt, 6, 'leg')
    top = rr[0]; c = top.mean(0)
    rb = [c + (top - c) * sc + [0, dy, 0] for sc, dy in ((1.0, 0.3), (1.05, -0.1), (1.05, -1.9), (1.0, -2.3))]
    rv, rf = ring_loft(rb, closed_ends=False)
    obr = link('SockRib', rv, rf); so = obr.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.25
    pv, pt = evaluate(obr); add(pv, pt, 8, 'leg')

# ======================================================== chunky sneakers ==
for s in (-1, 1):
    shin = [ellipse(s * 11.5, -hh, 0.3, r, r * 1.05, 20) for hh, r in ((119.5, 3.8), (122.5, 4.2), (125.0, 4.6))]
    kv, kt = gk.loft_closed_remesh([shin, gk.foot_rings(s, 11.5, heel_top=-122.0, toe_len=11.4, scale=1.08, sole=-130.4)], voxel=0.42, decimate=0.08)
    kv[:, 1] = np.maximum(kv[:, 1], -130.4); add(kv, kt, 7, 'leg')
    sole = [np.c_[s * 11.5 + 4.9 * np.sin(a_), np.full(22, yy), 2.6 + 9.0 * np.cos(a_)] for yy in (-129.9, -132.0)
            for a_ in [np.linspace(0, 2 * np.pi, 22, endpoint=False)]]
    zv, zf = ring_loft(sole); add(zv, tris_of(zf), 9, 'leg')


def covered_fn(V, T):
    cov = np.zeros(len(BP), bool)
    for i in np.where(REG == 'torso')[0]:
        h_ = BH[i]
        cov[i] = (BUST_TOP(BP[i, 0], BP[i, 2]) + 0.4 < h_ < BUST_BOT - 0.4) or h_ > SHORTS_TOP + 0.5
    cov |= shoulders
    cov |= (REG == 'arm') & (BH < 41.5)
    cov |= (REG == 'leg') & ((BH < 49.5) | (BH > 77.5))
    return cov


gk.finish(OUTDIR, PARTS, BF, covered_fn, TEX=1024)
