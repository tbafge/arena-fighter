# Gothic Rose Corset (female outfit 7) - Blender build on the female body.
# Off-shoulder sweetheart basque corset (satin, boning) with a lace-up
# stomacher panel and a lace frill along the neckline, jewelled velvet choker
# with a rose, lace puff bands on the upper arms, long satin gloves ending in
# lace frills with wrist roses, a high-low bustle skirt (arched front opening,
# long bustled back, lace under-ruffle, gold piping, rose bows at the hips),
# criss-cross garters, stockings with lace tops, a thigh rose and knee-high
# heeled boots.
# usage: bvenv/bin/python gothic_blender.py base1.npz OUTDIR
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
PARTS = {1: (24, 'corset'), 2: (24, 'gold'), 3: (29, 'stomacher'), 4: (29, 'lace'), 5: (13, 'velvet'), 6: (11, 'rose'),
         7: (25, 'skirt'), 8: (29, 'glove'), 9: (26, 'stocking'), 10: (27, 'boot')}


def top_line(x, z):
    """sweetheart neckline height (h) of the corset top"""
    if z > 0:
        return 12.6 + 2.8 * math.exp(-(x / 1.4) ** 2) - 1.4 * math.exp(-((abs(x) - 4.4) / 2.0) ** 2)
    return 13.6


def bottom_line(x, z):
    """basque waist: a V point at the front centre"""
    if z > 0:
        return 42.4 + 2.6 * max(0.0, 1 - abs(x) / 4.0)
    return 42.4


def rose(c, size, facing, region):
    f = np.asarray(facing, float); f /= np.linalg.norm(f)
    u = np.cross(f, [0, 1.0, 0]); u = u / (np.linalg.norm(u) + 1e-9) if np.linalg.norm(u) > 1e-3 else np.array([1.0, 0, 0])
    w = np.cross(f, u)
    c = np.asarray(c, float)
    pv, pt = sphere(c + f * 0.15 * size, 0.42 * size, (1, 1, 1), 6, 4); add(pv, pt, 6, region)
    for i in range(6):
        a = 2 * math.pi * i / 6
        p = c + (u * math.cos(a) + w * math.sin(a)) * 0.55 * size - f * 0.05 * size
        pv, pt = sphere(p, 0.4 * size, (1, 1, 1), 6, 4); add(pv, pt, 6, region)


def ruffle_ring(centre_fn, n, heights, radius_fn, part, region, waves=14, amp=0.35):
    """a gathered ruffle: rings whose radius ripples around the circumference"""
    rings = []
    for j, hh in enumerate(heights):
        a = np.linspace(0, 2 * np.pi, n, endpoint=False)
        c, rx, rz = centre_fn(hh)
        rip = 1 + (amp * j / max(1, len(heights) - 1)) * np.sin(a * waves) / max(rx, 1)
        rings.append(np.c_[c[0] + rx * rip * np.sin(a), np.full(n, -hh), c[2] + rz * rip * np.cos(a)])
    v_, f_ = ring_loft(rings, closed_ends=False)
    ob = link('Ruffle', v_, f_); so = ob.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.22
    pv, pt = evaluate(ob); add(pv, pt, part, region)


# ======================================================= bustle skirt ==
tor = np.isin(REG, ['torso', 'leg'])


def body_ellipse(hh):
    q = BP[tor & (np.abs(BH - hh) < 1.2)]
    return (q.min(0) + q.max(0)) / 2, (q.max(0) - q.min(0)) / 2


def hem(a):
    base = 68 - 12 * math.cos(a)                           # front 56, sides 68, back 80
    return base - 6.5 * math.exp(-(a / 0.42) ** 2)          # arched opening at the front


