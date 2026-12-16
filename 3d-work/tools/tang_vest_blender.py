# Kung-Fu Tang Vest (male outfit 11), modelled in Blender around the game's
# male combat body. Everything is in game units: x right, y up (neck base 0,
# soles -132), z forward. Material ids are the game shader's dye channels, so
# the in-game colour pickers recolour every part.
#   19 outfit (vest)  21 accent (sash)  22 pants  23 shoes  12 sole white
#    5 trim (piping, frog buttons, guard bands)  13 leather (wrist guards)
# usage: bvenv/bin/python tang_vest_blender.py BASE.npz OUT.npz [render.png]
import sys, math, numpy as np, bpy, bmesh
from mathutils import Vector, kdtree

BASE, OUT = sys.argv[1], sys.argv[2]
RENDER = sys.argv[3] if len(sys.argv) > 3 else None
b = np.load(BASE, allow_pickle=True)
BP, BN, REG, BF = b['p'], b['n'], b['reg'], b['faces'].astype(int)
BH = -BP[:, 1]

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
body_kd = kdtree.KDTree(len(BP))
for i, p in enumerate(BP):
    body_kd.insert(Vector(p), i)
body_kd.balance()

pieces = []   # (name, verts, tris, surface ids, region names)


def link(name, verts, faces):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], [tuple(f) for f in faces])
    me.validate()
    me.update()
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    return ob


def evaluate(ob):
    dg = bpy.context.evaluated_depsgraph_get()
    ev = ob.evaluated_get(dg)
    me = ev.to_mesh()
    me.calc_loop_triangles()
    v = np.array([x.co[:] for x in me.vertices])
    t = np.array([tri.vertices[:] for tri in me.loop_triangles], int)
    ev.to_mesh_clear()
    return v, t


def add_piece(name, v, t, surf, region):
    n = len(v)
    s = np.full(n, surf) if np.isscalar(surf) else np.asarray(surf)
    r = np.full(n, region, dtype=object) if isinstance(region, str) else np.asarray(region, dtype=object)
    pieces.append((name, np.asarray(v, float), np.asarray(t, int), s, r))


def push_out(v, margin, parts=None):
    """Move points that sit closer than `margin` to the body out along its normal."""
    v = v.copy()
    for i in range(len(v)):
        co, j, _ = body_kd.find(Vector(v[i]))
        if parts is not None and REG[j] not in parts:
            continue
        d = np.dot(v[i] - BP[j], BN[j])
        if d < margin:
            v[i] += (margin - d) * BN[j]
    return v


def ring_loft(rings, closed_ends=True):
    """rings: list of (k,3) arrays of equal k. Returns verts, quad faces."""
    k = len(rings[0])
    verts = np.vstack(rings)
    faces = []
    for r in range(len(rings) - 1):
        for i in range(k):
            a, b2 = r * k + i, r * k + (i + 1) % k
            faces.append((a, b2, b2 + k, a + k))
    if closed_ends:
        c0 = len(verts)
        verts = np.vstack([verts, rings[0].mean(0), rings[-1].mean(0)])
        last = (len(rings) - 1) * k
        for i in range(k):
            faces.append((c0, (i + 1) % k, i))
            faces.append((c0 + 1, last + i, last + (i + 1) % k))
    return verts, faces


def ellipse(cx, cy, cz, rx, rz, k=36, a0=0.0):
    a = a0 + np.linspace(0, 2 * np.pi, k, endpoint=False)
    return np.c_[cx + rx * np.sin(a), np.full(k, cy), cz + rz * np.cos(a)]


def tube(path, radius, k=8):
    """Sweep a circle along a polyline (n,3); returns verts, faces."""
    path = np.asarray(path, float)
    rings = []
    up = np.array([0.0, 1.0, 0.0])
    for i in range(len(path)):
        tng = path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]
        tng /= np.linalg.norm(tng) + 1e-9
        ref = up if abs(np.dot(tng, up)) < 0.9 else np.array([1.0, 0, 0])
        u = np.cross(tng, ref); u /= np.linalg.norm(u)
        w = np.cross(tng, u)
        a = np.linspace(0, 2 * np.pi, k, endpoint=False)
        r = radius if np.isscalar(radius) else radius[i]
        rings.append(path[i] + r * (np.outer(np.cos(a), u) + np.outer(np.sin(a), w)))
    return ring_loft(rings, closed_ends=True)


