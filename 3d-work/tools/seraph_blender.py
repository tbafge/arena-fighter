# Seraph's Grace (female gacha outfit 12) - premium Blender build on the female body.
# Floating glowing halo; two layered feathered wings (tertials, secondaries, long
# gold-tipped primaries, coverts) on a gilded wing arm; high-neck halter bodice
# with an open back, gold choker, gold piping and filigree scrolls round a glowing
# heart gem; gold corset waist with lacing and a cream ribbon tail; split
# two-layer chiffon skirt with feather hems; gold armlets with little wings;
# sheer feather-trimmed cuffs; white stockings with gold garters and glowing bows;
# white heeled boots with gold bands and ankle wings.
# usage: bvenv/bin/python seraph_blender.py base1.npz OUTDIR
import sys, os, math, numpy as np, bpy
sys.path.insert(0, os.path.dirname(__file__))
from mathutils import Vector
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
PARTS = {1: (24, 'bodice'), 2: (14, 'gold'), 3: (15, 'glow'), 4: (25, 'longskirt'), 5: (24, 'shortskirt'),
         6: (24, 'feather'), 7: (24, 'feathertip'), 8: (29, 'ribbon'), 9: (25, 'cuff'), 10: (26, 'stocking'),
         11: (27, 'boot'), 12: (13, 'lacing'), 13: (15, 'lightfeather'), 14: (14, 'goldtip'), 15: (24, 'goldband')}


def halter_w(h_):
    return np.interp(h_, [1.5, 6.0, 10.0, 14.0], [3.3, 3.9, 6.2, 9.4])


def bare(c):
    """the bodice is a halter: bare shoulders and an open back down to mid-back"""
    h_, x = -c[1], abs(c[0])
    if c[2] < -0.6 and h_ < 21.0:
        return True
    return h_ < 14.0 and x > halter_w(h_)


# ================================================================ bodice ==
front_neck = (REG == 'neck') & (BP[:, 2] > -0.8) & (np.abs(BP[:, 0]) < 4.8) & (BH > 2.2)
bod_v, bod_t = gk.make_shell(BF, REG, (REG == 'torso') | front_neck, 0.45, relax_n=6,
                             kill=lambda c: bare(c) or -c[1] > 32.0)
add(bod_v, bod_t, 1, 'torso')
bod = pk.Surface(bod_v, bod_t)
for loop in boundary_loops(bod_t):                      # gold piping round every edge
    L = bod_v[loop]
    if -L[:, 1].mean() > 30.5 and np.ptp(L[:, 1]) < 3:
        continue                                          # the waist edge sits under the corset
    pv, pt = tube(smooth_path(np.vstack([L, L[:1]]), 3), 0.2, 4); add(pv, pt, 2, 'torso')

# gold choker with a glowing drop
ncol = BP[(REG == 'neck') & (np.abs(BP[:, 0]) < 4.4) & (BH > 1.0) & (BH < 5.5)]
czc = (ncol[:, 2].min() + ncol[:, 2].max()) / 2
rx0 = np.abs(ncol[:, 0]).max() + 0.55; rz0 = (ncol[:, 2].max() - ncol[:, 2].min()) / 2 + 0.55
ang = np.linspace(0, 2 * np.pi, 40, endpoint=False)
rows = [np.c_[rx0 * sc * np.sin(ang), np.full(40, -hh), czc + rz0 * sc * np.cos(ang)] for hh, sc in ((4.4, 1.06), (3.3, 1.03), (2.2, 1.0))]
cv, cf = ring_loft(rows, closed_ends=False)
pv, pt = pk.solid('Choker', cv, cf, 0.35, 1); add(pv, pt, 2, 'neck')
fz = czc + rz0 * 1.05
pk.gem(np.array([0.0, -4.6, fz + 0.35]), (0, -0.25, 1), np.array([0, 1.0, 0]), pk.heart_outline(), 0.75, 0.45, 3, 'neck', 2, 0.1)

