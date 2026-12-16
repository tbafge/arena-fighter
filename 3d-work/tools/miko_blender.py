# Shrine Maiden Haori (female outfit 5) - Blender build on the female body.
# White kosode with a crossed collar (glow collar bands, thin red juban line),
# detached miko sleeves laced to the shoulder with red cord: wide, hanging
# low under the arm, red cord along the opening and a pale lining; pleated
# red hakama culottes to the knee with a gold waist band and a red himo bow;
# white knee socks into tabi and zori with red straps.
# usage: bvenv/bin/python miko_blender.py base1.npz OUTDIR
import sys, os, math, numpy as np, bpy
sys.path.insert(0, os.path.dirname(__file__))
from mathutils import Vector, kdtree
from mathutils.bvhtree import BVHTree
import garment_kit as gk
from garment_kit import link, evaluate, tris_of, add, body_push, ring_loft, ellipse, tube, sphere, boundary_loops, smooth_path

BASE, OUTDIR = sys.argv[-2:]
os.makedirs(OUTDIR, exist_ok=True)
b = np.load(BASE, allow_pickle=True)
BP, BN, REG, BF = b['p'].astype(float), b['n'].astype(float), b['reg'], b['faces'].astype(int)
BH = -BP[:, 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
gk.setup(bpy.context.scene, BP, BN)
PARTS = {1: (24, 'kosode'), 2: (11, 'collar'), 3: (25, 'juban'), 4: (25, 'hakama'), 5: (24, 'gold'), 6: (25, 'himo'),
         7: (26, 'socks'), 8: (28, 'sole'), 9: (27, 'straps'), 10: (24, 'sleeve'), 11: (29, 'lining'), 12: (25, 'cord')}
shoulders = (REG == 'neck') & ((np.abs(BP[:, 0]) > 4.5) | (BP[:, 2] < -1.5))


def solid(name, v, f, th, off=0.0):
    ob = link(name, v, f); so = ob.modifiers.new('solid', 'SOLIDIFY'); so.thickness = th; so.offset = off
    return evaluate(ob)


def arm_section(s, h_, extra, N=18, h0=12, h1=46):
    arm = (REG == 'arm') & (np.sign(BP[:, 0]) == s) & (BH > h0) & (BH < h1)
    q = BP[arm]; c0 = q.mean(0)
    d = np.linalg.svd(q - c0)[2][0]; d = d if d[1] < 0 else -d
    tt = (np.array([0, -h_, 0]) - c0)[1] / d[1]
    proj = (q - c0) @ d; sel = np.abs(proj - tt) < 0.9
    cc = q[sel].mean(0); rad = np.linalg.norm((q[sel] - cc) - np.outer((q[sel] - cc) @ d, d), axis=1)
    u = np.cross(d, [0, 0, 1.0]); u /= np.linalg.norm(u); w = np.cross(d, u)
    return cc, np.percentile(rad, 92) + extra, d, u, w


def vw(h_):      # half-width of the crossed-collar V (closes at the crossing)
    return np.interp(h_, [0.0, 3.0, 9.0, 15.5], [3.5, 3.1, 1.8, 0.0])


# ===================================================================== kosode ==
def kosode_kill(c):
    h_ = -c[1]
    return (c[2] > 0 and h_ < 15.5 and abs(c[0]) < vw(h_)) or h_ > 33.5


kv, kt = gk.make_shell(BF, REG, (REG == 'torso') | shoulders, 0.65, relax_n=8, kill=kosode_kill)
add(kv, kt, 1, 'torso')
k_bvh = BVHTree.FromPolygons([tuple(p) for p in kv], [tuple(f) for f in kt])
loops = boundary_loops(kt)


def on_k(x, h_, lift):
    hit = k_bvh.ray_cast(Vector((x, -h_, 30.0)), Vector((0, 0, -1.0)))
    if hit[0] is None or hit[0][2] < 0:
        return None
    n = np.array(hit[1]); n = n if n[2] > 0 else -n
    return np.array(hit[0]) + n * lift


def strip(path_xh, width, lift, part, inner_side, region='torso'):
    """flat band lying on the kosode along a path given as (x, h) points"""
    P = []
    for x_, h_ in path_xh:
        p = on_k(x_, h_, lift)
        if p is not None:
            P.append(p)
    P = smooth_path(np.array(P), 2)
    rows = []
    for i, p in enumerate(P):
        tng = P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]; tng /= np.linalg.norm(tng) + 1e-9
        n = np.array([0, 0.15, 1.0]); n /= np.linalg.norm(n)
        bv_ = np.cross(n, tng); bv_ /= np.linalg.norm(bv_) + 1e-9
        if np.dot(bv_, inner_side) < 0:
            bv_ = -bv_
        rows.append(np.array([p - bv_ * width * 0.15, p + bv_ * width]))
    vv = np.vstack(rows); ff = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(rows) - 1)]
    pv, pt = solid('Strip', vv, ff, 0.3)
    add(pv, pt, part, region)
    return P