def boundary_loops(v, t):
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
        loop, cur, prev = [s], s, None
        seen.add(s)
        while True:
            nx = [x for x in nbr[cur] if x != prev and x not in seen]
            if not nx:
                break
            prev, cur = cur, nx[0]
            seen.add(cur); loop.append(cur)
        if len(loop) > 6:
            loops.append(loop)
    return loops


# ---------------------------------------------------------------- vest -----
neck_cover = (REG == 'neck') & ((BH > 5) | (np.abs(BP[:, 0]) > 4.5))
vest_v = (REG == 'torso') | neck_cover
fm = vest_v[BF].all(1)
used = np.unique(BF[fm])
remap = -np.ones(len(BP), int); remap[used] = np.arange(len(used))
vv = BP[used] + BN[used] * 1.0
vf = remap[BF[fm]]
ob = link('Vest', vv, vf)
bm = bmesh.new(); bm.from_mesh(ob.data)
# Weld the body's UV-seam duplicates so the vest is one connected sheet.
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.08)
# Cloth hangs over anatomy: relax hard (fills the abs grooves, flattens pecs),
# straighten the opening edges, then push back out of the body. Repeat.
def relax(bm, n, f=0.5):
    inner = [x for x in bm.verts if not x.is_boundary]
    for _ in range(n):
        bmesh.ops.smooth_vert(bm, verts=inner, factor=f, use_axis_x=True, use_axis_y=True, use_axis_z=True)
def straighten(bm, n):
    bnd = [x for x in bm.verts if x.is_boundary]
    for _ in range(n):
        new = {}
        for x in bnd:
            nb = [e.other_vert(x) for e in x.link_edges if e.is_boundary]
            if len(nb) == 2:
                new[x] = (x.co * 2 + nb[0].co + nb[1].co) / 4
        for x, c in new.items():
            x.co = c
def bm_push(bm, margin):
    for x in bm.verts:
        co, j, _ = body_kd.find(x.co)
        d = float(np.dot(np.array(x.co) - BP[j], BN[j]))
        if d < margin:
            x.co += Vector(BN[j]) * (margin - d)
for _ in range(4):
    relax(bm, 12)
    straighten(bm, 6)
    bm_push(bm, 0.9)
bm.edges.ensure_lookup_table()
hem = [e for e in bm.edges if e.is_boundary and all(-x.co.y > 38 for x in e.verts)]
for step, (drop, flare) in enumerate(((2.2, 1.03), (2.2, 1.06))):
    res = bmesh.ops.extrude_edge_only(bm, edges=hem)
    newv = [x for x in res['geom'] if isinstance(x, bmesh.types.BMVert)]
    hem = [x for x in res['geom'] if isinstance(x, bmesh.types.BMEdge)]
    for x in newv:
        x.co.y -= drop
        x.co.x *= flare
        x.co.z = 0.8 + (x.co.z - 0.8) * flare
bm.to_mesh(ob.data); bm.free()
sub = ob.modifiers.new('sub', 'SUBSURF'); sub.levels = 1
v, t = evaluate(ob)
v = push_out(v, 0.85, parts={'torso', 'neck', 'arm'})
add_piece('vest', v, t, 19, 'torso')
vest_v_final, vest_t_final = v, t

# piping along every vest opening (hem, armholes, neckline)
for loop in boundary_loops(v, t):
    path = v[loop + [loop[0]]]
    pv, pf = tube(path, 0.32, 6)
    add_piece('piping', pv, np.array([(a, b2, c) for a, b2, c, *_ in pf] + [(a, c, d) for a, b2, c, d in [f for f in pf if len(f) == 4]]), 5, 'torso')

