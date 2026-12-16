# M8 Slicked Protagonist Flow: a short dark undercut on the sides and nape;
# on top, a high-volume quiff swept back over a sleek, textured crown whose
# pointed ends overhang the undercut; two sharp strands fall over the brow.
import sys, math, numpy as np
sys.path.insert(0, sys.path[0])
from hair_kit import Head, Style, unit, catmull, cap_mask, wavy, wrap180, HAIR

OUT = sys.argv[1]
H = Head(sys.argv[2], female=False)
S = Style(H, seed=48)
rng = S.rng


def hairline(phi):
    a = wrap180(phi)
    return float(np.interp(a, [0, 30, 55, 75, 88, 100, 120, 150, 180], [40, 40, 31, 19, 6, -6, -32, -50, -58]))


def top_line(phi):
    """edge of the long top section (above it: long hair; below: undercut)"""
    a = wrap180(phi)
    return float(np.interp(a, [0, 40, 60, 90, 130, 180], [hairline(0), hairline(40), 30, 30, 32, 34]))


# undercut: a very short, darker fade over the sides and nape
S.cap_grid(hairline, off=0.42, tone=-0.3, edge_off=0.3, fade=0.1)

B = H.dir(180, 8)      # where the swept-back top is combed toward


def back_target(phi, th=10):
    # each lock keeps to its side of the head, so the ends fan across the back
    sg = 1 if phi >= 0 else -1
    return H.dir(sg * (180 - 0.2 * (180 - abs(phi))), th)


# sleek under-layer over the whole top section
for i in range(18):
    phi = rng.uniform(-170, 170); th = rng.uniform(top_line(phi) + 3, 75)
    P = S.toward(phi, th, back_target(phi), [0.4, 0.9, 1.0, 0.8], bias=0.05, frac=0.8)
    S.lock(P, 1.9, thick=0.4, tone=-0.15, flow=0.0, taper=2.0, root=-0.08, shine=None)

# quiff: front locks rise steeply, then comb back; ends overhang the undercut
for phi in np.linspace(-62, 62, 13):
    phi += rng.uniform(-3, 3)
    lift = math.cos(math.radians(phi)) ** 2
    frac = rng.uniform(0.72, 0.95)
    P = S.toward(phi, hairline(phi) + 0.3, back_target(phi, 14), [-0.3, 1.0 + 2.2 * lift, 1.6 + 1.6 * lift, 1.4 + 0.8 * lift, 1.2, 1.0],
                 bias=0.35 * lift + 0.05, frac=frac, tip_lift=0.5)
    P = wavy(S, P, 0.18, wl=9.0, phase=rng.uniform(0, 6.3))
    S.lock(P, rng.uniform(1.25, 1.55), thick=0.6, tone=0.03 + rng.normal(0, 0.03), flow=0.02, flow_start=0.6, taper=1.0, belly=0.35,
           soft_root=0.4, root=-0.04, shine=(0.25, 0.45))
# textured crown: layered pointed locks
for i in range(30):
    phi = rng.uniform(-120, 120)
    th = rng.uniform(top_line(phi) + 2, min(78, top_line(phi) + 30))
    P = S.toward(phi, th, back_target(phi, 14), [0.6, 1.0 + 1.2 * math.cos(math.radians(phi)) ** 2, 1.0 + 0.5 * math.cos(math.radians(phi)) ** 2, 1.0], bias=0.15,
                 frac=rng.uniform(0.45, 0.85), tip_lift=rng.uniform(0.4, 0.9))
    S.lock(P, rng.uniform(1.0, 1.3), thick=0.6, tone=0.05 + rng.normal(0, 0.04), flow=0.02, flow_start=0.6, taper=1.0, belly=0.35)
# top-side edge: the long section's border over the undercut, combed back
for s in (-1, 1):
    for k, phi in enumerate(np.linspace(55, 150, 9)):
        P = S.toward(s * phi, top_line(phi) - 1, back_target(s * phi, 12), [-0.2, 0.75, 0.85, 0.8], bias=0.08, frac=rng.uniform(0.7, 0.95), tip_lift=0.5)
        S.lock(P, 1.35, thick=0.55, tone=-0.02 + 0.04 * (k % 2), flow=0.02, flow_start=0.6, taper=1.0, belly=0.3, soft_root=0.5)
# back of the crown: ends point down over the nape undercut
for phi in np.linspace(140, 220, 7):
    P = S.toward(phi, 52, H.dir(phi, 14), [1.0, 1.2, 1.0], frac=1.0, tip_lift=0.4, n=12)
    S.lock(P, 1.5, thick=0.55, tone=0.0, flow=0.04, flow_start=0.5, taper=1.0, belly=0.3)

# two sharp strands over the brow
for s, ph, ln in ((-1, 10, 1.0), (1, 16, 0.9)):
    root = H.on(s * ph, hairline(ph) + 4, 2.4)
    pts = [root, root + np.array([s * 0.4, 0.3, 0.9]), root + np.array([s * 1.0, -1.6, 1.3]),
           root + np.array([s * 1.6, -4.6 * ln, 1.0]), root + np.array([s * 1.3, -7.2 * ln, 1.2])]
    P = H.push_out(catmull(pts, 5), 0.5, 0.5)
    S.lock(P, 0.62, thick=0.65, tone=0.06, flow=0.04, taper=1.25, belly=0.4, root=-0.05, up=np.array([0, 0.4, 1.0]), shine=(0.2, 0.32))

S.export(OUT, 'M8')