NA, NJ = 72, 20
angs = np.linspace(-np.pi, np.pi, NA, endpoint=False)
grid = []
for j in range(NJ + 1):
    row = []
    for a in angs:
        hh = 38.5 + (hem(a) - 38.5) * (j / NJ) ** 0.9
        hb = min(hh, 52.0)
        c, r = body_ellipse(hb)
        flare = 0.45 + max(0.0, hh - 42) * 0.3
        bustle = 3.6 * math.exp(-((hh - 50) / 7.0) ** 2) * max(0.0, -math.cos(a)) ** 1.5
        rx = max(r[0], 7.5) + flare + 0.6 * bustle
        rz = r[2] + flare + bustle
        if hh > 52:                                         # legs splay: keep the skirt round below the hips
            rx = max(rx, 9.6 + flare)
        row.append([rx * math.sin(a), -hh, c[2] + rz * math.cos(a)])
    grid.append(row)
grid = np.array(grid)
gv = grid.reshape(-1, 3); gf = []
for j in range(NJ):
    for i in range(NA):
        a0 = j * NA + i; a1 = j * NA + (i + 1) % NA
        gf.append((a0, a1, a1 + NA, a0 + NA))
obk = link('Skirt', gv, gf)
so = obk.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.35; so.offset = 1
kv, kt = evaluate(obk)
kv = body_push(kv, 0.4)
add(kv, kt, 7, np.where(-kv[:, 1] < 44, 'torso', 'robe'))
hem_line = grid[-1]
# gold piping along the hem, lace under-ruffle peeking below it
pv, pt = tube(np.vstack([hem_line, hem_line[:1]]), 0.3, 4); add(pv, pt, 2, 'robe')
lace = []
for dd in (0.2, 1.8):
    ring = hem_line.copy()
    cxz = ring[:, [0, 2]].mean(0)
    ring[:, 0] = cxz[0] + (ring[:, 0] - cxz[0]) * 1.0
    ring[:, 1] -= dd
    lace.append(ring)
lv_, lf_ = ring_loft(lace, closed_ends=False)
obl = link('Lace', lv_, lf_); so = obl.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.2
pv, pt = evaluate(obl); add(pv, pt, 4, 'robe')

# =========================================================== corset ==
skd = kdtree.KDTree(len(kv))
for i, p in enumerate(kv):
    skd.insert(Vector(p), i)
skd.balance()


def kill(c):
    h_ = -c[1]
    return h_ < top_line(c[0], c[2]) or h_ > bottom_line(c[0], c[2])


v, t = gk.make_shell(BF, REG, REG == 'torso', 0.75, relax_n=5, kill=kill)
# the corset sits over the skirt's waistband
for i in range(len(v)):
    if -v[i, 1] > 37:
        _, j, _ = skd.find(Vector(v[i])); d = np.dot(v[i] - kv[j], [kv[j][0], 0, kv[j][2] - 0.5] / (np.hypot(kv[j][0], kv[j][2] - 0.5) + 1e-9))
        if d < 0.35:
            nrm = np.array([v[i][0], 0, v[i][2] - 0.5]); nrm /= np.linalg.norm(nrm) + 1e-9
            v[i] += nrm * (0.35 - d)
add(v, t, 1, 'torso')
cv_ = v
ckd = kdtree.KDTree(len(v))
for i, p in enumerate(v):
    ckd.insert(Vector(p), i)
ckd.balance()


def on_corset(x, h_, lift):
    near = ckd.find_n(Vector((x, -h_, 12.0)), 1)
    cand = [cv_[jj] for _, jj, _ in ckd.find_n(Vector((x, -h_, cv_[near[0][1]][2])), 6)]
    z = np.mean([c_[2] for c_ in cand])
    _, k, _ = gk.body_kd.find(Vector((x, -h_, z)))
    return np.array([x, -h_, z]) + BN[k] * lift


# gold piping on the top and bottom edges
for loop in boundary_loops(t):
    pv, pt = tube(smooth_path(v[loop + [loop[0]]], 2), 0.22, 4); add(pv, pt, 2, 'torso')
# lace frill standing up along the neckline
top_loop = max(boundary_loops(t), key=lambda L: -np.mean(-v[L, 1]))
tl = smooth_path(v[top_loop + [top_loop[0]]], 2)
rows = []
for i, p in enumerate(tl):
    _, k, _ = gk.body_kd.find(Vector(p)); n_ = BN[k]
    up = np.array([0, 1.0, 0]) * 0.9 + n_ * 0.5
    rows.append(np.array([p + n_ * 0.1, p + up * (1.0 + 0.25 * math.sin(i * 1.7))]))
