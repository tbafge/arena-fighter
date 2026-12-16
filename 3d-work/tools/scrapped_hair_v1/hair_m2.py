# M2 Wuxia Half-Up Crown: the top half swept up into a topknot held by a gold
# guan crown and a transverse jade hairpin; the lower half flows down the back;
# a sleek centre-parted hairline and two long "dragon-whisker" locks.
import sys, math, numpy as np
sys.path.insert(0, sys.path[0])
from hair_kit import Head, Style, unit, catmull, cap_mask, fall, hang, bun, wrap180, GOLD, JADE, HAIR

OUT = sys.argv[1]
H = Head(sys.argv[2], female=False)
S = Style(H, seed=21)
rng = S.rng


def hairline(phi):
    a = wrap180(phi)
    return float(np.interp(a, [0, 30, 55, 75, 88, 100, 120, 150, 180], [40, 39, 30, 19, 6, -6, -32, -48, -56]))


S.cap_grid(hairline, off=0.4, tone=-0.27)

K_dir = H.dir(180, 76)
K = H.on(180, 76, 1.6)              # topknot centre
half = lambda phi: 12.0             # the half-up line (elevation) behind the ears


def gathered(t):
    return (1 - 0.6 * t ** 1.3) * (1 + 0.2 * math.sin(math.pi * t))


# --- top half: up into the knot --------------------------------------------
# under-layer
for i in range(16):
    phi = rng.uniform(-160, 160); th = rng.uniform(max(hairline(phi), half(phi)) + 4, 70)
    P = S.toward(phi, th, K_dir, [0.25, 0.7, 0.8, 1.0], bias=0.05, jit=0.03)
    S.lock(P, 1.9, thick=0.45, tone=-0.16, flow=0.0, w_profile=gathered, root=-0.1, shine=None)
# centre-parted front: locks start either side of the part and sweep out, then up
for s in (-1, 1):
    for k, phi in enumerate(np.linspace(5, 92, 11)):
        th = hairline(phi) + 0.3
        mid = H.dir(s * (phi + 22 + 0.25 * phi), th + 16)
        P = S.toward(s * phi, th, K_dir, [-0.3, 0.6, 1.0, 1.25, 1.4, 1.5], bias=0.0, jit=0.02)
        # bow the path sideways first, so the part reads clearly
        t = np.linspace(0, 1, len(P))[:, None]
        P = P + np.array([s * 1.0, 0.4, -0.3]) * np.sin(np.pi * t) * (1 - phi / 120)
        P = H.push_out(P, 0.5, 0.5, body=False)
        S.lock(P, 1.25, thick=0.55, tone=-0.01 + 0.04 * (k % 2), flow=0.0, w_profile=gathered, soft_root=0.4, root=-0.05)
    for i in range(9):
        phi = rng.uniform(8, 110)
        th = rng.uniform(hairline(phi) + 3, hairline(phi) + 22)
        P = S.toward(s * phi, th, K_dir, [0.45, 1.3, 1.6, 1.6], bias=0.04, frac=rng.uniform(0.45, 0.8), tip_lift=rng.uniform(0.5, 1.0))
        S.lock(P, rng.uniform(0.9, 1.2), thick=0.55, tone=0.04, flow=0.0, taper=1.1, belly=0.3)
# back of the crown, above the half-up line, combed up into the knot
for phi in np.linspace(105, 255, 11):
    P = S.toward(phi, half(phi) + 1.0, K_dir, [0.4, 1.1, 1.3, 1.4], bias=0.0)
    S.lock(P, 1.5, thick=0.5, tone=-0.02, flow=0.0, w_profile=gathered)
    P = S.toward(phi + 7, half(phi) + 12, K_dir, [0.6, 1.4, 1.5], frac=0.7, tip_lift=0.7)
    S.lock(P, 1.1, thick=0.55, tone=0.04, flow=0.0, taper=1.1, belly=0.3)

# --- topknot, guan crown and jade pin ----------------------------------------
kn = K + np.array([0, 0.6, 0])
bun(S, kn + np.array([0, 1.0, 0]), 1.45, (0, 1.0, 0.0), turns=2.2, locks=6, tone=-0.02, flatten=0.95)
# guan: a gold crown around the knot, taller at the front, with raised rims
def ring_pts(y, rx, rz, n=28):
    return np.array([kn + np.array([rx * math.sin(a), y + 0.7 * max(0, math.cos(a)) ** 2, rz * math.cos(a)]) for a in np.linspace(0, 2 * math.pi, n, endpoint=False)])
