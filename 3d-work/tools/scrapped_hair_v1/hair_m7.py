# M7 Tousled Street Flow: a wavy swept-back quiff, a crown of separate pointed
# locks, loose face strands, wavy mid-length back hair caught in a low
# street bun with a dark tie.
import sys, math, numpy as np
sys.path.insert(0, sys.path[0])
from hair_kit import Head, Style, unit, catmull, cap_mask, fall, hang, bun, wavy, wrap180, HAIR, DARK

OUT = sys.argv[1]
H = Head(sys.argv[2], female=False)
S = Style(H, seed=37)
rng = S.rng


def hairline(phi):
    a = wrap180(phi)
    return float(np.interp(a, [0, 30, 55, 75, 88, 100, 120, 150, 180], [40, 40, 31, 19, 6, -6, -32, -50, -58]))


S.cap_grid(hairline, off=0.4, tone=-0.27)
W = H.dir(178, 60)                     # crown whorl
BUN = np.array([0.0, 2.6, -8.6])       # low street bun at the nape

# under-layer bulk
for i in range(20):
    phi = rng.uniform(-170, 170); th = rng.uniform(hairline(phi) + 6, 75)
    P = S.toward(phi, th, W, [0.3, 1.1, 1.3], frac=0.85)
    S.lock(P, 2.0, thick=0.45, tone=-0.17, flow=0.0, taper=2.5, root=-0.1, shine=None)

# quiff: rises from the hairline and sweeps back in waves
for phi in np.linspace(-78, 78, 15):
    phi += rng.uniform(-3, 3)
    lift = math.cos(math.radians(phi)) ** 1.5
    P = S.toward(phi, hairline(phi) + 0.3, W, [-0.3, 1.0 + 1.3 * lift, 1.8 + 1.0 * lift, 1.6 + 0.5 * lift, 1.4],
                 bias=0.25 * lift, frac=rng.uniform(0.6, 0.85), tip_lift=rng.uniform(0.6, 1.2))
    P = wavy(S, P, 0.32, wl=rng.uniform(7.0, 9.0), phase=rng.uniform(0, 6.3), grow=0.6)
    S.lock(P, rng.uniform(1.15, 1.45), thick=0.55, tone=0.02 + rng.normal(0, 0.04), flow=0.03, flow_start=0.5, taper=1.1, belly=0.35, soft_root=0.4, root=-0.05)
for i in range(12):
    phi = rng.uniform(-60, 60)
    th = hairline(phi) + rng.uniform(4, 14)
    lift = math.cos(math.radians(phi))
    P = S.toward(phi, th, W, [0.6, 2.1 + 0.8 * lift, 2.2, 1.8], bias=0.2, frac=rng.uniform(0.45, 0.7), tip_lift=1.0)
    P = wavy(S, P, 0.3, wl=8.0, phase=rng.uniform(0, 6.3), grow=0.5)
    S.lock(P, rng.uniform(1.0, 1.3), thick=0.6, tone=0.08, flow=0.03, flow_start=0.5, taper=1.1, belly=0.35)

# crown of separate pointed locks, flaring out from the whorl
for i in range(26):
    a = rng.uniform(-180, 180)
    tip_phi = 180 + a * 0.75
    tip_th = rng.uniform(20, 42) if wrap180(tip_phi) > 60 else rng.uniform(40, 52)
    P = S.toward(178 + rng.uniform(-12, 12), 60 + rng.uniform(-5, 6), H.dir(tip_phi, tip_th), [1.0, 1.7, 1.9, 2.0],
                 tip_lift=rng.uniform(1.0, 2.0), n=14)
    P = wavy(S, P, 0.25, wl=8.0, phase=rng.uniform(0, 6.3))
    S.lock(P, rng.uniform(1.0, 1.4), thick=0.6, tone=0.04 + rng.normal(0, 0.05), flow=0.06, flow_start=0.4, taper=1.0, belly=0.4, root=-0.12)