fv = np.vstack(rows); ff = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(rows) - 1)]
obf = link('Frill', fv, ff); so = obf.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.18
pv, pt = evaluate(obf); add(pv, pt, 4, 'torso')

# stomacher: a tapered front panel from the sweetheart dip to the V point
hs = np.linspace(15.0, 44.6, 16)
pts = np.array([on_corset(0.0, hh, 0.28) for hh in hs])
wid = np.interp(hs, [15, 20, 38, 44.6], [5.6, 5.0, 3.0, 0.3])
rows = []
for i, p in enumerate(pts):
    _, k, _ = gk.body_kd.find(Vector(p)); n_ = BN[k]
    tng = pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]; tng /= np.linalg.norm(tng)
    bv = np.cross(n_, tng); bv /= np.linalg.norm(bv) + 1e-9
    rows.append(np.array([p - bv * wid[i] / 2, p + bv * wid[i] / 2]))
sv = np.vstack(rows); sf = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(rows) - 1)]
obs = link('Stomacher', sv, sf); so = obs.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.2
pv, pt = evaluate(obs); add(pv, pt, 3, 'torso')

# ====================================================== velvet choker ==
nk = BP[(REG == 'neck') & (np.abs(BH - 3.2) < 0.8)]
nc = (nk.min(0) + nk.max(0)) / 2; nr = (nk.max(0) - nk.min(0)) / 2
band = [ellipse(nc[0], -hh, nc[2], nr[0] + 0.3, nr[2] + 0.3, 28) for hh in (2.5, 4.0)]
bv_, bf_ = ring_loft(band, closed_ends=False)
obc = link('Choker', bv_, bf_); so = obc.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.35; so.offset = 1
pv, pt = evaluate(obc); add(pv, pt, 5, 'neck')
rp = np.array([0.0, -3.3, nc[2] + nr[2] + 0.75])
rose(rp, 1.05, (0, 0.1, 1), 'neck')
pv, pt = tube(np.array([rp + [0, -0.8, 0], rp + [0, -2.0, 0.1]]), 0.1, 4); add(pv, pt, 2, 'neck')
pv, pt = sphere(rp + [0, -2.35, 0.15], 0.32, (1, 1.3, 1), 6, 4); add(pv, pt, 2, 'neck')

# ============================================ off-shoulder lace puff bands ==
for s in (-1, 1):
    arm = (REG == 'arm') & (np.sign(BP[:, 0]) == s)

    def cfn(hh, arm=arm):
        q = BP[arm & (np.abs(BH - hh) < 1.0)]
        c = (q.min(0) + q.max(0)) / 2; r = (q.max(0) - q.min(0)) / 2
        bulge = 1.0 + 1.0 * math.sin(math.pi * np.clip((hh - 11.5) / 6.5, 0, 1))
        return c, max(r[0], r[2]) + bulge, max(r[0], r[2]) + bulge
    ruffle_ring(cfn, 30, (11.5, 13.0, 15.0, 17.0, 18.0), cfn and (lambda hh: None), 4, 'arm', waves=10, amp=0.5) if False else None
    rings = []
    for j, hh in enumerate((11.5, 13.0, 15.0, 17.0, 18.2)):
        c, rx, rz = cfn(hh)
        a = np.linspace(0, 2 * np.pi, 30, endpoint=False)
        rip = 1 + 0.05 * (j / 4) * np.sin(a * 9)
        rings.append(np.c_[c[0] + rx * rip * np.cos(a), np.full(30, -hh), c[2] + rz * rip * np.sin(a)])
    rv_, rf_ = ring_loft(rings, closed_ends=False)
    obr = link('Puff', rv_, rf_); so = obr.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.25
    pv, pt = evaluate(obr); add(pv, pt, 4, 'arm')

