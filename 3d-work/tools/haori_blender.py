# Sovereign Silk Haori (male outfit 5), modelled in Blender on the sculpted body.
# Open-chest kimono with a deep V and gold collar band, wide bell sleeves with
# gold cuffs, wide obi with layered back knot and gold obi-jime cord,
# haori-himo chest cord with tassel, pleated hakama, tabi socks, zori sandals,
# beaded wrist bracelets. Game units: x right, y up, z forward.
# usage: bvenv/bin/python haori_blender.py base0.npz buff.npz OUTDIR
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
scene = bpy.context.scene
gk.setup(scene, BP, BN)

PARTS = {1: (24, 'robe'), 2: (24, 'collar'), 4: (24, 'gold'), 5: (25, 'obi'), 6: (26, 'hakama'),
         7: (25, 'strap'), 8: (27, 'tabi'), 9: (27, 'zori'), 10: (27, 'beads')}


def vw(h):   # half-width of the deep V opening at height h (closes at the obi)
    return 0.6 + 6.6 * np.clip((37.0 - h) / 35.5, 0, 1) ** 0.85


# ==================================================================== hakama ==
parts_v, parts_f = [], []


def add_closed(v, f):
    off = sum(len(x) for x in parts_v); parts_v.append(np.asarray(v)); parts_f.extend([tuple(i + off for i in x) for x in f])


add_closed(*ring_loft([ellipse(0, -hh, 0.7, 10.6, 8.6, 48) for hh in (37, 41, 45, 50)]))
prof = [(46, 6.2, 9.8, 9.0), (52, 7.4, 10.4, 9.8), (60, 8.4, 10.6, 10.0), (70, 9.4, 10.6, 10.1), (80, 10.3, 10.6, 10.2),
        (90, 11.1, 10.7, 10.3), (100, 11.9, 10.9, 10.5), (108, 12.6, 11.1, 10.7), (114, 13.1, 11.3, 10.9), (116.5, 13.3, 11.3, 10.9)]
for s in (-1, 1):
    rings = []
    for hh, cx, rx, rz in prof:
        a = np.linspace(0, 2 * np.pi, 48, endpoint=False)
        pleat = 1 + 0.045 * np.cos(5 * a) * (np.cos(a) > -0.2) * np.clip((hh - 48) / 20, 0, 1)
        rings.append(np.c_[s * cx + rx * pleat * np.sin(a), np.full(48, -hh), 0.5 + rz * pleat * np.cos(a)])
    add_closed(*ring_loft(rings))
ob = link('Hakama', np.vstack(parts_v), parts_f)
rm = ob.modifiers.new('remesh', 'REMESH'); rm.mode = 'VOXEL'; rm.voxel_size = 0.5
sm = ob.modifiers.new('smooth', 'SMOOTH'); sm.factor = 0.6; sm.iterations = 5
tex = bpy.data.textures.new('folds', 'CLOUDS'); tex.noise_scale = 7.0
dp = ob.modifiers.new('folds', 'DISPLACE'); dp.texture = tex; dp.strength = 0.8; dp.mid_level = 0.5
dc = ob.modifiers.new('dec', 'DECIMATE'); dc.ratio = 0.055
hv, ht = evaluate(ob)
print('hakama tris', len(ht))
add(hv, ht, 6, np.where(-hv[:, 1] < 44, 'torso', 'leg'))
hfn = np.cross(hv[ht[:, 1]] - hv[ht[:, 0]], hv[ht[:, 2]] - hv[ht[:, 0]]); hvn = np.zeros_like(hv)
for k in range(3):
    np.add.at(hvn, ht[:, k], hfn)
hvn /= np.linalg.norm(hvn, axis=1, keepdims=True) + 1e-9
hak_kd = kdtree.KDTree(len(hv))
for i, p in enumerate(hv):
    hak_kd.insert(Vector(p), i)
hak_kd.balance()

# ====================================================================== robe ==
neck_cover = (REG == 'neck') & ((BH > 5) | (np.abs(P0[:, 0]) > 4.5))
vmask = (REG == 'torso') | neck_cover
fm = vmask[BF].all(1); used = np.unique(BF[fm]); remap = -np.ones(len(BP), int); remap[used] = np.arange(len(used))
ob = link('Robe', BP[used] + BN[used] * 1.3, remap[BF[fm]])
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
    relax(14); straighten(6); push_bm(1.25)