# sides: wavy locks over the temples, ending in points above/around the ear
for s in (-1, 1):
    for k, phi in enumerate(np.linspace(62, 132, 8)):
        top = H.dir(s * (phi * 0.6 + 40), 52)
        tip = H.dir(s * (phi + 8), hairline(phi) - rng.uniform(4, 10))
        P = S.toward(s * (phi * 0.6 + 40), 52, tip, [1.0, 1.4, 1.2, 0.9], n=16, tip_lift=0.7)
        P = wavy(S, P, 0.3, wl=7.5, phase=rng.uniform(0, 6.3), grow=0.8)
        S.lock(P, 1.6, thick=0.55, tone=-0.02 + 0.05 * (k % 2), flow=0.08, flow_start=0.5, taper=1.0, belly=0.35, root=-0.15)

# back: wavy locks down to the low bun, a few escaping below it
for phi in np.linspace(118, 242, 12):
    root_th = rng.uniform(36, 55)
    over = S.toward(phi, root_th, H.dir(phi + (180 - phi) * 0.5, -48), [0.9, 1.3, 1.1], frac=0.8, n=12)
    end = BUN + np.array([(phi - 180) / 60 * 0.6, 0.6, 0.6])
    P = np.vstack([over, catmull(np.vstack([over[-2:], [end]]), 5)[5:]])
    P = wavy(S, P, 0.35, wl=7.5, phase=rng.uniform(0, 6.3), grow=1.0)
    S.lock(P, 1.55, thick=0.5, tone=-0.03 + rng.normal(0, 0.04), flow=0.04, w_profile=lambda t: (1 - 0.55 * t) * (1 + 0.25 * math.sin(math.pi * t)), root=-0.12)
for i in range(7):
    phi = rng.uniform(130, 230)
    P = S.toward(phi, hairline(phi) + rng.uniform(1, 6), H.dir(phi, hairline(phi) - 8), [-0.2, 0.6, 0.9], n=10)
    P = hang(S, P, [P[-1] + np.array([rng.normal(0, 0.8), -3.0, -1.2]), P[-1] + np.array([rng.normal(0, 1.4), -6.0, -1.6])], body_off=1.8)
    P = wavy(S, P, 0.3, wl=6.5, phase=rng.uniform(0, 6.3))
    S.lock(P, 1.25, thick=0.55, tone=-0.02, flow=0.2, flow_start=0.3, taper=1.2, belly=0.3)

# the bun: short wound locks + a dark elastic + a messy tuft
bun(S, BUN, 1.45, (0, 0.15, -1.0), turns=1.8, locks=5, tone=0.0, flatten=0.85)
S.ring(BUN + np.array([0, 0, 1.0]), (0, 0.15, -1.0), 1.25, 0.28, DARK, segs=16, rs=6)
for i in range(5):
    d = unit(np.array([rng.normal(0, 0.6), rng.uniform(0.2, 1.0), -1.0]))
    pts = [BUN, BUN + d * 1.6, BUN + d * 3.0 + np.array([0, -0.8, 0])]
    S.lock(catmull(pts, 4), 0.55, thick=0.6, tone=0.05, flow=0.15, taper=1.0, belly=0.4, up=lambda p: unit(p - BUN), root=0.0)

# loose face strands
for s, ph, ln in ((-1, 22, 1.0), (1, 30, 0.85), (1, 8, 0.7)):
    root = H.on(s * ph, hairline(ph) + 5, 1.6)
    pts = [root, root + np.array([s * 0.6, -0.2, 1.5]), root + np.array([s * 1.3, -1.8, 2.0]),
           root + np.array([s * 2.0, -4.5 * ln, 1.8]), root + np.array([s * 2.6, -7.2 * ln, 1.6])]
    P = H.push_out(catmull(pts, 5), 0.5, 0.5)
    P = wavy(S, P, 0.22, wl=6.0, phase=1.0)
    S.lock(P, 0.75, thick=0.6, tone=0.06, flow=0.05, taper=1.3, belly=0.35, root=-0.05, up=np.array([0, 0.3, 1.0]), shine=(0.2, 0.3))

S.export(OUT, 'M7')
