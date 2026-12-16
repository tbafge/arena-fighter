# F8 Celestial Fairy Loops: two silk hair loops standing on the crown, held by
# gold lotus pins with long ribbons; flowing back hair; cloud-swept side-parted
# bangs, a pearl forehead drop and long temple tendrils.
import sys, math, numpy as np
sys.path.insert(0, sys.path[0])
from hair_kit import Head, Style, unit, catmull, wavy, hang, wrap180, HAIR, GOLD, PEARL, DYE

OUT = sys.argv[1]
H = Head(sys.argv[2], female=True)
S = Style(H, seed=107)
rng = S.rng


def hairline(phi):
    a = wrap180(phi)
    return float(np.interp(a, [0, 30, 55, 75, 88, 100, 120, 150, 180], [38, 39, 30, 19, 6, -6, -32, -50, -58]))


S.cap_grid(hairline, off=0.42, tone=-0.27)
PART = 24
BASE = {s: H.on(s * 48, 58, 1.4) for s in (-1, 1)}
BASE_D = {s: unit(BASE[s] - H.c) for s in (-1, 1)}


def gathered(t):
    return (1 - 0.55 * t ** 1.3) * (1 + 0.2 * math.sin(math.pi * t))


# under-layer
for i in range(18):
    phi = rng.uniform(-170, 170); th = rng.uniform(35, 75)
    P = S.toward(phi, th, H.dir(phi, hairline(phi) - 4), [0.5, 1.0, 1.0], n=12)
    S.lock(P, 2.0, thick=0.4, tone=-0.17, flow=0.0, taper=2.0, root=-0.08, shine=None)

# hair drawn up into the loop bases from the top and the temples
for s in (-1, 1):
    for k in range(9):
        phi = s * (10 + 13 * k)
        th = max(hairline(phi) + 6, 40) if k > 1 else 60
        P = S.toward(phi, th, BASE_D[s], [0.5, 1.2, 1.2], bias=0.05)
        S.lock(P, 1.4, thick=0.55, tone=0.0 + 0.04 * (k % 2), flow=0.0, w_profile=gathered)

# the loops
for s in (-1, 1):
    b = BASE[s]
    up = unit(BASE_D[s] + np.array([0, 0.9, 0]))
    side = unit(np.cross(np.array([0, 0, 1.0]), up)) * (-s)
    side = unit(side * s * np.sign(side[0]) if side[0] != 0 else side)
    fwd = unit(np.cross(up, side))
    R = 2.9
    c = b + up * (R + 0.4) + side * 0.6
    for j in range(5):
        dz = (j - 2) * 0.48
        pts = []
        for a in np.linspace(-math.pi / 2, 3 * math.pi / 2 - 0.25, 34):
            rr = R * (1 + 0.05 * math.sin(2 * a)) - 0.12 * abs(j - 2)
            pts.append(c + side * rr * math.cos(a) + up * rr * math.sin(a) + fwd * dz * (0.6 + 0.4 * math.cos(a / 2) ** 2))
        pts = np.array(pts)
        S.lock(pts, 0.75, thick=0.6, tone=0.02 + 0.04 * (j % 2) - 0.05 * (j in (0, 4)), flow=0.02, K=34, root=-0.1,
               up=lambda p, c=c, fwd=fwd: unit(p - c - np.dot(p - c, fwd) * fwd), w_profile=lambda t: 1.0 - 0.3 * t ** 4,
               shine=(0.3, 0.5))
    # lotus pin: petals around the base, a pearl in the heart
    for k in range(8):
        a = 2 * math.pi * k / 8
        d = unit(side * math.cos(a) + fwd * math.sin(a))
        Rm = np.c_[d, up, np.cross(d, up)]
        S.sphere(b + up * 0.6 + d * 1.15 + up * 0.25, 0.9, GOLD, scale=(1.0, 0.35, 0.55), R=Rm, u=8, v=5)
    S.ring(b + up * 0.55, up, 1.35, 0.22, GOLD, segs=18, rs=5)
    S.sphere(b + up * 0.9 + fwd * 0.9, 0.42, PEARL)
    # long ribbon falling from the pin
    root = b + up * 0.3 - fwd * 1.2
    pts = [root, root + np.array([s * 1.6, -1.5, -2.2]), np.array([s * 7.4, 8.0, -11.0]), np.array([s * 7.8, -4.0, -11.2]),
           np.array([s * 8.4, -14.0, -10.6]), np.array([s * 9.2, -27.0, -9.4])]
    P = H.push_out(catmull(pts, 6), 1.8, 2.6)
    P = wavy(S, P, 0.4, wl=10, phase=s)
    S.lock(P, 0.85, thick=0.12, tone=0.0, flow=0.48, flow_start=0.15, mat=DYE, taper=6, belly=0.0, K=34, root=0.0, shine=None,
           up=lambda p, s=s: unit(np.array([s * 0.3, 0.0, -1.0])), w_profile=lambda t: 0.9 + 0.3 * t, cap_root=False)

