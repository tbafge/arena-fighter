# Pilot: M9 Modern Mullet Wolf-Fade, built VRoid-style: long narrow wedge
# locks fanned from one crown whorl and a centre part, big volume, tips that
# flick out at the sides and flare at the nape.
import sys, math, numpy as np
sys.path.insert(0, sys.path[0])
from hair_kit import Head, Style, unit, wrap180
from leafhair import LeafHair

OUT = sys.argv[1]
H = Head(sys.argv[2], female=False)
L = LeafHair(H, seed=5)
rng = L.rng
WH = (180, 74)          # crown whorl: every lock starts here


def hairline(phi):
    a = wrap180(phi)
    return float(np.interp(a, [0, 30, 55, 75, 88, 100, 120, 150, 180], [40, 40, 31, 19, 6, -6, -32, -50, -60]))


def j(a, s):
    return a + rng.uniform(-s, s)


def root():
    return (j(180, 10), j(WH[1], 3))


# ---- scalp: a dark layer under everything, down to the sideburns and nape --
cap = Style(H)
cap.cap_grid(lambda f: hairline(f) - 4 if 60 < wrap180(f) < 135 else hairline(f), off=0.35, tone=-0.3, dphi=3.0, rows=18)
L.mesh(cap.V[0], cap.T[0], mat=4, layer=0)

# ---- sides: a layer that reaches down over the ears to the jaw ---------------
for s_ in (-1, 1):
    for i in range(8):
        pt = s_ * (66 + 10 * i + rng.uniform(-3, 3))
        P = L.path(root(), (pt, hairline(pt) - rng.uniform(17, 24)), [0.1, 1.2, 1.9, 1.7, 1.1, 0.8], n=24, flick=0.9)
        P = L.bend(P, s_ * rng.uniform(-1.0, 1.0))
        L.leaf(P, rng.uniform(1.9, 2.2), layer=1, curv=0.22, flow=0.08)
    for i in range(2):          # sideburns in front of the ear
        pt = s_ * (70 + 7 * i)
        P = L.path(root(), (pt, -24 + 3 * i), [0.1, 1.2, 1.8, 1.4, 0.8, 0.6], n=24, flick=0.5)
        L.leaf(P, 1.3, layer=1, curv=0.2, flow=0.06)

# ---- layer 0: bulk under the visible locks ----------------------------------
for i in range(30):
    pt = -180 + 360 * i / 30 + rng.uniform(-4, 4)
    P = L.path(root(), (pt, hairline(pt) - 4), [0.0, 0.9, 1.5, 1.7, 1.4], n=20)
    L.leaf(P, 2.3, layer=0, curv=0.22, flow=0.03, r0=0.2)

# ---- layer 1: main locks all round ---------------------------------------------
for i in range(40):
    pt = -180 + 360 * i / 40 + rng.uniform(-3, 3)
    a = wrap180(pt)
    sg = 1 if pt >= 0 else -1
    off = [0.15, 1.3, 2.2, 2.6, 2.3]
    if a < 62:
        # curtain fringe: split at the centre, falling to each side of the brow
        f = a / 62
        tp = sg * (3 + 57 * f)
        P = L.path(root(), (tp, -4 - 9 * f + rng.uniform(-3, 3)), [0.15, 1.3, 2.1, 1.7, 1.3, 1.2], n=24, flick=0.7)
        P = L.bend(P, sg * rng.uniform(0.4, 1.6))
        L.leaf(P, 1.4 + 0.35 * f, layer=1, curv=0.2, flow=0.04, flow_from=0.6, r0=0.12)
    elif a > 132:
        # mullet: past the nape, flaring out
        P0 = L.path(root(), (pt, -36), off, n=20)
        e = P0[-1]
        out = unit(np.array([e[0] * 1.4, 0, e[2] - 2.0]))
        ln = rng.uniform(0.8, 1.15)
        ext = [e + np.array([0, -3.4 * ln, 0]) + out * 0.8, e + np.array([0, -6.8 * ln, 0]) + out * 2.6]
        P = L.path(root(), (pt, -36), off, n=20, extend=ext, body_off=1.6)
        L.leaf(P, rng.uniform(1.8, 2.1), layer=1, curv=0.22, flow=0.16, flow_from=0.5)
    else:
        P = L.path(root(), (pt, hairline(pt) - rng.uniform(7, 13)), off, n=22, flick=1.0 if wrap180(pt) > 110 else 1.6)
        P = L.bend(P, rng.choice([-1, 1]) * rng.uniform(0.6, 1.8))
        L.leaf(P, rng.uniform(1.8, 2.1), layer=1, curv=0.22, flow=0.07)

# ---- centre locks over the part, so the fringe closes in the middle ----------
for tp, tt, bd, w in ((-3.5, -6.0, -0.9, 1.45), (1.0, -8.5, 0.7, 1.35), (4.5, -5.0, 1.1, 1.4), (-0.5, -3.0, -0.5, 1.2)):
    P = L.path(root(), (tp, tt), [0.2, 1.4, 2.3, 1.9, 1.4, 1.25], n=24, flick=0.6)
    P = L.bend(P, bd)
    L.leaf(P, w, layer=2, curv=0.2, flow=0.04, flow_from=0.6, r0=0.12)

# ---- layer 2: a slightly shorter outer layer, for a broken, layered surface --
for i in range(20):
    pt = -180 + 360 * i / 20 + rng.uniform(-6, 6)
    if wrap180(pt) < 40:
        continue
    P = L.path(root(), (pt, hairline(pt) + rng.uniform(2, 9)), [0.3, 1.6, 2.6, 2.8, 2.6], n=18, flick=0.6 if wrap180(pt) > 110 else 1.0)
    P = L.bend(P, rng.choice([-1, 1]) * rng.uniform(0.5, 1.4))
    L.leaf(P, rng.uniform(1.7, 1.95), layer=2, curv=0.24, flow=0.07)

# ---- gold cuff on the left ear ------------------------------------------------
def torus(c, axis, R, r, segs=18, rs=6):
    axis = unit(axis); u = unit(np.cross(axis, [0, 1.0, 0])); w = np.cross(axis, u)
    V, F = [], []
    for i in range(segs):
        a = 2 * math.pi * i / segs
        cc = c + R * (u * math.cos(a) + w * math.sin(a)); dd = unit(cc - c)
        for k in range(rs):
            b = 2 * math.pi * k / rs
            V.append(cc + r * (dd * math.cos(b) + axis * math.sin(b)))
    for i in range(segs):
        for k in range(rs):
            a0 = i * rs + k; a1 = i * rs + (k + 1) % rs; b0 = ((i + 1) % segs) * rs + k; b1 = ((i + 1) % segs) * rs + (k + 1) % rs
            F += [(a0, b0, b1), (a0, b1, a1)]
    return np.array(V), np.array(F)


ear = np.array([-7.85, 8.7, -1.8])
for dy, R in ((0.0, 0.62), (-0.9, 0.5)):
    V, F = torus(ear + np.array([0, dy, 0.1 * dy]), (1.0, 0.1, 0.15), R, 0.14)
    L.mesh(V, F, mat=5)

L.save(OUT)