# centre-front closure: piping line + five frog-button knots, laid on the
# vest's front surface.
fv = v[v[:, 2] > 0]
front_kd = kdtree.KDTree(len(fv))
for i, p in enumerate(fv):
    front_kd.insert(Vector((p[0], p[1], 0.0)), i)
front_kd.balance()
def on_vest(x, y, lift):
    co, i, _ = front_kd.find(Vector((x, y, 0.0)))
    return fv[i][2] + lift
def tris_of(pf):
    out = []
    for f in pf:
        out += [(f[0], f[1], f[2])] + ([(f[0], f[2], f[3])] if len(f) == 4 else [])
    return out
top_h = -fv[np.abs(fv[:, 0]) < 1.0][:, 1].max() + 0.8
bot_h = -fv[np.abs(fv[:, 0]) < 1.0][:, 1].min() - 1.0
line = np.array([[0.0, -hh, on_vest(0.0, -hh, 0.3)] for hh in np.arange(top_h, bot_h, 1.2)])
pv, pf = tube(line, 0.38, 6)
add_piece('placket', pv, tris_of(pf), 5, 'torso')
for hh in (12, 18, 24, 30, 36):
    for side in (-1, 1):
        a_ = np.linspace(0, 2 * np.pi, 16)
        xs = side * (1.7 + 1.5 * np.cos(a_)); ys = -hh + 0.85 * np.sin(a_)
        loop = np.c_[xs, ys, [on_vest(x, y, 0.42) for x, y in zip(xs, ys)]]
        pv, pf = tube(loop, 0.28, 6)
        add_piece('frog', pv, tris_of(pf), 5, 'torso')
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=8, radius=0.78)
    sv = np.array([x.co[:] for x in bm.verts]) + [0, -hh, on_vest(0, -hh, 0.75)]
    bm.faces.ensure_lookup_table()
    st = [tuple(x.index for x in f.verts) for f in bm.faces]
    bm.free()
    add_piece('knot', sv, tris_of(st), 5, 'torso')

# ---------------------------------------------------------- mandarin collar --
ncol = BP[(REG == 'neck') & (np.abs(BP[:, 0]) < 5.6) & (BH > 0.5) & (BH < 6)]
czc = (ncol[:, 2].min() + ncol[:, 2].max()) / 2
rx0, rz0 = np.abs(ncol[:, 0]).max() + 1.1, (ncol[:, 2].max() - ncol[:, 2].min()) / 2 + 1.1
k = 40
ang = np.linspace(np.radians(14), np.radians(346), k)   # open at the front
rows = []
for hh, sc in ((7.6, 1.08), (5.5, 1.02), (3.4, 0.98), (1.6, 0.95)):
    rows.append(np.c_[rx0 * sc * np.sin(ang), np.full(k, -hh), czc + rz0 * sc * np.cos(ang)])
cv = np.vstack(rows)
cf = []
for r in range(3):
    for i in range(k - 1):
        a = r * k + i
        cf.append((a, a + 1, a + 1 + k, a + k))
ob = link('Collar', cv, cf)
so = ob.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.55; so.offset = 1
v, t = evaluate(ob)
add_piece('collar', v, t, 19, 'neck')
top = rows[-1]
pv, pf = tube(top, 0.33, 6)
add_piece('collar-piping', pv, [(f[0], f[1], f[2]) for f in pf] + [(f[0], f[2], f[3]) for f in pf if len(f) == 4], 5, 'neck')

# ------------------------------------------------------------------- pants --
# Union of a waist cylinder and two lofted baggy legs, voxel-remeshed into one
# seamless surface, relaxed, with a touch of cloth noise for folds.
parts_v, parts_f = [], []
def add_closed(v, f):
    off = sum(len(x) for x in parts_v)
    parts_v.append(np.asarray(v)); parts_f.extend([tuple(i + off for i in x) for x in f])
