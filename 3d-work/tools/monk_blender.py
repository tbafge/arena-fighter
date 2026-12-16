# Asura Monk Garb (male outfit 7) - Blender build on the sculpted male body.
# One-shoulder patchwork kasaya: covers the left shoulder and a short draped
# left sleeve with a gold hem, the edge runs diagonally from the left side of
# the neck to the right hip (right chest, shoulder and arm bare) with a brocade
# band; wide obi with a braided gold rope and a paper talisman; a giant mala
# slung diagonally across the bare chest with one glowing bead; forearm cloth
# bindings with bead bracelets; gathered trousers bloused over criss-cross
# kyahan shin wraps with glowing cords; tabi and straw waraji.
# usage: bvenv/bin/python monk_blender.py base0.npz buff.npz OUTDIR
import sys, os, math, numpy as np, bpy
sys.path.insert(0, os.path.dirname(__file__))
from mathutils import Vector, kdtree
from mathutils.bvhtree import BVHTree
import garment_kit as gk
from garment_kit import link, evaluate, tris_of, add, body_push, ring_loft, ellipse, tube, sphere, smooth_path, boundary_loops

BASE, MORPH, OUTDIR = sys.argv[-3:]
os.makedirs(OUTDIR, exist_ok=True)
b = np.load(BASE, allow_pickle=True); mo = np.load(MORPH)
BP, BN, REG, BF = mo['p'], mo['n'], b['reg'], b['faces'].astype(int)
P0 = b['p']; BH = -P0[:, 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
gk.setup(bpy.context.scene, BP, BN)
PARTS = {1: (24, 'kasaya'), 2: (25, 'band'), 3: (29, 'obi'), 4: (24, 'gold'), 5: (11, 'glow'), 6: (25, 'trousers'),
         7: (26, 'wraps'), 8: (28, 'straw'), 9: (27, 'straps'), 10: (28, 'talisman'), 11: (26, 'binding')}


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


def resample(L, step):
    seg = np.linalg.norm(np.diff(L, axis=0), axis=1); arc = np.r_[0, np.cumsum(seg)]
    sam = np.linspace(0, arc[-1], max(int(arc[-1] / step), 4))
    return np.c_[[np.interp(sam, arc, L[:, k]) for k in range(3)]].T


def arm_frame(s, h0=12, h1=34):
    arm = (REG == 'arm') & (np.sign(P0[:, 0]) == s) & (BH > h0) & (BH < h1)
    q = BP[arm]; c0 = q.mean(0)
    d = np.linalg.svd(q - c0)[2][0]; d = d if d[1] < 0 else -d
    return q, c0, d


def arm_section(s, h_, extra, N=18, h0=12, h1=34):
    q, c0, d = arm_frame(s, h0, h1)
    tt = (np.array([0, -h_, 0]) - c0)[1] / d[1]
    proj = (q - c0) @ d; sel = np.abs(proj - tt) < 0.9
    cc = q[sel].mean(0); rad = np.linalg.norm((q[sel] - cc) - np.outer((q[sel] - cc) @ d, d), axis=1)
    u = np.cross(d, [0, 0, 1.0]); u /= np.linalg.norm(u); w = np.cross(d, u)
    a = np.linspace(-np.pi, np.pi, N, endpoint=False)
    return cc + (np.percentile(rad, 92) + extra) * (np.outer(np.cos(a), u) + np.outer(np.sin(a), w)), d, u, w


# =========================================================== trousers ==
band = BP[(REG == 'torso') & (np.abs(BH - 37.5) < 1.5)]
wrx = np.abs(band[:, 0]).max() + 0.6; wz0, wz1 = band[:, 2].min() - 0.6, band[:, 2].max() + 0.6
wcz = (wz0 + wz1) / 2; wrz = (wz1 - wz0) / 2
rings_l = [[ellipse(0, -hh, wcz, wrx + g, wrz + g, 36) for hh, g in ((35.0, 0.0), (40, 0.6), (45, 1.2), (50, 1.6))]]
for s in (-1, 1):
    side = (REG == 'leg') & (np.sign(P0[:, 0]) == s)
    rr = []
    for hh, mg in ((47, 1.9), (54, 2.1), (62, 2.2), (70, 2.3), (78, 2.4), (86, 2.5), (91, 2.4), (94.5, 1.7), (96.5, 1.1)):
        q = BP[side & (np.abs(BH - hh) < 1.5)]
        if hh < 89 and len(q) > 8:
            c = (q.min(0) + q.max(0)) / 2; r_ = (q.max(0) - q.min(0)) / 2
        else:
            c = np.array([s * (11.0 + 3.0 * (hh - 88) / 32), -hh, 0.5]); r_ = np.full(3, np.interp(hh, [88, 121], [5.0, 3.6]))
        rr.append(ellipse(c[0], -hh, c[2] + 0.2, max(r_[0], 3.6) + mg, max(r_[2], 3.6) + mg, 28))
    rings_l.append(rr)
tv, tt = gk.loft_closed_remesh(rings_l, voxel=0.5, decimate=0.05, displace=0.5)
above = -tv[:, 1] < 88.5
tv[above] = body_push(tv[above], 0.6)
add(tv, tt, 6, np.where(-tv[:, 1] < 44, 'torso', 'leg'))
trou_v, trou_t = tv, tt

# ============================================== kyahan wraps + tabi feet ==
for s in (-1, 1):
    wr = [ellipse(s * (11.0 + 3.0 * (hh - 88) / 32), -hh, 0.7, r + 0.7, (r + 0.7) * 1.05, 22)
          for hh, r in ((92.0, 4.7), (96, 4.55), (102, 4.35), (108, 4.1), (114, 3.85), (119, 3.65), (122.5, 3.6))]
    feet = gk.foot_rings(s, 14.0, heel_top=-123.0, toe_len=11.8, sole=-130.6, scale=0.92)
    kv, kt = gk.loft_closed_remesh([wr, feet], voxel=0.42, decimate=0.08)
    kv[:, 1] = np.maximum(kv[:, 1], -130.6)
    add(kv, kt, 7, 'leg')
    for hh in (95.0, 121.0):                         # glowing cords tying the wraps
        c = np.array([s * (11.0 + 3.0 * (hh - 88) / 32), -hh, 0.7]); r = np.interp(hh, [92, 122.5], [4.7, 3.6]) + 1.0
        cord = ellipse(c[0], -hh, c[2], r, r * 1.05, 24)
        pv, pt = tube(np.vstack([cord, cord[:1]]), 0.3, 4); add(pv, pt, 5, 'leg')
        knot = c + np.array([s * r * 0.75, 0, r * 0.7])
        for dx in (-0.5, 0.5):
            pv, pt = tube(np.array([knot, knot + [dx, -1.6, 0.3], knot + [dx * 1.4, -3.0, 0.2]]), 0.22, 4); add(pv, pt, 5, 'leg')
    # straw waraji sole + crossed straps
    zr = [np.c_[s * 14 + 4.9 * np.sin(a_), np.full(20, yy), 3.0 + 9.6 * np.cos(a_)] for yy in (-130.4, -132.0)
          for a_ in [np.linspace(0, 2 * np.pi, 20, endpoint=False)]]
    zv, zf = ring_loft(zr); add(zv, tris_of(zf), 8, 'leg')
    toe = np.array([s * 13.0, -129.6, 9.8])
    for side_ in (-1, 1):
        path = np.array([toe, toe + [side_ * 1.8, 1.4, -2.8], [s * 14 + side_ * 4.4, -127.2, 2.4], [s * 14 + side_ * 3.6, -124.4, -2.2],
                         [s * 14 - side_ * 1.0, -123.6, -4.6]])
        pv, pt = tube(smooth_path(path, 1), 0.42, 4); add(pv, pt, 9, 'leg')
    hl = ellipse(s * 14, -124.0, 0.6, 4.6, 4.9, 20)
    pv, pt = tube(np.vstack([hl, hl[:1]]), 0.36, 4); add(pv, pt, 9, 'leg')

# ===================================================== one-shoulder kasaya ==
def edge_x(h_, front):
    if front:
        return np.interp(h_, [0, 8, 16, 24, 31, 35], [2.2, -0.4, -3.9, -7.0, -9.8, -12.5])
    return np.interp(h_, [0, 10, 18, 26, 32, 35], [2.8, -0.8, -4.8, -8.4, -11.0, -12.5])


def bare(c):
    h_ = -c[1]
    return h_ < 35.5 and c[0] < edge_x(h_, c[2] > 0)


kas_mask = (REG == 'torso') | ((REG == 'neck') & ((BH > 3.5) | (P0[:, 0] > 5.5)))
kv_, kt_ = gk.make_shell(BF, REG, kas_mask, 1.15, relax_n=12, kill=bare)
kv_ = push_out_of(kv_, trou_v, trou_t, 0.7, -kv_[:, 1] > 35)
add(kv_, kt_, 1, 'torso')
kas_kd = kd_of(kv_); kas_n = vnormals(kv_, kt_)
kas_bvh = BVHTree.FromPolygons([tuple(p) for p in kv_], [tuple(f) for f in kt_])
kloops = boundary_loops(kt_)

# ---------------------------------------- draped left sleeve, gold hem ==
s = 1
side_loops = [Lp for Lp in kloops if np.mean(kv_[Lp, 0]) > 6 and -kv_[Lp, 1].mean() < 30]
hole = kv_[max(side_loops, key=len)]
rings = []
ca = hole.mean(0)
for k_, (hh, extra) in enumerate(((17.0, 1.0), (20.0, 1.25), (23.0, 1.5), (25.0, 1.75))):
    ring, d, u, w = arm_section(s, hh, extra, N=22)
    c = ring.mean(0)
    drop = np.clip(((ring - c) @ np.array([0, -1.0, 0])) / (np.linalg.norm(ring - c, axis=1) + 1e-9), 0, 1)
    ring = ring + np.outer(drop, [0, -1.0, 0]) * (0.4 + 0.5 * k_)       # drapes lower on the underside
    rings.append(ring)
r0 = rings[0]; c0 = r0.mean(0); d0 = rings[-1].mean(0) - c0; d0 /= np.linalg.norm(d0)
u0 = np.cross(d0, [0, 0, 1.0]); u0 /= np.linalg.norm(u0); w0 = np.cross(d0, u0)
ang = np.arctan2((hole - ca) @ w0, (hole - ca) @ u0); order = np.argsort(ang); As = hole[order]; angs = ang[order]
ang_r = np.arctan2((r0 - c0) @ w0, (r0 - c0) @ u0)
first = np.array([As[np.argmin(np.abs(np.angle(np.exp(1j * (angs - ta)))))] for ta in ang_r])
sv2, sf2 = ring_loft([first] + rings, closed_ends=False)
obs = link('Sleeve', sv2, sf2); so = obs.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.4; so.offset = 1
slv, slt = evaluate(obs); slv = body_push(slv, 0.8); add(slv, slt, 1, 'arm')
end = rings[-1]
pv, pt = tube(np.vstack([end, end[:1]]), 0.45, 5); add(pv, pt, 4, 'arm')

# ------------------------------------------ brocade band along the edge ==
loop = min(kloops, key=lambda L: (-kv_[L, 1]).min())
L = kv_[loop]
start = int(np.argmax(-L[:, 1])); L = np.roll(L, -start, axis=0)
L = smooth_path(np.vstack([L, L[:1]]), 10)
L = resample(L, 0.45)
inner, outer = [], []
for i in range(len(L)):
    p = L[i]; tng = L[(i + 1) % len(L)] - L[i - 1]; tng /= np.linalg.norm(tng) + 1e-9
    _, j, _ = kas_kd.find(Vector(p)); n = kas_n[j]
    bv_ = np.cross(n, tng); bv_ /= np.linalg.norm(bv_) + 1e-9
    if kas_kd.find(Vector(p - bv_ * 1.6))[2] < kas_kd.find(Vector(p + bv_ * 1.6))[2]:
        bv_ = -bv_
    q = kas_bvh.find_nearest(Vector(p + bv_ * 2.4))[0]
    _, j2, _ = kas_kd.find(q)
    inner.append(p + n * 0.38 - bv_ * 0.15); outer.append(np.array(q) + kas_n[j2] * 0.38)
inner = smooth_path(np.array(inner), 2); outer = smooth_path(np.array(outer), 3)
m_ = len(inner)
bvv = np.vstack([inner, outer]); bff = [(i, (i + 1) % m_, m_ + (i + 1) % m_, m_ + i) for i in range(m_)]
obb = link('Band', bvv, bff); so = obb.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.35
pv, pt = evaluate(obb); add(pv, pt, 2, np.where(-pv[:, 1] < 4, 'neck', 'torso'))
for edge_ in (inner, outer):          # gold edging on both borders of the band
    lift = np.array([kas_n[kas_kd.find(Vector(q_))[1]] * 0.32 for q_ in edge_])
    path = np.vstack([edge_ + lift, edge_[:1] + lift[:1]])
    pv, pt = tube(path, 0.17, 4); add(pv, pt, 4, np.where(-pv[:, 1] < 4, 'neck', 'torso'))

# ================================================== obi + gold rope ==
bvk = kv_[np.abs(-kv_[:, 1] - 38) < 2.5]
orx = np.abs(bvk[:, 0]).max() + 0.4; oz0, oz1 = bvk[:, 2].min() - 0.4, bvk[:, 2].max() + 0.4
ocz = (oz0 + oz1) / 2; orz = (oz1 - oz0) / 2
obi = [ellipse(0, -hh, ocz, orx + g, orz + g, 44) for hh, g in ((34.6, 0.0), (35.2, 0.4), (40.4, 0.45), (41.0, 0.0))]
ov, of_ = ring_loft(obi, closed_ends=False)
obo = link('Obi', ov, of_); so = obo.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.5; so.offset = -1
pv, pt = evaluate(obo); add(pv, pt, 3, 'torso')
# braided rope: two twisted strands
a = np.linspace(0, 2 * np.pi, 120)
for ph in (0.0, np.pi):
    rr = 0.42 * np.sin(a * 22 + ph)
    path = np.c_[(orx + 0.95) * np.sin(a), -37.8 + rr, ocz + (orz + 0.95) * np.cos(a)] + np.c_[np.sin(a) * 0.3 * np.cos(a * 22 + ph), 0 * a, np.cos(a) * 0.3 * np.cos(a * 22 + ph)]
    pv, pt = tube(path, 0.38, 5); add(pv, pt, 4, 'torso')
# rope knot + tassel ends on the left hip, talisman scroll on the right front
kx = 6.2; kz = ocz + (orz + 1.1) * math.cos(math.asin(min(kx / (orx + 1.1), 0.99)))
kn = np.array([kx, -37.8, kz])
pv, pt = sphere(kn, 0.9, (1.2, 1, 0.8), 8, 6); add(pv, pt, 4, 'torso')
for dx in (-0.4, 0.6):
    pv, pt = tube(np.array([kn, kn + [dx, -3.0, 0.3], kn + [dx * 1.6, -6.4, 0.2]]), 0.3, 4); add(pv, pt, 4, 'robe')
    pv, pt = sphere(kn + [dx * 1.6, -7.2, 0.2], 0.55, (1, 1.6, 1), 6, 5); add(pv, pt, 4, 'robe')
tx = -4.6; tz = ocz + (orz + 0.7) * math.cos(math.asin(min(abs(tx) / (orx + 0.7), 0.99)))
tal = []
for hh in np.linspace(39.0, 48.0, 8):
    zz = tz + 0.3 + (hh - 39) * 0.05
    tal.append([[tx - 1.3, -hh, zz], [tx + 1.3, -hh, zz]])
tal = np.array(tal).reshape(-1, 3)
obt = link('Talisman', tal, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(7)])
so = obt.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.15
pv, pt = evaluate(obt); add(pv, pt, 10, 'robe')

