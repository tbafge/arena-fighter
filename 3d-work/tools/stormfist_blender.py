# Storm Fist (male gacha outfit 12) - premium Blender build on the sculpted male body.
# Bare broad chest with a layered bandage sarashi (ridged band edges); red scarf wrapped
# round the neck, knotted at the back-left, with two long gold-edged swallowtail tails
# streaming behind (glowing lightning sigils near the ends, coat-region sway); glowing
# lightning-rune bands hugging the bare upper arms; bandage wraps up the forearms;
# fingerless black gloves with glowing ki knuckle studs; wide martial-arts trousers
# bloused over the shins and gathered into bandaged ankles (folded waistband, red
# drawstring, gold lightning embroidered down the outer seams, gold cuff bands),
# glowing ankle rune rings, black slippers.
# (The lightning bolts behind him are drawn by the game's gacha backdrop in 3D mode.)
# usage: bvenv/bin/python stormfist_blender.py base0.npz buff.npz OUTDIR
import sys, os, math, numpy as np, bpy
sys.path.insert(0, os.path.dirname(__file__))
import garment_kit as gk
from garment_kit import link, evaluate, tris_of, add, body_push, ring_loft, ellipse, tube, sphere, smooth_path
import premium_kit as pk

BASE, MORPH, OUTDIR = sys.argv[-3:]
os.makedirs(OUTDIR, exist_ok=True)
b = np.load(BASE, allow_pickle=True); mo = np.load(MORPH)
BP, BN, REG, BF = mo['p'], mo['n'], b['reg'], b['faces'].astype(int)
P0 = b['p']; BH = -P0[:, 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
gk.setup(bpy.context.scene, BP, BN)
PARTS = {1: (29, 'bandage'), 2: (25, 'scarf'), 3: (26, 'trousers'), 4: (11, 'glow'), 5: (13, 'glove'),
         6: (27, 'slipper'), 7: (25, 'cord'), 8: (14, 'gold'), 9: (15, 'sigil')}
WRAP0, WRAP1 = 23.5, 38.6


def arm_ring(s, hh, extra, N=28):
    """ring hugging the arm's real cross-section at height hh (per-angle radius, smoothed)"""
    m = (REG == 'arm') & (np.sign(P0[:, 0]) == s) & (np.abs(BH - hh) < 6)
    q = BP[m]; c0 = q.mean(0)
    d = np.linalg.svd(q - c0)[2][0]; d = d if d[1] < 0 else -d
    t = (-hh - c0[1]) / d[1]
    Q = q[np.abs((q - c0) @ d - t) < 1.0]
    u = np.cross(d, [0, 0, 1.0]); u /= np.linalg.norm(u); w = np.cross(d, u)
    a_, b_ = (Q - c0) @ u, (Q - c0) @ w
    ca, cb = (a_.min() + a_.max()) / 2, (b_.min() + b_.max()) / 2
    ang = np.arctan2(b_ - cb, a_ - ca); rad = np.hypot(a_ - ca, b_ - cb)
    A = np.linspace(-np.pi, np.pi, N, endpoint=False); rr = np.full(N, np.nan)
    for i, a0 in enumerate(A):
        dd = np.abs((ang - a0 + np.pi) % (2 * np.pi) - np.pi)
        if (dd < 2.2 * np.pi / N).any():
            rr[i] = rad[dd < 2.2 * np.pi / N].max()
    ok = ~np.isnan(rr)
    rr = np.interp(np.arange(N), np.where(ok)[0], rr[ok], period=N)
    for _ in range(3):
        rr = (np.roll(rr, 1) + rr * 2 + np.roll(rr, -1)) / 4
    cen = c0 + d * t + u * ca + w * cb
    return cen + (rr + extra)[:, None] * (np.outer(np.cos(A), u) + np.outer(np.sin(A), w)), cen, d


# ================================================ bandage sarashi wrap ==
wv, wt = gk.make_shell(BF, REG, REG == 'torso', 0.55, relax_n=6, kill=lambda c: not (WRAP0 < -c[1] < WRAP1))
add(wv, wt, 1, 'torso')
for k, hb in enumerate(np.linspace(WRAP0 + 0.4, WRAP1 - 0.3, 6)):          # ridged band edges, alternately tilted
    q = wv[np.abs(-wv[:, 1] - hb) < 0.8]
    cz = (q[:, 2].min() + q[:, 2].max()) / 2; rx = np.abs(q[:, 0]).max() + 0.12; rz = (q[:, 2].max() - q[:, 2].min()) / 2 + 0.12
    a = np.linspace(0, 2 * np.pi, 48, endpoint=False)
    tilt = 0.36 * (1 if k % 2 else -1)
    ring = np.c_[rx * np.sin(a), -hb + tilt * np.sin(a), cz + rz * np.cos(a)]
    ring = gk.body_push(ring, 0.7)
    pv, pt = tube(np.vstack([ring, ring[:1]]), 0.2, 4); add(pv, pt, 1, 'torso')

# ========================================= trousers: bloused, gathered ankles ==
band = BP[(REG == 'torso') & (np.abs(BH - 39.5) < 1.5)]
wrx = np.abs(band[:, 0]).max() + 0.7; wz0, wz1 = band[:, 2].min() - 0.7, band[:, 2].max() + 0.7
wcz = (wz0 + wz1) / 2; wrz = (wz1 - wz0) / 2
rings_l = [[ellipse(0, -hh, wcz, wrx + g, wrz + g, 40) for hh, g in ((38.0, 0.0), (42, 0.9), (46, 1.8), (51, 2.6))]]
for s in (-1, 1):
    side = (REG == 'leg') & (np.sign(P0[:, 0]) == s); rr = []
    for hh, mg in ((48, 2.8), (56, 3.2), (64, 3.5), (72, 3.8), (80, 4.1), (88, 4.4), (95, 4.6), (102, 4.5), (108, 3.8),
                   (112, 2.6), (114.6, 1.6), (116.0, 1.3)):
        q = BP[side & (np.abs(BH - hh) < 1.5)]
        if hh < 84 and len(q) > 8:
            c = (q.min(0) + q.max(0)) / 2; r_ = (q.max(0) - q.min(0)) / 2
        else:
            c, rad = pk.shin_m(s, hh); r_ = np.full(3, rad)
        rr.append(ellipse(c[0] + s * min(0.8, max(hh - 60, 0) * 0.02), -hh, c[2] + 0.3, max(r_[0], 3.6) + mg, max(r_[2], 3.6) + mg * 0.92, 30))
    rings_l.append(rr)
tv, tt = gk.loft_closed_remesh(rings_l, voxel=0.5, decimate=0.06, displace=0.65)
above = -tv[:, 1] < 86; tv[above] = body_push(tv[above], 0.8)
tv = pk.push_out_of(tv, wv, wt, 0.5, -tv[:, 1] < 40.5)
add(tv, tt, 3, np.where(-tv[:, 1] < 44, 'torso', 'leg'))
# folded waistband + red drawstring with dangling ends
wb = [ellipse(0, -hh, wcz, wrx + g, wrz + g, 44) for hh, g in ((37.4, 0.5), (37.9, 1.05), (40.4, 1.15), (41.0, 0.7))]
wbv, wbf = ring_loft(wb, closed_ends=False)
pv, pt = pk.solid('Waistband', wbv, wbf, 0.35, -1); add(pv, pt, 3, 'torso')
cord = ellipse(0, -39.2, wcz, wrx + 1.5, wrz + 1.5, 40)
pv, pt = tube(np.vstack([cord, cord[:1]]), 0.22, 4); add(pv, pt, 7, 'torso')
kn = np.array([2.6, -39.4, wcz + wrz + 1.6])
pv, pt = sphere(kn, 0.5, (1, 1, 0.8), 6, 5); add(pv, pt, 7, 'torso')
for dx, ln in ((-0.4, 6.5), (0.5, 5.2)):
    e = np.array([kn, kn + [dx, -ln * 0.5, 0.3], kn + [dx * 1.4, -ln, 0.2]])
    pv, pt = tube(smooth_path(e, 1), 0.2, 4); add(pv, pt, 7, 'coat')
    pv, pt = sphere(kn + [dx * 1.4, -ln - 0.5, 0.2], 0.32, (1, 1.5, 1), 6, 4); add(pv, pt, 8, 'coat')
# ankle bandage wraps with ridges, glowing rune rings, slippers
for s in (-1, 1):
    sh = []
    cf = []                                                     # neat gathered cuff band hiding the trouser hem
    for hh, g in ((114.2, 1.75), (114.9, 2.05), (116.4, 2.0), (117.0, 1.6)):
        c, r = pk.shin_m(s, hh); cf.append(ellipse(c[0], -hh, c[2] + 0.25, r + g, (r + g) * 1.0, 30))
    v_, f_ = ring_loft(cf, closed_ends=False)
    pv, pt = pk.solid('Cuff', v_, f_, 0.3, -1); add(pv, pt, 3, 'leg')
    for hh in (116.0, 117, 119.5, 122.0, 123.6):
        c, r = pk.shin_m(s, hh); sh.append(ellipse(c[0], -hh, c[2] + 0.2, r + 0.55, (r + 0.55) * 1.05, 22))
    v_, f_ = ring_loft(sh, closed_ends=False)
    pv, pt = pk.solid('Ankle', v_, f_, 0.3, 1); add(pv, pt, 1, 'leg')
    for k, hh in enumerate((117.6, 119.6, 121.6)):
        c, r = pk.shin_m(s, hh); rg = ellipse(c[0], -hh, c[2] + 0.2, r + 0.95, (r + 0.95) * 1.05, 22)
        rg[:, 1] += 0.45 * np.sin(np.linspace(0, 2 * np.pi, 22, endpoint=False)) * (1 if k % 2 else -1)
        pv, pt = tube(np.vstack([rg, rg[:1]]), 0.16, 4); add(pv, pt, 1, 'leg')
    for hh in (116.4, 122.9):
        c, r = pk.shin_m(s, hh); rg = ellipse(c[0], -hh, c[2] + 0.2, r + 1.0, (r + 1.0) * 1.05, 26)
        pv, pt = tube(np.vstack([rg, rg[:1]]), 0.24, 5); add(pv, pt, 4, 'leg')
    shin = [ellipse(s * 13.95, -hh, 0.4, r, r * 1.04, 18) for hh, r in ((122.6, 3.95), (124.6, 4.15))]
    kv, kt = gk.loft_closed_remesh([shin, gk.foot_rings(s, 14.0, heel_top=-126.4, toe_len=12.2, scale=0.86)], voxel=0.42, decimate=0.08)
    kv[:, 1] = np.maximum(kv[:, 1], -131.0); add(kv, kt, 6, 'leg')
    zs = np.array([-5.4, -2.4, 1.5, 5.5, 9.0, 12.6]); hw = np.array([3.6, 4.0, 4.2, 4.2, 3.7, 2.4]) * 0.92
    zz_ = np.linspace(-5.4, 12.6, 16); hh_ = np.interp(zz_, zs, hw)
    ol = np.r_[np.c_[s * 14.0 + hh_, zz_], np.c_[s * 14.0 - hh_[::-1], zz_[::-1]]]
    sole = [np.c_[ol[:, 0], np.full(len(ol), yy), ol[:, 1]] for yy in (-132.0, -130.7)]
    sv_, sf_ = ring_loft(sole); add(sv_, tris_of(sf_), 1, 'leg')            # thick white kung-fu sole

# ============================= red scarf: neck wrap, knot, two streaming tails ==
ncol = BP[(REG == 'neck') & (np.abs(P0[:, 0]) < 5.2) & (BH > 0.5) & (BH < 6.5)]
czc = (ncol[:, 2].min() + ncol[:, 2].max()) / 2
rx0 = np.abs(ncol[:, 0]).max(); rz0 = (ncol[:, 2].max() - ncol[:, 2].min()) / 2
a = np.linspace(0, 2 * np.pi, 44, endpoint=False)
rows = [np.c_[(rx0 + g) * np.sin(a), np.full(44, -hh) + dip * np.cos(a), czc + 0.3 + (rz0 + g) * np.cos(a)]
        for hh, g, dip in ((0.8, 0.55, 0.3), (2.0, 1.15, 0.5), (3.6, 1.5, 0.8), (5.0, 1.55, 1.0), (6.2, 1.2, 1.1))]
sv, sf = ring_loft(rows, closed_ends=False)
sv = body_push(sv, 0.6)
pv, pt = pk.solid('ScarfWrap', sv, sf, 0.45, 1); add(pv, pt, 2, np.where(-pv[:, 1] < 3.2, 'neck', 'torso'))
fold = rows[2] * [1.04, 1, 1.04] + [0, 0, 0.012]                 # a soft fold line across the wrap
fold = body_push(fold, 1.05)
pv, pt = tube(np.vstack([fold, fold[:1]]), 0.2, 4); add(pv, pt, 2, 'torso')
K = np.array([-4.2, -4.6, czc - rz0 - 1.4])
pv, pt = sphere(K, 1.0, (1.9, 1.7, 1.5), 10, 8); add(pv, pt, 2, 'torso')
pv, pt = sphere(K + [0.9, -1.1, -0.6], 0.8, (1.4, 1.2, 1.1), 8, 6); add(pv, pt, 2, 'torso')
TAILS = (((0, 0, 0), (-1.2, -6, -3.4), (-3.4, -17, -8.0), (-4.6, -30, -11.6), (-3.6, -43, -13.6), (-5.4, -56, -14.6)), 2.7, 0.0, 1.0), \
        (((0.6, 0, 0), (1.8, -5.5, -3.0), (3.6, -15, -6.8), (3.0, -27, -9.8), (4.6, -38, -11.8), (3.6, -48, -12.8)), 2.25, 0.7, -1.0)
for ctrl, w, ph, tw in TAILS:
    C = K + np.array(ctrl, float)
    u = np.linspace(0, 1, 26); cu = np.linspace(0, 1, len(C))
    pts = np.c_[[np.interp(u, cu, C[:, j]) for j in range(3)]].T
    pts[:, 0] += 0.7 * np.sin(u * 7 + ph) * u
    pts = smooth_path(pts, 3)
    rows, edges_l, edges_r = [], [], []
    for i, p in enumerate(pts):
        tng = pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]; tng /= np.linalg.norm(tng)
        th = tw * (0.15 + 1.15 * u[i])                       # lies on the back, then twists to face sideways
        nrm = np.array([math.sin(th), 0.0, -math.cos(th)]); nrm -= tng * np.dot(nrm, tng); nrm /= np.linalg.norm(nrm)
        sd = np.cross(tng, nrm); sd /= np.linalg.norm(sd)
        ww = w * (1 - 0.3 * u[i]) * (0.55 + 0.45 * min(1, u[i] * 6))
        rows.append(np.array([p - sd * ww, p + sd * ww])); edges_l.append(p - sd * ww * 0.97); edges_r.append(p + sd * ww * 0.97)
    end, prv = pts[-1], pts[-2]; tng = (end - prv) / np.linalg.norm(end - prv)
    sd = (rows[-1][1] - rows[-1][0]) / 2
    rows.append(np.array([end - sd + tng * 3.0, end + sd + tng * 2.4]))   # swallowtail points
    V = np.vstack(rows)
    Fq = pk.strip_faces(len(rows))
    vv, ff = V, [tuple(f) for f in Fq]
    notch = len(vv); vv = np.vstack([vv, end + tng * 0.9])           # V-notch in the cut end
    ff[-1] = (2 * (len(rows) - 2), 2 * (len(rows) - 2) + 1, 2 * (len(rows) - 1) + 1, notch)
    ff.append((2 * (len(rows) - 2), notch, 2 * (len(rows) - 1)))
    pv, pt = pk.solid('ScarfTail', vv, ff, 0.24, 0); add(pv, pt, 2, np.where(-pv[:, 1] < 30, 'torso', 'coat'))
    for E in (edges_l, edges_r):                              # gold-embroidered edges
        E = smooth_path(np.array(E)[3:], 1)
        pv, pt = tube(E, 0.15, 4); add(pv, pt, 8, np.where(-pv[:, 1] < 30, 'torso', 'coat'))
    i0 = len(pts) - 6                                          # glowing lightning sigil, both faces
    p0 = pts[i0]; tng = pts[i0 + 1] - pts[i0 - 1]; tng /= np.linalg.norm(tng)
    sd = (rows[i0][1] - rows[i0][0]) / 2; nn = np.cross(sd, tng); nn /= np.linalg.norm(nn)
    zz = np.array([p0 - tng * 2.2 + sd * 0.15, p0 - tng * 0.5 + sd * 0.45, p0 - tng * 0.1 - sd * 0.25,
                   p0 + tng * 1.0 + sd * 0.1, p0 + tng * 0.8 - sd * 0.5, p0 + tng * 2.4 - sd * 0.1])
    for sg in (1, -1):
        pv, pt = tube(zz + nn * 0.22 * sg, 0.22, 4); add(pv, pt, 9, 'coat')

