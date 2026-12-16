# Executive Tailored Suit (male outfit 6) - Blender build on the sculpted male body.
# Shirt only, no jacket: a tucked dress shirt with a turned collar, sleeves
# rolled into two cuffs just below the elbow (bare forearms), a silk tie with a
# gold clip, leather belt with a gold buckle, a wristwatch, pressed slacks with
# cuffed hems and polished dress shoes.
# usage: bvenv/bin/python executive_blender.py base0.npz buff.npz OUTDIR
import sys, os, math, numpy as np, bpy
sys.path.insert(0, os.path.dirname(__file__))
from mathutils import Vector, kdtree
import garment_kit as gk
from garment_kit import link, evaluate, add, body_push, ring_loft, ellipse, tube, sphere, smooth_path

BASE, MORPH, OUTDIR = sys.argv[-3:]
os.makedirs(OUTDIR, exist_ok=True)
b = np.load(BASE, allow_pickle=True); mo = np.load(MORPH)
BP, BN, REG, BF = mo['p'], mo['n'], b['reg'], b['faces'].astype(int)
P0 = b['p']; BH = -P0[:, 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
gk.setup(bpy.context.scene, BP, BN)
PARTS = {1: (29, 'shirt'), 2: (29, 'collar'), 3: (11, 'tie'), 4: (27, 'belt'), 5: (24, 'gold'), 6: (26, 'trousers'),
         7: (27, 'shoes'), 8: (29, 'roll'), 9: (27, 'strap'), 10: (24, 'dial')}
neck_cover = (REG == 'neck') & ((BH > 5) | (np.abs(P0[:, 0]) > 4.5))

# ================================================================= shirt ==
v, t = gk.make_shell(BF, REG, (REG == 'torso') | neck_cover, 0.7, relax_n=8, kill=lambda c: -c[1] > 39.6)
add(v, t, 1, 'torso')
sv_, st_ = v, t
skd = kdtree.KDTree(len(v))
for i, p in enumerate(v):
    skd.insert(Vector(p), i)
skd.balance()


def on_shirt(x, h_, lift=0.3, front=True):
    near = skd.find_n(Vector((x, -h_, 10.0 if front else -10.0)), 1)
    cand = [sv_[jj] for _, jj, _ in skd.find_n(Vector((x, -h_, sv_[near[0][1]][2])), 6)]
    z = np.mean([c[2] for c in cand])
    _, k, _ = gk.body_kd.find(Vector((x, -h_, z)))
    return np.array([x, -h_, z]) + BN[k] * lift


def tapered_strip(points, widths, lift, part, region, thick=0.3, normal_fn=None):
    rows = []
    for i in range(len(points)):
        p = points[i]
        tng = points[min(i + 1, len(points) - 1)] - points[max(i - 1, 0)]; tng /= np.linalg.norm(tng) + 1e-9
        _, k, _ = gk.body_kd.find(Vector(p)); n = BN[k] if normal_fn is None else normal_fn(p)
        bv = np.cross(n, tng); bv /= np.linalg.norm(bv) + 1e-9
        q = p + n * lift
        rows.append(np.array([q - bv * widths[i] / 2, q + bv * widths[i] / 2]))
    vv = np.vstack(rows); ff = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(rows) - 1)]
    ob = link('Strip', vv, ff); so = ob.modifiers.new('solid', 'SOLIDIFY'); so.thickness = thick
    pv, pt = evaluate(ob); add(pv, pt, part, region)


# ========================================================== turned collar ==
ncol = BP[(REG == 'neck') & (np.abs(P0[:, 0]) < 5.2) & (BH > 0.5) & (BH < 6)]
czc = (ncol[:, 2].min() + ncol[:, 2].max()) / 2
rx0 = np.abs(ncol[:, 0]).max() + 0.75; rz0 = (ncol[:, 2].max() - ncol[:, 2].min()) / 2 + 0.75
ang = np.linspace(np.radians(4), np.radians(356), 40)
rows = [np.c_[rx0 * sc * np.sin(ang), np.full(40, -hh), czc + rz0 * sc * np.cos(ang)] for hh, sc in ((6.6, 1.12), (4.2, 1.04), (2.0, 1.0))]
gv = np.vstack(rows); gf = []
for r_ in range(2):
    for i in range(39):
        a = r_ * 40 + i; gf.append((a, a + 1, a + 41, a + 40))
