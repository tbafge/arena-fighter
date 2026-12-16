# M9 Modern Mullet Wolf-Fade: an airy centre-parted curtain fringe, faded
# sides, a layered crown, and a flared, feathered mullet at the neck; a gold
# cuff on the left ear.
import sys, math, numpy as np
sys.path.insert(0, sys.path[0])
from hair_kit import Head, Style, unit, catmull, cap_mask, hang, wavy, wrap180, HAIR, GOLD

OUT = sys.argv[1]
H = Head(sys.argv[2], female=False)
S = Style(H, seed=59)
rng = S.rng


def hairline(phi):
    a = wrap180(phi)
    return float(np.interp(a, [0, 30, 55, 75, 88, 100, 120, 150, 180], [40, 40, 31, 19, 6, -6, -32, -50, -60]))


S.cap_grid(hairline, off=0.42, tone=-0.3, edge_off=0.3, fade=0.12)
W = H.dir(180, 62)    # crown whorl

# under-layer
for i in range(18):
    phi = rng.uniform(-170, 170); th = rng.uniform(30, 75)
    P = S.toward(phi, th, H.dir(phi, hairline(phi) + 6), [0.5, 1.0, 0.9], n=12)
    S.lock(P, 1.9, thick=0.4, tone=-0.16, flow=0.0, taper=2.0, root=-0.08, shine=None)

# curtain fringe: from the centre part, falling to each side to frame the face
for s in (-1, 1):
    for k in range(9):
        f = k / 8
        root_th = 76 - 30 * f
        root = (s * 3.0, root_th) if f < 0.9 else (s * 6.0, root_th)
        tip_phi = s * (14 + 52 * f)
        tip_th = hairline(tip_phi) - 18 - 8 * (1 - f)
        P = S.toward(root[0], root[1], H.dir(tip_phi, tip_th), [0.9, 1.7, 1.4, 1.0, 1.0], bias=0.12, n=16, tip_lift=0.7)
        P = wavy(S, P, 0.2, wl=9.0, phase=rng.uniform(0, 6.3))
        S.lock(P, 1.3 - 0.2 * f, thick=0.55, tone=0.03 + 0.05 * (k % 2), flow=0.04, flow_start=0.5, taper=1.05, belly=0.4,
               root=-0.14, shine=(0.18, 0.35))
    # airy front strands, lifted off the forehead
    for k in range(3):
        tip_phi = s * (10 + 12 * k)
        P = S.toward(s * 2, 70 - 6 * k, H.dir(tip_phi, 14 - 4 * k), [1.0, 1.8, 1.6, 1.3], n=14, tip_lift=0.6)
        S.lock(P, 0.8, thick=0.6, tone=0.08, flow=0.04, flow_start=0.5, taper=1.1, belly=0.4, root=-0.1, shine=(0.2, 0.32))

# layered crown flowing back from the part
for i in range(26):
    phi = rng.uniform(-150, 150)
    sg = 1 if phi >= 0 else -1
    th = rng.uniform(45, 80)
    tip = H.dir(sg * (abs(phi) * 0.4 + 100), rng.uniform(10, 28))
    P = S.toward(sg * 3 + phi * 0.15, th, tip, [0.9, 1.6, 1.5, 1.3], n=14, tip_lift=rng.uniform(0.6, 1.2), frac=rng.uniform(0.75, 1.0))
    S.lock(P, rng.uniform(1.1, 1.4), thick=0.58, tone=0.03 + rng.normal(0, 0.05), flow=0.05, flow_start=0.5, taper=1.0, belly=0.4, root=-0.12)

# sides: short locks over the temples, ending above the faded zone
for s in (-1, 1):
    for k, phi in enumerate(np.linspace(55, 140, 8)):
        P = S.toward(s * (phi * 0.5 + 30), 58, H.dir(s * phi, hairline(phi) + 9), [1.0, 1.3, 1.0, 0.8], n=14, tip_lift=0.5)
        S.lock(P, 1.4, thick=0.55, tone=-0.02 + 0.05 * (k % 2), flow=0.04, flow_start=0.5, taper=1.0, belly=0.35, root=-0.15)

# mullet: long layered locks at the back, flaring out from the neck
for i in range(30):
    phi = rng.uniform(128, 232)
    th = rng.uniform(15, 50)
    over = S.toward(phi, th, H.dir(phi, -50), [0.9, 1.2, 1.2], n=10, frac=0.85)
    x0 = over[-1][0]
    ln = rng.uniform(0.6, 1.0)
    pts = [over[-1] + np.array([x0 * 0.1, -2.5 * ln, -1.6]), over[-1] + np.array([x0 * 0.35 + rng.normal(0, 0.4), -5.5 * ln, -3.4])]
    P = hang(S, over, pts, body_off=1.8, n_per=4)
    P = wavy(S, P, 0.22, wl=6.0, phase=rng.uniform(0, 6.3))
    S.lock(P, rng.uniform(1.15, 1.5), thick=0.55, tone=-0.02 + rng.normal(0, 0.05), flow=0.14, flow_start=0.45, taper=1.0, belly=0.35,
           up=lambda p: unit(p - np.array([0, p[1] + 3, 1.0])), shine=(0.15, 0.3))
# feathered tips around the neck sides
for s in (-1, 1):
    for k in range(5):
        phi = s * (112 + 9 * k)
        over = S.toward(phi, 20, H.dir(phi, -40), [0.9, 1.1, 1.1], n=10, frac=0.9)
        pts = [over[-1] + np.array([s * 1.2, -2.6, -0.8]), over[-1] + np.array([s * 2.4, -4.0, -1.4])]
        P = hang(S, over, pts, body_off=1.6, n_per=4)
        S.lock(P, 1.0, thick=0.55, tone=0.02, flow=0.12, flow_start=0.45, taper=1.0, belly=0.35)

# gold cuff on the left ear
ear = np.array([-7.85, 8.7, -1.8])
S.ring(ear, (0.15, 0.25, 1.0), 0.62, 0.14, GOLD, segs=16, rs=6)
S.ring(ear + np.array([0, -0.9, 0.15]), (0.15, 0.25, 1.0), 0.5, 0.12, GOLD, segs=16, rs=6)
S.sphere(ear + np.array([-0.15, -1.9, 0.2]), 0.24, GOLD)

S.export(OUT, 'M9')