# filigree: centre line + three pairs of scrolls, heart gem at the sternum
heart_c = bod.at(0.0, 12.2, 0.15)
pk.gem(heart_c, (0, -0.15, 1), np.array([0, 1.0, 0]), pk.heart_outline(), 1.55, 0.85, 3, 'torso', 2, 0.24)
line = pk.project_path(bod, [(0.0, h_) for h_ in np.linspace(14.6, 29.5, 14)], 0.22)
pv, pt = tube(line, 0.15, 4); add(pv, pt, 2, 'torso')
for h0, size in ((16.4, 2.6), (21.0, 3.0), (25.6, 2.6)):
    for s in (-1, 1):
        path = pk.project_path(bod, [tuple(q) for q in pk.scroll_xh(0.0, h0, s, size)], 0.22, smooth=1)
        if len(path) > 3:
            pv, pt = tube(path, 0.13, 4); add(pv, pt, 2, 'torso')
# under-bust gold arcs
for s in (-1, 1):
    arc = pk.project_path(bod, [(s * (1.5 + 5.6 * u), 23.0 + 2.2 * u * u) for u in np.linspace(0, 1, 10)], 0.2)
    pv, pt = tube(arc, 0.14, 4); add(pv, pt, 2, 'torso')

# ======================================================== skirt layers ==
body = (REG == 'torso') | (REG == 'leg')


def body_ring(hh):
    q = BP[body & (np.abs(BH - hh) < 1.2)]
    return (q[:, 2].min() + q[:, 2].max()) / 2 + 0.2, np.abs(q[:, 0]).max(), (q[:, 2].max() - q[:, 2].min()) / 2


def skirt(HS, MX, MZ, N=80, pleat=0.03):
    rings, prx, prz, prof = [], 0, 0, []
    a = np.linspace(0, 2 * np.pi, N, endpoint=False)
    for hh, mx, mz in zip(HS, MX, MZ):
        cz, rx, rz = body_ring(min(hh, 56.0))
        rx = max(rx + mx, prx); rz = max(rz + mz, prz); prx, prz = rx, rz
        w = 1 + pleat * np.cos(14 * a) * np.clip((hh - 36) / 12, 0, 1)
        rings.append(np.c_[rx * w * np.sin(a), np.full(N, -hh), cz + rz * w * np.cos(a)])
        prof.append((hh, cz, rx, rz))
    return rings, prof


long_r, long_p = skirt([31.0, 34.0, 38.0, 43.0, 49.0, 56.0, 62.0, 66.5], [0.9, 1.0, 1.3, 1.7, 2.4, 3.1, 3.8, 4.4], [0.9, 1.0, 1.2, 1.5, 1.9, 2.3, 2.7, 3.0])
lv, lf = ring_loft(long_r, closed_ends=False)
lv, lt = pk.solid('LongSkirt', lv, lf, 0.3, -1)
add(lv, lt, 4, np.where(-lv[:, 1] < 40, 'torso', 'skirt2'))
short_r, short_p = skirt([31.4, 34.4, 38.4, 43.0, 47.5, 51.0], [1.35, 1.5, 1.9, 2.5, 3.3, 3.9], [1.3, 1.45, 1.7, 2.1, 2.6, 3.0])
sv, sf = ring_loft(short_r, closed_ends=False)
N = 80
sides = []
for fi, f in enumerate(sf):                               # side slits: front and back panels part over the long layer
    c = sv[list(f)].mean(0); a_ = math.atan2(c[0], c[2] - short_p[0][1])
    if -c[1] > 37.5 and min(abs(a_ - math.pi / 2), abs(a_ + math.pi / 2)) < 0.26 + 0.012 * (-c[1] - 37.5):
        continue
    sides.append(f)
sv2, st2 = pk.solid('ShortSkirt', sv, sides, 0.32, -1)
add(sv2, st2, 5, np.where(-sv2[:, 1] < 40, 'torso', 'skirt2'))


def ring_at(prof, hh, aa, lift):
    hs = [p[0] for p in prof]; hh = np.clip(hh, hs[0], hs[-1])
    cz = np.interp(hh, hs, [p[1] for p in prof]); rx = np.interp(hh, hs, [p[2] for p in prof]); rz = np.interp(hh, hs, [p[3] for p in prof])
    return np.array([(rx + lift) * math.sin(aa), -hh, cz + (rz + lift) * math.cos(aa)])


