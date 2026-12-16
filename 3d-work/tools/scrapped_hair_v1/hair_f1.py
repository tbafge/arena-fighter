# F1 High Ribbon Ponytail: swept diagonal bangs, an arched ahoge and long
# temple locks; the rest gathered high into a bouncy three-lock S-wave
# ponytail tied with a butterfly ribbon bow (glow colour).
import sys, math, numpy as np
sys.path.insert(0, sys.path[0])
from hair_kit import Head, Style, unit, catmull, resample, wavy, bow, wrap180, HAIR, DYE

OUT = sys.argv[1]
H = Head(sys.argv[2], female=True)
S = Style(H, seed=71)
rng = S.rng


def hairline(phi):
    a = wrap180(phi)
    return float(np.interp(a, [0, 30, 55, 75, 88, 100, 120, 150, 180], [38, 39, 30, 19, 6, -6, -32, -50, -58]))


S.cap_grid(hairline, off=0.42, tone=-0.27)
A_dir = H.dir(180, 44)
A = H.on(180, 44, 1.3)
PART = -32          # side part (phi)


def gathered(t):
    return (1 - 0.6 * t ** 1.3) * (1 + 0.22 * math.sin(math.pi * t))


# under-layer
for i in range(20):
    phi = rng.uniform(-170, 170); th = rng.uniform(hairline(phi) + 4, 72)
    P = S.toward(phi, th, A_dir, [0.3, 0.9, 1.0, 1.0], bias=0.1, jit=0.03)
    S.lock(P, 2.0, thick=0.45, tone=-0.16, flow=0.0, w_profile=gathered, root=-0.1, shine=None)

# top and sides swept up into the ponytail (behind the bangs)
for phi in np.linspace(-130, 130, 21):
    if -60 < phi < 75:
        th = 52 + 8 * math.cos(math.radians(phi))
        offs = [0.8, 1.6, 1.7, 1.4, 1.3]
    else:
        th = hairline(phi) + 0.6
        offs = [-0.25, 1.0, 1.3, 1.3, 1.3]
    P = S.toward(phi + rng.uniform(-3, 3), th, A_dir, offs, bias=0.12, jit=0.03)
    S.lock(P, 1.45, thick=0.55, tone=0.0 + rng.normal(0, 0.04), flow=0.0, w_profile=gathered, soft_root=0.4)
for i in range(24):
    phi = rng.uniform(-150, 150)
    th = rng.uniform(max(hairline(phi) + 4, 35), 72)
    P = S.toward(phi, th, A_dir, [0.9, 1.8, 1.7], frac=rng.uniform(0.45, 0.8), tip_lift=rng.uniform(0.5, 1.0), bias=0.1)
    S.lock(P, rng.uniform(1.0, 1.3), thick=0.58, tone=0.05, flow=0.0, taper=1.05, belly=0.35)
for phi in np.linspace(135, 225, 9):
    P = S.toward(phi, hairline(phi) + 0.8, A_dir, [-0.25, 0.6, 0.9, 1.2])
    S.lock(P, 1.5, thick=0.5, tone=-0.05, flow=0.0, w_profile=gathered, soft_root=0.4)

# swept diagonal bangs from the side part across the brow
for k in range(13):
    f = k / 12
    root_phi = PART + rng.uniform(-6, 6) + 10 * f
    root_th = 72 - 20 * f
    tip_phi = -14 + 78 * f
    tip_th = (hairline(tip_phi) - 22 + 10 * f ** 1.5) if f < 0.8 else hairline(tip_phi) - 16
    P = S.toward(root_phi, root_th, H.dir(tip_phi, tip_th), [1.0, 1.9, 1.8, 1.3, 1.0], bias=0.18, n=18, tip_lift=0.6)
    P = wavy(S, P, 0.15, wl=10, phase=rng.uniform(0, 6.3))
    S.lock(P, 1.35 - 0.25 * abs(f - 0.4), thick=0.58, tone=0.04 + 0.05 * (k % 2), flow=0.03, flow_start=0.6, taper=1.05,
           belly=0.4, root=-0.12, shine=(0.2, 0.34))