# ======================================= glowing lightning-rune arm bands ==
for s in (-1, 1):
    r1, _, _ = arm_ring(s, 18.0, 0.2); r2, _, _ = arm_ring(s, 25.6, 0.2)
    for r_ in (r1, r2):
        pv, pt = tube(np.vstack([r_, r_[:1]]), 0.24, 5); add(pv, pt, 4, 'arm')
    za, zb = arm_ring(s, 19.6, 0.3)[0], arm_ring(s, 24.0, 0.3)[0]
    zz = [za[i] if (i // 2) % 2 == 0 else zb[i] for i in range(0, 28, 2)]
    pv, pt = tube(np.vstack(zz + zz[:1]), 0.22, 5); add(pv, pt, 4, 'arm')

# ================================= forearm bandage wraps, fingerless gloves ==
for s in (-1, 1):
    rr = [arm_ring(s, hh, ex, 22)[0] for hh, ex in ((35.0, 0.34), (37.5, 0.3), (40.0, 0.28), (42.5, 0.3), (44.2, 0.32))]
    v_, f_ = ring_loft(rr, closed_ends=False)
    pv, pt = pk.solid('Wrap', v_, f_, 0.26, 1); add(pv, pt, 1, 'arm')
    for k, hh in enumerate((35.8, 37.6, 39.4, 41.2, 43.0)):
        r_, cen, d_ = arm_ring(s, hh, 0.62, 22)
        tilt = np.outer(np.sin(np.linspace(-np.pi, np.pi, 22, endpoint=False)), d_) * (0.5 if k % 2 else -0.5)
        pv, pt = tube(np.vstack([r_ + tilt, (r_ + tilt)[:1]]), 0.15, 4); add(pv, pt, 1, 'arm')
hand = ((REG == 'arm') & (BH > 44.6)) | ((REG == 'Thumb') & (BH < 49.5)) | ((REG == 'Finger') & (BH < 52.6))
fm = hand[BF].all(1); used = np.unique(BF[fm]); rm_ = -np.ones(len(BP), int); rm_[used] = np.arange(len(used))
add(BP[used] + BN[used] * 0.3, rm_[BF[fm]], 5, REG[used])
for s in (-1, 1):                                               # glowing ki studs over the knuckles
    k_ = (REG == 'Finger') & (np.sign(P0[:, 0]) == s) & (np.abs(BH - 51.6) < 0.9)
    q, qn = BP[k_], BN[k_]
    out = qn @ np.array([s * 1.0, 0, 0.0]); q, qn = q[out > 0.3], qn[out > 0.3]
    if len(q) < 4:
        continue
    order = np.argsort(q[:, 2])
    for grp in np.array_split(order, 4):
        p = q[grp].mean(0); n_ = qn[grp].mean(0); n_ /= np.linalg.norm(n_)
        pv, pt = sphere(p + n_ * 0.6, 0.46, (1, 1, 1), 6, 4); add(pv, pt, 4, 'Finger')


def covered_fn(V, T):
    cov = ((REG == 'torso') & (BH > WRAP0 + 0.6) & (BH < WRAP1 - 0.2)) | ((REG == 'torso') & (BH > 37.0)) | (REG == 'leg')
    cov |= (REG == 'neck') & (BH > 2.0)
    cov |= (REG == 'arm') & (BH > 35.4)
    return cov


gk.finish(OUTDIR, PARTS, BF, covered_fn, TEX=1024)
