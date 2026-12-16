# Kung-Fu Tang Vest v2 (male outfit 11) - modelled, unwrapped and baked in Blender.
#
# Built around the sculpted male combat body (body_morph.py) in game units:
# x right, y up (neck base 0, soles -132), z forward.
#
# Pipeline
#   1. model every part as meshes (bmesh + modifiers: subsurf, voxel remesh,
#      smooth, displace, solidify, decimate)
#   2. join into one mesh, Smart UV Project into a 2048 atlas
#   3. bake per-texel object position, normal and part id (EMIT), and ambient
#      occlusion against the garment + body (Cycles)
#   4. paint the atlas in numpy from those bakes: weave, brocade, embroidery,
#      stitching, silk sheen, leather grain, jade - multiplied by the AO
#   5. export vertices split at UV seams, with part -> shader dye channel:
#      24 outfit  25 accent  26 pants  27 shoes (gold = trim, very light = raw)
#
# usage: bvenv/bin/python tang_vest_v2.py base0.npz buff.npz OUTDIR
import sys, os, math, numpy as np, bpy, bmesh
from mathutils import Vector, kdtree

BASE, MORPH, OUTDIR = sys.argv[-3:]
os.makedirs(OUTDIR, exist_ok=True)
b = np.load(BASE, allow_pickle=True); mo = np.load(MORPH)
BP, BN, REG, BF = mo['p'], mo['n'], b['reg'], b['faces'].astype(int)
BH = -b['p'][:, 1]                       # region rules use the unsculpted heights
TEX = 2048

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
body_kd = kdtree.KDTree(len(BP))
for i, p in enumerate(BP):
    body_kd.insert(Vector(p), i)
body_kd.balance()

# part ids (also the bake id) -> (game dye code, name)
PARTS = {1: (24, 'vest'), 2: (24, 'placket'), 3: (24, 'collar'), 4: (24, 'gold'), 5: (25, 'sash'),
         6: (26, 'pants'), 7: (25, 'wrap'), 8: (27, 'shoe'), 9: (27, 'sole'), 10: (27, 'leather'),
         11: (27, 'lace'), 12: (24, 'jade'), 13: (25, 'cord'), 14: (25, 'tassel')}
pieces = []   # (verts, tris, part id per tri, region per vert)


def link(name, verts, faces):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], [tuple(f) for f in faces])
    me.validate(); me.update()
    ob = bpy.data.objects.new(name, me); scene.collection.objects.link(ob)
    return ob


def evaluate(ob, drop=True):
    dg = bpy.context.evaluated_depsgraph_get()
    ev = ob.evaluated_get(dg); me = ev.to_mesh(); me.calc_loop_triangles()
    v = np.array([x.co[:] for x in me.vertices]); t = np.array([tri.vertices[:] for tri in me.loop_triangles], int)
    ev.to_mesh_clear()
    if drop:
        bpy.data.objects.remove(ob)
    return v, t


def tris_of(faces):
    out = []
    for f in faces:
        f = tuple(f)
        out += [(f[0], f[1], f[2])] + ([(f[0], f[2], f[3])] if len(f) == 4 else [])
    return np.array(out, int)


def add(v, t, part, region):
    v = np.asarray(v, float); t = np.asarray(t, int)
    pid = np.full(len(t), part) if np.isscalar(part) else np.asarray(part)
    reg = np.full(len(v), region, dtype=object) if isinstance(region, str) else np.asarray(region, dtype=object)
    pieces.append((v, t, pid, reg))


def body_push(v, margin):
    v = v.copy()
    for i in range(len(v)):
        _, j, _ = body_kd.find(Vector(v[i]))
        d = np.dot(v[i] - BP[j], BN[j])
        if d < margin:
            v[i] += (margin - d) * BN[j]
    return v


def ring_loft(rings, closed_ends=True):
    k = len(rings[0]); verts = np.vstack(rings); faces = []
    for r in range(len(rings) - 1):
        for i in range(k):
            a, b2 = r * k + i, r * k + (i + 1) % k
            faces.append((a, b2, b2 + k, a + k))
    if closed_ends:
        c0 = len(verts); verts = np.vstack([verts, rings[0].mean(0), rings[-1].mean(0)]); last = (len(rings) - 1) * k
        for i in range(k):
            faces.append((c0, (i + 1) % k, i)); faces.append((c0 + 1, last + i, last + (i + 1) % k))
    return verts, faces