waist = [ellipse(0, -hh, 0.7, 10.0, 8.0) for hh in (38, 42, 46, 50)]
add_closed(*ring_loft(waist))
prof = [  # h, centre x, rx, rz
    (46, 6.0, 9.2, 8.6), (50, 7.0, 9.8, 9.4), (56, 8.0, 9.7, 9.4), (62, 8.8, 9.3, 9.2),
    (70, 9.6, 8.9, 8.8), (80, 10.4, 8.6, 8.5), (88, 11.0, 8.3, 8.2), (96, 11.8, 7.9, 7.8),
    (104, 12.5, 7.4, 7.3), (111, 13.2, 6.6, 6.5), (116, 13.7, 5.6, 5.5), (119, 13.9, 4.9, 4.9),
    (121.5, 14.0, 5.3, 5.3), (123.5, 14.0, 5.1, 5.1)]
for s in (-1, 1):
    rings = [ellipse(s * cx, -hh, 0.6 if hh < 100 else 0.4, rx, rz) for hh, cx, rx, rz in prof]
    add_closed(*ring_loft(rings))
ob = link('Pants', np.vstack(parts_v), parts_f)
rm = ob.modifiers.new('remesh', 'REMESH'); rm.mode = 'VOXEL'; rm.voxel_size = 0.6
sm = ob.modifiers.new('smooth', 'SMOOTH'); sm.factor = 0.8; sm.iterations = 8
tex = bpy.data.textures.new('folds', 'CLOUDS'); tex.noise_scale = 7.0
dp = ob.modifiers.new('folds', 'DISPLACE'); dp.texture = tex; dp.strength = 0.9; dp.mid_level = 0.5
dc = ob.modifiers.new('dec', 'DECIMATE'); dc.ratio = 0.18
v, t = evaluate(ob)
region = np.where(-v[:, 1] < 44, 'torso', 'leg')
add_piece('pants', v, t, 22, region)
# ankle wraps
for s in (-1, 1):
    for hh in (119.0, 121.4):
        ring = ellipse(s * 14.0, -hh, 0.4, 5.25, 5.25, 28)
        pv, pf = tube(np.vstack([ring, ring[:1]]), 0.45, 6)
        add_piece('ankle-wrap', pv, [(f[0], f[1], f[2]) for f in pf] + [(f[0], f[2], f[3]) for f in pf if len(f) == 4], 21, 'leg')

# ------------------------------------------------------------------- shoes --
for s in (-1, 1):
    parts_v, parts_f = [], []
    add_closed(*ring_loft([ellipse(s * 14, -hh, 0.2, 4.7, 4.9) for hh in (117, 121, 125, 129)]))
    # foot: lofted along z from heel to toe
    rings = []
    for z, top, half in ((-5.2, -122.5, 4.0), (-2.5, -121.5, 4.4), (1.5, -124.0, 4.6), (5.5, -126.8, 4.6),
                         (9.0, -128.6, 4.1), (11.6, -129.8, 3.0)):
        a = np.linspace(0, 2 * np.pi, 24, endpoint=False)
        cy, ry = (top - 132) / 2, (top + 132) / 2 * -1
        rings.append(np.c_[s * 14 + half * np.cos(a), cy + abs(ry) * np.sin(a), np.full(24, z)])
    add_closed(*ring_loft(rings))
    ob = link('Shoe', np.vstack(parts_v), parts_f)
    rm = ob.modifiers.new('remesh', 'REMESH'); rm.mode = 'VOXEL'; rm.voxel_size = 0.45
    sm = ob.modifiers.new('smooth', 'SMOOTH'); sm.factor = 0.7; sm.iterations = 6
    dc = ob.modifiers.new('dec', 'DECIMATE'); dc.ratio = 0.3
    v, t = evaluate(ob)
    v[:, 1] = np.maximum(v[:, 1], -132.0)
    surf = np.where(v[:, 1] < -130.6, 12, 23)
    add_piece('shoe', v, t, surf, 'leg')

