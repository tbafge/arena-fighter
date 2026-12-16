# Starfall Oracle (female gacha outfit 13) - premium Blender build on the female body.
# Silver star tiara with a glowing star; star-dusted crop halter (sweetheart
# neckline, halter straps to a silver neck band, silver crescent clasp); bare
# midriff with a silver navel star chain and a glowing navel star; low indigo
# sash with a glowing crescent and ribbon tails; starry mini skirt with a silver
# hem under long pale front/back panels with high slits and silver edges;
# silver armlets; detached flared sleeves with silver bands and glowing stars;
# over-knee star boots with silver bands and glowing stars.
# usage: bvenv/bin/python starfall_blender.py base1.npz OUTDIR
import sys, os, math, numpy as np, bpy
sys.path.insert(0, os.path.dirname(__file__))
import garment_kit as gk
from garment_kit import link, evaluate, tris_of, add, body_push, ring_loft, ellipse, tube, sphere, boundary_loops, smooth_path
import premium_kit as pk

BASE, OUTDIR = sys.argv[-2:]
os.makedirs(OUTDIR, exist_ok=True)
b = np.load(BASE, allow_pickle=True)
BP, BN, REG, BF = b['p'].astype(float), b['n'].astype(float), b['reg'], b['faces'].astype(int)
BH = -BP[:, 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
gk.setup(bpy.context.scene, BP, BN)
PARTS = {1: (24, 'halter'), 2: (14, 'silver'), 3: (15, 'glow'), 4: (25, 'sash'), 5: (24, 'mini'), 6: (29, 'sheer'),
         7: (29, 'sleeve'), 8: (27, 'boot'), 9: (25, 'ribbon')}


def crop_top(x, z):
    """top edge of the halter: sweetheart dip at the centre front, higher at the sides"""
    if z > 0:
        side = min(max((abs(x) - 5.4) / 2.6, 0.0), 1.0)
        return 8.6 + 2.2 * math.exp(-(x / 1.6) ** 2) - 1.0 * math.exp(-((abs(x) - 4.2) / 1.6) ** 2) + 3.2 * side * side * (3 - 2 * side)
    return 11.8 + 0.0 * x


CROP_BOT = lambda x, z: 19.4 + 2.0 * min(max((z + 1.0) / 4.0, 0.0), 1.0) + 0.5 * (abs(x) / 7.0) ** 2 * (z > 0)

# ================================================================ crop halter ==
hv, ht = gk.make_shell(BF, REG, REG == 'torso', 0.4, relax_n=5,
                       kill=lambda c: -c[1] < crop_top(c[0], c[2]) or -c[1] > CROP_BOT(c[0], c[2]))
add(hv, ht, 1, 'torso')
hal = pk.Surface(hv, ht)
for loop in boundary_loops(ht):                                      # silver piping round the halter
    L = hv[loop]
    pv, pt = tube(smooth_path(np.vstack([L, L[:1]]), 3), 0.17, 4); add(pv, pt, 2, 'torso')
# tiny glowing star gems scattered over the cups
rng = np.random.default_rng(11)
for k in range(16):
    x_, h_ = rng.uniform(-7.5, 7.5), rng.uniform(12.0, 20.0)
    p = hal.at(x_, h_, 0.18)
    if p is not None and h_ > crop_top(x_, 1) + 0.8 and h_ < CROP_BOT(x_, 1) - 0.8:
        pk.gem(p, (0, 0.1, 1), np.array([0, 1.0, 0]), pk.star_outline(4, 0.38), 0.35 + 0.25 * rng.random(), 0.18, 3, 'torso')
# silver crescent clasp at the sternum dip
cl = hal.at(0.0, 11.4, 0.2)
th = np.linspace(0.75, 5.55, 20)
outer = np.c_[1.3 * np.sin(th), 1.3 * np.cos(th)]; inner = np.c_[0.35 + 1.0 * np.sin(th[::-1]), -0.15 + 1.0 * np.cos(th[::-1])]
pk.gem(cl, (0, 0.05, 1), np.array([0, 1.0, 0]), np.vstack([outer, inner]), 1.05, 0.35, 3, 'torso', 2, 0.1)   # glowing crescent, silver rim
# neck band + halter straps
ncol = BP[(REG == 'neck') & (np.abs(BP[:, 0]) < 4.4) & (BH > 1.0) & (BH < 5.5)]
czc = (ncol[:, 2].min() + ncol[:, 2].max()) / 2
rx0 = np.abs(ncol[:, 0]).max() + 0.5; rz0 = (ncol[:, 2].max() - ncol[:, 2].min()) / 2 + 0.5
a = np.linspace(0, 2 * np.pi, 36, endpoint=False)
band = np.c_[rx0 * np.sin(a), np.full(36, -3.6), czc + rz0 * np.cos(a)]
pv, pt = tube(np.vstack([band, band[:1]]), 0.42, 5); add(pv, pt, 2, 'neck')
for s in (-1, 1):
    a_ = hal.nearest(np.array([s * 4.4, -9.6, 9.0]), 0.25)
    b_ = np.array([s * rx0 * 0.72, -3.8, czc + rz0 * 0.72])
    path = smooth_path(np.array([a_, (a_ + b_) / 2 + np.array([0, 0, 0.8]), b_]), 2)
    rows = [np.array([q - np.array([0.65, 0, 0]), q + np.array([0.65, 0, 0])]) for q in path]
    pv, pt = pk.solid('Strap', np.vstack(rows), pk.strip_faces(len(rows)), 0.25); add(pv, pt, 1, 'neck')

# ============================================ navel star chain on the midriff ==
bodys = pk.Surface(BP, BF[(np.isin(REG, ['torso']))[BF].all(1)])
chain = pk.project_path(bodys, [(x_, 36.2 + 1.4 * (1 - (x_ / 7.6) ** 2)) for x_ in np.linspace(-7.6, 7.6, 22)], 0.3)
for i in range(0, len(chain) - 1):
    pv, pt = sphere((chain[i] + chain[i + 1]) / 2, 0.22, (1, 1, 1), 5, 3); add(pv, pt, 2, 'torso')
drop = pk.project_path(bodys, [(0.0, h_) for h_ in np.linspace(CROP_BOT(0, 1) + 0.3, 30.6, 10)], 0.3)
for i in range(len(drop) - 1):
    pv, pt = sphere((drop[i] + drop[i + 1]) / 2, 0.2, (1, 1, 1), 5, 3); add(pv, pt, 2, 'torso')
ns = bodys.at(0.0, 31.4, 0.4)
pk.gem(ns, (0, 0.1, 1), np.array([0, 1.0, 0]), pk.star_outline(4, 0.38), 1.0, 0.45, 3, 'torso', 2, 0.1)

# ========================================== starry mini skirt + crescent sash ==
torso_leg = (REG == 'torso') | (REG == 'leg')


def body_ring(hh):
    q = BP[torso_leg & (np.abs(BH - hh) < 1.2)]
    return (q[:, 2].min() + q[:, 2].max()) / 2 + 0.2, np.abs(q[:, 0]).max(), (q[:, 2].max() - q[:, 2].min()) / 2


rings, prof, prx, prz = [], [], 0, 0
A = np.linspace(0, 2 * np.pi, 72, endpoint=False)
for hh, mx, mz in ((35.4, 0.7, 0.7), (38.0, 0.9, 0.85), (41.5, 1.3, 1.1), (45.0, 1.9, 1.4), (48.2, 2.5, 1.7)):
    cz, rx, rz = body_ring(hh); rx = max(rx + mx, prx); rz = max(rz + mz, prz); prx, prz = rx, rz
    w = 1 + 0.035 * np.cos(16 * A) * np.clip((hh - 38) / 8, 0, 1)
    rings.append(np.c_[rx * w * np.sin(A), np.full(72, -hh), cz + rz * w * np.cos(A)]); prof.append((hh, cz, rx, rz))
mv, mf = ring_loft(rings, closed_ends=False)
mv, mt = pk.solid('Mini', mv, mf, 0.3, -1)
add(mv, mt, 5, np.where(-mv[:, 1] < 40, 'torso', 'skirt2'))
hem = rings[-1]; ch_ = hem.mean(0)
pv, pt = tube(np.vstack([ch_ + (hem - ch_) * 1.01, ch_ + (hem[:1] - ch_) * 1.01]), 0.22, 4); add(pv, pt, 2, 'skirt2')
cz0, srx, srz = body_ring(35.6)
sash = [ellipse(0, -hh, cz0, srx + g, srz + g, 48) for hh, g in ((33.6, 0.9), (34.0, 1.35), (36.8, 1.5), (37.3, 1.1))]
sv, sf = ring_loft(sash, closed_ends=False)
pv, pt = pk.solid('Sash', sv, sf, 0.35, -1); add(pv, pt, 4, 'torso')
e_ = sash[1]; c_ = e_.mean(0); e2 = c_ + (e_ - c_) * 1.02
pv, pt = tube(np.vstack([e2, e2[:1]]), 0.14, 4); add(pv, pt, 2, 'torso')
# glowing crescent ornament on the left hip + two ribbon tails
ang_ = -0.75
cp = np.array([(srx + 1.7) * math.sin(ang_), -35.3, cz0 + (srz + 1.7) * math.cos(ang_)])
nrm_c = np.array([math.sin(ang_), 0, math.cos(ang_)])
th = np.linspace(0.6, 5.7, 22)
cres = np.vstack([np.c_[np.sin(th), np.cos(th)], np.c_[0.38 + 0.8 * np.sin(th[::-1]), 0.12 + 0.8 * np.cos(th[::-1])]])
pk.gem(cp, nrm_c, np.array([0, 1.0, 0]), cres, 1.9, 0.5, 3, 'torso', 2, 0.14)
for dx, ln in ((-0.6, 13.0), (0.6, 10.5)):
    tp = np.array([cp + np.array([dx, -1.8, 0.2]), cp + np.array([dx * 1.3, -6.0, 0.5]), cp + np.array([dx * 1.6, -ln, 0.4])])
    tp = smooth_path(np.array([np.interp(np.linspace(0, 1, 9), np.linspace(0, 1, 3), tp[:, j]) for j in range(3)]).T, 1)
    tg = np.cross(nrm_c, [0, 1.0, 0]); tg /= np.linalg.norm(tg)
    rows = [np.array([q - tg * 0.55, q + tg * 0.55]) for q in tp]
    rows[-1] = np.array([tp[-1] - tg * 0.55 + [0, -0.7, 0], tp[-1] + tg * 0.55 + [0, -0.7, 0]])
    pv, pt = pk.solid('Tail', np.vstack(rows), pk.strip_faces(len(rows)), 0.15); add(pv, pt, 9, 'coat')

# ============================ long sheer skirt with high side slits ==
LH = [36.4, 40.0, 46.0, 56.0, 68.0, 82.0, 96.0, 110.0]
LM = [1.7, 2.5, 3.4, 4.2, 4.8, 5.3, 5.8, 6.4]
lrings, lprof, prx, prz = [], [], 0, 0
A = np.linspace(0, 2 * np.pi, 96, endpoint=False)
for hh, mg in zip(LH, LM):
    cz, rx, rz = body_ring(min(hh, 56.0)); rx = max(rx + mg, prx); rz = max(rz + mg * 0.92, prz); prx, prz = rx, rz
    w = 1 + 0.03 * np.cos(18 * A) * np.clip((hh - 40) / 14, 0, 1)
    lrings.append(np.c_[rx * w * np.sin(A), np.full(96, -hh), cz + rz * w * np.cos(A)]); lprof.append((hh, cz, rx, rz))


def slit(h_):
    return np.interp(h_, [43.0, 52.0, 80.0, 110.0], [0.0, 0.42, 0.62, 0.78])


def lring(hh):
    cz = np.interp(hh, LH, [p_[1] for p_ in lprof]); rx = np.interp(hh, LH, [p_[2] for p_ in lprof]); rz = np.interp(hh, LH, [p_[3] for p_ in lprof])
    return cz, rx, rz


HS = np.linspace(36.4, 110.0, 30)
for fb in (0, 1):
    G = []
    for hh in HS:
        cz, rx, rz = lring(hh); amax = math.pi / 2 - slit(hh)
        aa = np.linspace(-amax, amax, 19) + (math.pi if fb else 0.0)
        w = 1 + 0.035 * np.cos(9 * (aa - (math.pi if fb else 0))) * np.clip((hh - 40) / 14, 0, 1)
        G.append(np.c_[rx * w * np.sin(aa), np.full(19, -hh), cz + rz * w * np.cos(aa)])
    G = np.array(G)
    pv, pt = pk.solid('LongPanel', G.reshape(-1, 3), pk.grid_faces(len(HS), 19), 0.25, -1)
    add(pv, pt, 6, np.where(-pv[:, 1] < 40, 'torso', 'skirt2'))
    for col in (0, 18):                                  # silver slit edges
        e = G[:, col]; ce = np.c_[np.zeros(len(e)), e[:, 1], [lring(-yy)[0] for yy in e[:, 1]]]
        pv, pt = tube(smooth_path(ce + (e - ce) * 1.012, 1), 0.15, 4); add(pv, pt, 2, 'skirt2')
    e = G[-1]; ce = np.array([0, e[0, 1], lring(110.0)[0]])
    pv, pt = tube(ce + (e - ce) * 1.012, 0.17, 4); add(pv, pt, 2, 'skirt2')

# ============================== armlets, detached sleeves with glowing stars ==
for s in (-1, 1):
    ring_, cc, r, d, u, w = pk.arm_section(BP, BH, REG, s, 19.0, 0.32, N=22, h0=8, h1=46)
    pv, pt = tube(np.vstack([ring_, ring_[:1]]), 0.22, 4); add(pv, pt, 2, 'arm')
    on = ring_[np.argmax((ring_ - cc) @ np.array([s * 0.6, 0, 1.0]))]
    o = (on - cc) / np.linalg.norm(on - cc)
    pk.gem(on + o * 0.25, o, -d, pk.star_outline(4, 0.4), 0.7, 0.3, 2, 'arm')
    rings = []
    for hh, ex in ((26.0, 0.35), (31.0, 0.7), (36.5, 1.3), (41.0, 2.0), (44.4, 2.6)):
        rr, c2, r2, d2, u2, w2 = pk.arm_section(BP, BH, REG, s, hh, ex, N=22, h0=8, h1=46)
        rings.append(rr)
    v_, f_ = ring_loft(rings, closed_ends=False)
    pv, pt = pk.solid('Sleeve', v_, f_, 0.25, 1); add(pv, pt, 7, 'arm')
    for r_, g in ((rings[0], 1.07), (rings[-1], 1.03)):
        c0 = r_.mean(0)
        pv, pt = tube(np.vstack([c0 + (r_ - c0) * g, c0 + (r_[:1] - c0) * g]), 0.26, 4); add(pv, pt, 2, 'arm')
    mid = rings[2]; cm = mid.mean(0)
    so = mid[np.argmax((mid - cm) @ np.array([s * 0.7, 0, 0.7]))]
    oo = (so - cm) / np.linalg.norm(so - cm)
    pk.gem(so + oo * 0.35, oo, -d2, pk.star_outline(4, 0.36), 1.25, 0.4, 3, 'arm', 2, 0.1)

# ============================================== over-knee star boots ==
for s in (-1, 1):
    br = []
    for hh in (61.0, 66.0, 72.0, 78.0, 84.0, 88.5, 94.0, 100, 106, 112, 117.5, 121.5):
        if hh < 89:
            q = BP[(REG == 'leg') & (np.sign(BP[:, 0]) == s) & (np.abs(BH - hh) < 1.2)]
            c = (q.min(0) + q.max(0)) / 2; rx_, rz_ = (q.max(0) - q.min(0))[0] / 2, (q.max(0) - q.min(0))[2] / 2
        else:
            c, r_ = pk.shin_f(s, hh); rx_, rz_ = r_ * 0.86, r_ * 0.9
        br.append((hh, c, rx_ + 0.45, rz_ + 0.45))
    foot = []
    for z, top, bot, half in ((-4.2, -119.5, -127.5, 3.1), (-1.5, -119.0, -128.3, 3.4), (2.0, -122.0, -129.8, 3.5),
                              (5.5, -126.0, -131.4, 3.3), (8.6, -128.6, -132.0, 2.8), (10.6, -130.0, -132.0, 1.9)):
        aa = np.linspace(0, 2 * np.pi, 18, endpoint=False); cy = (top + bot) / 2; ry = (top - bot) / 2
        foot.append(np.c_[s * 11.5 + half * np.cos(aa), cy + ry * np.sin(aa), np.full(18, z)])
    shaft = [ellipse(c[0], -hh, c[2] + 0.2, rx_, rz_, 24) for hh, c, rx_, rz_ in br]
    kv, kt = gk.loft_closed_remesh([shaft, foot], voxel=0.42, decimate=0.1)
    add(kv, kt, 8, 'leg')
    heel = [np.c_[s * 11.5 + 0.9 * np.cos(a_), np.full(10, yy), -3.6 + 0.9 * np.sin(a_)] for yy in (-127.6, -132.0)
            for a_ in [np.linspace(0, 2 * np.pi, 10, endpoint=False)]]
    hv2, hf2 = ring_loft(heel); add(hv2, tris_of(hf2), 2, 'leg')
    top = shaft[0]; ct = top.mean(0)
    pv, pt = tube(np.vstack([ct + (top - ct) * 1.05, ct + (top[:1] - ct) * 1.05]), 0.32, 4); add(pv, pt, 2, 'leg')
    hh, c, rx_, rz_ = br[1]
    sp = np.array([c[0], -hh + 1.0, c[2] + 0.2 + rz_ + 0.3])
    pk.gem(sp, (0, 0.15, 1), np.array([0, 1.0, 0]), pk.star_outline(4, 0.38), 1.6, 0.5, 3, 'leg', 2, 0.14)
    hh, c, rx_, rz_ = br[-2]
    pv, pt = tube(np.vstack([ellipse(c[0], -hh, c[2] + 0.2, rx_ + 0.2, rz_ + 0.2, 20), ellipse(c[0], -hh, c[2] + 0.2, rx_ + 0.2, rz_ + 0.2, 20)[:1]]), 0.22, 4); add(pv, pt, 2, 'leg')

# ================================================================ star tiara ==
# a circlet that rides on top of the hair (ear to ear over the crown), star rising at the front
head = BP[REG == 'head']
hcz = (head[:, 2].min() + head[:, 2].max()) / 2
t_ = np.linspace(-1.0, 1.0, 30)
arc = np.c_[9.6 * np.sin(t_ * 1.45), 14.6 + 1.6 * np.cos(t_ * 1.45), hcz + 0.4 + 10.4 * np.cos(t_ * 1.45)]
pv, pt = tube(arc, 0.34, 5); add(pv, pt, 2, 'head')
pv, pt = tube(arc + np.array([0, -0.75, 0.05]), 0.2, 4); add(pv, pt, 2, 'head')
top_ = arc[len(arc) // 2] + np.array([0, 2.2, 0.3])
pk.gem(top_, (0, 0.3, 1), np.array([0, 1.0, 0]), pk.star_outline(4, 0.34), 2.6, 0.75, 3, 'head', 2, 0.16)
for k in (8, 21):
    p = arc[k] + np.array([0, 1.1, 0.2])
    pk.gem(p, (np.sin(t_[k] * 1.45), 0.3, np.cos(t_[k] * 1.45)), np.array([0, 1.0, 0]), pk.star_outline(4, 0.36), 1.1, 0.4, 3, 'head', 2, 0.1)


# (the crescent moon, orbiting stars and constellation behind her are drawn by the game's own
#  gacha backdrop in 3D mode - wardrobeFx - so they are not modelled here)


def covered_fn(V, T):
    cov = np.zeros(len(BP), bool)
    for i in np.where(REG == 'torso')[0]:
        x, z = BP[i, 0], BP[i, 2]
        cov[i] = crop_top(x, z) + 0.4 < BH[i] < CROP_BOT(x, z) - 0.4 or BH[i] > 37.6
    cov |= (REG == 'leg') & ((BH > 61.5) | (BH < 46.5))
    return cov


gk.finish(OUTDIR, PARTS, BF, covered_fn, TEX=1024)