def ellipse(cx, cy, cz, rx, rz, k=36, a0=0.0):
    a = a0 + np.linspace(0, 2 * np.pi, k, endpoint=False)
    return np.c_[cx + rx * np.sin(a), np.full(k, cy), cz + rz * np.cos(a)]


def tube(path, radius, k=6, closed=False):
    path = np.asarray(path, float)
    if closed:
        path = np.vstack([path, path[:1]])
    rings = []; up = np.array([0.0, 1.0, 0.0]); prev_u = None
    for i in range(len(path)):
        tng = path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]; tng /= np.linalg.norm(tng) + 1e-9
        if prev_u is None:
            ref = up if abs(np.dot(tng, up)) < 0.9 else np.array([1.0, 0, 0])
            u = np.cross(tng, ref)
        else:
            u = prev_u - np.dot(prev_u, tng) * tng      # parallel transport: no twisting
        u /= np.linalg.norm(u) + 1e-9; prev_u = u; w = np.cross(tng, u)
        a = np.linspace(0, 2 * np.pi, k, endpoint=False); r = radius if np.isscalar(radius) else radius[i]
        rings.append(path[i] + r * (np.outer(np.cos(a), u) + np.outer(np.sin(a), w)))
    v, f = ring_loft(rings, closed_ends=True)
    return v, tris_of(f)


def sphere(center, radius, scale=(1, 1, 1), u=10, vv=8):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=vv, radius=radius)
    v = np.array([x.co[:] for x in bm.verts]) * scale + center; bm.faces.ensure_lookup_table()
    f = [tuple(x.index for x in fc.verts) for fc in bm.faces]; bm.free()
    return v, tris_of(f)


def boundary_loops(t):
    from collections import defaultdict
    cnt = defaultdict(int)
    for tri in t:
        for a, c in ((tri[0], tri[1]), (tri[1], tri[2]), (tri[2], tri[0])):
            cnt[(min(a, c), max(a, c))] += 1
    nbr = defaultdict(list)
    for (a, c), n in cnt.items():
        if n == 1:
            nbr[a].append(c); nbr[c].append(a)
    seen, loops = set(), []
    for s in list(nbr):
        if s in seen:
            continue
        loop, cur, prev = [s], s, None; seen.add(s)
        while True:
            nx = [x for x in nbr[cur] if x != prev and x not in seen]
            if not nx:
                break
            prev, cur = cur, nx[0]; seen.add(cur); loop.append(cur)
        if len(loop) > 6:
            loops.append(loop)
    return loops


def smooth_path(p, n=3):
    p = np.array(p, float)
    for _ in range(n):
        p[1:-1] = (p[:-2] + 2 * p[1:-1] + p[2:]) / 4
    return p


# ====================================================================== vest ==
neck_cover = (REG == 'neck') & ((BH > 5) | (np.abs(b['p'][:, 0]) > 4.5))
vmask = (REG == 'torso') | neck_cover
fm = vmask[BF].all(1); used = np.unique(BF[fm]); remap = -np.ones(len(BP), int); remap[used] = np.arange(len(used))
ob = link('Vest', BP[used] + BN[used] * 1.0, remap[BF[fm]])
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
        _, j, _ = body_kd.find(x.co); d = float(np.dot(np.array(x.co) - BP[j], BN[j]))
        if d < margin:
            x.co += Vector(BN[j]) * (margin - d)


for _ in range(4):
    relax(12); straighten(6); push_bm(0.95)
bm.edges.ensure_lookup_table()
hem = [e for e in bm.edges if e.is_boundary and all(-x.co.y > 38 for x in e.verts)]
for drop, flare in ((2.3, 1.035), (2.3, 1.07)):
    res = bmesh.ops.extrude_edge_only(bm, edges=hem)
    newv = [x for x in res['geom'] if isinstance(x, bmesh.types.BMVert)]
    hem = [x for x in res['geom'] if isinstance(x, bmesh.types.BMEdge)]
    for x in newv:
        x.co.y -= drop; x.co.x *= flare; x.co.z = 0.8 + (x.co.z - 0.8) * flare
