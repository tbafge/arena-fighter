# F9 Asymmetric Cyber-Pixie: a layered pixie crown with sharp diagonal
# slash-bangs; one side shaved with etched bars, a feathered undercut nape;
# on the other side a long temple lock and a long braid, both clipped with
# neon (glow colour) clips.
import sys, math, numpy as np
sys.path.insert(0, sys.path[0])
from hair_kit import Head, Style, unit, catmull, resample, wavy, hang, wrap180, HAIR, DYE, GOLD

OUT = sys.argv[1]
H = Head(sys.argv[2], female=True)
S = Style(H, seed=119)
rng = S.rng
SH = 1            # shaved side (+x)


def hairline(phi):
    a = wrap180(phi)
    return float(np.interp(a, [0, 30, 55, 75, 88, 100, 120, 150, 180], [38, 39, 30, 19, 6, -6, -32, -50, -58]))


def long_line(phi):
    """lower edge of the longer top layer: high on the shaved side"""
    if phi * SH > 40:
        return 34.0 + 4 * math.sin(math.radians(min(180, abs(phi))))
    if wrap180(phi) > 120:
        return 6.0
    return hairline(phi)


def etched(phi, th):
    # two shaved bars on the side above the ear
    if phi * SH < 60 or phi * SH > 130:
        return 0.0
    return 0.16 * (abs(th - 17) < 1.2) + 0.16 * (abs(th - 22) < 1.2) if 70 < phi * SH < 120 else 0.0


S.cap_grid(hairline, off=0.4, tone=-0.3, edge_off=0.3, fade=0.12, dphi=3.0, rows=18, tone_fn=etched)
W = H.dir(-150, 66)

# under-layer over the long section
for i in range(16):
    phi = rng.uniform(-170, 170)
    if phi * SH > 50:
        continue
    th = rng.uniform(max(long_line(phi) + 4, 30), 76)
    P = S.toward(phi, th, H.dir(phi, long_line(phi) - 2), [0.5, 0.9, 0.8], n=12)
    S.lock(P, 1.9, thick=0.4, tone=-0.17, flow=0.0, taper=2.0, root=-0.08, shine=None)

# layered pixie crown: pointed locks flowing from the whorl toward the long side
for i in range(34):
    a = rng.uniform(-180, 180)
    tip_phi = -150 + a * 0.85
    lo = long_line(tip_phi)
    tip_th = rng.uniform(lo - 6, lo + 6) if tip_phi * SH < 40 else rng.uniform(34, 44)
    P = S.toward(-150 + rng.uniform(-14, 14), 66 + rng.uniform(-5, 5), H.dir(tip_phi, tip_th), [1.0, 1.6, 1.6, 1.4],
                 n=14, tip_lift=rng.uniform(0.6, 1.3))
    S.lock(P, rng.uniform(1.05, 1.4), thick=0.6, tone=0.03 + rng.normal(0, 0.05), flow=0.06, flow_start=0.5, taper=1.0, belly=0.4, root=-0.12)
# the long side over the ear
for k, phi in enumerate(np.linspace(-58, -140, 8)):
    P = S.toward(phi * 0.6 - 30, 60, H.dir(phi, hairline(phi) - 8), [1.0, 1.5, 1.2, 0.9], n=14, tip_lift=0.5)
    S.lock(P, 1.45, thick=0.55, tone=-0.02 + 0.05 * (k % 2), flow=0.06, flow_start=0.5, taper=1.0, belly=0.35, root=-0.14)
# feathered nape: short points over the undercut
for k, phi in enumerate(np.linspace(130, 230, 10)):
    phi = phi if phi <= 180 else phi - 360
    P = S.toward(phi, 34, H.dir(phi, -6 + rng.uniform(-4, 4)), [1.0, 1.1, 0.9], n=12, tip_lift=0.4)
    S.lock(P, 1.25, thick=0.55, tone=0.0 + 0.04 * (k % 2), flow=0.05, flow_start=0.5, taper=0.9, belly=0.4)
# top edge over the shaved side: locks combed over, ending in points
for k, phi in enumerate(np.linspace(45, 150, 8)):
    P = S.toward(SH * phi * 0.5, 66, H.dir(SH * phi, long_line(SH * phi) - 4), [1.0, 1.4, 1.1, 0.8], n=13, tip_lift=0.6)
    S.lock(P, 1.3, thick=0.55, tone=0.04 * (k % 2), flow=0.04, flow_start=0.5, taper=1.0, belly=0.4)

# sharp diagonal slash-bangs (high on the shaved side, long on the other)
for k in range(11):
    f = k / 10
    tip_phi = SH * (48 - 96 * f)
    tip_th = hairline(tip_phi) - 4 - 24 * f
    P = S.toward(SH * (20 - 10 * f), 70 - 8 * f, H.dir(tip_phi, tip_th), [1.0, 1.8, 1.6, 1.1, 0.9], bias=0.15, n=16, tip_lift=0.7)
    S.lock(P, 1.3 - 0.2 * f, thick=0.6, tone=0.05 + 0.05 * (k % 2), flow=0.03, flow_start=0.6, taper=0.85, belly=0.45, root=-0.12,
           shine=(0.2, 0.34))


def clip(P, t, size=0.6):
    """neon clip around a lock at fraction t"""
    k = int(t * (len(P) - 1))
    d = unit(P[min(k + 1, len(P) - 1)] - P[max(k - 1, 0)])
    S.ring(P[k], d, size, 0.2, DYE, segs=10, rs=4)
    S.tube(np.array([P[k] - d * 0.45, P[k] + d * 0.45]), size * 0.95, DYE, segs=8)


# long temple lock with two neon clips (long side)
s = -SH
root = H.on(s * 60, hairline(60) + 2, 0.6)
pts = [root, root + np.array([s * 1.1, -1.6, 0.6]), np.array([s * 8.0, 7.5, 3.0]), np.array([s * 8.3, 0.0, 3.6]),
       np.array([s * 8.1, -7.0, 5.4]), np.array([s * 7.8, -13.0, 7.0])]
P = H.push_out(catmull(pts, 6), 0.45, 1.6)
S.lock(P, 0.95, thick=0.55, tone=0.04, flow=0.14, flow_start=0.3, taper=2.0, belly=0.15, root=-0.12, K=24,
       up=np.array([s * 1.0, 0, 0.6]), shine=(0.28, 0.42))
P = resample(P, 40)
clip(P, 0.55, 0.62); clip(P, 0.75, 0.52)
S.sphere(P[-1] + np.array([0, -0.4, 0.1]), 0.32, DYE, scale=(1, 1.6, 1))

# long braided cyber-lock behind the ear on the long side, neon clips
root = H.on(s * 125, 2, 1.0)
pts = [root, np.array([s * 7.2, 1.0, -6.8]), np.array([s * 8.0, -6.0, -8.4]), np.array([s * 8.2, -14.0, -9.0]), np.array([s * 8.0, -21.0, -8.4])]
P = H.push_out(catmull(pts, 8), 0.8, 2.0)
S.braid(P, 1.0, tone=0.02, flow=0.3, pitch=2.0, up=np.array([s * 1.0, 0, 0]), reg=None)
P = resample(P, 50)
for t in (0.3, 0.55, 0.8):
    clip(P, t, 0.8)
S.sphere(P[-1] + np.array([0, -0.6, 0]), 0.45, DYE, scale=(1, 1.7, 1))

S.export(OUT, 'F9')