# ============================================= giant mala across the chest ==
tmask = ((REG == 'torso') | (REG == 'neck'))
fm = tmask[BF].all(1)
allv = np.vstack([BP, kv_]); allf = [tuple(f) for f in BF[fm]] + [tuple(f + len(BP)) for f in kt_]
sur = BVHTree.FromPolygons([tuple(p) for p in allv], allf)
A = np.array([7.0, -1.5, -0.5]); B = np.array([-11.6, -20.5, 0.6]); C = (A + B) / 2
u = (A - B) / np.linalg.norm(A - B); zh = np.array([0, 0, 1.0])
pts = []
for th in np.linspace(0, 2 * np.pi, 96, endpoint=False):
    d = math.cos(th) * u + math.sin(th) * zh
    hit = sur.ray_cast(Vector(C + d * 40), Vector(-d))
    if hit[0] is not None:
        n = np.array(hit[1]); n = n if np.dot(n, d) > 0 else -n
        pts.append(np.array(hit[0]) + n * 1.6)
pts = np.array(pts)
pts = smooth_path(np.vstack([pts, pts[:1]]), 4)
seg = np.linalg.norm(np.diff(pts, axis=0), axis=1); arc = np.r_[0, np.cumsum(seg)]
nb = int(arc[-1] / 2.75)
front_mid = np.argmax(pts[:, 2] - np.abs(pts[:, 1] + 14) * 0.05)
for k in range(nb):
    sarc = (arc[front_mid] + k * arc[-1] / nb) % arc[-1]
    p = np.array([np.interp(sarc, arc, pts[:, j]) for j in range(3)])
    big = k == 0
    pv, pt = sphere(p, 1.85 if big else 1.32, (1, 1, 0.9), 12 if big else 10, 8 if big else 7)
    add(pv, pt, 5 if big else 4, 'torso')