bm.to_mesh(ob.data); bm.free()
sub = ob.modifiers.new('sub', 'SUBSURF'); sub.levels = 1
# soft fabric folds over the belly and back
tex = bpy.data.textures.new('vestfolds', 'CLOUDS'); tex.noise_scale = 5.0
dp = ob.modifiers.new('folds', 'DISPLACE'); dp.texture = tex; dp.strength = 0.35; dp.mid_level = 0.5
v, t = evaluate(ob)
v = body_push(v, 0.9)
vest_v, vest_t = v, t
add(v, t, 1, 'torso')
hem_h = -v[:, 1].min()

# piping along every opening (hem, armholes, neckline)
for loop in boundary_loops(t):
    path = smooth_path(v[(loop + [loop[0]])[::2]], 2)
    pv, pt = tube(path, 0.33, 6)
    add(pv, pt, 4, 'torso')

# ---- front: raised placket strip with piping, six pankou frog closures -------
fv = v[v[:, 2] > 0]
fkd = kdtree.KDTree(len(fv))
for i, p in enumerate(fv):
    fkd.insert(Vector((p[0], p[1], 0.0)), i)
fkd.balance()


def on_vest(x, y, lift):
    _, i, _ = fkd.find(Vector((x, y, 0.0)))
    # interpolate between the few nearest for a smooth surface height
    near = fkd.find_n(Vector((x, y, 0.0)), 6)
    w = np.array([1 / (d + 0.05) for _, _, d in near]); z = np.array([fv[j][2] for _, j, _ in near])
    return float((w @ z) / w.sum()) + lift


top_h = -fv[np.abs(fv[:, 0]) < 1.0][:, 1].max() + 0.6
bot_h = hem_h - 0.6
hs = np.arange(top_h, bot_h, 0.9)
xs = np.linspace(-1.35, 1.35, 5)
rows = [np.array([[x, -hh, on_vest(x, -hh, 0.28)] for x in xs]) for hh in hs]
pv = np.vstack(rows); f = []
for r in range(len(rows) - 1):
    for i in range(len(xs) - 1):
        a = r * len(xs) + i; f.append((a, a + 1, a + 1 + len(xs), a + len(xs)))
obp = link('Placket', pv, f)
so = obp.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.3; so.offset = -1
pv, pt = evaluate(obp)
add(pv, pt, 2, 'torso')
for side in (-1, 1):
    edge = np.array([[side * 1.4, -hh, on_vest(side * 1.4, -hh, 0.42)] for hh in hs])
    pv, pt = tube(smooth_path(edge), 0.2, 5)
    add(pv, pt, 4, 'torso')


def pankou(hh, size=1.0, lift=0.55):
    """Chinese knot button: a knot ball and a cord trefoil on each side."""
    for side in (-1, 1):
        th = np.linspace(0, 2 * np.pi, 30)
        r = (0.95 + 0.42 * np.cos(3 * th)) * size
        cx = side * (2.35 * size)
        xs_ = cx + r * np.cos(th) * 1.05; ys_ = -hh + r * np.sin(th) * 0.8
        loop = np.c_[xs_, ys_, [on_vest(x, y, lift) for x, y in zip(xs_, ys_)]]
        pv, pt = tube(loop, 0.2 * size, 5, closed=True); add(pv, pt, 4, 'torso')
        # cord from the trefoil to the knot
        cord = np.array([[side * s, -hh, on_vest(side * s, -hh, lift)] for s in np.linspace(0.5, 1.4, 6) * size])
        pv, pt = tube(cord, 0.2 * size, 6); add(pv, pt, 4, 'torso')
    pv, pt = sphere([0, -hh, on_vest(0, -hh, lift + 0.45 * size)], 0.72 * size, (1, 1, 0.9), 12, 9)
    add(pv, pt, 4, 'torso')


for hh in (11.5, 17.5, 23.5, 29.5, 35.5, 41.0):
    pankou(hh)

# ---- back: a quilted yoke seam (piping) across the shoulder blades -----------
bv = v[(v[:, 2] < -1)]
bkd = kdtree.KDTree(len(bv))
for i, p in enumerate(bv):
    bkd.insert(Vector((p[0], p[1], 0.0)), i)
bkd.balance()


