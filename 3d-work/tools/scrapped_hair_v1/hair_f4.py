# F4 Empress Waist-Silk: very long straight hair to the waist with silk
# ribbons woven in, centre-parted curtain bangs, a huadian gem on the brow,
# braided loops from the temples pinned at the back with a gold hairpin.
import sys, math, numpy as np
sys.path.insert(0, sys.path[0])
from hair_kit import Head, Style, unit, catmull, resample, wavy, hang, wrap180, HAIR, GOLD, DYE, PEARL

OUT = sys.argv[1]
H = Head(sys.argv[2], female=True)
S = Style(H, seed=83)
rng = S.rng


def hairline(phi):
    a = wrap180(phi)
    return float(np.interp(a, [0, 30, 55, 75, 88, 100, 120, 150, 180], [38, 39, 30, 19, 6, -6, -32, -50, -58]))


S.cap_grid(hairline, off=0.42, tone=-0.27)
PIN = H.on(180, 18, 2.4)        # where the temple braids meet at the back

# under-layer
for i in range(18):
    phi = rng.uniform(-170, 170); th = rng.uniform(40, 78)
    P = S.toward(phi, th, H.dir(phi, hairline(phi) - 4), [0.5, 1.0, 1.0], n=12)
    S.lock(P, 2.0, thick=0.4, tone=-0.17, flow=0.0, taper=2.0, root=-0.08, shine=None)

# centre-parted curtain bangs, framing the face to the cheeks
for s in (-1, 1):
    for k in range(10):
        f = k / 9
        root_th = 80 - 26 * f
        tip_phi = s * (10 + 48 * f)
        tip_th = hairline(tip_phi) - 26 - 10 * f
        P = S.toward(s * 2.5, root_th, H.dir(tip_phi, tip_th), [0.9, 1.6, 1.5, 1.1, 0.9], bias=0.1, n=18, tip_lift=0.5)
        S.lock(P, 1.35 - 0.15 * f, thick=0.55, tone=0.03 + 0.05 * (k % 2), flow=0.04, flow_start=0.55, taper=1.05, belly=0.35,
               root=-0.12, shine=(0.18, 0.32))
    # long side sheets falling past the cheeks to the collarbone
    for k in range(4):
        phi = s * (52 + 10 * k)
        over = S.toward(s * 6, 70 - 5 * k, H.dir(phi, hairline(phi) - 6), [1.0, 1.5, 1.4], n=12)
        x0 = over[-1]
        pts = [x0 + np.array([s * 0.4, -4.0, 0.6]), x0 + np.array([s * 0.9, -10.0, 1.4 + 0.5 * k]), x0 + np.array([s * 1.2, -15.0 + 1.5 * k, 1.8 + 0.5 * k])]
        P = hang(S, over, pts, body_off=1.8, n_per=5)
        S.lock(P, 1.25, thick=0.5, tone=0.02 * k, flow=0.18, flow_start=0.35, taper=1.6, belly=0.15, root=-0.1, K=26,
               up=lambda p, s=s: unit(np.array([s * 1.0, 0.1, 0.5])), shine=(0.12, 0.25))

# very long hair down to the waist
def long_lock(phi, th, yend, width, tone, z_extra=0.0, ribbon=False):
    exit_th = max(hairline(phi) - 6, -62)
    over = S.toward(phi, th, H.dir(phi + (180 - phi) * 0.1 * np.sign(phi), exit_th), [0.6, 1.4, 1.4, 1.3], n=12)
    e = over[-1]
    sx = e[0] * 1.15
    pts = [np.array([sx, -2.0, min(e[2], -6.0) - 2.4 + z_extra]), np.array([sx * 1.1, -14.0, -9.3 + z_extra]),
           np.array([sx * 1.15 + rng.normal(0, 0.4), -28.0, -9.0 + z_extra]), np.array([sx * 1.18 + rng.normal(0, 0.6), yend, -9.2 + z_extra])]
    P = hang(S, over, pts, body_off=2.2, n_per=5)
    if ribbon:
        S.lock(P + np.array([0, 0, -0.35]), width * 0.45, thick=0.12, tone=0.0, flow=0.46, flow_start=0.2, mat=DYE, taper=6, belly=0.0,
               K=34, root=0.0, shine=None, up=lambda p: np.array([0, 0, -1.0]), w_profile=lambda t: 1.0 - 0.15 * t)
        return
    S.lock(P, width, thick=0.45, tone=tone, flow=0.46, flow_start=0.2, taper=2.2, belly=0.12, K=34, root=-0.12,
           up=lambda p: unit(p - np.array([0, p[1] + 2, 2.0])), shine=(0.06, 0.16))


for i in range(46):
    phi = rng.uniform(70, 290)
    phi = phi if phi <= 180 else phi - 360
    th = rng.uniform(35, 78)
    long_lock(phi, th, rng.uniform(-46, -38), rng.uniform(1.3, 1.7), -0.04 + rng.normal(0, 0.05), z_extra=rng.uniform(-0.8, 0.3))
for phi, z in ((150, -1.0), (-160, -1.0), (180, -1.2)):
    long_lock(phi, 60, -40, 1.6, 0.0, z_extra=z, ribbon=True)

# braided temple loops, pinned at the back
for s in (-1, 1):
    root = H.on(s * 66, hairline(66) + 3, 0.7)
    pts = [root, H.on(s * 92, -2, 2.0), np.array([s * 9.4, 2.2, -5.4]), np.array([s * 8.4, 3.2, -11.4]), H.on(s * 160, 12, 2.6), PIN + np.array([s * 0.6, 0, 0])]
    P = H.push_out(catmull(pts, 8), 1.6, 2.8)
    S.braid(P, 1.05, tone=0.02, flow=0.0, pitch=2.2, up=np.array([s * 1.0, 0, 0]))

# gold hairpin across the knot with a dangling pearl
pin_a, pin_b = PIN + np.array([-3.6, 2.4, 0.2]), PIN + np.array([3.2, -0.6, -0.3])
S.tube(np.array([pin_a + (pin_b - pin_a) * t for t in np.linspace(0, 1, 8)]), 0.22, GOLD, segs=8)
S.sphere(pin_a, 0.62, GOLD, scale=(1, 1, 0.6))
S.sphere(pin_a + np.array([0, 0, -0.35]), 0.3, PEARL)
d = pin_a + np.array([0, -0.6, -0.5])
for k in range(3):
    S.sphere(d + np.array([0, -0.75 * k, 0]), 0.16, GOLD, u=8, v=5)
S.sphere(d + np.array([0, -2.6, 0]), 0.38, PEARL, scale=(1, 1.3, 1))
S.sphere(PIN, 0.9, GOLD, scale=(1.2, 1, 0.6))

# huadian: a small diamond gem on the brow
S.sphere(np.array([0, 12.2, 7.55]), 0.42, DYE, scale=(0.8, 1.35, 0.3), u=4, v=4)

S.export(OUT, 'F4')
