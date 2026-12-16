# F5 Double Odango Buns: all hair parted at the centre and wound up into two
# buns ringed in gold, with long thin twin tails falling from under them;
# arched centre-split bangs and wavy cheek tendrils.
import sys, math, numpy as np
sys.path.insert(0, sys.path[0])
from hair_kit import Head, Style, unit, catmull, wavy, hang, bun, wrap180, HAIR, GOLD

OUT = sys.argv[1]
H = Head(sys.argv[2], female=True)
S = Style(H, seed=95)
rng = S.rng


def hairline(phi):
    a = wrap180(phi)
    return float(np.interp(a, [0, 30, 55, 75, 88, 100, 120, 150, 180], [38, 39, 30, 19, 6, -6, -32, -50, -58]))


S.cap_grid(hairline, off=0.42, tone=-0.27)
BUN = {s: H.on(s * 62, 50, 2.6) + np.array([0, 0.6, 0]) for s in (-1, 1)}
BUN_D = {s: unit(BUN[s] - H.c) for s in (-1, 1)}


def gathered(t):
    return (1 - 0.6 * t ** 1.3) * (1 + 0.2 * math.sin(math.pi * t))


# everything combed up into the bun on its side (parted down the middle)
for s in (-1, 1):
    for i in range(12):
        phi = s * rng.uniform(5, 175); th = rng.uniform(hairline(phi) + 4, 70)
        P = S.toward(phi, th, BUN_D[s], [0.3, 0.9, 1.1], bias=0.05)
        S.lock(P, 2.0, thick=0.45, tone=-0.16, flow=0.0, w_profile=gathered, root=-0.1, shine=None)
    # top: from the centre part to the bun
    for k in range(7):
        P = S.toward(s * 2.5, 50 + 5 * k, BUN_D[s], [0.2, 1.0, 1.4], bias=0.0)
        S.lock(P, 1.35, thick=0.55, tone=0.02 + 0.04 * (k % 2), flow=0.0, w_profile=gathered)
    # sides and back: up from the hairline
    for k, phi in enumerate(np.linspace(55, 178, 13)):
        P = S.toward(s * phi, hairline(phi) + 0.6, BUN_D[s], [-0.25, 0.9, 1.3, 1.4], bias=0.1 if phi < 120 else 0.0)
        S.lock(P, 1.45, thick=0.55, tone=-0.02 + 0.05 * (k % 2), flow=0.0, w_profile=gathered, soft_root=0.4)
    for i in range(10):
        phi = s * rng.uniform(40, 175)
        P = S.toward(phi, rng.uniform(hairline(abs(phi)) + 6, 55), BUN_D[s], [0.8, 1.6, 1.5], frac=rng.uniform(0.5, 0.8), tip_lift=0.7)
        S.lock(P, 1.15, thick=0.58, tone=0.05, flow=0.0, taper=1.05, belly=0.35)

    # bun, gold rings, twin tail
    c = BUN[s]
    ax = unit(BUN_D[s] + np.array([0, 0.6, 0]))
    bun(S, c + ax * 0.6, 2.5, ax, turns=2.4, locks=8, tone=0.0, flatten=0.9, seed_phase=s)
    S.ring(c - ax * 0.55, ax, 2.85, 0.34, GOLD, segs=26, rs=6)
    S.ring(c + ax * 0.15, ax, 2.95, 0.2, GOLD, segs=26, rs=6)
    for k in range(6):   # small studs on the ring
        a = 2 * math.pi * k / 6
        u = unit(np.cross(ax, [0, 0, 1.0])); w = np.cross(ax, u)
        S.sphere(c - ax * 0.55 + (u * math.cos(a) + w * math.sin(a)) * 3.1, 0.28, GOLD, u=8, v=5)
    root = c - ax * 1.0 + np.array([s * 0.8, -1.0, -1.6])
    for j in range(4):
        dx, dz = (j - 1.5) * 0.45, rng.normal(0, 0.3)
        pts = [root, root + np.array([s * 1.6 + dx, -2.5, -1.4 + dz]), np.array([s * (7.8 + dx), 6.0, -9.0 + dz]),
               np.array([s * (8.4 + dx), -4.0, -9.6 + dz]), np.array([s * (8.8 + dx), -14.0, -9.2 + dz]),
               np.array([s * (9.0 + dx * 1.6), -24.0 + rng.normal(0, 1.0), -8.6 + dz])]
        P = H.push_out(catmull(pts, 6), 0.8, 2.2)
        P = wavy(S, P, 0.25, wl=9.0, phase=j)
        S.lock(P, 0.95, thick=0.5, tone=-0.02 + 0.03 * j, flow=0.44, flow_start=0.18, taper=2.0, belly=0.15, K=30, root=-0.05,
               up=lambda p, s=s: unit(np.array([s * 0.7, 0.0, -1.0])), shine=(0.1, 0.22))

# arched centre-split bangs: short at the middle, longer toward the temples
for s in (-1, 1):
    for k in range(8):
        f = k / 7
        tip_phi = s * (6 + 52 * f)
        tip_th = hairline(tip_phi) - 10 - 16 * math.sin(math.pi * 0.5 * f) ** 1.2
        P = S.toward(s * 3, 74 - 18 * f, H.dir(tip_phi, tip_th), [1.0, 1.7, 1.5, 1.1, 0.9], bias=0.12, n=16, tip_lift=0.5)
        S.lock(P, 1.3 - 0.1 * f, thick=0.56, tone=0.04 + 0.05 * (k % 2), flow=0.03, flow_start=0.6, taper=1.05, belly=0.4,
               root=-0.12, shine=(0.2, 0.34))

# wavy cheek tendrils
for s in (-1, 1):
    root = H.on(s * 64, hairline(64) + 1.5, 0.7)
    for j, (dx, w, ln) in enumerate([(0.0, 0.7, 1.0), (-0.5, 0.5, 0.8)]):
        pts = [root, root + np.array([s * 1.0, -1.8, 0.6]), np.array([s * (7.7 + dx), 7.5, 3.0]),
               np.array([s * (7.6 + dx), 2.0 * ln, 3.6]), np.array([s * (6.9 + dx), -3.0 * ln, 4.4])]
        P = H.push_out(catmull(pts, 6), 0.45, 1.0)
        P = wavy(S, P, 0.55, wl=4.5, phase=j * 1.7)
        S.lock(P, w, thick=0.6, tone=0.03 * j, flow=0.1, flow_start=0.3, taper=1.5, belly=0.25, root=-0.12,
               up=lambda p, s=s: unit(np.array([s * 1.0, 0, 0.6])), shine=(0.3, 0.45))

S.export(OUT, 'F5')
