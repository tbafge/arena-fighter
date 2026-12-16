# Academy Unbuttoned (male outfit 2) - Blender build on the sculpted male body.
# Open single-breasted blazer with notched, piped lapels, breast pocket with a
# pocket square and gold crest, two gold buttons, sleeves pushed up to the elbow
# over rolled white shirt cuffs; knit V-neck vest with ribbed trim; untucked
# white dress shirt with a loosened collar and a tie with a gold clip; slim
# slacks, penny loafers and a wristwatch.
# usage: bvenv/bin/python academy_blender.py base0.npz buff.npz OUTDIR
import sys, os, math, numpy as np, bpy
sys.path.insert(0, os.path.dirname(__file__))
from mathutils import Vector, kdtree
import garment_kit as gk
from garment_kit import link, evaluate, add, body_push, ring_loft, ellipse, tube, sphere, smooth_path, boundary_loops

BASE, MORPH, OUTDIR = sys.argv[-3:]
os.makedirs(OUTDIR, exist_ok=True)
b = np.load(BASE, allow_pickle=True); mo = np.load(MORPH)
BP, BN, REG, BF = mo['p'], mo['n'], b['reg'], b['faces'].astype(int)
P0 = b['p']; BH = -P0[:, 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
gk.setup(bpy.context.scene, BP, BN)
PARTS = {1: (29, 'shirt'), 2: (29, 'collar'), 3: (11, 'tie'), 4: (29, 'vest'), 5: (24, 'gold'), 6: (26, 'trousers'),
         7: (27, 'shoes'), 8: (29, 'roll'), 9: (27, 'strap'), 10: (24, 'dial'), 11: (24, 'blazer'), 12: (24, 'lapel'),
         13: (29, 'square')}
neck_cover = (REG == 'neck') & ((BH > 5) | (np.abs(P0[:, 0]) > 4.5))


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
    """push v[sel] outside the surface (ov, ot) by margin (only where that surface lies close underneath)"""
    kd = kd_of(ov); on = vnormals(ov, ot); v = v.copy()
    for i in np.where(sel)[0]:
        _, j, dist = kd.find(Vector(v[i])); d = np.dot(v[i] - ov[j], on[j])
        if dist < reach and d < margin:
            v[i] += (margin - d) * on[j]
    return v


# ======================================================== slim slacks ==
band = BP[(REG == 'torso') & (np.abs(BH - 37.5) < 1.5)]
wrx = np.abs(band[:, 0]).max() + 0.55; wz0, wz1 = band[:, 2].min() - 0.55, band[:, 2].max() + 0.55
wcz = (wz0 + wz1) / 2; wrz = (wz1 - wz0) / 2
rings_l = [[ellipse(0, -hh, wcz, wrx + g, wrz + g, 36) for hh, g in ((35.5, 0.0), (40, 0.4), (45, 0.75), (50, 0.9))]]
legs = []
for s in (-1, 1):
    side = (REG == 'leg') & (np.sign(P0[:, 0]) == s)
    rr = []
    for hh, mg in ((47, 1.3), (54, 1.2), (62, 1.1), (70, 1.0), (78, 0.95), (86, 0.9), (94, 0.85), (102, 0.8), (110, 0.75), (116, 0.7), (121, 0.7)):
        q = BP[side & (np.abs(BH - hh) < 1.5)]
        if hh < 89 and len(q) > 8:
            c = (q.min(0) + q.max(0)) / 2; r_ = (q.max(0) - q.min(0)) / 2
        else:
            c = np.array([s * (11.0 + 3.0 * (hh - 88) / 32), -hh, 0.5]); r_ = np.full(3, np.interp(hh, [88, 121], [5.0, 3.6]))
        rr.append(ellipse(c[0], -hh, c[2] + 0.2, max(r_[0], 3.6) + mg, max(r_[2], 3.6) + mg, 26))
    rings_l.append(rr); legs.append(rr)
tv, tt = gk.loft_closed_remesh(rings_l, voxel=0.5, decimate=0.045)
above = -tv[:, 1] < 88.5
tv[above] = body_push(tv[above], 0.5)
add(tv, tt, 6, np.where(-tv[:, 1] < 44, 'torso', 'leg'))
trou_v, trou_t = tv, tt

# ================================================ untucked dress shirt ==
# only what can be seen: the collar ring, the V of the vest, the shirt-tail
# below the vest; the rest lives under the blazer


def shirt_kill(c):
    h_ = -c[1]
    if h_ > 41.2 or (h_ < 4.4 and abs(c[0]) > 5.9):
        return True
    return not (h_ < 4.0 or (c[2] > -0.5 and abs(c[0]) < 8.8))


sv_, st_ = gk.make_shell(BF, REG, (REG == 'torso') | neck_cover, 0.55, relax_n=8, kill=shirt_kill)
sv_ = push_out_of(sv_, trou_v, trou_t, 0.45, -sv_[:, 1] > 33.5)
add(sv_, st_, 1, 'torso')

# ===================================================== knit V-neck vest ==


def vee(h_):
    return 0.7 + 5.6 * np.clip((21.5 - h_) / 19.5, 0, 1) ** 0.9


def vest_kill(c):
    h_ = -c[1]
    if c[2] < -0.6 or abs(c[0]) > 10.6 or h_ > 39.4 or h_ < 2.5:
        return True
    return c[2] > 0 and h_ < 21.5 and abs(c[0]) < vee(h_)


vv, vt = gk.make_shell(BF, REG, (REG == 'torso') | neck_cover, 1.0, relax_n=10, kill=vest_kill)
vv = push_out_of(vv, sv_, st_, 0.4, (vv[:, 2] > 0) & (np.abs(vv[:, 0]) < 8.4))
vv = push_out_of(vv, trou_v, trou_t, 0.75, -vv[:, 1] > 34.0)
add(vv, vt, 4, 'torso')

# ======================================================== open blazer ==
from mathutils.bvhtree import BVHTree
GW_H = [0.0, 6.0, 12.0, 20.0, 27.0, 33.0, 39.0, 45.0]
GW_X = [3.8, 4.6, 5.0, 5.1, 5.0, 5.3, 6.2, 8.0]


def gw(h_):
    return np.interp(h_, GW_H, GW_X)


def blazer_kill(c):
    h_ = -c[1]
    return c[2] > 0.3 and h_ > 0.6 and abs(c[0]) < gw(h_)


blazer_mask = (REG == 'torso') | ((REG == 'neck') & ((BH > 4.2) | (np.abs(P0[:, 0]) > 5.6)))
bv, bt = gk.make_shell(BF, REG, blazer_mask, 1.55, relax_n=14, kill=blazer_kill)
bv = push_out_of(bv, vv, vt, 0.5, (bv[:, 2] > 0.5) & (np.abs(bv[:, 0]) < 10.2))
bv = push_out_of(bv, sv_, st_, 0.6, (-bv[:, 1] > 36) & (bv[:, 2] > 0.5) & (np.abs(bv[:, 0]) < 8.5))
bv = push_out_of(bv, trou_v, trou_t, 0.8, -bv[:, 1] > 34)
add(bv, bt, 11, np.where(-bv[:, 1] < 40, 'torso', 'robe'))
blz_kd = kd_of(bv); blz_n = vnormals(bv, bt)
blz_bvh = BVHTree.FromPolygons([tuple(p) for p in bv], [tuple(f) for f in bt])


def on_blazer(x, h_, lift):
    """front surface of the blazer at (x, h) (ray from the front)"""
    hit = blz_bvh.ray_cast(Vector((x, -h_, 30.0)), Vector((0, 0, -1.0)))
    if hit[0] is None or hit[0][2] < 1.5:          # missed, or went through the opening to the back
        return None
    n = np.array(hit[1]);  n = n if n[2] > 0 else -n
    return np.array(hit[0]) + n * lift


# ------------------------------------------- sleeves pushed up + shirt roll ==
def arm_frame(s):
    """arm axis + perpendicular radius from cross-sections (not horizontal slices)"""
    arm = (REG == 'arm') & (np.sign(P0[:, 0]) == s) & (BH > 12) & (BH < 34)
    q = BP[arm]; c0 = q.mean(0)
    d = np.linalg.svd(q - c0)[2][0]; d = d if d[1] < 0 else -d          # pointing down the arm
    return q, c0, d


def arm_rings(s, t_list, margin, flare, start_ring, N=20):
    q, c0, d = arm_frame(s)
    proj = (q - c0) @ d
    u = np.cross(d, [0, 0, 1.0]); u /= np.linalg.norm(u); w = np.cross(d, u)
    A = start_ring; ca = A.mean(0)
    ang = np.arctan2((A - ca) @ w, (A - ca) @ u); order = np.argsort(ang); As = A[order]; angs = ang[order]
    target = np.linspace(-np.pi, np.pi, N, endpoint=False)
    rings = [np.array([As[np.argmin(np.abs(np.angle(np.exp(1j * (angs - ta)))))] for ta in target])]
    for k, tt in enumerate(t_list):
        sel = np.abs(proj - tt) < 0.9
        cc = q[sel].mean(0); rad = np.linalg.norm((q[sel] - cc) - np.outer((q[sel] - cc) @ d, d), axis=1)
        r = np.percentile(rad, 92) + margin + flare * ((k + 1) / len(t_list)) ** 1.5
        rings.append(cc + r * (np.outer(np.cos(target), u) + np.outer(np.sin(target), w)))
    return rings, d


def arm_t(s, h_):
    q, c0, d = arm_frame(s)
    return (np.array([0, -h_, 0]) - c0)[1] / d[1]


bloops = boundary_loops(bt)
for s in (-1, 1):
    side_loops = [Lp for Lp in bloops if np.mean(bv[Lp, 0]) * s > 6 and -bv[Lp, 1].mean() < 30]
    if not side_loops:
        continue
    hole = bv[max(side_loops, key=len)]
    t_end = arm_t(s, 28.0)
    ts = np.linspace(arm_t(s, 17.0), t_end, 5)
    rings, d = arm_rings(s, ts, 0.75, 0.35, hole)
    sv2, sf2 = ring_loft(rings, closed_ends=False)
    obs = link('Sleeve', sv2, sf2); so = obs.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.4; so.offset = 1
    slv, slt = evaluate(obs); slv = body_push(slv, 0.6); add(slv, slt, 11, 'arm')
    end = rings[-1]; c = end.mean(0)                       # bunched fold at the pushed-up end
    pv, pt = tube(np.vstack([c + (end - c) * 1.05, c + (end[:1] - c) * 1.05]), 0.42, 5); add(pv, pt, 11, 'arm')
    # rolled white shirt cuff just below it
    q, c0, _ = arm_frame(s)
    roll = []
    for tt, extra in ((t_end - 1.2, 0.35), (t_end + 0.2, 0.75), (t_end + 1.2, 0.95), (t_end + 2.4, 0.95), (t_end + 3.4, 0.75), (t_end + 3.9, 0.35)):
        r_, _ = arm_rings(s, [tt], extra, 0.0, hole)
        roll.append(r_[1])
    rv, rf = ring_loft(roll, closed_ends=False)
    obr = link('Roll', rv, rf); so = obr.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.3
    pv, pt = evaluate(obr); add(pv, pt, 8, 'arm')

# ------------------------------------------------------ back collar band ==
loop = min(bloops, key=lambda L: (-bv[L, 1]).min())
L = bv[loop]
start = int(np.argmax(-L[:, 1])); L = np.roll(L, -start, axis=0)
run = np.where((-L[:, 1] < 12.0) & (L[:, 2] < 4.4))[0]
L = L[run.min():run.max() + 1]
L = smooth_path(L, 10)
seg = np.linalg.norm(np.diff(L, axis=0), axis=1); arc = np.r_[0, np.cumsum(seg)]
sam = np.linspace(0, arc[-1], max(int(arc[-1] / 0.5), 8))
L = np.c_[[np.interp(sam, arc, L[:, k]) for k in range(3)]].T
top_row, fold_row, low_row = [], [], []
ncz = 0.4
for p in L:
    rad = np.array([p[0], 0, p[2] - ncz]); rad /= np.linalg.norm(rad) + 1e-9
    top_row.append(p + np.array([0, 1.4, 0]) + rad * 0.1)          # stand, hugging the shirt collar
    fold_row.append(p + rad * 0.45)
    low_row.append(p + np.array([0, -2.8, 0]) + rad * 1.0)
CR = [np.array(top_row), np.array(fold_row), np.array(low_row)]
m_ = len(L)
cv_ = np.vstack(CR); cf_ = [(r * m_ + i, r * m_ + i + 1, (r + 1) * m_ + i + 1, (r + 1) * m_ + i) for r in range(2) for i in range(m_ - 1)]
obc = link('BackCollar', cv_, cf_); so = obc.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.35; so.offset = -1
pv, pt = evaluate(obc); add(pv, pt, 12, np.where(-pv[:, 1] < 4, 'neck', 'torso'))

# --------------------------------------------------- notched front lapels ==
LW_H = [3.0, 8.2, 8.9, 9.6, 11.0, 23.5]
LW_W = [2.0, 2.4, 0.8, 2.9, 3.3, 0.0]
for s in (-1, 1):
    h_a = next(hh for hh in np.arange(1.0, 12.0, 0.2) if on_blazer(s * (gw(hh) + 0.12), hh, 0) is not None)
    hs = np.arange(h_a, 23.6, 0.3)
    grid = []
    for hh in hs:
        w = np.interp(hh, LW_H, LW_W)
        xs = s * (gw(hh) + 0.12 + np.linspace(0, max(w, 0.05), 5))
        row = []
        for k, x_ in enumerate(xs):
            p = on_blazer(x_, hh, 0.38 + 0.1 * k / 4)
            if p is None:
                p = row[-1] if row else np.array([x_, -hh, 5.0])
            row.append(p)
        row = np.array(row); row[0] = row[0] + np.array([-s * 0.32, 0, -0.1])   # wrap over the opening edge
        grid.append(row)
    grid = np.array(grid); R_, C_ = grid.shape[:2]
    gv_ = grid.reshape(-1, 3); gf_ = [(r * C_ + c, r * C_ + c + 1, (r + 1) * C_ + c + 1, (r + 1) * C_ + c) for r in range(R_ - 1) for c in range(C_ - 1)]
    if s < 0:
        gf_ = [f[::-1] for f in gf_]
    obl = link('Lapel', gv_, gf_); so = obl.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.3
    pv, pt = evaluate(obl); add(pv, pt, 12, 'torso')
    # gold piping along the outer edge of the lapel (and up the collar part)
    edge_ = np.array([q_ + (on_blazer(q_[0], -q_[1], 0.8) - on_blazer(q_[0], -q_[1], 0.0) if on_blazer(q_[0], -q_[1], 0) is not None else np.array([0, 0, 0.4])) for q_ in grid[:, -1]])
    keep = np.interp(hs, LW_H, LW_W) > 0.25
    pv, pt = tube(smooth_path(edge_[keep], 1), 0.13, 4); add(pv, pt, 5, 'torso')

# ------------------------------- breast pocket square + two gold buttons ==
pc = on_blazer(9.2, 15.0, 0.25)
sq = np.array([[-1.4, 0.0], [-0.9, 1.3], [-0.3, 0.6], [0.3, 1.5], [0.8, 0.5], [1.4, 0.0]])
top = np.array([pc + [dx, dy, 0.05] for dx, dy in sq]); bot = np.array([pc + [dx, -0.6, 0.0] for dx, _ in sq])
qv = np.vstack([top, bot]); k_ = len(sq)
obq = link('Square', qv, [(i, i + 1, k_ + i + 1, k_ + i) for i in range(k_ - 1)])
so = obq.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.3
pv, pt = evaluate(obq); add(pv, pt, 13, 'torso')
for hh in (29.5, 34.5):
    bp_ = on_blazer(-(gw(hh) + 1.35), hh, 0.2)
    pv, pt = sphere(bp_, 0.72, (1, 1, 0.45), 8, 5); add(pv, pt, 5, 'torso')

# ===================================================== loosened collar ==
ncol = BP[(REG == 'neck') & (np.abs(P0[:, 0]) < 5.2) & (BH > 0.5) & (BH < 6)]
czc = (ncol[:, 2].min() + ncol[:, 2].max()) / 2
rx0 = np.abs(ncol[:, 0]).max() + 0.75; rz0 = (ncol[:, 2].max() - ncol[:, 2].min()) / 2 + 0.75
ang = np.linspace(np.radians(10), np.radians(350), 40)
rows = [np.c_[rx0 * sc * np.sin(ang), np.full(40, -hh), czc + rz0 * sc * np.cos(ang)] for hh, sc in ((5.0, 1.04), (3.6, 1.02), (1.8, 1.0))]
gv = np.vstack(rows); gf = []
for r_ in range(2):
    for i in range(39):
        a = r_ * 40 + i; gf.append((a, a + 1, a + 41, a + 40))
obc = link('Collar', gv, gf); so = obc.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.4; so.offset = 1
pv, pt = evaluate(obc); add(pv, pt, 2, 'neck')
front_z = czc + rz0 * 1.04
for s in (-1, 1):       # collar wings spread open (top button undone)
    wing = np.array([[s * 1.3, -2.4, front_z + 0.1], [s * 4.6, -3.4, front_z - 1.0], [s * 3.4, -8.0, front_z + 0.45], [s * 1.6, -6.2, front_z + 0.55]])
    obw = link('Wing', wing, [(0, 1, 2, 3)]); so = obw.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.3
    pv, pt = evaluate(obw); add(pv, pt, 2, 'neck')

# ============================================ loosened tie + gold clip ==
top_v = np.vstack([sv_, vv]); top_t = np.vstack([st_, vt + len(sv_)])
top_bvh = BVHTree.FromPolygons([tuple(p) for p in top_v], [tuple(f) for f in top_t])


def on_top(x, h_, lift):
    hit = top_bvh.ray_cast(Vector((x, -h_, 30.0)), Vector((0, 0, -1.0)))
    return np.array([x, -h_, (hit[0][2] if hit[0] is not None else front_z) + lift])


knot = np.array([0.35, -7.2, front_z + 0.2])
pv, pt = sphere(knot, 1.0, (1.05, 1.2, 0.62), 8, 6); add(pv, pt, 3, 'torso')
hs = np.linspace(8.4, 35.0, 16)
drift = np.interp(hs, [8.4, 20, 30, 35], [0.35, 0.9, 1.8, 2.1])
blade = np.array([on_top(dx, hh, 0.3) for dx, hh in zip(drift, hs)]); blade[0] = knot + [0, -0.9, 0.05]
blade = smooth_path(blade, 2)
wid = np.interp(hs, [8.4, 11, 31.5, 35], [1.5, 1.9, 3.2, 0.2])
rows_ = []
for i in range(len(blade)):
    p = blade[i]; tng = blade[min(i + 1, len(blade) - 1)] - blade[max(i - 1, 0)]; tng /= np.linalg.norm(tng) + 1e-9
    n = np.array([0, 0.08, 1.0]); n /= np.linalg.norm(n)
    bvv = np.cross(n, tng); bvv /= np.linalg.norm(bvv) + 1e-9
    rows_.append(np.array([p - bvv * wid[i] / 2, p + bvv * wid[i] / 2]))
tvv = np.vstack(rows_); tff = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(rows_) - 1)]
obt = link('Tie', tvv, tff); so = obt.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.22
pv, pt = evaluate(obt); add(pv, pt, 3, 'torso')
clip = blade[8] + [0, 0, 0.3]
pv, pt = tube(np.array([clip + [-2.0, 0.1, 0], clip + [1.9, -0.1, 0]]), 0.22, 5); add(pv, pt, 5, 'torso')