n = 28
rows = [(-1.5, 2.75, 2.45), (-0.9, 2.72, 2.42), (-0.1, 2.62, 2.32), (0.7, 2.48, 2.18), (1.3, 2.36, 2.06)]
verts = np.vstack([ring_pts(*r, n=n) for r in rows])
tris = []
for j in range(len(rows) - 1):
    for i in range(n):
        a0, a1, b0, b1 = j * n + i, j * n + (i + 1) % n, (j + 1) * n + i, (j + 1) * n + (i + 1) % n
        tris += [(a0, a1, b1), (a0, b1, b0), (a0, b1, a1), (a0, b0, b1)]   # double-sided
S._add(verts, tris, 0.0, 0.0, GOLD)
for r, rad in ((rows[0], 0.26), (rows[-1], 0.22), (rows[2], 0.12)):
    lo = ring_pts(r[1] and r[0], r[1] + 0.05, r[2] + 0.05, n)
    S.tube(np.vstack([lo, lo[:1]]), rad, GOLD, segs=6)
# front plaque with a jade inlay, and a small flame-shaped crest
S.sphere(kn + np.array([0, 0.5, 2.45]), 1.0, GOLD, scale=(1.0, 1.35, 0.3))
S.sphere(kn + np.array([0, 0.55, 2.72]), 0.45, JADE, scale=(1, 1.1, 0.5))
S.sphere(kn + np.array([0, 2.15, 2.15]), 0.5, GOLD, scale=(0.8, 1.4, 0.4))
# transverse jade hairpin, gold finials
pin = np.array([kn + np.array([x, 0.6, 0.1]) for x in np.linspace(-4.9, 4.9, 12)])
S.tube(pin, 0.26, JADE, segs=8)
for s in (-1, 1):
    S.sphere(kn + np.array([s * 5.15, 0.6, 0.1]), 0.45, GOLD)

# --- lower half: long hair down the back --------------------------------------
for i in range(34):
    phi = rng.uniform(96, 264)
    th = rng.uniform(hairline(phi) + 1, half(phi) + 1)
    x0 = H.on(phi, th)[0]
    over = S.toward(phi, th, H.dir(phi + (180 - phi) * 0.15, -62), [0.3, 0.9, 1.3], frac=0.75, n=10)
    yend = rng.uniform(-24, -16)
    pts = [np.array([x0 * 1.05, -1.0, -9.0]), np.array([x0 * 1.15 + rng.normal(0, 0.4), yend * 0.5, -10.0]),
           np.array([x0 * 1.25 + rng.normal(0, 0.7), yend, -10.4 + rng.normal(0, 0.4)])]
    P = hang(S, over, pts, body_off=2.4)
    S.lock(P, rng.uniform(1.1, 1.5), thick=0.5, tone=-0.04 + rng.normal(0, 0.04), flow=0.34, flow_start=0.25, taper=1.4, belly=0.2,
           up=lambda p: unit(p - np.array([0, p[1] * 0.6 + 4, 2.0])), K=24, shine=(0.08, 0.22))

# --- dragon-whisker locks ---------------------------------------------------
for s in (-1, 1):
    root = H.on(s * 62, hairline(62) + 2.0, 0.35)
    for j, (dx, ln, w) in enumerate([(0.0, 1.0, 0.85), (-0.5, 0.9, 0.55)]):
        pts = [root, root + np.array([s * 1.2, -1.4, 0.6]), np.array([s * (8.3 + dx), 7.0, 3.0]),
               np.array([s * (8.6 + dx), 0.0, 3.6]), np.array([s * (9.2 + dx), -7.0 * ln, 6.4]),
               np.array([s * (8.4 + dx), -13.5 * ln, 9.4]), np.array([s * (8.9 + dx), -18.0 * ln, 9.8])]
        P = H.push_out(catmull(pts, 5), 0.45, 1.9)
        S.lock(P, w, thick=0.55, tone=0.02 * j, flow=0.16, flow_start=0.3, taper=1.6, belly=0.25, root=-0.15,
               up=lambda p, s=s: unit(np.array([s * 0.8, 0.2, 1.0])), shine=(0.3, 0.45))

S.export(OUT, 'M2')