# crossed collar: the wearer's left panel laps over the right one
over = [(-3.5 + 3.5 * t_, 1.6 + 14.0 * t_) for t_ in np.linspace(0, 1, 12)] + [(0.0 + 6.6 * t_, 15.6 + 13.0 * t_) for t_ in np.linspace(0.08, 1, 10)]
under = [(3.5 - 3.1 * t_, 1.6 + 12.6 * t_) for t_ in np.linspace(0, 1, 10)]
strip(over, 1.7, 0.4, 2, np.array([-1.0, 0, 0]))           # band lies outward of the opening
strip(under, 1.7, 0.32, 2, np.array([1.0, 0, 0]))
strip([(x_ + 0.25, h_) for x_, h_ in over[:12]], 0.45, 0.52, 3, np.array([1.0, 0, 0]))   # red juban line inside the band
# back of the collar: a standing band around the nape joining the two fronts
ncol = BP[(REG == 'neck') & (np.abs(BP[:, 0]) < 4.5) & (BH > 1.0) & (BH < 6)]
czc = (ncol[:, 2].min() + ncol[:, 2].max()) / 2
rx0 = np.abs(ncol[:, 0]).max() + 0.9; rz0 = (ncol[:, 2].max() - ncol[:, 2].min()) / 2 + 0.9
ang = np.linspace(np.radians(38), np.radians(322), 30)
rows = [np.c_[rx0 * sc * np.sin(ang), np.full(30, -hh), czc + rz0 * sc * np.cos(ang)] for hh, sc in ((5.4, 1.16), (3.8, 1.02), (2.4, 0.96))]
gv, gf = ring_loft(rows, closed_ends=False)
gf = [f for f in gf if max(f) - min(f) < 40]
pv, pt = solid('Nape', gv, gf, 0.4, 1); add(pv, pt, 2, 'neck')