obc = link('Collar', gv, gf); so = obc.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.4; so.offset = 1
pv, pt = evaluate(obc); add(pv, pt, 2, 'neck')
front_z = czc + rz0 * 1.12
# folded collar wings over the tie knot
for s in (-1, 1):
    wing = np.array([[s * 0.5, -2.6, front_z + 0.25], [s * 4.4, -3.6, front_z - 0.9], [s * 2.6, -8.6, front_z + 0.55], [s * 0.7, -6.4, front_z + 0.6]])
    obw = link('Wing', wing, [(0, 1, 2, 3)]); so = obw.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.3
    pv, pt = evaluate(obw); add(pv, pt, 2, 'neck')

# ===================================================== silk tie + gold clip ==
knot = np.array([0.0, -5.9, front_z + 0.55])
pv, pt = sphere(knot, 1.0, (1.05, 1.15, 0.6), 8, 6); add(pv, pt, 3, 'torso')
hs = np.linspace(7.0, 34.5, 14)
blade = np.array([on_shirt(0.0, hh, 0.55) for hh in hs]); blade[0] = knot + [0, -0.8, 0.1]
blade = smooth_path(blade, 2)
wid = np.interp(hs, [7, 10, 31, 34.5], [1.5, 1.9, 3.3, 0.2])
tapered_strip(blade, wid, 0.0, 3, 'torso', thick=0.22, normal_fn=lambda p: np.array([0, 0.08, 1.0]) / np.linalg.norm([0, 0.08, 1.0]))
clip = on_shirt(0.0, 24.0, 0.95)
pv, pt = tube(np.array([clip + [-1.9, 0, 0], clip + [1.9, 0, 0]]), 0.22, 5); add(pv, pt, 5, 'torso')

# ============================================== sleeves rolled below the elbow ==
for s in (-1, 1):
    r = gk.fitted_sleeve(sv_, st_, s, REG, BH, 31.5, margin=0.6, flare=0.15, P0=P0)
    if r:
        slv, slt, cuff = r; add(slv, slt, 1, 'arm')
        c = cuff.mean(0)
        roll = [c + (cuff - c) * sc + [0, dy, 0] for sc, dy in ((1.0, 0.9), (1.08, 0.4), (1.07, -0.9), (1.1, -1.5), (1.07, -2.6), (0.98, -3.0))]
        rv, rf = ring_loft(roll, closed_ends=False)
        obr = link('Roll', rv, rf); so = obr.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.35
        pv, pt = evaluate(obr); add(pv, pt, 8, 'arm')

# ===================================================== pressed slacks ==
band = sv_[np.abs(-sv_[:, 1] - 37.5) < 1.5]
wrx = np.abs(band[:, 0]).max() + 0.55; wz0, wz1 = band[:, 2].min() - 0.55, band[:, 2].max() + 0.55
wcz = (wz0 + wz1) / 2; wrz = (wz1 - wz0) / 2
rings_l = [[ellipse(0, -hh, wcz, wrx + g, wrz + g, 36) for hh, g in ((35.5, 0.0), (40, 0.45), (45, 0.85), (50, 1.0))]]
legs = []
for s in (-1, 1):
    side = (REG == 'leg') & (np.sign(P0[:, 0]) == s)
    rr = []
    for hh, mg in ((47, 1.5), (54, 1.4), (62, 1.3), (70, 1.2), (78, 1.1), (86, 1.0), (94, 0.95), (102, 0.9), (110, 0.9), (116, 0.9), (121, 0.9)):
        q = BP[side & (np.abs(BH - hh) < 1.5)]
        if hh < 89 and len(q) > 8:
            c = (q.min(0) + q.max(0)) / 2; r_ = (q.max(0) - q.min(0)) / 2
        else:
            # the body has no shins (the outfit supplies them): follow the knee -> ankle bone
            c = np.array([s * (11.0 + 3.0 * (hh - 88) / 32), -hh, 0.5]); r_ = np.full(3, np.interp(hh, [88, 121], [5.0, 3.7]))
        rr.append(ellipse(c[0], -hh, c[2] + 0.2, max(r_[0], 3.7) + mg, max(r_[2], 3.7) + mg, 26))
    rings_l.append(rr); legs.append(rr)