# flowing back hair to mid-back
for i in range(34):
    phi = rng.uniform(80, 280)
    phi = phi if phi <= 180 else phi - 360
    th = rng.uniform(20, 60)
    exit_th = max(hairline(phi) - 6, -62)
    over = S.toward(phi, th, H.dir(phi, exit_th), [0.6, 1.3, 1.3], n=12)
    e = over[-1]
    sx = e[0] * 1.15
    yend = rng.uniform(-26, -18)
    pts = [np.array([sx, -2.0, min(e[2], -6.0) - 2.0]), np.array([sx * 1.1, -10.0, -9.2]), np.array([sx * 1.2 + rng.normal(0, 0.5), yend, -9.0])]
    P = hang(S, over, pts, body_off=2.2, n_per=5)
    P = wavy(S, P, 0.3, wl=9.0, phase=rng.uniform(0, 6.3))
    S.lock(P, rng.uniform(1.3, 1.6), thick=0.45, tone=-0.04 + rng.normal(0, 0.05), flow=0.42, flow_start=0.2, taper=1.8, belly=0.15, K=30,
           root=-0.12, up=lambda p: unit(p - np.array([0, p[1] + 2, 2.0])), shine=(0.08, 0.2))

# cloud-swept bangs from a side part: soft S-curves
for k in range(12):
    f = k / 11
    tip_phi = PART - 8 - 74 * f
    tip_th = hairline(tip_phi) - 14 - 10 * math.sin(math.pi * f)
    P = S.toward(PART + rng.uniform(-4, 4), 70 - 14 * f, H.dir(tip_phi, tip_th), [1.0, 1.9, 1.7, 1.2, 1.0], bias=0.2, n=18, tip_lift=0.6)
    P = wavy(S, P, 0.45, wl=7.0, phase=1.2 + f, grow=1.2)
    S.lock(P, 1.35 - 0.2 * abs(f - 0.5), thick=0.56, tone=0.04 + 0.05 * (k % 2), flow=0.03, flow_start=0.6, taper=1.05, belly=0.4,
           root=-0.12, shine=(0.2, 0.34))
for k in range(4):
    tip_phi = PART + 10 + 14 * k
    P = S.toward(PART + 3, 66 - 5 * k, H.dir(tip_phi, hairline(tip_phi) - 12), [1.0, 1.6, 1.3, 1.0], n=14, tip_lift=0.5)
    P = wavy(S, P, 0.35, wl=7.0, phase=k)
    S.lock(P, 1.2, thick=0.56, tone=0.02, flow=0.03, flow_start=0.6, taper=1.05, belly=0.4, root=-0.12)

# pearl forehead drop on a fine gold chain from the part
top = H.on(PART * 0.4, 46, 1.6)
drop = np.array([0.0, 13.0, 7.6])
chain = catmull(np.array([top, (top + drop) / 2 + np.array([0, 0.4, 0.6]), drop + np.array([0, 0.5, 0])]), 6)
chain = H.push_out(chain, 0.3, 0.3, body=False)
S.tube(chain, 0.07, GOLD, segs=5)
S.sphere(drop, 0.48, PEARL, scale=(1, 1.3, 1))
S.sphere(drop + np.array([0, 0.75, 0]), 0.18, GOLD, u=8, v=5)

# long temple tendrils
for s in (-1, 1):
    root = H.on(s * 62, hairline(62) + 2, 0.6)
    for j, (dx, w, ln) in enumerate([(0.0, 0.75, 1.0), (-0.6, 0.5, 0.85)]):
        pts = [root, root + np.array([s * 1.1, -1.6, 0.6]), np.array([s * (7.9 + dx), 7.5, 3.0]),
               np.array([s * (8.2 + dx), 0.0, 3.6]), np.array([s * (8.0 + dx), -7.0 * ln, 5.6]), np.array([s * (7.6 + dx), -13.0 * ln, 7.4])]
        P = H.push_out(catmull(pts, 6), 0.45, 1.6)
        P = wavy(S, P, 0.45, wl=6.5, phase=j * 1.4)
        S.lock(P, w, thick=0.58, tone=0.03 * j, flow=0.14, flow_start=0.3, taper=1.6, belly=0.2, root=-0.12,
               up=lambda p, s=s: unit(np.array([s * 1.0, 0, 0.6])), shine=(0.28, 0.42))

S.export(OUT, 'F8')