# -------------------------------------------------------------------- sash --
band = []
for hh, grow in ((41.5, 0.0), (42.8, 0.7), (44.5, 1.0), (46.2, 0.8), (47.4, 0.0)):
    band.append(ellipse(0, -hh, 0.8, 12.0 + grow, 9.9 + grow, 48))
v, f = ring_loft(band, closed_ends=False)
ob = link('Sash', v, f)
so = ob.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.6; so.offset = -1
v, t = evaluate(ob)
add_piece('sash', v, t, 21, 'torso')
# knot at the front left, two tails hanging over the thigh
bm = bmesh.new()
bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=10, radius=1.0)
kv = np.array([x.co[:] for x in bm.verts]) * [2.2, 1.7, 1.3] + [5.6, -44.5, 11.2]
bm.faces.ensure_lookup_table()
kf = [tuple(x.index for x in fc.verts) for fc in bm.faces]
bm.free()
add_piece('sash-knot', kv, [(f[0], f[1], f[2]) for f in kf] + [(f[0], f[2], f[3]) for f in kf if len(f) == 4], 21, 'torso')
for dx, length, width in ((4.6, 20, 3.0), (7.2, 16, 2.6)):
    rows = []
    for i, tt in enumerate(np.linspace(0, 1, 9)):
        hh = 45.5 + tt * length
        x = dx + 1.2 * tt + 0.4 * math.sin(tt * 5)
        z = 10.9 - 1.6 * tt
        w = width * (1 + 0.35 * tt) / 2
        rows.append(np.array([[x - w, -hh, z], [x + w, -hh, z]]))
    v = np.vstack(rows)
    f = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(rows) - 1)]
    ob = link('Tail', v, f)
    so = ob.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.35
    v, t = evaluate(ob)
    add_piece('sash-tail', v, t, 21, 'robe')