def feather_hem(prof, hem_h, count, length, width, lift, skip=None):
    rng = np.random.default_rng(7)
    for row, (dh, dl, dlift) in enumerate(((0.0, 1.0, 0.0), (-0.9, 0.72, 0.28))):      # two staggered rows
        for k in range(count):
            aa = 2 * math.pi * (k + 0.5 * row + 0.5) / count + rng.normal(0, 0.02)
            if skip and skip(aa):
                continue
            root = ring_at(prof, hem_h - 1.8 + dh, aa, lift + dlift)
            out = np.array([math.sin(aa), 0, math.cos(aa)])
            tan = np.array([math.cos(aa), 0, -math.sin(aa)])
            d = np.array([0, -1.0, 0]) + out * 0.3 + tan * rng.normal(0, 0.12)
            L = length * dl * (0.88 + 0.24 * rng.random())
            pk.feather(root, d, out, L, width * (0.9 + 0.2 * rng.random()), 6, 7, 'skirt2', curl=0.08, n=9, tip_frac=0.24)


lhem = long_r[-1]
pv, pt = tube(np.vstack([lhem, lhem[:1]]) * np.array([1.01, 1, 1.01]), 0.2, 4); add(pv, pt, 2, 'skirt2')
feather_hem(short_p, 51.0, 30, 5.2, 3.5, 0.5, skip=lambda aa: min(abs(aa - math.pi / 2), abs(aa - 1.5 * math.pi)) < 0.32)
hem = short_r[-1]
pv, pt = tube(np.vstack([hem, hem[:1]]) * np.array([1.012, 1, 1.012]), 0.22, 4); add(pv, pt, 2, 'skirt2')

# ======================================== gold corset waist, lacing, ribbon tail ==
cz0, crx, crz = body_ring(31.0)
corset = [ellipse(0, -hh, cz0, crx + g, crz + g, 48) for hh, g in ((28.4, 1.1), (29.0, 1.6), (30.2, 2.05), (31.6, 2.15), (33.0, 1.95), (33.8, 1.45))]
cv, cf = ring_loft(corset, closed_ends=False)
pv, pt = pk.solid('Corset', cv, cf, 0.4, -1); add(pv, pt, 15, 'torso')
for e in (corset[1], corset[4]):                            # gold rims
    c_ = e.mean(0); e2 = c_ + (e - c_) * 1.025
    pv, pt = tube(np.vstack([e2, e2[:1]]), 0.2, 4); add(pv, pt, 2, 'torso')
fz = cz0 + crz + 2.15
pk.gem(np.array([0.0, -28.6, fz + 0.15]), (0, 0.1, 1), np.array([0, 1.0, 0]), pk.heart_outline(), 0.7, 0.45, 3, 'torso', 2, 0.12)
for k in range(3):                                          # criss-cross lacing in front
    y0 = -29.4 - k * 1.35
    for a_, b_ in (((-0.9, y0), (0.9, y0 - 1.35)), ((0.9, y0), (-0.9, y0 - 1.35))):
        pv, pt = tube(np.array([[a_[0], a_[1], fz], [b_[0], b_[1], fz]]), 0.14, 3); add(pv, pt, 12, 'torso')
for s in (-1, 1):
    for k in range(4):
        pv, pt = sphere(np.array([s * 1.05, -29.4 - k * 1.35, fz - 0.05]), 0.22, (1, 1, 0.6), 6, 4); add(pv, pt, 3, 'torso')
# cream ribbon: bow on the right hip with two swallowtail tails that sway
bow_c = np.array([crx + 1.9, -31.2, cz0 + 1.2])
for sgn in (-1, 1):                                         # two bow loops, front and back of the knot
    pv, pt = sphere(bow_c + np.array([0.0, 0.35, sgn * 1.45]), 1.0, (0.55, 1.0, 1.7), 8, 6); add(pv, pt, 8, 'torso')
pv, pt = sphere(bow_c, 0.7, (1, 1, 0.9), 8, 6); add(pv, pt, 2, 'torso')
for dz, ln in ((-0.6, 19.0), (0.7, 16.0)):
    pts = np.array([bow_c + [0.2, -0.6, dz], bow_c + [0.9, -6.0, dz * 1.4], bow_c + [1.4, -12.0, dz * 1.8], bow_c + [1.2, -ln, dz * 2.0]])
    pts = smooth_path(np.array([np.interp(np.linspace(0, 1, 12), np.linspace(0, 1, 4), pts[:, j]) for j in range(3)]).T, 1)
    rows = []
    for i, p in enumerate(pts):
        w = 1.5 + 0.35 * i / 11
        rows.append(np.array([p + [0.1, 0, -w], p + [0.3, 0, w]]))
    rows[-1] = np.array([pts[-1] + [-0.15, -0.9, -0.9], pts[-1] + [0.15, -0.9, 0.9]])     # swallowtail points
    pv, pt = pk.solid('Ribbon', np.vstack(rows), pk.strip_faces(len(rows)), 0.18); add(pv, pt, 8, 'coat')