tv, tt = gk.loft_closed_remesh(rings_l, voxel=0.5, decimate=0.045)
above = -tv[:, 1] < 88.5          # no body below the knee: pushing there throws vertices off the open edge
tv[above] = body_push(tv[above], 0.5)
add(tv, tt, 6, np.where(-tv[:, 1] < 44, 'torso', 'leg'))
for rr in legs:            # turned-up cuffs at the hem
    last = rr[-1]; c = last.mean(0)
    cuff = c + (last - c) * 1.06 + [0, 0.6, 0]
    pv, pt = tube(np.vstack([cuff, cuff[:1]]), 0.45, 5); add(pv, pt, 6, 'leg')

# ============================================ leather belt, gold buckle ==
belt = [ellipse(0, -hh, wcz, wrx + g, wrz + g, 44) for hh, g in ((36.0, 0.25), (36.4, 0.45), (38.4, 0.45), (38.8, 0.25))]
bv_, bf_ = ring_loft(belt, closed_ends=False)
obb = link('Belt', bv_, bf_); so = obb.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.4; so.offset = -1
pv, pt = evaluate(obb); add(pv, pt, 4, 'torso')
bk = np.array([0.0, -37.4, wcz + wrz + 0.85])
frame = np.array([[-1.2, 1.15, 0], [1.2, 1.15, 0], [1.2, -1.15, 0], [-1.2, -1.15, 0]]) + bk
pv, pt = tube(frame, 0.26, 4, closed=True); add(pv, pt, 5, 'torso')
pv, pt = tube(np.array([bk + [0, 1.0, 0.15], bk + [0, -1.0, 0.15]]), 0.16, 4); add(pv, pt, 5, 'torso')

# ==================================================== polished dress shoes ==
for s in (-1, 1):
    shin = [ellipse(s * 13.95, -hh, 0.4, r, r * 1.04, 18) for hh, r in ((120.5, 3.7), (123, 3.9), (125.5, 4.2))]
    kv, kt = gk.loft_closed_remesh([shin, gk.foot_rings(s, 14.0, heel_top=-124.8, toe_len=12.6, scale=0.86)], voxel=0.4, decimate=0.08)
    kv[:, 1] = np.maximum(kv[:, 1], -132.0); add(kv, kt, 7, 'leg')

# ============================================== wristwatch on the left wrist ==
s = -1
wr = BP[(REG == 'arm') & (np.sign(P0[:, 0]) == s) & (np.abs(BH - 45.5) < 0.9)]
c = (wr.min(0) + wr.max(0)) / 2; rr_ = (wr.max(0) - wr.min(0)) / 2
strap = ellipse(c[0], c[1], c[2], rr_[0] + 0.35, rr_[2] + 0.35, 20)
pv, pt = tube(np.vstack([strap, strap[:1]]), 0.42, 4); add(pv, pt, 9, 'arm')
out = np.array([s * 1.0, 0, 0.35]); out /= np.linalg.norm(out)
face_c = c + out * (max(rr_[0], rr_[2]) + 0.7)
pv, pt = sphere(face_c, 1.0, (0.45, 1.0, 1.0), 12, 6); add(pv, pt, 5, 'arm')
pv, pt = sphere(face_c + out * 0.25, 0.78, (0.3, 1.0, 1.0), 12, 6); add(pv, pt, 10, 'arm')


def covered_fn(V, T):
    cov = (REG == 'torso') | neck_cover | (REG == 'leg') | ((REG == 'neck') & (BH > 1.8))
    cov |= (REG == 'arm') & (BH < 31.5)
    return cov


gk.finish(OUTDIR, PARTS, BF, covered_fn, TEX=1024)