def on_back(x, y, lift):
    near = bkd.find_n(Vector((x, y, 0.0)), 6)
    w = np.array([1 / (d + 0.05) for _, _, d in near]); z = np.array([bv[j][2] for _, j, _ in near])
    return float((w @ z) / w.sum()) - lift


yoke = np.array([[x, -(12.5 + 2.2 * math.cos(x / 9.5 * math.pi / 2) ** 2), 0] for x in np.linspace(-9.5, 9.5, 40)])
yoke[:, 2] = [on_back(x, y, 0.3) for x, y, _ in yoke]
pv, pt = tube(smooth_path(yoke), 0.24, 5); add(pv, pt, 4, 'torso')

# ========================================================== mandarin collar ==
ncol = BP[(REG == 'neck') & (np.abs(b['p'][:, 0]) < 5.6) & (BH > 0.5) & (BH < 6)]
czc = (ncol[:, 2].min() + ncol[:, 2].max()) / 2
rx0 = np.abs(ncol[:, 0]).max() + 1.15; rz0 = (ncol[:, 2].max() - ncol[:, 2].min()) / 2 + 1.15
k = 56; ang = np.linspace(np.radians(11), np.radians(349), k)
front_d = np.minimum(ang, 2 * np.pi - ang)                        # distance from the front opening
round_top = 1.6 + 1.6 * (1 - np.clip((front_d - np.radians(11)) / np.radians(30), 0, 1)) ** 2
rows = []
for f_ in np.linspace(0, 1, 5):
    hh = 7.8 + (round_top - 7.8) * f_            # bottom at 7.8, rounded top at the front corners
    sc = 1.08 - 0.13 * f_
    rows.append(np.c_[rx0 * sc * np.sin(ang), -hh, czc + rz0 * sc * np.cos(ang)])
cv = np.vstack(rows); cf = []
for r in range(len(rows) - 1):
    for i in range(k - 1):
        a = r * k + i; cf.append((a, a + 1, a + 1 + k, a + k))
obc = link('Collar', cv, cf)
so = obc.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.6; so.offset = 1
v, t = evaluate(obc)
add(v, t, 3, 'neck')
edge = np.vstack([rows[0][:1], rows[-1], rows[0][-1:]])      # front edges + rounded top
pv, pt = tube(smooth_path(np.vstack([rows[i][0] for i in range(5)][::-1] + [rows[-1][1:-1]] + [rows[i][-1] for i in range(5)]), 2), 0.3, 6)
add(pv, pt, 4, 'neck')
# collar closure button
pv, pt = sphere([0, -4.6, czc + rz0 * 1.03 + 0.4], 0.62); add(pv, pt, 4, 'neck')

# ===================================================================== pants ==
parts_v, parts_f = [], []


def add_closed(v, f):
    off = sum(len(x) for x in parts_v); parts_v.append(np.asarray(v)); parts_f.extend([tuple(i + off for i in x) for x in f])


add_closed(*ring_loft([ellipse(0, -hh, 0.7, 10.0, 8.0) for hh in (38, 42, 46, 50)]))
prof = [(46, 6.0, 9.2, 8.6), (50, 7.0, 9.8, 9.4), (56, 8.0, 9.7, 9.4), (62, 8.8, 9.3, 9.2), (70, 9.6, 8.9, 8.8),
        (80, 10.4, 8.6, 8.5), (88, 11.0, 8.3, 8.2), (96, 11.8, 7.9, 7.8), (104, 12.5, 7.4, 7.3), (111, 13.2, 6.6, 6.5),
        (116, 13.7, 5.6, 5.5), (119, 13.9, 4.9, 4.9), (121.5, 14.0, 5.3, 5.3), (123.5, 14.0, 5.1, 5.1)]
for s in (-1, 1):
    add_closed(*ring_loft([ellipse(s * cx, -hh, 0.6 if hh < 100 else 0.4, rx, rz) for hh, cx, rx, rz in prof]))