# ===================================================== detached miko sleeves ==
for s in (-1, 1):
    side_loops = [Lp for Lp in loops if np.mean(kv[Lp, 0]) * s > 5 and -kv[Lp, 1].mean() < 30]
    hole = kv[max(side_loops, key=len)]
    N = 24
    rings = []
    for k_, (hh, extra, drop) in enumerate(((15.5, 1.2, 0.0), (21.0, 1.8, 1.2), (28.0, 2.6, 3.0), (35.0, 3.4, 5.2), (41.5, 4.1, 7.2), (44.5, 4.3, 7.8))):
        cc, r, d, u, w = arm_section(s, hh, extra)
        a = np.linspace(-np.pi, np.pi, N, endpoint=False)
        ring = cc + r * (np.outer(np.cos(a), u) + np.outer(np.sin(a), w))
        dn = np.clip(((ring - cc) @ np.array([0, -1.0, 0])) / r, 0, 1)
        rings.append(ring + np.outer(dn ** 1.5, [0, -1.0, 0]) * drop)
    cc0 = rings[0].mean(0); d0 = rings[-1].mean(0) - cc0; d0 /= np.linalg.norm(d0)
    u0 = np.cross(d0, [0, 0, 1.0]); u0 /= np.linalg.norm(u0); w0 = np.cross(d0, u0)
    ca = hole.mean(0)
    angh = np.arctan2((hole - ca) @ w0, (hole - ca) @ u0); order = np.argsort(angh); As = hole[order]; angs = angh[order]
    angr = np.arctan2((rings[0] - cc0) @ w0, (rings[0] - cc0) @ u0)
    first = np.array([As[np.argmin(np.abs(np.angle(np.exp(1j * (angs - ta)))))] for ta in angr])
    sv2, sf2 = ring_loft([first + (first - ca) * 0.04] + rings, closed_ends=False)
    pv, pt = solid('Sleeve', sv2, sf2, 0.4, 1); pv = body_push(pv, 0.7)
    add(pv, pt, 10, 'arm')
    # pale lining just inside the opening
    end = rings[-1]; ce = end.mean(0)
    lin = [ce + (end - ce) * 0.97, ce + (rings[-2] - rings[-2].mean(0)) * 0.95 + (rings[-2].mean(0) - ce) * 0.35 + (ce - ce)]
    lv, lf = ring_loft(lin, closed_ends=False)
    pv, pt = solid('Lining', lv, lf, 0.2, -1); add(pv, pt, 11, 'arm')
    # red cord along the opening + lacing where the sleeve meets the shoulder
    pv, pt = tube(np.vstack([end, end[:1]]), 0.3, 4); add(pv, pt, 12, 'arm')
    lace = rings[0]; cl = lace.mean(0); lace = cl + (lace - cl) * 1.07
    pv, pt = tube(np.vstack([lace, lace[:1]]), 0.24, 4); add(pv, pt, 12, 'arm')
    top = lace[np.argmax((lace - cl) @ np.array([s * 0.6, 0.8, 0.2]))]
    for k_ in range(3):                                 # criss-cross ties over the seam
        a_ = lace[(np.argmax((lace - cl) @ np.array([s * 0.6, 0.8, 0.2])) + k_ * 2 - 2) % N]
        b_ = a_ + (a_ - cl) / np.linalg.norm(a_ - cl) * 0.3 + np.array([0, -1.4, 0])
        pv, pt = tube(np.array([a_, (a_ + b_) / 2 + (a_ - cl) * 0.08, b_]), 0.18, 3); add(pv, pt, 12, 'arm')
    for dx in (-0.5, 0.5):
        pv, pt = tube(np.array([top, top + [s * 0.4 + dx * 0.3, -2.4, 0.6], top + [s * 0.6 + dx * 0.6, -4.6, 0.8]]), 0.17, 3); add(pv, pt, 12, 'arm')

# ============================================================ pleated hakama ==
parts_v, parts_f = [], []


def add_closed(v_, f_):
    off = sum(len(x) for x in parts_v); parts_v.append(np.asarray(v_)); parts_f.extend([tuple(i + off for i in x) for x in f_])


band = BP[(REG == 'torso') & (np.abs(BH - 31) < 1.2)]
wrx = np.abs(band[:, 0]).max() + 1.0; wz0, wz1 = band[:, 2].min() - 1.0, band[:, 2].max() + 1.0
wcz = (wz0 + wz1) / 2; wrz = (wz1 - wz0) / 2
add_closed(*ring_loft([ellipse(0, -hh, wcz, wrx + g, wrz + g, 48) for hh, g in ((29.0, 0.0), (32, 0.4), (34.5, 0.7))]))
prof = [(31, 2.6, 5.6, 7.9), (35, 3.4, 6.2, 8.2), (39.5, 4.3, 6.9, 8.4), (44, 5.1, 7.5, 8.6), (50, 5.8, 8.0, 8.7), (57, 6.4, 8.4, 8.7), (64, 7.0, 8.7, 8.7), (71, 7.6, 8.9, 8.7), (77, 8.1, 9.0, 8.7), (80.5, 8.4, 9.0, 8.7)]
for s in (-1, 1):
    rings = []
    for hh, cx, rx, rz in prof:
        a = np.linspace(0, 2 * np.pi, 48, endpoint=False)
        pleat = 1 + 0.05 * np.cos(5 * a) * (np.cos(a) > -0.2) * np.clip((hh - 40) / 16, 0, 1)
        rings.append(np.c_[s * cx + rx * pleat * np.sin(a), np.full(48, -hh), 1.0 + rz * pleat * np.cos(a)])
    add_closed(*ring_loft(rings))