# ===================================================== penny loafers ==
for s in (-1, 1):
    shin = [ellipse(s * 13.95, -hh, 0.4, r, r * 1.04, 18) for hh, r in ((120.0, 3.6), (122.5, 3.8), (125.0, 4.1))]
    kv, kt = gk.loft_closed_remesh([shin, gk.foot_rings(s, 14.0, heel_top=-125.2, toe_len=12.4, scale=0.86)], voxel=0.4, decimate=0.08)
    kv[:, 1] = np.maximum(kv[:, 1], -132.0); add(kv, kt, 7, 'leg')
    # saddle strap across the instep
    sl = kv[np.abs(kv[:, 2] - 4.6) < 0.35]
    sl = sl[sl[:, 1] > -130.4]
    if len(sl) > 6:
        ang_ = np.arctan2(sl[:, 0] - s * 14.0, sl[:, 1] + 131.0)
        sl = sl[np.argsort(ang_)]
        cc = np.array([s * 14.0, -131.0, 4.6])
        path = cc + (sl - cc) * 1.04
        path = smooth_path(path[::max(1, len(path) // 10)], 1)
        pv, pt = tube(path, 0.4, 4); add(pv, pt, 9, 'leg')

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
    throat = (REG == 'neck') & (P0[:, 2] > 0) & (np.abs(P0[:, 0]) < 3.2) & (BH < 5.5)
    cov = (REG == 'torso') | neck_cover | (REG == 'leg') | ((REG == 'neck') & (BH > 1.8) & ~throat)
    cov |= (REG == 'arm') & (BH < 30.8)
    return cov


gk.finish(OUTDIR, PARTS, BF, covered_fn, TEX=1024)