ob = link('Pants', np.vstack(parts_v), parts_f)
rm = ob.modifiers.new('remesh', 'REMESH'); rm.mode = 'VOXEL'; rm.voxel_size = 0.55
sm = ob.modifiers.new('smooth', 'SMOOTH'); sm.factor = 0.8; sm.iterations = 8
tex = bpy.data.textures.new('folds', 'CLOUDS'); tex.noise_scale = 6.0
dp = ob.modifiers.new('folds', 'DISPLACE'); dp.texture = tex; dp.strength = 1.1; dp.mid_level = 0.5
tex2 = bpy.data.textures.new('creases', 'STUCCI'); tex2.noise_scale = 3.0
dp2 = ob.modifiers.new('creases', 'DISPLACE'); dp2.texture = tex2; dp2.strength = 0.35; dp2.mid_level = 0.5
dc = ob.modifiers.new('dec', 'DECIMATE'); dc.ratio = 0.14
v, t = evaluate(ob)
add(v, t, 6, np.where(-v[:, 1] < 44, 'torso', 'leg'))

# leg wraps: two crossing spiral bands over the calves, tied at the ankle
for s in (-1, 1):
    def surf_at(hh, a, lift):
        hp = [p[0] for p in prof]
        cx = np.interp(hh, hp, [p[1] for p in prof]); rx = np.interp(hh, hp, [p[2] for p in prof])
        return np.array([s * cx + (rx + lift) * math.sin(a), -hh, 0.4 + (rx + lift) * math.cos(a)])
    for direction in (1, -1):
        n = 56; hh = np.linspace(101, 121, n); a = direction * np.linspace(0, 2 * np.pi * 2.0, n)
        center = np.array([surf_at(h_, a_, 0.55) for h_, a_ in zip(hh, a)])
        # flat band: offset along height for width
        top = center + [0, 0.75, 0]; bot = center - [0, 0.75, 0]
        bv_ = np.vstack([top, bot]); bf = [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)]
        obw = link('Wrap', bv_, bf); so = obw.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.3
        wv, wt = evaluate(obw); add(wv, wt, 7, 'leg')
    for hh in (119.2, 121.6):
        ring = np.array([surf_at(hh, a_, 0.45) for a_ in np.linspace(0, 2 * np.pi, 30, endpoint=False)])
        pv, pt = tube(ring, 0.45, 6, closed=True); add(pv, pt, 7, 'leg')

# ===================================================================== shoes ==
for s in (-1, 1):
    parts_v, parts_f = [], []
    add_closed(*ring_loft([ellipse(s * 14, -hh, 0.2, 4.7, 4.9) for hh in (117, 121, 125, 129)]))
    rings = []
    for z, top, half in ((-5.2, -122.5, 4.0), (-2.5, -121.5, 4.4), (1.5, -124.0, 4.6), (5.5, -126.8, 4.6), (9.0, -128.6, 4.1), (11.6, -129.8, 3.0)):
        a = np.linspace(0, 2 * np.pi, 24, endpoint=False); cy, ry = (top - 132) / 2, abs((top + 132) / 2)
        rings.append(np.c_[s * 14 + half * np.cos(a), cy + ry * np.sin(a), np.full(24, z)])
    add_closed(*ring_loft(rings))
    ob = link('Shoe', np.vstack(parts_v), parts_f)
    rm = ob.modifiers.new('remesh', 'REMESH'); rm.mode = 'VOXEL'; rm.voxel_size = 0.4
    sm = ob.modifiers.new('smooth', 'SMOOTH'); sm.factor = 0.7; sm.iterations = 6
    dc = ob.modifiers.new('dec', 'DECIMATE'); dc.ratio = 0.3
    v, t = evaluate(ob); v[:, 1] = np.maximum(v[:, 1], -132.0)
    pid = np.where(v[t][:, :, 1].min(1) < -130.5, 9, 8)
    add(v, t, pid, 'leg')
    # instep strap with a little knot
    th = np.linspace(-1.15, 1.15, 24)
    strap = np.c_[s * 14 + 4.9 * np.sin(th), -127.0 + 1.6 * np.cos(th) * 0 - 0.4 * np.cos(th), 3.2 + 1.2 * np.cos(th)]
    pv, pt = tube(strap, 0.42, 6); add(pv, pt, 7, 'leg')