# ================================================================= wings ==
for s in (-1, 1):
    # leading edge: root on the shoulder blade, up over the shoulder line, out to the wrist bend, tip
    lead = np.array([[s * 3.6, -12.0, -5.9], [s * 9.0, -3.5, -9.0], [s * 15.5, 1.0, -11.8], [s * 22.5, -1.5, -14.0], [s * 27.0, -7.0, -15.2]])
    lead = smooth_path(np.array([np.interp(np.linspace(0, 1, 24), np.linspace(0, 1, 5), lead[:, j]) for j in range(3)]).T, 2)
    nrm = np.array([s * 0.28, 0.05, -1.0]); nrm /= np.linalg.norm(nrm)
    seg = np.r_[0, np.cumsum(np.linalg.norm(np.diff(lead, axis=0), axis=1))]; seg /= seg[-1]
    at = lambda u: np.array([np.interp(u, seg, lead[:, j]) for j in range(3)])
    # wing arm: white bone ridge + gold band
    pv, pt = tube(lead, 0.85, 6); add(pv, pt, 6, 'torso')
    pv, pt = tube(lead + nrm * 0.75 + np.array([0, 0.25, 0]), 0.22, 4); add(pv, pt, 2, 'torso')
    pv, pt = sphere(lead[0] + nrm * 0.4, 1.1, (1, 1, 0.7), 8, 6); add(pv, pt, 2, 'torso')
    # flight feathers hang from the leading edge, longest at the tip; each a little further back
    tiers = [(np.linspace(0.06, 0.28, 4), lambda u: 12 + 18 * u, 4.0, 0.0),            # tertials
             (np.linspace(0.31, 0.62, 10), lambda u: 18 + 16 * u, 4.4, -0.25),         # secondaries
             (np.linspace(0.65, 0.99, 11), lambda u: 27 + 10 * u, 4.6, -0.5)]          # primaries
    for us, Lf, W, dz in tiers:
        for k, u in enumerate(us):
            root = at(u) + nrm * (dz - 0.02 * k)
            out = (u - 0.42) * 1.35
            d = np.array([s * out, -1.0, -0.18])                     # down and splayed outward toward the tip
            Lk = Lf(u) * (0.94 + 0.12 * ((k * 7919) % 13) / 13)
            cup = nrm + np.array([s * 0.0, 0, 0]) * 0 - np.array([s * 0.35 * (u - 0.5), 0, 0])
            pk.feather(root, d, cup, Lk, W, 13, 7 if u > 0.62 else 13, 'torso', curl=-0.09, twist=0.08 * s, n=11, tip_frac=0.14)
    # coverts: short rounded feathers overlapping the top of the flight feathers
    for row, (r0, r1, Lc, Wc, dz) in enumerate(((0.03, 0.97, 9.5, 4.0, -0.95), (0.06, 0.88, 6.0, 3.4, -1.35))):
        for u in np.linspace(r0, r1, 13 - row * 4):
            root = at(u) + nrm * dz + np.array([0, 0.4, 0])
            d = np.array([s * (u - 0.4) * 0.6, -1.0, -0.75])           # coverts lie back over the wing: face up into the light
            ncv = np.array([s * 0.2, -0.75, -1.0])
            pk.feather(root, d, ncv, Lc + 3 * math.sin(u * math.pi), Wc, 6, 6, 'torso', curl=-0.04, n=8)