# ================================= long satin gloves, lace frills, wrist roses ==
GLOVE_TOP = 25.5
hand = np.isin(REG, ['Finger', 'Thumb']) | ((REG == 'arm') & (BH > GLOVE_TOP))
fm = hand[BF].all(1); used = np.unique(BF[fm]); rm_ = -np.ones(len(BP), int); rm_[used] = np.arange(len(used))
gvv = BP[used] + BN[used] * np.where(np.isin(REG[used], ['Finger', 'Thumb']), 0.18, 0.28)[:, None]
add(gvv, rm_[BF[fm]], 8, REG[used])
for s in (-1, 1):
    arm = (REG == 'arm') & (np.sign(BP[:, 0]) == s)
    rings = []
    for j, (hh, g) in enumerate(((GLOVE_TOP + 0.6, 0.35), (GLOVE_TOP - 0.4, 0.8), (GLOVE_TOP - 1.4, 1.25))):
        q = BP[arm & (np.abs(BH - GLOVE_TOP) < 1.0)]
        c = (q.min(0) + q.max(0)) / 2; r = (q.max(0) - q.min(0)) / 2
        a = np.linspace(0, 2 * np.pi, 28, endpoint=False)
        rip = 1 + 0.08 * (j / 2) * np.sin(a * 9)
        rr = max(r[0], r[2]) + g
        rings.append(np.c_[c[0] + rr * rip * np.cos(a), np.full(28, -hh), c[2] + rr * rip * np.sin(a)])
    rv_, rf_ = ring_loft(rings, closed_ends=False)
    obr = link('GloveFrill', rv_, rf_); so = obr.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.2
    pv, pt = evaluate(obr); add(pv, pt, 4, 'arm')
    q = BP[arm & (np.abs(BH - 45.0) < 0.8)]
    c = (q.min(0) + q.max(0)) / 2; r = (q.max(0) - q.min(0)) / 2
    out = np.array([s * 1.0, 0, 0.5]); out /= np.linalg.norm(out)
    rose(c + out * (max(r[0], r[2]) + 0.8), 0.8, out, 'arm')

# ============================================ rose bows at the hips ==
for s in (-1, 1):
    p = np.array([s * 5.6, -39.6, 0.0])
    _, k, _ = ckd.find(Vector((s * 5.6, -39.6, 10.0))); p[2] = cv_[k][2] + 0.6
    rose(p, 1.35, (s * 0.25, 0.1, 1.0), 'torso')
    for dx, L in ((-0.5, 4.0), (0.6, 5.2)):
        tail = np.array([p + [s * 0.2 + dx, -0.8, 0.1], p + [s * 0.3 + dx * 1.6, -L * 0.6, 0.35], p + [s * 0.4 + dx * 2.0, -L, 0.2]])
        pv, pt = tube(smooth_path(tail, 2), 0.32, 4); add(pv, pt, 6, 'robe')

# ============================== stockings with lace tops, garters, thigh rose ==
STOCK_TOP = 60.0
st = (REG == 'leg') & (BH > STOCK_TOP)
fm = st[BF].all(1); used = np.unique(BF[fm]); rm_ = -np.ones(len(BP), int); rm_[used] = np.arange(len(used))
add(BP[used] + BN[used] * 0.14, rm_[BF[fm]], 9, 'leg')
for s in (-1, 1):
    leg = (REG == 'leg') & (np.sign(BP[:, 0]) == s)
    q = BP[leg & (np.abs(BH - STOCK_TOP) < 1.0)]
    c = (q.min(0) + q.max(0)) / 2; r = (q.max(0) - q.min(0)) / 2
    rings = [ellipse(c[0], -hh, c[2], r[0] + g, r[2] + g, 28) for hh, g in ((STOCK_TOP + 1.0, 0.2), (STOCK_TOP - 0.2, 0.45), (STOCK_TOP - 1.4, 0.55))]
    rv_, rf_ = ring_loft(rings, closed_ends=False)
    obr = link('StockLace', rv_, rf_); so = obr.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.18
    pv, pt = evaluate(obr); add(pv, pt, 4, 'leg')
    # criss-cross garter straps up to the corset
    tops = [on_corset(s * 3.0, 42.6, 0.4), on_corset(s * 7.0, 41.8, 0.4)]
    bots = [c + np.array([s * 2.6, 0.6, r[2] * 0.55]), c + np.array([-s * 1.8, 0.6, r[2] * 0.75])]
    for a_, b_ in ((tops[0], bots[0]), (tops[1], bots[1])):
        mid = (a_ + b_) / 2; _, k, _ = gk.body_kd.find(Vector(mid)); mid = mid + BN[k] * 0.6
        path = smooth_path(np.array([a_, mid, b_]), 2)
        pv, pt = tube(path, 0.17, 4); add(pv, pt, 2, np.where(-path[:, 1].mean() < 45, 'torso', 'leg').item())
    if s < 0:
        rose(c + np.array([s * 2.0, 0.4, r[2] * 0.7 + 0.8]), 1.0, (s * 0.3, 0.1, 1.0), 'leg')