bm.edges.ensure_lookup_table()
hem = [e for e in bm.edges if e.is_boundary and all(-x.co.y > 38 for x in e.verts)]
for drop, flare in ((3.0, 1.06), (5.0, 1.14), (6.0, 1.24), (6.5, 1.32)):
    res = bmesh.ops.extrude_edge_only(bm, edges=hem)
    newv = [x for x in res['geom'] if isinstance(x, bmesh.types.BMVert)]
    hem = [x for x in res['geom'] if isinstance(x, bmesh.types.BMEdge)]
    for x in newv:
        x.co.y -= drop; x.co.x *= flare / (flare - 0.06 if flare > 1.07 else 1.0) if False else 1.0
        x.co.x = x.co.x * (1 + (flare - 1) * 0.55); x.co.z = 0.6 + (x.co.z - 0.6) * (1 + (flare - 1) * 0.55)
# deep V at the chest and an open front below the obi
bm.faces.ensure_lookup_table()
kill = []
for f in bm.faces:
    c = f.calc_center_median(); h_ = -c.y
    if c.z > 0 and 1.5 < h_ < 38 and abs(c.x) < vw(h_):
        kill.append(f)
    elif c.z > 0 and h_ > 44 and abs(c.x) < 1.2 + (h_ - 44) * 0.16:
        kill.append(f)
bmesh.ops.delete(bm, geom=kill, context='FACES')
for _ in range(3):
    straighten(10); relax(4, 0.3); push_bm(1.25)
bm.to_mesh(ob.data); bm.free()
v, t = evaluate(ob)
# the skirt hangs outside the hakama
for i in range(len(v)):
    if -v[i, 1] > 43:
        _, j, _ = hak_kd.find(Vector(v[i])); d = np.dot(v[i] - hv[j], hvn[j])
        if d < 0.8:
            v[i] += (0.8 - d) * hvn[j]
v = body_push(v, 1.2)
robe_v, robe_t = v, t
add(v, t, 1, np.where(-v[:, 1] < 44, 'torso', 'robe'))
robe_kd = kdtree.KDTree(len(v))
for i, p in enumerate(v):
    robe_kd.insert(Vector(p), i)
robe_kd.balance()
loops = boundary_loops(t)

# ===================================================== gold collar band (eri) ==
neck_loop = min(loops, key=lambda L: -v[L, 1].max())          # the loop through the neckline
L = v[neck_loop]
L = smooth_path(np.vstack([L, L[:1]]), 3)
strip_in, strip_out = [], []
for i in range(len(L) - 1):
    p = L[i]; tng = L[i + 1] - L[max(i - 1, 0)]; tng /= np.linalg.norm(tng) + 1e-9
    _, j, _ = gk.body_kd.find(Vector(p)); n = BN[j]
    bvec = np.cross(n, tng); bvec /= np.linalg.norm(bvec) + 1e-9
    # point the band onto the cloth, not into the opening
    dplus = robe_kd.find(Vector(p + bvec * 1.2))[2]; dminus = robe_kd.find(Vector(p - bvec * 1.2))[2]
    if dminus < dplus:
        bvec = -bvec
    strip_in.append(p + n * 0.35 - bvec * 0.15); strip_out.append(p + n * 0.35 + bvec * 2.1)
sv = np.vstack([strip_in, strip_out]); m_ = len(strip_in)
sf = [(i, (i + 1) % m_, m_ + (i + 1) % m_, m_ + i) for i in range(m_)]
obb = link('Collar', sv, sf); so = obb.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.4
cv, ct = evaluate(obb)
add(cv, ct, 2, np.where(-cv[:, 1] < 5, 'neck', 'torso'))

