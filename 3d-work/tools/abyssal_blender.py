# Abyssal Dragon Sovereign (male gacha outfit 13) - premium Blender build on the sculpted male body.
# Fitted dark high-neck shirt (muscles show) under an open sleeveless dragon-scale war-coat:
# violet-lined lapels with gold piping and glowing violet runes, a flared standing collar
# with a gold rim; split coat tails (violet lining, gold + violet hem bands) that sway;
# wide violet sash with a sculpted gold dragon-head buckle (glowing eyes, horns, fangs)
# and a hanging sash end; one dragon-scale pauldron crowned by a small gold dragon head;
# rune bracers; scale greaves over dark trousers and boots. (The spectral dragon and the
# abyssal aura rings behind him are drawn by the game's gacha backdrop in 3D mode.)
# usage: bvenv/bin/python abyssal_blender.py base0.npz buff.npz OUTDIR
import sys, os, math, numpy as np, bpy
sys.path.insert(0, os.path.dirname(__file__))
import garment_kit as gk
from garment_kit import link, evaluate, tris_of, add, body_push, ring_loft, ellipse, tube, sphere, boundary_loops, smooth_path
import premium_kit as pk

BASE, MORPH, OUTDIR = sys.argv[-3:]
os.makedirs(OUTDIR, exist_ok=True)
b = np.load(BASE, allow_pickle=True); mo = np.load(MORPH)
BP, BN, REG, BF = mo['p'], mo['n'], b['reg'], b['faces'].astype(int)
P0 = b['p']; BH = -P0[:, 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
gk.setup(bpy.context.scene, BP, BN)
PARTS = {1: (29, 'shirt'), 2: (24, 'coat'), 3: (25, 'lining'), 4: (14, 'gold'), 5: (15, 'rune'), 6: (25, 'sash'),
         7: (26, 'trousers'), 8: (27, 'boots'), 9: (24, 'scales'), 10: (24, 'goldpaint')}
neck_cover = (REG == 'neck') & ((BH > 5) | (np.abs(P0[:, 0]) > 4.5))


def open_w(h_):
    return np.interp(h_, [0.0, 6.0, 14.0, 24.0, 34.0, 40.0], [4.2, 5.6, 6.0, 5.2, 4.6, 5.0])


# ================================================================ shirt ==
cap = (REG == 'arm') & (BH < 18.0)
ARM_X = lambda h_: 12.6 + 0.0 * h_
shirt_mask = (REG == 'torso') | neck_cover | ((REG == 'neck') & (BH > 2.0)) | cap
sv, st = gk.make_shell(BF, REG, shirt_mask, 0.45, relax_n=4, kill=lambda c: -c[1] > 41.0 or abs(c[0]) > ARM_X(-c[1]) - 0.3)
add(sv, st, 1, np.where(-sv[:, 1] < 4, 'neck', 'torso'))

# ============================================================== trousers ==
band = BP[(REG == 'torso') & (np.abs(BH - 38) < 1.5)]
wrx = np.abs(band[:, 0]).max() + 0.6; wz0, wz1 = band[:, 2].min() - 0.6, band[:, 2].max() + 0.6
wcz = (wz0 + wz1) / 2; wrz = (wz1 - wz0) / 2
rings_l = [[ellipse(0, -hh, wcz, wrx + g, wrz + g, 36) for hh, g in ((36.5, 0.0), (41, 0.45), (45, 0.8), (50, 1.0))]]
for s in (-1, 1):
    side = (REG == 'leg') & (np.sign(P0[:, 0]) == s); rr = []
    for hh, mg in ((47, 1.4), (55, 1.3), (64, 1.2), (72, 1.1), (80, 1.0), (88, 0.95), (96, 0.9), (104, 0.85), (112, 0.8), (118, 0.8)):
        q = BP[side & (np.abs(BH - hh) < 1.5)]
        if hh < 89 and len(q) > 8:
            c = (q.min(0) + q.max(0)) / 2; r_ = (q.max(0) - q.min(0)) / 2
        else:
            c, rad = pk.shin_m(s, hh); r_ = np.full(3, rad)
        rr.append(ellipse(c[0], -hh, c[2] + 0.2, max(r_[0], 3.7) + mg, max(r_[2], 3.7) + mg, 26))
    rings_l.append(rr)
tv, tt = gk.loft_closed_remesh(rings_l, voxel=0.5, decimate=0.045)
above = -tv[:, 1] < 88.5; tv[above] = body_push(tv[above], 0.5)
add(tv, tt, 7, np.where(-tv[:, 1] < 44, 'torso', 'leg'))

# ======================================== open sleeveless dragon-scale coat ==
def coat_kill(c):
    h_ = -c[1]
    if h_ > 41.5 or abs(c[0]) > ARM_X(h_) + 0.4:
        return True
    return c[2] > 0.3 and h_ > 0.8 and abs(c[0]) < open_w(h_)


cv, ct = gk.make_shell(BF, REG, (REG == 'torso') | neck_cover | cap, 1.45, relax_n=12, kill=coat_kill)
cv = pk.push_out_of(cv, sv, st, 0.7, np.ones(len(cv), bool))
add(cv, ct, 9, 'torso')
coat = pk.Surface(cv, ct)
# lapels: violet lining folded out along the opening, gold piping on the edge, glowing rune
for s in (-1, 1):
    hs = np.arange(2.5, 40.6, 0.6)
    grid = []
    for hh in hs:
        w = np.interp(hh, [2.5, 8.0, 18.0, 30.0, 40.6], [1.6, 2.4, 2.0, 1.4, 1.2])
        row = []
        for k, x_ in enumerate(s * (open_w(hh) + 0.1 + np.linspace(0, w, 4))):
            p = coat.at(x_, hh, 0.32 + 0.06 * k)
            row.append(p if p is not None else (row[-1] if row else np.array([x_, -hh, 7.0])))
        row = np.array(row); row[0] = row[0] + np.array([-s * 0.25, 0, -0.08])
        grid.append(row)
    G = np.array(grid); R_, C_ = G.shape[:2]
    ff = pk.grid_faces(R_, C_)
    if s < 0:
        ff = [f[::-1] for f in ff]
    pv, pt = pk.solid('Lapel', G.reshape(-1, 3), ff, 0.25); add(pv, pt, 3, 'torso')
    pv, pt = tube(smooth_path(G[:, 0] + np.array([0, 0, 0.12]), 2), 0.17, 4); add(pv, pt, 4, 'torso')
    pv, pt = tube(smooth_path(G[:, -1] + np.array([0, 0, 0.1]), 2), 0.13, 4); add(pv, pt, 4, 'torso')
    # glowing zig-zag rune on the coat panel
    zx = s * np.array([8.6, 7.2, 8.8, 7.4, 9.0, 7.6]); zh = np.array([8.0, 11.0, 14.0, 17.0, 20.0, 23.0])
    rune = pk.project_path(coat, list(zip(zx, zh)), 0.28, smooth=0)
    if len(rune) > 2:
        pv, pt = tube(rune, 0.17, 4); add(pv, pt, 5, 'torso')
# gold piping round the armholes and the coat hem
for loop in boundary_loops(ct):
    L = cv[loop]
    if np.ptp(L[:, 0]) > 25 or (np.mean(L[:, 2]) < 2 and -L[:, 1].mean() > 30):
        pv, pt = tube(smooth_path(np.vstack([L, L[:1]]), 3), 0.18, 4); add(pv, pt, 4, 'torso')
    elif np.abs(L[:, 0]).mean() > 7 and -L[:, 1].mean() < 30:
        pv, pt = tube(smooth_path(np.vstack([L, L[:1]]), 3), 0.18, 4); add(pv, pt, 4, 'torso')

# flared standing collar behind the neck
ncol = BP[(REG == 'neck') & (np.abs(P0[:, 0]) < 5.2) & (BH > 0.5) & (BH < 6)]
czc = (ncol[:, 2].min() + ncol[:, 2].max()) / 2
rx0 = np.abs(ncol[:, 0]).max() + 1.9; rz0 = (ncol[:, 2].max() - ncol[:, 2].min()) / 2 + 1.9
ang = np.linspace(np.radians(62), np.radians(298), 36)
rows = [np.c_[rx0 * sc * np.sin(ang), np.full(36, -hh), czc + rz0 * sc * np.cos(ang)] for hh, sc in ((6.4, 1.02), (2.0, 1.1), (-2.6, 1.32))]
gv, gf = ring_loft(rows, closed_ends=False)
gf = [f for f in gf if max(f) - min(f) < 40]
pv, pt = pk.solid('Collar', gv, gf, 0.4, 1); add(pv, pt, 2, 'neck')
pv, pt = tube(rows[-1] * np.array([1.01, 1, 1]) + np.array([0, 0.1, 0]), 0.2, 4); add(pv, pt, 4, 'neck')
lin = [np.c_[rx0 * sc * np.sin(ang), np.full(36, -hh), czc + rz0 * sc * np.cos(ang)] for hh, sc in ((5.8, 0.98), (2.0, 1.06), (-2.2, 1.27))]
lv, lf = ring_loft(lin, closed_ends=False); lf = [f for f in lf if max(f) - min(f) < 40]
pv, pt = pk.solid('CollarLining', lv, lf, 0.2, -1); add(pv, pt, 3, 'neck')

# ========================================================= split coat tails ==
cz0, crx, crz = wcz, wrx + 1.6, wrz + 1.6
HS = np.linspace(39.5, 90.0, 22)
for s in (-1, 1):
    G, Gi = [], []
    for hh in HS:
        t_ = (hh - 39.5) / 50.5
        a0, a1 = 0.62, math.pi - 0.09                     # from the side seam round to the centre-back split
        aa = np.linspace(a0, a1, 15) * s
        rx = crx + 1.2 + 5.2 * t_ ** 1.2; rz = crz + 1.0 + 4.4 * t_ ** 1.2
        wv = 1 + 0.04 * np.cos(10 * aa) * t_
        G.append(np.c_[rx * wv * np.sin(aa), np.full(15, -hh), cz0 + rz * wv * np.cos(aa)])
        Gi.append(np.c_[(rx - 0.32) * wv * np.sin(aa), np.full(15, -hh), cz0 + (rz - 0.32) * wv * np.cos(aa)])
    G, Gi = np.array(G), np.array(Gi)
    reg = lambda V: np.where(-V[:, 1] < 41, 'torso', 'coat')
    pv, pt = pk.solid('Tail', G.reshape(-1, 3), pk.grid_faces(len(HS), 15), 0.3); add(pv, pt, 9, reg(pv))
    pv, pt = pk.solid('TailLining', Gi.reshape(-1, 3), pk.grid_faces(len(HS), 15), 0.15); add(pv, pt, 3, reg(pv))
    hem = G[-1]
    pv, pt = tube(hem + np.array([0, 0.25, 0]), 0.22, 4); add(pv, pt, 4, 'coat')
    pv, pt = tube(hem + np.array([0, 1.1, 0]) + (hem - np.array([0, hem[0, 1], cz0])) * 0.01, 0.3, 4); add(pv, pt, 3, 'coat')
    for col in (0, 14):
        e = G[:, col]
        pv, pt = tube(smooth_path(e, 1) * np.array([1.01, 1, 1]), 0.16, 4); add(pv, pt, 4, 'coat')

# ================================== violet sash + gold dragon-head buckle ==
sash = [ellipse(0, -hh, wcz, wrx + g, wrz + g, 48) for hh, g in ((35.4, 1.0), (35.9, 1.7), (40.6, 1.85), (41.2, 1.2))]
sv2, sf2 = ring_loft(sash, closed_ends=False)
pv, pt = pk.solid('Sash', sv2, sf2, 0.4, -1); add(pv, pt, 6, 'torso')
for e in (sash[1], sash[2]):
    c_ = e.mean(0); e2 = c_ + (e - c_) * 1.02
    pv, pt = tube(np.vstack([e2, e2[:1]]), 0.14, 4); add(pv, pt, 4, 'torso')
fz = wcz + wrz + 1.85 + 0.35
bc = np.array([0.4, -38.2, fz])
hexo = np.array([[-2.6, 0.2], [-1.6, 2.6], [1.6, 2.6], [2.6, 0.2], [1.5, -2.6], [-1.5, -2.6]])
pk.gem(bc, (0, 0.05, 1), np.array([0, 1.0, 0]), hexo / 2.6, 2.6, 0.5, 10, 'torso', 4, 0.22)
# sculpted head on the plate: snout, brow ridges, horns, glowing eyes, fangs
head_c = bc + np.array([0, 0.2, 0.7])
pv, pt = sphere(head_c + np.array([0, -0.4, 0.3]), 1.0, (1.25, 1.05, 0.75), 10, 7); add(pv, pt, 4, 'torso')
pv, pt = sphere(head_c + np.array([0, -1.5, 0.75]), 1.0, (0.85, 0.6, 0.6), 8, 6); add(pv, pt, 4, 'torso')
for sg in (-1, 1):
    pv, pt = sphere(head_c + np.array([sg * 0.75, 0.25, 0.85]), 0.3, (1.3, 0.8, 0.6), 6, 4); add(pv, pt, 5, 'torso')
    horn = np.array([head_c + [sg * 0.9, 0.6, 0.2], head_c + [sg * 2.0, 1.8, -0.1], head_c + [sg * 2.4, 3.2, -0.5]])
    pv, pt = tube(smooth_path(horn, 1), 0.28, 4); add(pv, pt, 4, 'torso')
    pv, pt = tube(np.array([head_c + [sg * 0.35, -1.9, 0.9], head_c + [sg * 0.3, -2.6, 0.95]]), 0.12, 3); add(pv, pt, 4, 'torso')
# hanging sash end (right hip) with a gold tip
se = np.array([wrx + 1.4, -40.0, wcz + 2.2])
tp = np.array([se, se + [0.7, -6, 0.2], se + [0.9, -12, 0.3], se + [0.6, -17, 0.2]])
tp = smooth_path(np.array([np.interp(np.linspace(0, 1, 10), np.linspace(0, 1, 4), tp[:, j]) for j in range(3)]).T, 1)
rows = [np.array([q + [0.1, 0, -1.3], q + [0.3, 0, 1.3]]) for q in tp]
pv, pt = pk.solid('SashEnd', np.vstack(rows), pk.strip_faces(len(rows)), 0.2); add(pv, pt, 6, 'coat')
pv, pt = tube(np.array([tp[-1] + [0.25, 0.4, -1.4], tp[-1] + [0.25, 0.4, 1.4]]), 0.3, 4); add(pv, pt, 4, 'coat')

# ======================================= dragon-scale pauldron (left shoulder) ==
# three overlapping lames shaped on the real deltoid (body-offset shells, inner side cut
# away), each rimmed in gold; a gold dragon head sits on the top lame
s = 1
armS = (REG == 'arm') & (np.sign(P0[:, 0]) == s)
lames = []
for i, (h0, h1, off) in enumerate(((8.2, 14.6, 1.5), (11.6, 17.4, 1.12), (14.8, 20.2, 0.76))):
    def inner(c, h0=h0, i=i):
        hh = -c[1]
        if i == 0 and hh < 11.0:                 # the top lame caps the shoulder and overlaps the coat
            return False
        q = BP[armS & (np.abs(BH - hh) < 1.2)]
        if len(q) < 4:
            return True
        xm = (q[:, 0].min() + q[:, 0].max()) / 2
        return s * c[0] < s * xm - 0.25 * (q[:, 0].max() - q[:, 0].min()) or not (h0 + 0.2 < hh)
    msk = armS & (BH > h0) & (BH < h1)
    if i == 0:
        msk = msk | ((REG == 'torso') & (s * P0[:, 0] > 9.6) & (BH < 10.5))
    lv, lt = gk.make_shell(BF, REG, msk, off, relax_n=3, rounds=2, kill=inner)
    if i == 0:
        lv = pk.push_out_of(lv, cv, ct, 0.45, np.ones(len(lv), bool), reach=3.0)
    add(lv, lt, 9, 'arm'); lames.append((lv, lt))
    for L in gk.boundary_loops(lt):
        if len(L) > 8:
            pv, pt = tube(smooth_path(np.vstack([lv[L], lv[L[:1]]]), 2), 0.2, 4); add(pv, pt, 4, 'arm')
# gold dragon head on top of the first lame, looking outward, glowing eyes
lv, lt = lames[0]
outv = np.array([s * 0.9, 0.35, 0.15]); outv /= np.linalg.norm(outv)
ti = np.argmax(lv @ np.array([s * 0.55, 0.8, 0.1]))
vn_ = pk.vnormals(lv, lt)[ti]
top = lv[ti] + vn_ * 0.9
ax1 = np.cross(np.array([0, 0, 1.0]), outv); ax1 /= np.linalg.norm(ax1); fw = np.cross(outv, ax1)
pv, pt = sphere(top, 1.0, (1.15, 0.9, 1.0), 10, 7); add(pv, pt, 4, 'arm')
pv, pt = sphere(top + outv * 1.35 - ax1 * 0.3, 1.0, (0.9, 0.58, 0.62), 8, 6); add(pv, pt, 4, 'arm')
for sg in (-1, 1):
    pv, pt = sphere(top + outv * 0.6 + ax1 * 0.35 + fw * sg * 0.62, 0.27, (1, 1, 1), 5, 4); add(pv, pt, 5, 'arm')
    horn = np.array([top - outv * 0.2 + ax1 * 0.5 + fw * sg * 0.5, top - outv * 1.2 + ax1 * 1.3 + fw * sg * 0.85, top - outv * 2.4 + ax1 * 1.5 + fw * sg * 0.95])
    pv, pt = tube(smooth_path(horn, 1), 0.24, 4); add(pv, pt, 4, 'arm')
    pv, pt = tube(np.array([top + outv * 1.9 - ax1 * 0.5 + fw * sg * 0.3, top + outv * 2.0 - ax1 * 1.05 + fw * sg * 0.3]), 0.1, 3); add(pv, pt, 4, 'arm')

# ================================================ rune bracers ==
for s in (-1, 1):
    rr = [pk.arm_section(BP, BH, REG, s, hh, ex, N=20, h0=30, h1=46, sign_src=P0)[0] for hh, ex in ((36.0, 1.0), (38.6, 0.8), (41.6, 0.72), (44.6, 0.72))]
    v_, f_ = ring_loft(rr, closed_ends=False)
    pv, pt = pk.solid('Bracer', v_, f_, 0.35, 1); add(pv, pt, 9, 'arm')
    for r_ in (rr[0], rr[-1]):
        c = r_.mean(0); r2 = c + (r_ - c) * 1.07
        pv, pt = tube(np.vstack([r2, r2[:1]]), 0.24, 4); add(pv, pt, 4, 'arm')
    c1, c2 = rr[0].mean(0), rr[-1].mean(0)
    out = rr[1][np.argmax((rr[1] - rr[1].mean(0)) @ np.array([s * 1.0, 0, 0.5]))] - rr[1].mean(0); out /= np.linalg.norm(out)
    zig = [c1 + (c2 - c1) * t_ + out * (np.linalg.norm(rr[1][0] - rr[1].mean(0)) + 0.55) + np.cross(c2 - c1, out) / np.linalg.norm(c2 - c1) * (0.6 if k_ % 2 else -0.6)
           for k_, t_ in enumerate(np.linspace(0.12, 0.88, 6))]
    pv, pt = tube(np.array(zig), 0.15, 4); add(pv, pt, 5, 'arm')

# ======================================== scale greaves + boots ==
for s in (-1, 1):
    br = []
    for hh in (86.0, 92, 98, 104, 110, 116, 121.5):
        c, r_ = pk.shin_m(s, hh)
        if hh < 89:
            q = BP[(REG == 'leg') & (np.sign(P0[:, 0]) == s) & (np.abs(BH - hh) < 1.2)]
            c = (q.min(0) + q.max(0)) / 2; r_ = max((q.max(0) - q.min(0))[[0, 2]].max() / 2, 4.6)
        br.append((hh, c, r_ + 1.25))
    shin = [ellipse(c[0], -hh, c[2] + 0.2, r_ * 0.92, r_, 22) for hh, c, r_ in br if hh > 112] + \
           [ellipse(s * 13.95, -hh, 0.4, r, r * 1.04, 22) for hh, r in ((123, 4.0), (125.5, 4.3))]
    kv, kt = gk.loft_closed_remesh([shin, gk.foot_rings(s, 14.0, heel_top=-124.8, toe_len=12.8, scale=0.9)], voxel=0.42, decimate=0.08)
    kv[:, 1] = np.maximum(kv[:, 1], -132.0); add(kv, kt, 8, 'leg')
    grid = []
    for hh, c, r_ in br[1:]:
        span = np.interp(hh, [92, 104, 121.5], [1.2, 1.1, 0.85])
        aa = np.linspace(-span, span, 11)
        grid.append(np.c_[c[0] + (r_ + 0.2) * 0.92 * np.sin(aa), np.full(11, -hh), c[2] + 0.2 + (r_ + 0.2) * np.cos(aa)])
    grid = np.array(grid); R_, C_ = grid.shape[:2]
    pv, pt = pk.solid('Greave', grid.reshape(-1, 3), pk.grid_faces(R_, C_), 0.4, -1); add(pv, pt, 9, 'leg')
    edge = np.vstack([grid[:, 0], grid[-1, 1:], grid[::-1, -1][1:], grid[0, ::-1][1:]])
    pv, pt = tube(smooth_path(edge, 1), 0.2, 4); add(pv, pt, 4, 'leg')
    mid = grid[:, C_ // 2] + np.array([0, 0, 0.55])
    zig = np.array([mid[i] + np.array([(0.7 if i % 2 else -0.7), 0, 0]) for i in range(1, len(mid) - 1)])
    pv, pt = tube(zig, 0.15, 4); add(pv, pt, 5, 'leg')


def covered_fn(V, T):
    cov = (REG == 'torso') | neck_cover | ((REG == 'neck') & (BH > 2.4)) | (REG == 'leg')
    cov |= cap & (np.abs(P0[:, 0]) < ARM_X(0) - 0.8)
    return cov


gk.finish(OUTDIR, PARTS, BF, covered_fn, TEX=1024)