# ================================================================== halo ==
hc = np.array([0.0, 23.6, -1.8]); tilt = math.radians(-16)
R = np.array([[1, 0, 0], [0, math.cos(tilt), -math.sin(tilt)], [0, math.sin(tilt), math.cos(tilt)]])
a = np.linspace(0, 2 * np.pi, 48)
ring = np.c_[6.4 * np.sin(a), np.zeros(48), 6.4 * np.cos(a)] @ R.T + hc
pv, pt = tube(ring, 0.5, 8); add(pv, pt, 3, 'head')
inner = np.c_[5.5 * np.sin(a), np.zeros(48), 5.5 * np.cos(a)] @ R.T + hc + np.array([0, -0.15, 0])
pv, pt = tube(inner, 0.17, 4); add(pv, pt, 2, 'head')
for k in range(8):                                          # little gold stars set on the ring
    aa = 2 * np.pi * k / 8
    p = np.array([6.4 * math.sin(aa), 0.55, 6.4 * math.cos(aa)]) @ R.T + hc
    pk.gem(p, (0, 1.0, 0) @ R.T, np.array([0, 0, 1.0]) @ R.T, pk.star_outline(4, 0.4), 0.75, 0.3, 2, 'head')

# ============================================ armlets with tiny wings, cuffs ==
for s in (-1, 1):
    ring_, cc, r, d, u, w = pk.arm_section(BP, BH, REG, s, 20.5, 0.4, N=22, h0=8, h1=46)
    pv, pt = tube(np.vstack([ring_, ring_[:1]]), 0.42, 5); add(pv, pt, 2, 'arm')
    ring2 = cc + (ring_ - cc) * 1.0 + d * 1.0
    pv, pt = tube(np.vstack([ring2, ring2[:1]]), 0.26, 4); add(pv, pt, 2, 'arm')
    outv = ring_[np.argmax((ring_ - cc) @ np.array([s * 1.0, 0, -0.3]))]
    on = (outv - cc) / np.linalg.norm(outv - cc)
    for k in range(3):
        dirv = -d * 0.2 + np.array([0, 1.0, 0]) * 0.9 + on * 0.5 + np.array([0, 0, -0.5 - 0.25 * k])
        pk.feather(outv + on * 0.3, dirv, np.array([s * 1.0, 0, 0]), 4.4 - 0.7 * k, 1.9, 6, 7, 'arm', n=8, tip_frac=0.25)
    # sheer cuffs flaring to the wrist + feathers at the hem
    rings = []
    for hh, ex in ((37.0, 0.35), (39.5, 0.65), (42.0, 1.2), (44.6, 1.9)):
        rr, c2, r2, d2, u2, w2 = pk.arm_section(BP, BH, REG, s, hh, ex, N=22, h0=30, h1=46)
        rings.append(rr)
    v_, f_ = ring_loft(rings, closed_ends=False)
    pv, pt = pk.solid('Cuff', v_, f_, 0.25, 1); add(pv, pt, 9, 'arm')
    top = rings[0]; c0 = top.mean(0)
    pv, pt = tube(np.vstack([c0 + (top - c0) * 1.08, c0 + (top[:1] - c0) * 1.08]), 0.3, 4); add(pv, pt, 2, 'arm')
    end = rings[-1]; ce = end.mean(0)
    for k in range(0, 22, 3):                                  # scalloped feather trim, angled outward
        p = end[k]; o = (p - ce) / np.linalg.norm(p - ce)
        pk.feather(p - d2 * 0.4, d2 * 0.6 + o * 0.8, o, 2.6, 2.0, 6, 7, 'arm', n=7, tip_frac=0.3)

# ======================================== stockings, garters, glowing bows ==
stv, stt = gk.make_shell(BF, REG, (REG == 'leg') & (BH > 52.0), 0.24, relax_n=3)
add(stv, stt, 10, 'leg')
for s in (-1, 1):
    leg = (REG == 'leg') & (np.sign(BP[:, 0]) == s)
    q = BP[leg & (np.abs(BH - 54.5) < 1.0)]
    c = (q.min(0) + q.max(0)) / 2; r_ = (q.max(0) - q.min(0)) / 2
    for hh, g in ((53.6, 0.45), (55.0, 0.55)):
        e = ellipse(c[0], -hh, c[2], r_[0] + g, r_[2] + g, 28)
        pv, pt = tube(np.vstack([e, e[:1]]), 0.32, 4); add(pv, pt, 2, 'leg')
    bowp = np.array([c[0] + s * r_[0] * 0.55, -54.3, c[2] + r_[2] * 0.85 + 0.6])
    for sg in (-1, 1):
        pv, pt = sphere(bowp + np.array([sg * 0.95, 0.1, 0]), 0.75, (1.3, 0.75, 0.45), 8, 5); add(pv, pt, 3, 'leg')
    pv, pt = sphere(bowp + np.array([0, 0, 0.15]), 0.4, (1, 1, 1), 6, 4); add(pv, pt, 2, 'leg')