# ==================================================================== sleeves ==
for s in (-1, 1):
    side_loops = [Lp for Lp in loops if np.mean(v[Lp, 0]) * s > 8 and -v[Lp, 1].mean() < 30]
    if not side_loops:
        continue
    arm_loop = max(side_loops, key=len)
    A = v[arm_loop]
    J0 = np.array([s * 14.8, -10.0, 0.0]); J1 = np.array([s * 19.3, -27.0, -1.0]); Jc = J1 + 0.55 * (np.array([s * 22.4, -46.0, 2.0]) - J1)
    def axis_pt(t_):
        return J0 + (J1 - J0) * min(t_ * 2, 1) if t_ <= 0.5 else J1 + (Jc - J1) * (t_ - 0.5) * 2
    c0 = A.mean(0); d0 = (Jc - c0); d0 /= np.linalg.norm(d0)
    up = np.array([0, 1.0, 0]); u = np.cross(d0, [0, 0, 1.0]); u /= np.linalg.norm(u); w = np.cross(d0, u)
    N = 22
    ang = np.arctan2((A - c0) @ w, (A - c0) @ u)
    order = np.argsort(ang); As = A[order]; angs = ang[order]
    target = np.linspace(-np.pi, np.pi, N, endpoint=False)
    first = np.array([As[np.argmin(np.abs(np.angle(np.exp(1j * (angs - ta)))))] for ta in target])
    rings = [first]
    down = np.array([0, -1.0, 0])
    for t_ in (0.3, 0.55, 0.8, 1.0):
        c = axis_pt(t_); r = 5.4 + 2.6 * t_
        ring = c + r * (np.outer(np.cos(target), u) + np.outer(np.sin(target), w))
        drop = np.clip(((ring - c) @ down) / r, 0, 1)
        ring = ring + np.outer(drop, down) * (6.5 * t_ ** 1.3)
        rings.append(ring)
    sv, sf = ring_loft(rings, closed_ends=False)
    obs = link('Sleeve', sv, sf); so = obs.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.45; so.offset = 1
    slv, slt = evaluate(obs); slv = body_push(slv, 0.8)
    add(slv, slt, 1, 'arm')
    cuff = rings[-1]
    pv, pt = tube(np.vstack([cuff, cuff[:1]]), 0.42, 4); add(pv, pt, 4, 'arm')

# ======================================================================== obi ==
band_v = robe_v[np.abs(-robe_v[:, 1] - 41) < 3]
rx = np.abs(band_v[:, 0]).max() + 0.6; z0, z1 = band_v[:, 2].min() - 0.6, band_v[:, 2].max() + 0.6
cz = (z0 + z1) / 2; rz = (z1 - z0) / 2
obi_rings = [ellipse(0, -hh, cz, rx + g, rz + g, 40) for hh, g in ((36.6, 0), (38.0, 0.45), (41.3, 0.6), (44.6, 0.45), (46.0, 0))]
ov, of_ = ring_loft(obi_rings, closed_ends=False)
obo = link('Obi', ov, of_); so = obo.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.6; so.offset = -1
v2, t2 = evaluate(obo); add(v2, t2, 5, 'torso')
# layered knot at the back
for sc_, dz, dy in (((4.6, 2.3, 1.3), -1.3, 0.0), ((3.4, 1.6, 1.0), -2.6, 0.4)):
    pv, pt = sphere([0, -41.3 + dy, cz - rz + dz], 1.0, sc_, 10, 6); add(pv, pt, 5, 'torso')
# gold obi-jime cord around the middle, tied at the front with two ends
cord = ellipse(0, -41.3, cz, rx + 1.05, rz + 1.05, 36)
pv, pt = tube(np.vstack([cord, cord[:1]]), 0.36, 4); add(pv, pt, 4, 'torso')
fz = cz + rz + 1.2
pv, pt = sphere([1.8, -41.3, fz], 0.7, (1.2, 1, 0.8), 8, 5); add(pv, pt, 4, 'torso')
for dx in (0.8, 2.8):
    end = np.array([[1.8, -41.6, fz], [dx, -44.5, fz + 0.1], [dx + 0.3, -47.5, fz - 0.1]])
    pv, pt = tube(end, 0.32, 4); add(pv, pt, 4, 'robe')

# ================================================== haori-himo chest cord ==
zc = robe_v[(np.abs(robe_v[:, 0]) < 9) & (np.abs(-robe_v[:, 1] - 24) < 2) & (robe_v[:, 2] > 0)][:, 2].max()
tas = np.array([0.0, -25.5, zc + 1.6])
for s in (-1, 1):
    x0 = s * (vw(23.0) + 1.2)
    start = np.array([x0, -23.0, robe_kd.find(Vector((x0, -23.0, zc)))[0][2] + 0.6])
    mid = (start + tas) / 2 + [0, -0.9, 0.4]
    pv, pt = tube(np.array([start, mid, tas]), 0.34, 4); add(pv, pt, 4, 'torso')
