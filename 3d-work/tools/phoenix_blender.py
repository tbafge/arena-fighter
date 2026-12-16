# Phoenix Battle Armor (female outfit 8), modelled in Blender on the female body.
# Scale-mail bodice with gorget, layered feather pauldrons, gold belt with
# feather-tipped tassets, long front/back tabard, fitted leggings, armored
# greaves with knee cops, vambraces. Game units: x right, y up, z forward.
# usage: bvenv/bin/python phoenix_blender.py base1.npz OUTDIR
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
PARTS = {1: (24, 'bodice'), 2: (24, 'gold'), 3: (24, 'plate'), 5: (25, 'feather'), 6: (25, 'tabard'),
         7: (26, 'legging'), 8: (27, 'greave')}
S = 12.0   # female shoulder


def plate(rows, thickness, part, region, solid_offset=0):
    """grid of rows (list of (k,3)) -> solidified plate"""
    k = len(rows[0]); v = np.vstack(rows); f = []
    for r in range(len(rows) - 1):
        for i in range(k - 1):
            a = r * k + i; f.append((a, a + 1, a + 1 + k, a + k))
    ob = link('Plate', v, f); so = ob.modifiers.new('solid', 'SOLIDIFY'); so.thickness = thickness; so.offset = solid_offset
    pv, pt = evaluate(ob); add(pv, pt, part, region)
    return rows


