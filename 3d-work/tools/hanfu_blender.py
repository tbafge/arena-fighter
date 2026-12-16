# Immortal Hanfu Robe (male outfit 3), modelled in Blender on the sculpted body.
# Cross-collar (jiaoling) robe closing left over right, with a wide accent
# collar band running from behind the neck down to the right hip and an
# off-white inner robe in the V; wide hanging sleeves (paoxiu) with accent cuff
# bands and pale lining; a wide accent sash with a gold cord, knot and ties;
# a jade pei pendant with a tassel; the robe skirt split into front and back
# panels at the sides; loose trousers into tall cloth boots with a trim band.
# usage: bvenv/bin/python hanfu_blender.py base0.npz buff.npz OUTDIR
import sys, os, math, numpy as np, bpy, bmesh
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
PARTS = {1: (24, 'skirt2'), 2: (29, 'inner'), 3: (25, 'band'), 4: (24, 'gold'), 5: (25, 'sash'), 6: (26, 'trousers'),
         7: (27, 'boots'), 8: (15, 'jade'), 9: (25, 'cord'), 10: (29, 'lining')}
neck_cover = (REG == 'neck') & ((BH > 5) | (np.abs(P0[:, 0]) > 4.5))


def vw(h):   # half-width of the small V at the neck, where the inner robe shows
    return 0.4 + 3.4 * np.clip((15.0 - h) / 13.5, 0, 1) ** 0.9


def vx(h):   # centre of the V drifts toward the right: the left panel crosses over
    return -0.8 * np.clip((h - 2) / 13, 0, 1)


# ============================================================ loose trousers ==
parts_v, parts_f = [], []


def add_closed(v, f):
    off = sum(len(x) for x in parts_v); parts_v.append(np.asarray(v)); parts_f.extend([tuple(i + off for i in x) for x in f])


# (no waistband: the robe always covers the hips)
prof = [(49, 6.4, 6.6, 6.3), (54, 7.6, 7.2, 6.9), (64, 8.8, 7.6, 7.2), (76, 10.0, 7.2, 6.9), (88, 11.0, 6.8, 6.6), (96, 11.8, 6.4, 6.2), (102, 12.4, 6.0, 5.9)]
for s in (-1, 1):
    add_closed(*ring_loft([ellipse(s * cx, -hh, 0.5, rx, rz, 32) for hh, cx, rx, rz in prof]))
ob = link('Trousers', np.vstack(parts_v), parts_f)
rm = ob.modifiers.new('remesh', 'REMESH'); rm.mode = 'VOXEL'; rm.voxel_size = 0.55
sm = ob.modifiers.new('smooth', 'SMOOTH'); sm.factor = 0.6; sm.iterations = 5
tex = bpy.data.textures.new('folds', 'CLOUDS'); tex.noise_scale = 7.0
dp = ob.modifiers.new('folds', 'DISPLACE'); dp.texture = tex; dp.strength = 0.7; dp.mid_level = 0.5
dc = ob.modifiers.new('dec', 'DECIMATE'); dc.ratio = 0.045
hv, ht = evaluate(ob)
# keep only the trousers that can be seen: the outer strips in the side splits
# and below the hem. Under the panels they would only poke through.
cen = hv[ht].mean(1)
seen = (-cen[:, 1] > 88.0) | ((-cen[:, 1] > 63.0) & (np.abs(cen[:, 0]) > 8.5) & (np.abs(cen[:, 2] - 0.4) < 3.6))
ht_v = ht[seen]; used = np.unique(ht_v); rmp = -np.ones(len(hv), int); rmp[used] = np.arange(len(used))
add(hv[used], rmp[ht_v], 6, 'leg')
hfn = np.cross(hv[ht[:, 1]] - hv[ht[:, 0]], hv[ht[:, 2]] - hv[ht[:, 0]]); hvn = np.zeros_like(hv)
for k in range(3):
    np.add.at(hvn, ht[:, k], hfn)
hvn /= np.linalg.norm(hvn, axis=1, keepdims=True) + 1e-9
hak_kd = kdtree.KDTree(len(hv))
for i, p in enumerate(hv):
    hak_kd.insert(Vector(p), i)
hak_kd.balance()

# ====================================================================== robe ==
vmask = (REG == 'torso') | neck_cover
fm = vmask[BF].all(1); used = np.unique(BF[fm]); remap = -np.ones(len(BP), int); remap[used] = np.arange(len(used))
ob = link('Robe', BP[used] + BN[used] * 0.85, remap[BF[fm]])
bm = bmesh.new(); bm.from_mesh(ob.data)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.08)