# ======================================================= knee-high heeled boots ==
parts_v, parts_f = [], []


def add_closed(v_, f_):
    off = sum(len(x) for x in parts_v); parts_v.append(np.asarray(v_)); parts_f.extend([tuple(i + off for i in x) for x in f_])


for s in (-1, 1):
    parts_v.clear(); parts_f.clear()
    shin = []
    for hh in (85, 91, 99, 107, 114, 119, 123):
        t_ = (hh - 88) / 32; cx = s * (9.5 + 2.0 * np.clip(t_, 0, 1)); r = 5.0 - 1.5 * np.clip(t_, 0, 1)
        shin.append(ellipse(cx, -hh, 0.3, r, r * 1.02, 24))
    add_closed(*ring_loft(shin))
    rings = []
    for z, top, bot, half in ((-4.2, -119.5, -127.5, 3.1), (-1.5, -119.0, -128.3, 3.4), (2.0, -122.0, -129.8, 3.5),
                              (5.5, -126.0, -131.4, 3.3), (8.6, -128.6, -132.0, 2.8), (10.6, -130.0, -132.0, 1.9)):
        a = np.linspace(0, 2 * np.pi, 18, endpoint=False); cy = (top + bot) / 2; ry = (top - bot) / 2
        rings.append(np.c_[s * 11.5 + half * np.cos(a), cy + ry * np.sin(a), np.full(18, z)])
    add_closed(*ring_loft(rings))
    obb = link('Boot', np.vstack(parts_v), parts_f)
    rm = obb.modifiers.new('remesh', 'REMESH'); rm.mode = 'VOXEL'; rm.voxel_size = 0.45
    sm = obb.modifiers.new('smooth', 'SMOOTH'); sm.factor = 0.7; sm.iterations = 6
    dc = obb.modifiers.new('dec', 'DECIMATE'); dc.ratio = 0.1
    bv, bt = evaluate(obb); add(bv, bt, 10, 'leg')
    heel = [np.c_[s * 11.5 + 0.9 * np.cos(a_), np.full(10, yy), -3.6 + 0.9 * np.sin(a_)] for yy in (-127.6, -132.0)
            for a_ in [np.linspace(0, 2 * np.pi, 10, endpoint=False)]]
    hv, hf = ring_loft(heel); add(hv, tris_of(hf), 10, 'leg')
    pv, pt = tube(np.vstack([shin[0], shin[0][:1]]), 0.32, 4); add(pv, pt, 2, 'leg')


def covered_fn(V, T):
    cov = np.zeros(len(BP), bool)
    for i in np.where(REG == 'torso')[0]:
        cov[i] = BH[i] > top_line(BP[i, 0], BP[i, 2]) + 0.4
    cov |= np.isin(REG, ['Finger', 'Thumb']) | ((REG == 'arm') & (BH > GLOVE_TOP + 0.5))
    cov |= (REG == 'leg') & (BH > STOCK_TOP - 0.5)
    return cov


gk.finish(OUTDIR, PARTS, BF, covered_fn, TEX=1024)