# ============================================ white heeled boots, ankle wings ==
for s in (-1, 1):
    br = []
    for hh in (82.5, 88, 94, 100, 106, 112, 117.5, 121.5):
        if hh < 89:
            q = BP[(REG == 'leg') & (np.sign(BP[:, 0]) == s) & (np.abs(BH - hh) < 1.2)]
            c = (q.min(0) + q.max(0)) / 2; rx_, rz_ = (q.max(0) - q.min(0))[0] / 2, (q.max(0) - q.min(0))[2] / 2
        else:
            c, r_ = pk.shin_f(s, hh); rx_, rz_ = r_ * 0.86, r_ * 0.9
        br.append((hh, c, rx_ + 0.5, rz_ + 0.5))
    foot = []
    for z, top, bot, half in ((-4.2, -119.5, -127.5, 3.1), (-1.5, -119.0, -128.3, 3.4), (2.0, -122.0, -129.8, 3.5),
                              (5.5, -126.0, -131.4, 3.3), (8.6, -128.6, -132.0, 2.8), (10.6, -130.0, -132.0, 1.9)):
        aa = np.linspace(0, 2 * np.pi, 18, endpoint=False); cy = (top + bot) / 2; ry = (top - bot) / 2
        foot.append(np.c_[s * 11.5 + half * np.cos(aa), cy + ry * np.sin(aa), np.full(18, z)])
    shaft = [ellipse(c[0], -hh, c[2] + 0.25, rx_, rz_, 22) for hh, c, rx_, rz_ in br]
    kv, kt = gk.loft_closed_remesh([shaft, foot], voxel=0.42, decimate=0.1)
    add(kv, kt, 11, 'leg')
    heel = [np.c_[s * 11.5 + 0.9 * np.cos(a_), np.full(10, yy), -3.6 + 0.9 * np.sin(a_)] for yy in (-127.6, -132.0)
            for a_ in [np.linspace(0, 2 * np.pi, 10, endpoint=False)]]
    hv, hf = ring_loft(heel); add(hv, tris_of(hf), 2, 'leg')
    top = shaft[0]; ct = top.mean(0)
    for g in (1.05, 1.03):
        pv, pt = tube(np.vstack([ct + (top - ct) * g + [0, -0.7 * (g - 1.03) / 0.02, 0], ct + (top[:1] - ct) * g]), 0.3, 4); add(pv, pt, 2, 'leg')
    # gold criss-cross lacing up the boot front
    lz = lambda hh: np.interp(hh, [b_[0] for b_ in br], [b_[1][2] + 0.25 + b_[3] for b_ in br]) + 0.25
    lx = lambda hh: np.interp(hh, [b_[0] for b_ in br], [b_[1][0] for b_ in br])
    for h0 in np.arange(89.0, 116.0, 3.0):
        for sg in (-1, 1):
            pts = np.array([[lx(h0) - sg * 1.1, -h0, lz(h0)], [lx(h0 + 3.0) + sg * 1.1, -h0 - 3.0, lz(h0 + 3.0)]])
            pv, pt = tube(pts, 0.17, 3); add(pv, pt, 2, 'leg')
    # ankle wings on the outer side
    hh, c, rx_, rz_ = br[-2]
    anchor = np.array([c[0] + s * (rx_ + 0.3), -hh + 1.0, c[2] - 0.6])
    for k in range(3):
        pk.feather(anchor, np.array([s * 0.35, 0.75 - 0.18 * k, -0.9]), np.array([s * 1.0, 0, 0.1]), 5.6 - k * 0.9, 2.0, 6, 7, 'leg', curl=0.1, n=8, tip_frac=0.22)


def covered_fn(V, T):
    cov = np.zeros(len(BP), bool)
    for i in np.where((REG == 'torso') | front_neck)[0]:
        cov[i] = not bare(BP[i]) and BH[i] > 2.6
    cov |= (REG == 'leg')
    return cov


gk.finish(OUTDIR, PARTS, BF, covered_fn, TEX=1024)