# ------------------------------------------------------------- wrist guards --
for s in (-1, 1):
    side = (REG == 'arm') & (np.sign(BP[:, 0]) == s)
    rings, ends = [], []
    for hh in np.arange(33.5, 45.6, 1.5):
        q = BP[side & (np.abs(BH - hh) < 1.0)]
        cx, cz = (q[:, 0].min() + q[:, 0].max()) / 2, (q[:, 2].min() + q[:, 2].max()) / 2
        rx, rz = (q[:, 0].max() - q[:, 0].min()) / 2 + 0.9, (q[:, 2].max() - q[:, 2].min()) / 2 + 0.9
        bulge = 1 + 0.06 * math.sin((hh - 33.5) / 12 * math.pi)
        rings.append(ellipse(cx, -hh, cz, rx * bulge, rz * bulge, 28))
    v, f = ring_loft(rings, closed_ends=False)
    ob = link('Guard', v, f)
    so = ob.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.5
    v, t = evaluate(ob)
    add_piece('guard', v, t, 13, 'arm')
    for r in (rings[0], rings[-1], rings[len(rings) // 2]):
        r2 = r + (r - r.mean(0)) * 0.08
        pv, pf = tube(np.vstack([r2, r2[:1]]), 0.36, 6)
        add_piece('guard-band', pv, [(f[0], f[1], f[2]) for f in pf] + [(f[0], f[2], f[3]) for f in pf if len(f) == 4], 5, 'arm')

# ----------------------------------------------------------- export + mask --
V, T, S, R = [], [], [], []
off = 0
for name, v, t, s, r in pieces:
    V.append(v); T.append(t + off); S.append(s); R.append(r); off += len(v)
V, T, S, R = np.vstack(V), np.vstack(T), np.concatenate(S), np.concatenate(R)
# vertex normals
Nn = np.zeros_like(V)
fn = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
for k in range(3):
    np.add.at(Nn, T[:, k], fn)
Nn /= np.linalg.norm(Nn, axis=1, keepdims=True) + 1e-9
covered = (REG == 'torso') | (REG == 'leg') | neck_cover | ((REG == 'neck') & (BH > 1.6))
np.savez(OUT, v=V, t=T, s=S, r=R, n=Nn, covered=covered)
print('pieces', len(pieces), 'verts', len(V), 'tris', len(T))
for name in dict.fromkeys(p[0] for p in pieces):
    print('  ', name, sum(len(p[1]) for p in pieces if p[0] == name))

# -------------------------------------------------------- Blender preview --
if RENDER:
    for o in list(scene.objects):
        bpy.data.objects.remove(o)
    colors = {19: (0.07, 0.09, 0.16), 21: (0.55, 0.06, 0.07), 22: (0.03, 0.03, 0.05), 23: (0.02, 0.02, 0.03),
              12: (0.9, 0.88, 0.85), 5: (0.85, 0.62, 0.22), 13: (0.12, 0.07, 0.05), 17: (0.95, 0.75, 0.62)}
    mats = {}
    for k_, c in colors.items():
        m = bpy.data.materials.new(f'm{k_}'); m.use_nodes = True
        bsdf = m.node_tree.nodes['Principled BSDF']
        bsdf.inputs['Base Color'].default_value = (*c, 1)
        bsdf.inputs['Roughness'].default_value = 0.35 if k_ == 5 else 0.8
        bsdf.inputs['Metallic'].default_value = 0.9 if k_ == 5 else 0.0
        mats[k_] = m
    # garment
    me = bpy.data.meshes.new('Outfit'); me.from_pydata(V.tolist(), [], T.tolist()); me.update()
    for k_ in colors: me.materials.append(mats[k_])
    keys = list(colors)
    for poly in me.polygons:
        poly.material_index = keys.index(int(S[poly.vertices[0]]))
        poly.use_smooth = True
    ob = bpy.data.objects.new('Outfit', me); scene.collection.objects.link(ob)
    # the visible body (skin) for context
    vis = ~covered
    fm = vis[BF].all(1)
    me2 = bpy.data.meshes.new('Body'); me2.from_pydata(BP.tolist(), [], BF[fm].tolist()); me2.update()
    me2.materials.append(mats[17])
    for poly in me2.polygons: poly.use_smooth = True
    scene.collection.objects.link(bpy.data.objects.new('Body', me2))
    # scene: game y is up, so rotate the scene into Blender's z-up with a parent empty
    root = bpy.data.objects.new('Root', None); scene.collection.objects.link(root)
    for o in scene.objects:
        if o is not root: o.parent = root
    root.rotation_euler = (math.pi / 2, 0, 0)
    cam = bpy.data.cameras.new('Cam'); cam.type = 'ORTHO'; cam.ortho_scale = 165
    cob = bpy.data.objects.new('Cam', cam); scene.collection.objects.link(cob); scene.camera = cob
    sun = bpy.data.lights.new('Sun', 'SUN'); sun.energy = 3.2
    lob = bpy.data.objects.new('Sun', sun); scene.collection.objects.link(lob); lob.rotation_euler = (0.9, 0.2, 0.6)
    fill = bpy.data.lights.new('Fill', 'SUN'); fill.energy = 1.0
    fob = bpy.data.objects.new('Fill', fill); scene.collection.objects.link(fob); fob.rotation_euler = (1.2, 0, -2.4)
    world = bpy.data.worlds.new('W'); scene.world = world; world.use_nodes = True
    world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.32, 0.34, 0.4, 1)
    scene.render.engine = 'CYCLES'; scene.cycles.samples = 24; scene.cycles.device = 'CPU'
    scene.render.resolution_x, scene.render.resolution_y = 520, 900
    scene.render.film_transparent = False
    import os
    stem, ext = os.path.splitext(RENDER)
    for i, yaw in enumerate((0, 45, 90, 180)):
        a = math.radians(yaw)
        cob.location = (300 * math.sin(a), -300 * math.cos(a), -58)
        cob.rotation_euler = (math.pi / 2, 0, a)
        scene.render.filepath = f'{stem}-{i}{ext}'
        bpy.ops.render.render(write_still=True)
    print('rendered')