# =================================================================== bodice ==
neck_cover = (REG == 'neck') & ((BH > 5) | (np.abs(BP[:, 0]) > 4.0))
vmask = (REG == 'torso') | neck_cover
fm = vmask[BF].all(1); used = np.unique(BF[fm]); remap = -np.ones(len(BP), int); remap[used] = np.arange(len(used))
ob = link('Bodice', BP[used] + BN[used] * 0.7, remap[BF[fm]])
bm = bmesh.new(); bm.from_mesh(ob.data)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.08)
inner = [x for x in bm.verts if not x.is_boundary]
for it in range(3):
    for _ in range(4):
        bmesh.ops.smooth_vert(bm, verts=inner, factor=0.4, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bnd = [x for x in bm.verts if x.is_boundary]
    for _ in range(6):
        new = {}
        for x in bnd:
            nb = [e.other_vert(x) for e in x.link_edges if e.is_boundary]
            if len(nb) == 2:
                new[x] = (x.co * 2 + nb[0].co + nb[1].co) / 4
        for x, c in new.items():
            x.co = c
    for x in bm.verts:
        _, j, _ = gk.body_kd.find(x.co); d = float(np.dot(np.array(x.co) - BP[j], BN[j]))
        if d < 0.7:
            x.co += Vector(BN[j]) * (0.7 - d)
bm.to_mesh(ob.data); bm.free()
v, t = evaluate(ob); v = body_push(v, 0.65)
add(v, t, 1, 'torso')
bod_v = v
for loop in boundary_loops(t):
    path = smooth_path(v[loop + [loop[0]]], 2)
    pv, pt = tube(path, 0.32, 4); add(pv, pt, 2, np.where(-pv[:, 1] < 6, 'neck', 'torso'))

# gorget: a flared collar plate around the neck base
ncol = BP[(REG == 'neck') & (np.abs(BP[:, 0]) < 5.2) & (BH > 0.5) & (BH < 6)]
czc = (ncol[:, 2].min() + ncol[:, 2].max()) / 2
rx0 = np.abs(ncol[:, 0]).max() + 0.9; rz0 = (ncol[:, 2].max() - ncol[:, 2].min()) / 2 + 0.9
rows = [ellipse(0, -hh, czc, rx0 * sc, rz0 * sc, 36) for hh, sc in ((8.2, 1.7), (6.2, 1.25), (3.8, 1.06), (2.0, 1.02))]
gv, gf = ring_loft(rows, closed_ends=False)
obg = link('Gorget', gv, gf); so = obg.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.5; so.offset = 1
pv, pt = evaluate(obg); add(pv, pt, 3, 'neck')
pv, pt = tube(np.vstack([rows[-1], rows[-1][:1]]), 0.3, 4); add(pv, pt, 2, 'neck')
pv, pt = tube(np.vstack([rows[0], rows[0][:1]]), 0.34, 4); add(pv, pt, 2, 'neck')

# ======================================================= feather pauldrons ==
def feather(s, center, length, width, tilt, lift, part=5, region='arm'):
    """a curved feather plate hanging from the shoulder, tapering to a tip"""
    rows = []
    for i, u in enumerate(np.linspace(0, 1, 6)):
        w = width * (1 - u ** 1.6) * (0.6 + 0.4 * math.sin(math.pi * min(u * 1.4, 1)))
        cx = center[0] + s * (u * length * math.sin(tilt)); ch = center[1] + u * length * math.cos(tilt)
        row = []
        for j, q in enumerate(np.linspace(-1, 1, 5)):
            p = np.array([cx, -ch, center[2] + q * w])
            _, k, _ = gk.body_kd.find(Vector(p))
            d = np.dot(p - BP[k], BN[k])
            p = p + BN[k] * (lift - d) + BN[k] * (0.35 * (1 - q * q))     # curved over the arm
            row.append(p)
        rows.append(np.array(row))
    return plate(rows, 0.4, part, region)


for s in (-1, 1):
    for i, (dh, length, width, tilt, lift) in enumerate(((7.5, 9.0, 5.0, 0.62, 1.4), (10.5, 10.5, 4.4, 0.55, 2.0), (13.5, 11.5, 3.8, 0.48, 2.6))):
        rows = feather(s, (s * (S + 0.5 - i * 0.4), dh, 0.4), length, width, tilt, lift)
        edge = np.vstack([r[0] for r in rows] + [rows[-1][2]] + [r[-1] for r in rows][::-1])
        pv, pt = tube(smooth_path(edge, 1), 0.2, 3); add(pv, pt, 2, 'arm')

# ====================================================== belt, tassets, tabard ==
band = bod_v[np.abs(-bod_v[:, 1] - 43) < 2]
brx = np.abs(band[:, 0]).max() + 0.7; bz0, bz1 = band[:, 2].min() - 0.7, band[:, 2].max() + 0.7
bcz = (bz0 + bz1) / 2; brz = (bz1 - bz0) / 2
belt = [ellipse(0, -hh, bcz, brx + g, brz + g, 40) for hh, g in ((41.2, 0), (42.6, 0.35), (44.4, 0.35), (45.8, 0))]
bv_, bf_ = ring_loft(belt, closed_ends=False)
obb = link('Belt', bv_, bf_); so = obb.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.5; so.offset = -1
pv, pt = evaluate(obb); add(pv, pt, 2, 'torso')
pv, pt = sphere([0, -43.5, bcz + brz + 0.9], 1.0, (1.6, 1.3, 0.6), 10, 6); add(pv, pt, 2, 'torso')
# tassets: three overlapping feather-tipped plates per hip
for s in (-1, 1):
    for i, (ang, dz) in enumerate(((62, 2.0), (90, 0.0), (118, -2.0))):
        a = math.radians(ang) * s
        rows = []
        for u in np.linspace(0, 1, 5):
            hh = 45.5 + u * 16.0; spread = 1 + 0.25 * u
            row = []
            for q in np.linspace(-1, 1, 5):
                aa = a + q * 0.26 * spread
                r = (brx + 0.9 + u * 2.2) if abs(math.sin(aa)) > 0.5 else (brz + 0.9 + u * 2.0)
                rx = brx + 0.9 + u * 2.2; rz = brz + 0.9 + u * 2.0
                # feather-tip scallop along the hem
                tip = 1.2 * (1 - abs(q)) if u == 1 else 0
                row.append([rx * math.sin(aa), -(hh + tip), bcz + rz * math.cos(aa)])
            rows.append(np.array(row))
        plate(rows, 0.35, 3, 'leg')
# tabard: front and back panels
for zs in (1, -1):
    rows = []
    for u in np.linspace(0, 1, 9):
        hh = 45.0 + u * 43.0; wdt = 3.8 + 1.2 * u
        tip = 2.0 if u == 1 else 0
        rows.append(np.array([[q * wdt, -(hh + tip * (1 - abs(q))), bcz + zs * (brz + 0.75 + 1.2 * u)] for q in np.linspace(-1, 1, 5)]))
    plate(rows, 0.3, 6, 'robe')
    edge = np.vstack([r[0] for r in rows] + [rows[-1][2]] + [r[-1] for r in rows][::-1])
    pv, pt = tube(smooth_path(edge, 1), 0.22, 3); add(pv, pt, 2, 'robe')

# =============================================================== leggings ==
parts_v, parts_f = [], []


def add_closed(v, f):
    off = sum(len(x) for x in parts_v); parts_v.append(np.asarray(v)); parts_f.extend([tuple(i + off for i in x) for x in f])


add_closed(*ring_loft([ellipse(0, -hh, 0.6, 9.4, 7.2, 36) for hh in (40, 44, 48)]))
for s in (-1, 1):
    side = (REG == 'leg') & (np.sign(BP[:, 0]) == s)
    rings = []
    for hh in (47, 52, 58, 64, 70, 76, 82, 88):
        q = BP[side & (np.abs(BH - hh) < 1.5)]
        cx, cz = (q[:, 0].min() + q[:, 0].max()) / 2, (q[:, 2].min() + q[:, 2].max()) / 2
        rx, rz = (q[:, 0].max() - q[:, 0].min()) / 2 + 0.6, (q[:, 2].max() - q[:, 2].min()) / 2 + 0.6
        rings.append(ellipse(cx, -hh, cz, rx, rz, 24))
    for hh in (96, 104, 112, 119, 124):
        tt = (hh - 88) / 32; cx = s * (9.5 + 2.0 * tt); r = 4.5 - 1.3 * tt
        rings.append(ellipse(cx, -hh, 0.3, r, r, 24))
    add_closed(*ring_loft(rings))
ob = link('Leggings', np.vstack(parts_v), parts_f)
rm = ob.modifiers.new('remesh', 'REMESH'); rm.mode = 'VOXEL'; rm.voxel_size = 0.5
sm = ob.modifiers.new('smooth', 'SMOOTH'); sm.factor = 0.6; sm.iterations = 5
dc = ob.modifiers.new('dec', 'DECIMATE'); dc.ratio = 0.05
lv, lt = evaluate(ob); lv = body_push(lv, 0.4)
add(lv, lt, 7, np.where(-lv[:, 1] < 44, 'torso', 'leg'))

# =================================================== greaves and sabatons ==
for s in (-1, 1):
    parts_v.clear(); parts_f.clear()
    shin = []
    for hh in (91, 96, 103, 110, 116, 121, 125):
        tt = (hh - 88) / 32; cx = s * (9.5 + 2.0 * tt); r = 5.2 - 1.4 * tt
        shin.append(ellipse(cx, -hh, 0.6 + 0.6 * (1 - tt), r, r * 1.08, 24))
    add_closed(*ring_loft(shin))
    rings = []
    for z, top, half in ((-4.6, -121.5, 3.6), (-2.0, -121.0, 3.9), (1.8, -123.5, 4.1), (5.4, -126.5, 4.0), (8.8, -128.6, 3.6), (11.0, -129.8, 2.6)):
        a = np.linspace(0, 2 * np.pi, 18, endpoint=False); cy, ry = (top - 132) / 2, abs((top + 132) / 2)
        rings.append(np.c_[s * 11.5 + half * np.cos(a), cy + ry * np.sin(a), np.full(18, z)])
    add_closed(*ring_loft(rings))
    obk = link('Greave', np.vstack(parts_v), parts_f)
    rm = obk.modifiers.new('remesh', 'REMESH'); rm.mode = 'VOXEL'; rm.voxel_size = 0.45
    sm = obk.modifiers.new('smooth', 'SMOOTH'); sm.factor = 0.6; sm.iterations = 5
    dc = obk.modifiers.new('dec', 'DECIMATE'); dc.ratio = 0.1
    kv, kt = evaluate(obk); kv[:, 1] = np.maximum(kv[:, 1], -132.0); add(kv, kt, 8, 'leg')
    # knee cop: a domed plate with a feather fin
    pv, pt = sphere([s * 9.7, -89.0, 4.6], 2.6, (1.0, 1.15, 0.55), 10, 6); add(pv, pt, 8, 'leg')
    pv, pt = tube(np.vstack([shin[0], shin[0][:1]]), 0.34, 4); add(pv, pt, 2, 'leg')

# ============================================================== vambraces ==
for s in (-1, 1):
    side = (REG == 'arm') & (np.sign(BP[:, 0]) == s)
    rings = []
    for hh in np.arange(33.0, 45.6, 2.5):
        q = BP[side & (np.abs(BH - hh) < 1.0)]
        cx, cz = (q[:, 0].min() + q[:, 0].max()) / 2, (q[:, 2].min() + q[:, 2].max()) / 2
        rx, rz = (q[:, 0].max() - q[:, 0].min()) / 2 + 0.8, (q[:, 2].max() - q[:, 2].min()) / 2 + 0.8
        rings.append(ellipse(cx, q[:, 1].mean(), cz, rx, rz, 18))
    gv, gf = ring_loft(rings, closed_ends=False)
    obv = link('Vambrace', gv, gf); so = obv.modifiers.new('solid', 'SOLIDIFY'); so.thickness = 0.45
    pv, pt = evaluate(obv); pv = body_push(pv, 0.45); add(pv, pt, 3, 'arm')
    for r in (rings[0], rings[-1]):
        pv, pt = tube(np.vstack([r, r[:1]]) + (np.vstack([r, r[:1]]) - r.mean(0)) * 0.06, 0.32, 4); add(pv, pt, 2, 'arm')


def covered_fn(V, T):
    return (REG == 'torso') | neck_cover | (REG == 'leg')


gk.finish(OUTDIR, PARTS, BF, covered_fn, TEX=1024)