# ====================================================================== sash ==
band = []
for i, hh in enumerate(np.linspace(41.2, 47.8, 9)):
    grow = 1.15 * math.sin(math.pi * (hh - 41.2) / 6.6)
    a = np.linspace(0, 2 * np.pi, 72, endpoint=False)
    fold = 0.28 * np.sin(a * 9 + hh * 1.7)            # twisted silk folds
    band.append(np.c_[(12.0 + grow + fold) * np.sin(a), np.full(72, -hh), 0.8 + (9.9 + grow + fold) * np.cos(a)])
v, f = ring_loft(band, closed_ends=False)
ob = link('Sash', v, f)
so = ob.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.55; so.offset = -1
v, t = evaluate(ob); add(v, t, 5, 'torso')
# bow knot at the front left: two puffed loops and a wrapped core
for side in (-1, 1):
    th = np.linspace(0, 2 * np.pi, 30)
    loop = np.c_[5.6 + side * (1.9 + 1.8 * np.cos(th)) , -44.6 + 1.1 * np.sin(th), 11.9 + 0.25 * np.sin(th)]
    pv, pt = tube(loop, np.full(len(loop), 0.62), 8, closed=False); add(pv, pt, 5, 'torso')
pv, pt = sphere([5.6, -44.6, 12.2], 1.05, (1.15, 1.25, 0.8)); add(pv, pt, 5, 'torso')
# hanging tails with fringe
for dx, length, width in ((4.6, 20, 3.0), (7.2, 16, 2.6)):
    rows = []
    for i, tt in enumerate(np.linspace(0, 1, 12)):
        hh = 45.5 + tt * length; x = dx + 1.2 * tt + 0.4 * math.sin(tt * 5); z = 11.0 - 1.6 * tt
        w = width * (1 + 0.35 * tt) / 2
        rows.append(np.array([[x - w, -hh, z + 0.25 * math.sin(tt * 9)], [x, -hh, z + 0.35], [x + w, -hh, z + 0.25 * math.sin(tt * 9 + 1)]]))
    tv = np.vstack(rows); tf = []
    for i in range(len(rows) - 1):
        for j in range(2):
            a = 3 * i + j; tf.append((a, a + 1, a + 4, a + 3))
    obt = link('Tail', tv, tf); so = obt.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.32
    pv, pt = evaluate(obt); add(pv, pt, 5, 'robe')
    end = rows[-1]
    for fx in np.linspace(0, 1, 9):
        p0 = end[0] + (end[2] - end[0]) * fx
        strand = np.array([p0, p0 + [0.05 * math.sin(fx * 7), -1.4, -0.1], p0 + [0.1 * math.sin(fx * 9), -2.8, -0.2]])
        pv, pt = tube(strand, 0.17, 4); add(pv, pt, 14, 'robe')
# jade pendant on a red cord, with a red tassel
cord = np.array([[5.0, -45.5 - i * 0.8, 12.6 - 0.05 * i] for i in range(9)])
pv, pt = tube(cord, 0.16, 5); add(pv, pt, 13, 'robe')
jc = np.array([5.0, -54.6, 12.25])
th = np.linspace(0, 2 * np.pi, 32, endpoint=False)
jring = np.c_[jc[0] + 1.35 * np.cos(th), jc[1] + 1.35 * np.sin(th), np.full(32, jc[2])]
pv, pt = tube(jring, 0.55, 10, closed=True); add(pv, pt, 12, 'robe')
for i, fx in enumerate(np.linspace(-0.5, 0.5, 9)):
    p0 = jc + [fx, -1.9, 0]
    strand = np.array([p0, p0 + [fx * 0.4, -2.0, 0.05], p0 + [fx * 0.6, -4.2, 0.1]])
    pv, pt = tube(strand, 0.16, 4); add(pv, pt, 13, 'robe')
pv, pt = sphere(jc + [0, -2.0, 0], 0.5, (1, 0.8, 1)); add(pv, pt, 13, 'robe')

