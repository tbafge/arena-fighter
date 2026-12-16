# Modern Club Qipao (female outfit 2), modelled in Blender on the female combat body.
# Form-fitting silk cheongsam: curved mandarin collar, keyhole window, diagonal
# opening with gold piping and frog buttons, high side slit, knee-length pencil
# skirt; knee-high heeled boots. Game units: x right, y up, z forward.
# usage: bvenv/bin/python qipao_blender.py base1.npz OUTDIR
import sys, os, math, numpy as np, bpy, bmesh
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
scene = bpy.context.scene
gk.setup(scene, BP, BN)
PARTS = {1: (24, 'dress'), 2: (24, 'gold'), 4: (27, 'boot'), 5: (27, 'heel')}
SLIT_TOP = 57.0


def skirt_r(h):   # pencil skirt: hips -> knee
    hp = [44, 50, 58, 70, 82, 93]
    return np.interp(h, hp, [10.2, 12.2, 13.4, 13.3, 12.9, 12.5]), np.interp(h, hp, [7.8, 7.4, 7.2, 7.0, 6.7, 6.4])


# ===================================================================== dress ==
neck_cover = (REG == 'neck') & ((BH > 5) | (np.abs(BP[:, 0]) > 4.0))
vmask = (REG == 'torso') | neck_cover
fm = vmask[BF].all(1); used = np.unique(BF[fm]); remap = -np.ones(len(BP), int); remap[used] = np.arange(len(used))
ob = link('Dress', BP[used] + BN[used] * 0.5, remap[BF[fm]])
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


for _ in range(3):
    relax(5, 0.4); straighten(6); push_bm(0.5)
# pencil skirt: extrude the hip edge down in rings placed on the skirt profile
bm.edges.ensure_lookup_table()
hem = [e for e in bm.edges if e.is_boundary and all(-x.co.y > 38 for x in e.verts)]
for hh in (49, 55, 62, 70, 78, 86, 93):
    res = bmesh.ops.extrude_edge_only(bm, edges=hem)
    newv = [x for x in res['geom'] if isinstance(x, bmesh.types.BMVert)]
    hem = [x for x in res['geom'] if isinstance(x, bmesh.types.BMEdge)]
    rx, rz = skirt_r(hh)
    for x in newv:
        a = math.atan2(x.co.x, x.co.z - 0.4)
        x.co = Vector((rx * math.sin(a), -hh, 0.4 + rz * math.cos(a)))
# keyhole window on the upper chest; high slit on the left side
bm.faces.ensure_lookup_table()
kill = []
for f in bm.faces:
    c = f.calc_center_median(); h_ = -c.y
    if c.z > 0 and ((c.x / 2.0) ** 2 + ((h_ - 10.0) / 3.0) ** 2) < 1:
        kill.append(f)
    elif h_ > SLIT_TOP and c.x < 0:
        a = math.atan2(c.x, c.z - 0.4)                    # left side is a = -pi/2
        if abs(a + math.pi / 2) < 0.07 + 0.6 * ((h_ - SLIT_TOP) / (93 - SLIT_TOP)) ** 0.8:
            kill.append(f)
bmesh.ops.delete(bm, geom=kill, context='FACES')
straighten(6)
bm.to_mesh(ob.data); bm.free()
sub = ob.modifiers.new('sub', 'SUBSURF'); sub.levels = 1
v, t = evaluate(ob)
v = body_push(v, 0.45)
h_v = -v[:, 1]
add(v, t, 1, np.where(h_v < 44, 'torso', 'skirt2'))
dress_v, dress_t = v, t
dkd = kdtree.KDTree(len(v))
for i, p in enumerate(v):
    dkd.insert(Vector(p), i)
dkd.balance()


def on_dress(x, y, z_hint, lift):
    near = dkd.find_n(Vector((x, y, z_hint)), 5)
    w = np.array([1 / (d + 0.05) for _, _, d in near]); zz = np.array([v[j][2] for _, j, _ in near])
    return float((w @ zz) / w.sum()) + lift


# gold piping along every opening (armholes, hem, slit, keyhole, neckline)
for loop in boundary_loops(t):
    path = smooth_path(v[loop + [loop[0]]][::2], 2)
    pv, pt = tube(path, 0.3, 4)
    add(pv, pt, 2, np.where(-pv[:, 1] < 44, 'torso', 'skirt2'))