for k in range(5):   # short locks on the part side
    tip_phi = PART - 8 - 12 * k
    P = S.toward(PART - 4, 66 - 4 * k, H.dir(tip_phi, hairline(tip_phi) - 14), [1.0, 1.6, 1.3, 1.0], n=14, tip_lift=0.5)
    S.lock(P, 1.25, thick=0.58, tone=0.02, flow=0.03, flow_start=0.6, taper=1.05, belly=0.4, root=-0.12)

# arched ahoge on the crown
base = H.on(8, 78, 1.6)
pts = [base, base + np.array([0.2, 1.8, 1.2]), base + np.array([0.6, 3.3, 3.2]), base + np.array([1.0, 3.2, 5.2]), base + np.array([1.2, 1.8, 6.4])]
S.lock(catmull(pts, 5), 0.6, thick=0.6, tone=0.06, flow=0.1, taper=1.4, belly=0.3, up=np.array([1.0, 0, 0]), root=0.0, shine=(0.3, 0.4))

# long temple locks in front of the ears
for s, ln in ((-1, 1.0), (1, 0.8)):
    root = H.on(s * 58, hairline(58) + 2, 0.6)
    for j, (dx, w, l2) in enumerate([(0.0, 1.0, 1.0), (-0.6, 0.65, 0.85), (0.5, 0.6, 0.7)]):
        L = ln * l2
        pts = [root, root + np.array([s * 1.2, -1.5, 0.6]), np.array([s * (7.9 + dx), 8.5, 3.0]),
               np.array([s * (8.3 + dx), 2.0, 3.2]), np.array([s * (8.0 + dx), -5.0 * L, 4.6]), np.array([s * (7.6 + dx), -12.0 * L, 6.4])]
        P = H.push_out(catmull(pts, 5), 0.45, 1.4)
        P = wavy(S, P, 0.3, wl=7, phase=j)
        S.lock(P, w, thick=0.55, tone=0.03 * j, flow=0.14, flow_start=0.3, taper=1.5, belly=0.25, root=-0.15,
               up=lambda p, s=s: unit(np.array([s * 1.0, 0, 0.6])), shine=(0.28, 0.42))

# --- ponytail: three bouncy S-wave locks ---------------------------------------
axis = unit(np.array([0, 0.5, -1.0]))
for sx, ln, tone in ((-1, 0.9, -0.02), (1, 0.95, 0.0), (0, 1.05, 0.04)):
    pts = [A - axis * 0.5, A + axis * 1.6, A + np.array([0.9 * sx, 0.6, -4.2]), A + np.array([2.2 * sx, -5.5 * ln, -6.8]),
           A + np.array([-0.6 * sx + 0.8, -12.0 * ln, -6.4]), A + np.array([1.8 * sx, -19.0 * ln, -6.9]),
           A + np.array([0.6 * sx, -26.0 * ln, -5.8])]
    base = H.push_out(catmull(pts, 6), 0.5, 2.0)
    t = np.linspace(0, 1, len(base))[:, None]
    fan = np.sin(np.pi * np.clip(t * 1.15, 0, 1))
    for j in (-1.5, -0.5, 0.5, 1.5):
        Q = base + np.array([j * 0.95, 0, -0.35 * (1.5 - abs(j))]) * fan
        Q[-1] += rng.normal(0, 0.4, 3)
        S.lock(Q, 1.45, thick=0.5, tone=tone + 0.03 * j, flow=0.42, flow_start=0.15, K=30, root=-0.02,
               up=lambda p: unit(p - np.array([0, p[1] + 2, 2.0])),
               w_profile=lambda t: (0.7 + 0.55 * math.sin(math.pi * min(1, t * 1.3))) * (1 - t ** 2.2), shine=(0.06, 0.2))
# ribbon tie and butterfly bow
S.ring(A + axis * 0.7, axis, 1.45, 0.36, DYE, segs=18, rs=6)
bow(S, A + np.array([0, 1.1, -1.4]), 3.0, DYE, facing=(0, 0.35, -1.0))

S.export(OUT, 'F1')
