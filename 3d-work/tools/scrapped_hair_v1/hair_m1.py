# M1 High Warrior Tail: hair swept back from an exposed hairline into a high
# martial ponytail (gold wrap, three bladed plumes) + twin long face-locks.
import sys, math, numpy as np
sys.path.insert(0, sys.path[0])
from hair_kit import Head, Style, unit, catmull, cap_mask, GOLD, HAIR

OUT = sys.argv[1]
H = Head(sys.argv[2], female=False)
S = Style(H, seed=11)
rng = S.rng


def hairline(phi):
    a = abs(((phi + 180) % 360) - 180)
    # M-shaped: a small peak at the centre, recessed temples, sideburns in front of the ear
    return float(np.interp(a, [0, 12, 30, 48, 66, 80, 90, 100, 120, 150, 180], [39, 41.5, 43, 37, 22, 6, 2, -6, -30, -46, -54]))


S.cap_grid(hairline, off=0.4, tone=-0.27)

A_dir = H.dir(180, 47)
A = H.on(180, 47, 1.0)          # ponytail root on the crown
tail_axis = unit(np.array([0, 0.8, -1.0]))


def gathered(t):
    return (1 - 0.62 * t ** 1.3) * (1 + 0.22 * math.sin(math.pi * t))


# 1. under-layer: darker bulk so no gaps show
for i in range(22):
    phi = rng.uniform(-170, 170); th = rng.uniform(hairline(phi) + 4, 72)
    P = S.toward(phi, th, A_dir, [0.25, 0.75, 0.85, 0.8], bias=0.1, jit=0.03)
    S.lock(P, 2.0, thick=0.45, tone=-0.16, flow=0.0, w_profile=gathered, root=-0.1, shine=None)

# 2. hairline row: neat roots along the exposed hairline, gathered into the tail
for phi in np.linspace(-84, 84, 17):
    phi += rng.uniform(-2, 2)
    lift = math.cos(math.radians(phi))
    P = S.toward(phi, hairline(phi) + 0.3, A_dir, [-0.3, 0.4 + 0.25 * lift, 0.8 + 0.35 * lift, 1.05 + 0.25 * lift, 1.1, 1.0],
                 bias=0.3 - abs(phi) / 420, jit=0.03)
    S.lock(P, 1.15 + 0.15 * rng.random(), thick=0.55, tone=-0.02 + rng.normal(0, 0.04), flow=0.0, w_profile=gathered, soft_root=0.35, root=-0.06)

# 3. pointed swept locks layered over the crown and sides
for i in range(60):
    phi = rng.uniform(-150, 150)
    th = rng.uniform(hairline(phi) + 3, min(80, hairline(phi) + 34))
    frac = rng.uniform(0.4, 0.85)
    vol = 1.25 + 0.45 * math.cos(math.radians(phi)) * (th > 30)
    P = S.toward(phi, th, A_dir, [0.35, vol, vol + 0.15, vol], bias=0.22 * max(0.2, math.cos(math.radians(phi))), frac=frac,
                 tip_lift=rng.uniform(0.6, 1.2), jit=0.04)
    S.lock(P, rng.uniform(0.85, 1.25), thick=0.55, tone=0.03 + rng.normal(0, 0.04), flow=0.0, taper=1.1, belly=0.3)

# 4. sides above the ears and the nape, combed up and back into the tail
for s in (-1, 1):
    for k, phi in enumerate(np.linspace(72, 128, 7)):
        P = S.toward(s * phi, hairline(phi) + 0.8, A_dir, [-0.25, 0.75, 1.0, 1.05, 1.0], bias=0.14)
        S.lock(P, 1.3, thick=0.55, tone=-0.03 + 0.04 * (k % 2), flow=0.0, w_profile=gathered, soft_root=0.35)
for phi in np.linspace(132, 228, 9):
    P = S.toward(phi, hairline(phi) + 1.0, A_dir, [-0.25, 0.5, 0.75, 1.0], bias=0.0)
    S.lock(P, 1.5, thick=0.5, tone=-0.06, flow=0.0, w_profile=gathered)
for i in range(12):
    phi = rng.uniform(120, 240)
    P = S.toward(phi, hairline(phi) + rng.uniform(2, 14), A_dir, [0.35, 0.95, 1.1], frac=rng.uniform(0.45, 0.8), tip_lift=0.45)
    S.lock(P, 1.1, thick=0.55, tone=0.0, flow=0.0, taper=1.1, belly=0.3)

# --- the tail -------------------------------------------------------------
def tail_path(sx, end_y, end_z, rise=1.0):
    pts = [A - tail_axis * 0.6, A + tail_axis * 2.0, A + tail_axis * 3.8 + np.array([0.25 * sx, 0.6 * rise, -0.8]),
           A + np.array([1.2 * sx, 2.6 * rise, -6.8]),
           A + np.array([2.8 * sx, -2.6, -10.0 + 0.3 * abs(sx)]),
           np.array([A[0] + 4.0 * sx, end_y, end_z])]
    return H.push_out(catmull(pts, 7), 0.5, 1.6)