pv, pt = sphere(tas, 0.85, (1, 1, 0.9), 8, 6); add(pv, pt, 4, 'torso')
for dx in np.linspace(-0.5, 0.5, 4):
    st = np.array([tas + [dx, -0.6, 0], tas + [dx * 1.3, -2.4, 0.15], tas + [dx * 1.5, -4.2, 0.2]])
    pv, pt = tube(st, 0.16, 3); add(pv, pt, 4, 'torso')

# ============================================================== tabi + zori ==
for s in (-1, 1):
    parts_v, parts_f = [], []
    add_closed(*ring_loft([ellipse(s * 14, -hh, 0.2, 4.6, 4.8) for hh in (113, 117, 121, 125, 129)]))
    rings = []
    for z, top, half in ((-5.0, -122.5, 3.9), (-2.4, -121.5, 4.3), (1.5, -124.0, 4.5), (5.5, -126.8, 4.5), (9.0, -128.6, 4.0), (11.4, -129.8, 2.9)):
        a = np.linspace(0, 2 * np.pi, 20, endpoint=False); cy, ry = (top - 131) / 2, abs((top + 131) / 2)
        rings.append(np.c_[s * 14 + half * np.cos(a), cy + ry * np.sin(a), np.full(20, z)])
    add_closed(*ring_loft(rings))
    ob = link('Tabi', np.vstack(parts_v), parts_f)
    rm = ob.modifiers.new('remesh', 'REMESH'); rm.mode = 'VOXEL'; rm.voxel_size = 0.5
    sm = ob.modifiers.new('smooth', 'SMOOTH'); sm.factor = 0.7; sm.iterations = 6
    dc = ob.modifiers.new('dec', 'DECIMATE'); dc.ratio = 0.12
    tv, tt = evaluate(ob); tv[:, 1] = np.maximum(tv[:, 1], -130.6)
    add(tv, tt, 8, 'leg')
    # zori sole: a flat rounded slab
    zr = [np.c_[s * 14 + 4.8 * np.sin(a_), np.full(20, yy), 3.0 + 9.4 * np.cos(a_)] for yy in (-130.5, -132.0)
          for a_ in [np.linspace(0, 2 * np.pi, 20, endpoint=False)]]
    zv, zf = ring_loft(zr); add(zv, tris_of(zf), 9, 'leg')
    # thong: from between the toes to both sides of the arch
    toe = np.array([s * 13.2, -129.8, 9.6])
    for side in (-1, 1):
        path = np.array([toe, toe + [side * 1.6, 1.2, -2.6], [s * 14 + side * 4.4, -128.6, 3.4], [s * 14 + side * 4.8, -130.6, 3.0]])
        pv, pt = tube(smooth_path(path, 1), 0.48, 4); add(pv, pt, 7, 'leg')

# ======================================================= beaded bracelets ==
for s in (-1, 1):
    q = BP[(REG == 'arm') & (np.sign(P0[:, 0]) == s) & (np.abs(BH - 45.2) < 0.9)]
    c = q.mean(0); rxx = (q[:, 0].max() - q[:, 0].min()) / 2 + 0.7; rzz = (q[:, 2].max() - q[:, 2].min()) / 2 + 0.7
    for a_ in np.linspace(0, 2 * np.pi, 9, endpoint=False):
        pv, pt = sphere([c[0] + rxx * math.sin(a_), c[1], c[2] + rzz * math.cos(a_)], 0.72, (1, 1, 1), 6, 4)
        add(pv, pt, 10, 'arm')


def covered_fn(V, T):
    cov = (REG == 'torso') | (REG == 'leg') | neck_cover
    # the bare chest in the V stays visible (a little past the cut, under the band)
    chest = (P0[:, 2] > -1) & (BH > 1.0) & (BH < 37.5) & (np.abs(P0[:, 0]) < vw(BH) + 1.6)
    cov &= ~chest
    # upper arms live inside the wide sleeves
    cov |= (REG == 'arm') & (BH < 33.5)
    return cov


gk.finish(OUTDIR, PARTS, BF, covered_fn, TEX=1024, extra={'prof': np.array(prof)})