# ============================================================= wrist guards ==
for s in (-1, 1):
    side = (REG == 'arm') & (np.sign(b['p'][:, 0]) == s)
    rings = []; centers = []
    for hh in np.arange(32.5, 45.8, 1.1):
        q = BP[side & (np.abs(BH - hh) < 1.0)]
        cx, cz = (q[:, 0].min() + q[:, 0].max()) / 2, (q[:, 2].min() + q[:, 2].max()) / 2
        rx, rz = (q[:, 0].max() - q[:, 0].min()) / 2 + 0.95, (q[:, 2].max() - q[:, 2].min()) / 2 + 0.95
        bulge = 1 + 0.07 * math.sin((hh - 32.5) / 13.3 * math.pi)
        rings.append(ellipse(cx, q[:, 1].mean(), cz, rx * bulge, rz * bulge, 32)); centers.append((cx, q[:, 1].mean(), cz, rx * bulge, rz * bulge))
    gv, gf = ring_loft(rings, closed_ends=False)
    obg = link('Guard', gv, gf); so = obg.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.55
    v, t = evaluate(obg); v = body_push(v, 0.5); add(v, t, 10, 'arm')
    for r in (rings[0], rings[-1]):
        r2 = r + (r - r.mean(0)) * 0.07
        pv, pt = tube(r2, 0.4, 6, closed=True); add(pv, pt, 4, 'arm')
    # studs on the outer face, lacing on the inner face
    for i in range(1, len(centers) - 1, 2):
        cx, cy, cz, rx, rz = centers[i]
        for a in (math.radians(70) * s, math.radians(110) * s):
            p = np.array([cx + (rx + 0.35) * math.sin(a), cy, cz + (rz + 0.35) * math.cos(a)])
            pv, pt = sphere(p, 0.34, (1, 1, 1), 8, 6); add(pv, pt, 4, 'arm')
    lace = []
    for i, (cx, cy, cz, rx, rz) in enumerate(centers[1:-1]):
        a = -s * math.radians(90) + (0.28 if i % 2 else -0.28) * s
        lace.append([cx + (rx + 0.3) * math.sin(a), cy, cz + (rz + 0.3) * math.cos(a)])
    pv, pt = tube(np.array(lace), 0.17, 5); add(pv, pt, 11, 'arm')

# ======================================================== join + UV unwrap ==
V, T, PID, RG = [], [], [], []
off = 0
for v, t, pid, reg in pieces:
    V.append(v); T.append(t + off); PID.append(pid); RG.append(reg); off += len(v)
V, T, PID, RG = np.vstack(V), np.vstack(T), np.concatenate(PID), np.concatenate(RG)
print('modelled verts', len(V), 'tris', len(T))
from collections import Counter
print('verts per part', sorted(Counter({PARTS[k][1]: 0 for k in PARTS}).items()))
me = bpy.data.meshes.new('Outfit'); me.from_pydata(V.tolist(), [], T.tolist()); me.update()
for poly in me.polygons:
    poly.use_smooth = True
att = me.attributes.new('pid', 'INT', 'FACE'); att.data.foreach_set('value', PID.astype(np.int32))
outfit = bpy.data.objects.new('Outfit', me); scene.collection.objects.link(outfit)
bpy.context.view_layer.objects.active = outfit; outfit.select_set(True)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(72), island_margin=0.0025, area_weight=1.0)
bpy.ops.uv.pack_islands(margin=0.002)
bpy.ops.object.mode_set(mode='OBJECT')

# body as an AO occluder
fm = np.ones(len(BF), bool)
meb = bpy.data.meshes.new('Body'); meb.from_pydata(BP.tolist(), [], BF.tolist()); meb.update()
for poly in meb.polygons:
    poly.use_smooth = True
bodyob = bpy.data.objects.new('Body', meb); scene.collection.objects.link(bodyob)

# ============================================================== bakes ==
scene.render.engine = 'CYCLES'; scene.cycles.device = 'CPU'
scene.render.bake.margin = 6
world = bpy.data.worlds.new('W'); scene.world = world
world.light_settings.distance = 5.0
mat = bpy.data.materials.new('Bake'); mat.use_nodes = True
nt = mat.node_tree; nodes = nt.nodes; links = nt.links
for n_ in list(nodes):
    nodes.remove(n_)
out = nodes.new('ShaderNodeOutputMaterial'); emit = nodes.new('ShaderNodeEmission')
tc = nodes.new('ShaderNodeTexCoord'); att_n = nodes.new('ShaderNodeAttribute'); att_n.attribute_name = 'pid'; att_n.attribute_type = 'GEOMETRY'
vm = nodes.new('ShaderNodeVectorMath'); vm.operation = 'MULTIPLY_ADD'
vm.inputs[1].default_value = (1 / 256, 1 / 256, 1 / 256); vm.inputs[2].default_value = (0.5, 0.5, 0.5)
links.new(tc.outputs['Object'], vm.inputs[0])
img_node = nodes.new('ShaderNodeTexImage'); nodes.active = img_node
links.new(emit.outputs[0], out.inputs['Surface'])
outfit.data.materials.append(mat)