def plume_up(sx):
    # flat faces look away from the head; the side blades turn outward
    def f(p):
        o = unit(p - (H.c + np.array([0, -3.0, 4.0])))
        return unit(o + np.array([sx * 0.8, 0, 0]))
    return f


plumes = [(-1.0, -4.0, -13.6, 0.95, -0.03), (1.0, -4.5, -13.6, 1.0, -0.01), (0.0, -9.0, -14.2, 1.1, 0.03)]
for sx, ey, ez, rise, tone in plumes:
    base = tail_path(sx, ey, ez, rise)
    t = np.linspace(0, 1, len(base))[:, None]
    fan = np.sin(np.pi * np.clip(t * 1.2, 0, 1))
    up = plume_up(sx)
    # the blade: one wide flat lock + narrower locks layered on its back
    S.lock(base, 2.3, thick=0.2, tone=tone - 0.08, flow=0.4, flow_start=0.18, up=up, K=26, root=-0.04,
           w_profile=lambda t: (0.55 + 0.6 * math.sin(math.pi * min(1, t * 1.45))) * (1 - t ** 1.5), shine=None)
    for j in (-1.5, -0.5, 0.5, 1.5):
        Q = base.copy()
        for k in range(len(Q)):
            nrm = up(Q[k]); T = unit(base[min(k + 1, len(Q) - 1)] - base[max(k - 1, 0)])
            sd = unit(np.cross(T, nrm))
            Q[k] = base[k] + (sd * j * 0.62 + nrm * (0.3 - 0.1 * abs(j))) * fan[k, 0]
        Q[-1] += rng.normal(0, 0.3, 3) + np.array([0, abs(j) * 0.9, 0])
        S.lock(Q, 0.85, thick=0.5, tone=tone + 0.05 + 0.03 * j, flow=0.4, flow_start=0.18, up=up, K=24, root=0.0,
               w_profile=lambda t: (0.75 + 0.5 * math.sin(math.pi * min(1, t * 1.4))) * (1 - t ** 1.5), shine=(0.1, 0.28))
# short core under the wrap
for i in range(6):
    a = i / 6 * 2 * math.pi
    off = np.array([math.cos(a), 0, 0]) * 0.55 + unit(np.cross([1.0, 0, 0], tail_axis)) * math.sin(a) * 0.55
    P = catmull([A - tail_axis * 0.4 + off * 0.5, A + tail_axis * 2.4 + off, A + tail_axis * 4.2 + off * 1.5 + np.array([0, 0.5, -1.0])], 5)
    S.lock(P, 0.85, thick=0.7, tone=-0.06, flow=0.05, up=plume_up(0), w_profile=lambda t: 1 - 0.6 * t ** 2, root=0.0, shine=None)

# gold wrap: a band between two raised rings
wrap = np.array([A + tail_axis * t for t in np.linspace(0.0, 2.3, 6)])
S.tube(wrap, np.array([1.22, 1.3, 1.32, 1.32, 1.3, 1.2]), GOLD, segs=16)
for t in (0.05, 2.25):
    S.ring(A + tail_axis * t, tail_axis, 1.34, 0.22, GOLD, segs=20, rs=6)
S.ring(A + tail_axis * 1.15, tail_axis, 1.36, 0.13, GOLD, segs=20, rs=5)

# --- twin samurai face-locks ---------------------------------------------
for s in (-1, 1):
    root = H.on(s * 56, hairline(56) + 1.0, 0.3)
    for j, (dx, dz, ln, w) in enumerate([(0.0, 0.0, 1.0, 0.95), (-0.55, 0.45, 0.82, 0.62), (0.45, -0.5, 0.7, 0.55)]):
        pts = [root, root + np.array([s * 1.4, -1.0, 0.5]), np.array([s * (7.9 + dx), 9.2, 3.3 + dz]),
               np.array([s * (8.2 + dx), 3.8, 3.0 + dz]), np.array([s * (7.4 + dx), -2.2 * ln, 3.5 + dz]),
               np.array([s * (6.2 + dx), -7.0 * ln, 4.9 + dz])]
        P = H.push_out(catmull(pts, 5), 0.45, 0.8)
        S.lock(P, w, thick=0.55, tone=0.02 * j, flow=0.12, flow_start=0.3, taper=1.5, belly=0.3, root=-0.18,
               up=lambda p, s=s: unit(np.array([s * 1.0, 0, 0.7])), shine=(0.25, 0.4))

# two loose strands escaping the sweep onto the forehead
for s, ph in ((-1, 8), (1, 15)):
    root = H.on(s * ph, hairline(ph) + 3.5, 0.9)
    pts = [root, root + np.array([s * 0.4, 1.0, 1.3]), root + np.array([s * 1.2, -1.2, 2.4]),
           root + np.array([s * 2.0, -4.4, 2.0]), root + np.array([s * 1.6, -6.6, 2.3])]
    P = H.push_out(catmull(pts, 5), 0.5, 0.5)
    S.lock(P, 0.5, thick=0.6, tone=0.06, flow=0.08, taper=1.3, belly=0.35, root=-0.1, up=np.array([0, 0.3, 1.0]), shine=(0.2, 0.3))

S.export(OUT, 'M1')