# diagonal qipao opening: from the collar across to the right armpit, with frogs
diag = np.array([[x_, -(3.5 + 10.5 * (x_ / 8.5) ** 1.4), 0] for x_ in np.linspace(0.6, 8.5, 14)])
diag[:, 2] = [on_dress(x_, y_, 6, 0.32) for x_, y_, _ in diag]
pv, pt = tube(smooth_path(diag, 2), 0.3, 4); add(pv, pt, 2, 'torso')
for x_ in (2.5, 5.2, 7.6):
    y_ = -(3.5 + 10.5 * (x_ / 8.5) ** 1.4); z_ = on_dress(x_, y_, 6, 0.6)
    pv, pt = sphere([x_, y_, z_], 0.5, (1, 1, 0.8), 6, 4); add(pv, pt, 2, 'torso')
    for dx in (-1, 1):
        cord = np.array([[x_, y_, z_], [x_ + dx * 0.9, y_ - dx * 0.5, z_ - 0.1], [x_ + dx * 1.6, y_ - dx * 0.9, z_ - 0.25]])
        pv, pt = tube(cord, 0.18, 3); add(pv, pt, 2, 'torso')

# ========================================================== mandarin collar ==
ncol = BP[(REG == 'neck') & (np.abs(BP[:, 0]) < 5.2) & (BH > 0.5) & (BH < 6)]
czc = (ncol[:, 2].min() + ncol[:, 2].max()) / 2
rx0 = np.abs(ncol[:, 0]).max() + 0.8; rz0 = (ncol[:, 2].max() - ncol[:, 2].min()) / 2 + 0.8
k = 36; ang = np.linspace(np.radians(12), np.radians(348), k)
front_d = np.minimum(ang, 2 * np.pi - ang)
round_top = 1.4 + 1.6 * (1 - np.clip((front_d - np.radians(12)) / np.radians(32), 0, 1)) ** 2
rows = []
for f_ in np.linspace(0, 1, 3):
    hh = 6.6 + (round_top - 6.6) * f_; sc = 1.06 - 0.1 * f_
    rows.append(np.c_[rx0 * sc * np.sin(ang), -hh, czc + rz0 * sc * np.cos(ang)])
cv = np.vstack(rows); cf = []
for r in range(len(rows) - 1):
    for i in range(k - 1):
        a = r * k + i; cf.append((a, a + 1, a + 1 + k, a + k))
obc = link('Collar', cv, cf); so = obc.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.5; so.offset = 1
v2, t2 = evaluate(obc); add(v2, t2, 1, 'neck')
edge = np.vstack([[rows[i][0] for i in range(3)][::-1], rows[-1][1:-1], [rows[i][-1] for i in range(3)]])
pv, pt = tube(smooth_path(edge, 2), 0.28, 4); add(pv, pt, 2, 'neck')

# ===================================================== knee-high heeled boots ==
parts_v, parts_f = [], []


def add_closed(v, f):
    off = sum(len(x) for x in parts_v); parts_v.append(np.asarray(v)); parts_f.extend([tuple(i + off for i in x) for x in f])


for s in (-1, 1):
    parts_v.clear(); parts_f.clear()
    shin = []
    for hh in (86, 92, 100, 108, 115, 120, 124):
        t_ = (hh - 88) / 32; cx = s * (9.5 + 2.0 * np.clip(t_, 0, 1)); r = 5.0 - 1.5 * np.clip(t_, 0, 1)
        shin.append(ellipse(cx, -hh, 0.3, r, r * 1.02, 24))
    add_closed(*ring_loft(shin))
    # high-heeled foot: heel raised, toe on the ground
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
    bv, bt = evaluate(obb); add(bv, bt, 4, 'leg')
    # stiletto heel
    heel = [np.c_[s * 11.5 + 0.9 * np.cos(a_), np.full(10, yy), -3.6 + 0.9 * np.sin(a_)] for yy in (-127.6, -132.0)
            for a_ in [np.linspace(0, 2 * np.pi, 10, endpoint=False)]]
    hv, hf = ring_loft(heel); add(hv, tris_of(hf), 5, 'leg')
    # boot cuff piping
    pv, pt = tube(np.vstack([shin[0], shin[0][:1]]) + [0, 0, 0], 0.32, 4); add(pv, pt, 2, 'leg')


def covered_fn(V, T):
    cov = (REG == 'torso') | neck_cover | (REG == 'leg')
    # keyhole skin; the slit shows the outer left thigh
    key = (BP[:, 2] > 0) & (((BP[:, 0] / 2.4) ** 2 + ((BH - 10.0) / 3.4) ** 2) < 1)
    cov &= ~key
    slit = (REG == 'leg') & (BP[:, 0] < -6.5) & (BH > SLIT_TOP - 1)
    cov &= ~slit
    return cov


gk.finish(OUTDIR, PARTS, BF, covered_fn, TEX=1024, extra={'slit': np.array([SLIT_TOP])})