# tassel under the glowing bead
p0 = np.array([np.interp(arc[front_mid], arc, pts[:, j]) for j in range(3)])
for dx in (-0.35, 0.0, 0.35):
    pv, pt = tube(np.array([p0 + [0, -1.4, 0.3], p0 + [dx, -3.4, 0.5], p0 + [dx * 1.5, -5.0, 0.5]]), 0.2, 3); add(pv, pt, 2, 'torso')

# ===================================== forearm bindings + bead bracelets ==
for s in (-1, 1):
    rings = []
    for hh, extra in ((37.6, 0.45), (40.0, 0.4), (42.5, 0.35), (44.8, 0.4)):
        r_, _, _, _ = arm_section(s, hh, extra, N=18, h0=33, h1=46)
        rings.append(r_)
    rv, rf = ring_loft(rings, closed_ends=False)
    obr = link('Bind', rv, rf); so = obr.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.3
    pv, pt = evaluate(obr); add(pv, pt, 11, 'arm')
    ring_, d, uu, ww = arm_section(s, 38.0, 0.95, N=11, h0=33, h1=46)
    for i, p in enumerate(ring_):
        pv, pt = sphere(p, 0.62, (1, 1, 1), 8, 6); add(pv, pt, 5 if i == 0 else 4, 'arm')


def covered_fn(V, T):
    cov = np.zeros(len(BP), bool)
    hide = (REG == 'torso') | ((REG == 'neck') & ((BH > 3.5) | (P0[:, 0] > 5.5)))
    for i in np.where(hide)[0]:
        c = P0[i]
        cov[i] = not (BH[i] < 34.5 and c[0] < edge_x(BH[i], c[2] > 0) + 0.9)
    cov |= (REG == 'leg')
    cov |= (REG == 'arm') & (P0[:, 0] > 0) & (BH < 24.5)
    return cov


gk.finish(OUTDIR, PARTS, BF, covered_fn, TEX=1024)