def relax(n, f=0.5):
    inner = [x for x in bm.verts if not x.is_boundary]
    for _ in range(n):
        bmesh.ops.smooth_vert(bm, verts=inner, factor=f, use_axis_x=True, use_axis_y=True, use_axis_z=True)


def straighten(n):
    bnd = [x for x in bm.verts if x.is_boundary]
    for _ in range(n):
        new = {}
        for x in bnd:
            nb = [e.other_vert(x) for e in x.link_edges if e.is_boundary]
            if len(nb) == 2:
                new[x] = (x.co * 2 + nb[0].co + nb[1].co) / 4
        for x, c in new.items():
            x.co = c


def push_bm(margin):
    for x in bm.verts:
        _, j, _ = gk.body_kd.find(x.co); d = float(np.dot(np.array(x.co) - BP[j], BN[j]))
        if d < margin:
            x.co += Vector(BN[j]) * (margin - d)


for _ in range(4):
    relax(12); straighten(6); push_bm(0.85)
bm.edges.ensure_lookup_table()
hem = [e for e in bm.edges if e.is_boundary and all(-x.co.y > 38 for x in e.verts)]
for drop, flare in ((5.0, 1.02), (8.0, 1.04), (9.0, 1.06), (10.0, 1.07), (10.0, 1.08), (8.0, 1.08)):
    res = bmesh.ops.extrude_edge_only(bm, edges=hem)
    newv = [x for x in res['geom'] if isinstance(x, bmesh.types.BMVert)]
    hem = [x for x in res['geom'] if isinstance(x, bmesh.types.BMEdge)]
    for x in newv:
        x.co.y -= drop
        x.co.x = x.co.x * (1 + (flare - 1) * 0.5); x.co.z = 0.6 + (x.co.z - 0.6) * (1 + (flare - 1) * 0.5)
bm.faces.ensure_lookup_table()
kill = []
for f in bm.faces:
    c = f.calc_center_median(); h_ = -c.y
    if c.z > 0 and 1.5 < h_ < 15.5 and abs(c.x - vx(h_)) < vw(h_):
        kill.append(f)                                    # the V at the neck
    elif h_ > 52 and abs(c.z - 0.4) < min(4.8, 0.8 + (h_ - 52) * 0.35) and abs(c.x) > 5:
        kill.append(f)                                    # deep side splits: front and back panels
bmesh.ops.delete(bm, geom=kill, context='FACES')
for _ in range(3):
    straighten(10); relax(4, 0.3); push_bm(0.85)
bm.to_mesh(ob.data); bm.free()
v, t = evaluate(ob)
for i in range(len(v)):                                   # the skirt hangs outside the trousers
    if -v[i, 1] > 39:
        _, j, _ = hak_kd.find(Vector(v[i])); d = np.dot(v[i] - hv[j], hvn[j])
        if d < 1.0:
            v[i] += (1.0 - d) * hvn[j]
above = -v[:, 1] < 88
v[above] = body_push(v[above], 0.85)
robe_v, robe_t = v, t
add(v, t, 1, np.where(-v[:, 1] < 44, 'torso', 'skirt2'))
robe_kd = kdtree.KDTree(len(v))
for i, p in enumerate(v):
    robe_kd.insert(Vector(p), i)
robe_kd.balance()
loops = boundary_loops(t)


def on_robe(x, h_, lift):
    near = robe_kd.find_n(Vector((x, -h_, 12.0)), 1)
    cand = [robe_v[jj] for _, jj, _ in robe_kd.find_n(Vector((x, -h_, robe_v[near[0][1]][2])), 6)]
    z = np.mean([c_[2] for c_ in cand])
    _, k, _ = gk.body_kd.find(Vector((x, -h_, z)))
    return np.array([x, -h_, z]) + BN[k] * lift


def band(points, width, lift, part, region, thick=0.4):
    pts = smooth_path(np.array(points, float), 2)
    rows = []
    for i in range(len(pts)):
        tng = pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]; tng /= np.linalg.norm(tng) + 1e-9
        _, k, _ = gk.body_kd.find(Vector(pts[i])); n = BN[k]
        bv = np.cross(n, tng); bv /= np.linalg.norm(bv) + 1e-9
        p = pts[i] + n * lift
        rows.append(np.array([p - bv * width / 2, p + bv * width / 2]))
    vv = np.vstack(rows); ff = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(rows) - 1)]
    obx = link('Band', vv, ff); so = obx.modifiers.new('solid', 'SOLIDIFY'); so.thickness = thick
    pv, pt = evaluate(obx); add(pv, pt, part, region)