def bake(name, kind, source=None, samples=1, float_buffer=True):
    img = bpy.data.images.new(name, TEX, TEX, float_buffer=float_buffer)
    img_node.image = img; nodes.active = img_node
    for l in list(emit.inputs[0].links):
        links.remove(l)
    if source is not None:
        links.new(source, emit.inputs[0])
    scene.cycles.samples = samples
    bpy.ops.object.select_all(action='DESELECT'); outfit.select_set(True); bpy.context.view_layer.objects.active = outfit
    bpy.ops.object.bake(type=kind, margin=6, use_clear=True)
    px = np.empty(TEX * TEX * 4, np.float32); img.pixels.foreach_get(px)
    return px.reshape(TEX, TEX, 4)[::-1]     # top row first


POS = bake('pos', 'EMIT', vm.outputs[0])
pid_scale = nodes.new('ShaderNodeMath'); pid_scale.operation = 'DIVIDE'; pid_scale.inputs[1].default_value = 32.0
links.new(att_n.outputs['Fac'], pid_scale.inputs[0])
PIDI = bake('pid', 'EMIT', pid_scale.outputs[0])
# object-space normal through the same emission path
geo = nodes.new('ShaderNodeNewGeometry'); vm2 = nodes.new('ShaderNodeVectorMath'); vm2.operation = 'MULTIPLY_ADD'
vm2.inputs[1].default_value = (0.5, 0.5, 0.5); vm2.inputs[2].default_value = (0.5, 0.5, 0.5)
links.new(geo.outputs['Normal'], vm2.inputs[0])
NRM = bake('nrm', 'EMIT', vm2.outputs[0])
# ambient occlusion against garment + body
for l in list(emit.inputs[0].links):
    links.remove(l)
dif = nodes.new('ShaderNodeBsdfDiffuse')
for l in list(out.inputs['Surface'].links):
    links.remove(l)
links.new(dif.outputs[0], out.inputs['Surface'])
AO = bake('ao', 'AO', None, samples=48)
print('baked')

# bakes are painted by tang_paint.py (plain numpy), so the texture can be
# iterated without re-baking
np.savez_compressed(OUTDIR + '/bakes.npz', pos=POS.astype(np.float32), pid=PIDI[..., 0].astype(np.float16),
                    nrm=NRM[..., :3].astype(np.float16), ao=AO[..., 0].astype(np.float16),
                    prof=np.array(prof), hem_h=hem_h)
# ================================================= export with UV splits ==
uvl = me.uv_layers.active.data
loops = np.array([l.vertex_index for l in me.loops])
uvs = np.empty(len(me.loops) * 2, np.float32); uvl.foreach_get('uv', uvs); uvs = uvs.reshape(-1, 2)
key = np.c_[loops, np.round(uvs * 1e5).astype(np.int64)]
uniq, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel()
NV = len(uniq)
vidx = loops[first]
pos = V[vidx]
# smooth vertex normals from the modelled mesh (welded by vertex, not by uv)
fn = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
vn = np.zeros_like(V)
for k_ in range(3):
    np.add.at(vn, T[:, k_], fn)
vn /= np.linalg.norm(vn, axis=1, keepdims=True) + 1e-9
nrm = vn[vidx]
uv = uvs[first].copy(); uv[:, 1] = 1 - uv[:, 1]            # image rows are top-first
tri_loops = np.array([p.loop_indices[:] for p in me.polygons])
tris = inv[tri_loops]
code = np.zeros(NV, int)
for k_ in range(3):
    code[tris[:, k_]] = [PARTS[p][0] for p in PID]
region = RG[vidx]
covered = (REG == 'torso') | (REG == 'leg') | neck_cover | ((REG == 'neck') & (BH > 1.6))
np.savez(OUTDIR + '/tang_v2.npz', v=pos, n=nrm, uv=uv, t=tris, code=code, r=region, covered=covered)
print('export verts', NV, 'tris', len(tris))