ob = link('Hakama', np.vstack(parts_v), parts_f)
rm = ob.modifiers.new('remesh', 'REMESH'); rm.mode = 'VOXEL'; rm.voxel_size = 0.5
sm = ob.modifiers.new('smooth', 'SMOOTH'); sm.factor = 0.6; sm.iterations = 5
tex = bpy.data.textures.new('folds', 'CLOUDS'); tex.noise_scale = 7.0
dp = ob.modifiers.new('folds', 'DISPLACE'); dp.texture = tex; dp.strength = 0.7; dp.mid_level = 0.5
dc = ob.modifiers.new('dec', 'DECIMATE'); dc.ratio = 0.06
hv, ht = evaluate(ob)
hv = body_push(hv, 0.8)
add(hv, ht, 4, np.where(-hv[:, 1] < 43, 'torso', 'leg'))
# gold waist band + red himo bow at the front
obi = [ellipse(0, -hh, wcz, wrx + g, wrz + g, 44) for hh, g in ((28.4, 0.2), (28.9, 0.55), (31.6, 0.65), (32.2, 0.3))]
ov, of_ = ring_loft(obi, closed_ends=False)
pv, pt = solid('Obi', ov, of_, 0.4, -1); add(pv, pt, 5, 'torso')
fz = wcz + wrz + 1.1
kn = np.array([0.8, -30.4, fz])
pv, pt = sphere(kn, 0.85, (1.1, 1, 0.7), 8, 6); add(pv, pt, 6, 'torso')
for s in (-1, 1):
    loop_c = kn + np.array([s * 2.0, 0.2, -0.1])
    pv, pt = sphere(loop_c, 1.0, (1.9, 1.0, 0.45), 10, 6); add(pv, pt, 6, 'torso')
    tail = np.array([kn, kn + [s * 0.7, -2.6, 0.25], kn + [s * 1.1, -5.6, 0.3]])
    rows = []
    for i, p in enumerate(tail):
        w_ = 0.9 + 0.15 * i
        rows += [p + [-w_ / 2, 0, 0], p + [w_ / 2, 0, 0]]
    pv, pt = solid('Tail', np.array(rows), [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(2)], 0.2)
    add(pv, pt, 6, 'torso')

# ================================================ white knee socks + tabi ==
for s in (-1, 1):
    parts_v.clear(); parts_f.clear()
    leg = (REG == 'leg') & (np.sign(BP[:, 0]) == s)
    rr = []
    for hh in (74, 79, 84, 88.5):
        q = BP[leg & (np.abs(BH - hh) < 1.2)]
        c = (q.min(0) + q.max(0)) / 2; r_ = (q.max(0) - q.min(0)) / 2
        rr.append(ellipse(c[0], -hh, c[2], r_[0] + 0.22, r_[2] + 0.22, 22))
    for hh in (95, 103, 111, 118, 122.5):
        t_ = (hh - 88) / 32; cx = s * (9.5 + 2.0 * np.clip(t_, 0, 1)); r = 4.6 - 1.4 * np.clip(t_, 0, 1)
        rr.append(ellipse(cx, -hh, 0.3, r, r * 1.02, 22))
    feet = gk.foot_rings(s, 11.5, heel_top=-122.6, toe_len=11.0, sole=-130.4, scale=0.92)
    kv2, kt2 = gk.loft_closed_remesh([rr, feet], voxel=0.42, decimate=0.09)
    kv2[:, 1] = np.maximum(kv2[:, 1], -130.4)
    add(kv2, kt2, 7, 'leg')
    # zori: flat sole + red thong straps
    zr = [np.c_[s * 11.5 + 4.5 * np.sin(a_), np.full(20, yy), 2.8 + 9.0 * np.cos(a_)] for yy in (-130.3, -132.0)
          for a_ in [np.linspace(0, 2 * np.pi, 20, endpoint=False)]]
    zv, zf = ring_loft(zr); add(zv, tris_of(zf), 8, 'leg')
    toe = np.array([s * 10.8, -129.6, 9.3])
    for side_ in (-1, 1):
        path = np.array([toe, toe + [side_ * 1.5, 1.2, -2.4], [s * 11.5 + side_ * 4.1, -128.6, 3.2], [s * 11.5 + side_ * 4.4, -130.4, 2.8]])
        pv, pt = tube(smooth_path(path, 1), 0.45, 4); add(pv, pt, 9, 'leg')


def covered_fn(V, T):
    cov = np.zeros(len(BP), bool)
    hide = (REG == 'torso') | shoulders
    for i in np.where(hide)[0]:
        c = BP[i]
        cov[i] = not (c[2] > 0 and BH[i] < 16.0 and abs(c[0]) < vw(BH[i]) + 0.4)
    cov |= (REG == 'leg')
    cov |= (REG == 'arm') & (BH < 14.0)
    return cov


gk.finish(OUTDIR, PARTS, BF, covered_fn, TEX=1024)