# off-white inner robe in the V
inner = vmask & (P0[:, 2] > -1) & (BH > 0.5) & (BH < 17) & (np.abs(P0[:, 0] - vx(BH)) < vw(BH) + 1.6)
fm = inner[BF].all(1); used = np.unique(BF[fm]); rm_ = -np.ones(len(BP), int); rm_[used] = np.arange(len(used))
add(BP[used] + BN[used] * 0.85, rm_[BF[fm]], 2, 'torso')

# ================================================== collar bands, left over right ==
# behind the neck: from the under panel's side, round the back, to the over panel's side
path = [[5.8 * math.sin(a), -4.0, -1.8 + 4.6 * math.cos(a)] for a in np.linspace(math.radians(320), math.radians(40), 11)]
over = [list(on_robe(vx(hh) + vw(hh) + 1.0, hh, 0.25)) for hh in np.linspace(4.5, 15, 6)]
cross = [list(on_robe(vx(15) + 0.6 - (hh - 15) * 0.42, hh, 0.3)) for hh in np.linspace(16.5, 38, 9)]
band(path + over + cross, 2.4, 0.3, 3, 'torso')
under = [list(on_robe(vx(hh) - vw(hh) - 1.0, hh, 0.22)) for hh in np.linspace(4.5, 15, 6)]
band([path[0]] + under, 2.2, 0.26, 3, 'torso')
# gold piping along the robe's openings (V and hem)
for loop in loops:
    pv, pt = tube(smooth_path(v[loop + [loop[0]]], 2), 0.22, 4)
    add(pv, pt, 4, np.where(-pv[:, 1] < 44, 'torso', 'skirt2'))

# ============================================================ wide sleeves ==
for s in (-1, 1):
    side_loops = [Lp for Lp in loops if np.mean(v[Lp, 0]) * s > 8 and -v[Lp, 1].mean() < 30]
    if not side_loops:
        continue
    A = v[max(side_loops, key=len)]
    J0 = np.array([s * 14.8, -10.0, 0.0]); J1 = np.array([s * 19.3, -27.0, -1.0]); Jc = J1 + 0.6 * (np.array([s * 22.4, -46.0, 2.0]) - J1)

    def axis_pt(t_):
        return J0 + (J1 - J0) * min(t_ * 2, 1) if t_ <= 0.5 else J1 + (Jc - J1) * (t_ - 0.5) * 2
    c0 = A.mean(0); d0 = (Jc - c0); d0 /= np.linalg.norm(d0)
    u = np.cross(d0, [0, 0, 1.0]); u /= np.linalg.norm(u); w = np.cross(d0, u)
    N = 24
    ang = np.arctan2((A - c0) @ w, (A - c0) @ u)
    order = np.argsort(ang); As = A[order]; angs = ang[order]
    target = np.linspace(-np.pi, np.pi, N, endpoint=False)
    first = np.array([As[np.argmin(np.abs(np.angle(np.exp(1j * (angs - ta)))))] for ta in target])
    rings = [first]
    down = np.array([0, -1.0, 0])
    for t_ in (0.3, 0.55, 0.8, 1.0):
        c = axis_pt(t_); r = 5.0 + 2.5 * t_
        ring = c + r * (np.outer(np.cos(target), u) + np.outer(np.sin(target), w))
        drop = np.clip(((ring - c) @ down) / r, 0, 1)
        ring = ring + np.outer(drop, down) * (7.5 * t_ ** 1.3)
        rings.append(ring)
    sv, sf = ring_loft(rings, closed_ends=False)
    obs = link('Sleeve', sv, sf); so = obs.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.45; so.offset = 1
    slv, slt = evaluate(obs); slv = body_push(slv, 0.8)
    add(slv, slt, 1, 'arm')
    # accent cuff band and pale lining just inside the opening
    cuff = rings[-1]; cc = cuff.mean(0)
    cb = [cc + (cuff - cc) * 1.03 + d0 * dd for dd in (-2.2, 0.15)]
    bv_, bf_ = ring_loft(cb, closed_ends=False)
    obb = link('Cuff', bv_, bf_); so = obb.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.35; so.offset = 1
    pv, pt = evaluate(obb); add(pv, pt, 3, 'arm')
    ln = [cc + (cuff - cc) * 0.94 + d0 * dd for dd in (-3.5, 0.0)]
    bv_, bf_ = ring_loft(ln, closed_ends=False)
    obl = link('Lining', bv_, bf_); so = obl.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.2; so.offset = -1
    pv, pt = evaluate(obl); add(pv, pt, 10, 'arm')
    pv, pt = tube(np.vstack([cuff, cuff[:1]]) + d0 * 0.15, 0.24, 4); add(pv, pt, 4, 'arm')

# ======================================================= sash, cord, knot ==
band_v = robe_v[np.abs(-robe_v[:, 1] - 39.5) < 3]
rx = np.abs(band_v[:, 0]).max() + 0.6; z0, z1 = band_v[:, 2].min() - 0.6, band_v[:, 2].max() + 0.6
cz = (z0 + z1) / 2; rz = (z1 - z0) / 2
sash = [ellipse(0, -hh, cz, rx + g, rz + g, 40) for hh, g in ((36.2, 0), (37.4, 0.4), (41.6, 0.5), (42.8, 0))]
ov, of_ = ring_loft(sash, closed_ends=False)
obo = link('Sash', ov, of_); so = obo.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.55; so.offset = -1
pv, pt = evaluate(obo); add(pv, pt, 5, 'torso')
cord = ellipse(0, -39.5, cz, rx + 0.95, rz + 0.95, 36)
pv, pt = tube(np.vstack([cord, cord[:1]]), 0.3, 4); add(pv, pt, 4, 'torso')
fz = cz + rz + 1.0
knot = np.array([-3.4, -39.6, fz - 0.4])
pv, pt = sphere(knot, 1.1, (1.3, 1.0, 0.7), 8, 5); add(pv, pt, 5, 'torso')
for dx, L in ((-0.9, 12.0), (0.6, 14.5)):
    tie = [knot + [dx, -0.8, 0.1], knot + [dx * 1.5, -L * 0.45, 0.45], knot + [dx * 1.9, -L, 0.3]]
    band(tie, 1.5, 0.0, 5, 'robe', 0.3)

# ================================================ jade pei with a tassel ==
top = np.array([4.0, -41.8, fz - 0.2])
pend = top + [0.2, -7.5, 0.4]
pv, pt = tube(smooth_path(np.array([top, top + [0.1, -3.5, 0.5], pend + [0, 1.4, 0]]), 2), 0.14, 4); add(pv, pt, 9, 'skirt2')
pv, pt = sphere(pend + [0, 1.3, 0], 0.42, (1, 1, 1), 6, 4); add(pv, pt, 9, 'skirt2')
disc = [np.c_[pend[0] + r_ * np.cos(a), pend[1] + r_ * np.sin(a), np.full(16, pend[2] + dz)] for r_, dz in ((0.45, 0.0), (1.4, 0.0))
        for a in [np.linspace(0, 2 * np.pi, 16, endpoint=False)]]
dv, df_ = ring_loft(disc, closed_ends=False)
obj_ = link('Jade', dv, df_); so = obj_.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.45; so.offset = 0
pv, pt = evaluate(obj_); add(pv, pt, 8, 'skirt2')
knot2 = pend + [0, -1.9, 0]
pv, pt = sphere(knot2, 0.4, (1, 1, 1), 6, 4); add(pv, pt, 9, 'skirt2')
for dx in np.linspace(-0.45, 0.45, 5):
    st = np.array([knot2 + [dx * 0.3, -0.3, 0], knot2 + [dx, -2.4, 0.1], knot2 + [dx * 1.3, -4.4, 0.15]])
    pv, pt = tube(st, 0.12, 3); add(pv, pt, 9, 'skirt2')

# ================================================ tall cloth boots (xue) ==
for s in (-1, 1):
    shin = [ellipse(s * (11.0 + 3.0 * (hh - 88) / 32), -hh, 0.5, r, r * 1.04, 20)
            for hh, r in ((95, 6.8), (100, 6.2), (106, 5.6), (112, 5.1), (118, 4.8), (123, 4.7))]
    kv, kt = gk.loft_closed_remesh([shin, gk.foot_rings(s, 14.0, toe_len=12.0)], voxel=0.45, decimate=0.07)
    kv[:, 1] = np.maximum(kv[:, 1], -132.0); add(kv, kt, 7, 'leg')
    top_ = shin[0]; c_ = top_.mean(0)
    for dy in (0.0, 1.2):
        rr = c_ + (top_ - c_) * 1.04 + [0, -dy, 0]
        pv, pt = tube(np.vstack([rr, rr[:1]]), 0.34, 4); add(pv, pt, 4, 'leg')


def covered_fn(V, T):
    cov = (REG == 'torso') | (REG == 'leg') | neck_cover
    cov |= (REG == 'arm') & (BH < 36.0)          # inside the wide sleeves
    return cov


gk.finish(OUTDIR, PARTS, BF, covered_fn, TEX=1024)
