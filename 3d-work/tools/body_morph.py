# Sculpted "buff" morph of the male combat body (VRoid section).
# Every muscle is a smooth displacement that depends on position only, so
# UV-seam duplicates move together and joints stay on their pivots.
# Output: morphed positions + recomputed normals for all base vertices.
# usage: python3 body_morph.py base0.npz out.npz [strength]
import sys, numpy as np
src, out = sys.argv[1:3]
K = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
b = np.load(src, allow_pickle=True)
P, N, REG, F = b['p'].astype(float), b['n'].astype(float), b['reg'], b['faces'].astype(int)
x, y, z = P[:, 0].copy(), P[:, 1].copy(), P[:, 2].copy()
h = -y; ax = np.abs(x); s = np.sign(x); s[s == 0] = 1
D = np.zeros_like(P)
nohead = REG != 'head'

def sm(a, b_, v):
    t = np.clip((v - a) / (b_ - a), 0, 1); return t * t * (3 - 2 * t)
def bump(v, c, w):
    return np.exp(-((v - c) / w) ** 2)
def seg(px, a, b_):
    a = np.array(a, float); b_ = np.array(b_, float); d = b_ - a
    t = np.clip(((px - a) @ d) / (d @ d), 0, 1)
    return t, a + np.outer(t, d)

Q = np.c_[ax, h, z]            # mirrored to the +x side
S = 14.8
J_sh, J_el, J_wr = (S, 10, 0), (S + 4.5, 27, -1), (S + 7.6, 46, 2)
armside = sm(11.0, 14.0, ax) * nohead     # 0 on the torso, 1 on the arm

# deltoid: cap over the shoulder joint, pushed out from a point inside it
c_d = np.array([S - 1.8, 12.0, 0.2]); r = Q - c_d; dist = np.linalg.norm(r, axis=1)
fall = np.clip(1 - (dist / 8.0) ** 2, 0, 1) ** 2 * sm(9.5, 13.0, ax) * nohead
D_m = r / (dist[:, None] + 1e-6) * (2.0 * fall)[:, None]
# upper arm: biceps (front) and triceps (back) around the humerus
t, foot = seg(Q, J_sh, J_el); r = Q - foot; dist = np.linalg.norm(r, axis=1)
u = r / (dist[:, None] + 1e-6)
front = np.clip(u[:, 2], -1, 1)
amp = np.sin(np.pi * np.clip(t, 0, 1)) ** 1.1 * (1.25 + 0.55 * front) * (dist < 8) * armside
D_m += u * amp[:, None]
# forearm bulk near the elbow, tapering to the wrist
t, foot = seg(Q, J_el, J_wr); r = Q - foot; dist = np.linalg.norm(r, axis=1)
u = r / (dist[:, None] + 1e-6)
amp = (0.95 * bump(t, 0.28, 0.35) + 0.25) * (1 - sm(0.85, 1.05, t)) * (dist < 7) * armside * (h > 22)
D_m += u * amp[:, None]
# chest: pecs with a crisp underline
torso = nohead * (1 - armside)
# broad, flat pec plates that sweep up toward the armpit, crisp underline
top = 8.5 - 0.25 * np.clip(ax - 4, 0, 8)
low = 21.5 - 0.35 * np.clip(ax - 5, 0, 7)
pec = sm(0.6, 3.0, ax) * (1 - sm(10.5, 13.0, ax)) * sm(top - 1.5, top + 2.5, h) * (1 - sm(low - 1.2, low + 0.6, h))
D_m[:, 2] += 0.95 * pec * (z > -1) * torso
# abs: three rows of paired blocks and a centre groove
ab = np.zeros(len(P))
for hc in (26.0, 30.6, 35.0):
    ab += np.exp(-(((ax - 2.7) / 1.9) ** 2 + ((h - hc) / 1.7) ** 2))
D_m[:, 2] += (0.75 * ab - 0.4 * bump(ax, 0, 0.7) * sm(23, 26, h) * (1 - sm(38, 41, h))) * (z > 2) * torso
# back: spine groove and shoulder-blade ridges
D_m[:, 2] -= 0.45 * bump(ax, 0, 1.1) * sm(8, 12, h) * (1 - sm(36, 40, h)) * (z < -2) * torso
D_m[:, 2] -= 0.6 * np.exp(-(((ax - 6.5) / 2.6) ** 2 + ((h - 16) / 4.5) ** 2)) * (z < -2) * torso
# serratus / obliques: slight ridges on the flanks
D_m[:, 0] += 0.35 * np.sin((h - 20) * 0.9) * sm(18, 22, h) * (1 - sm(30, 33, h)) * sm(6, 9, ax) * (1 - armside)
# lats: V-taper under the armpit, fading before the waist
D_m[:, 0] += 1.1 * bump(h, 21, 6.5) * sm(5.5, 9.5, ax) * (z < 4) * torso
# traps: raise the neck-to-shoulder slope
trap = sm(3.5, 6.5, ax) * (1 - sm(11.5, 14.0, ax)) * bump(h, 6.0, 3.5) * (z < 3)
D_m[:, 1] += 1.3 * trap * nohead
# neck a little thicker
nk = (REG == 'neck') * sm(-0.5, 2, h) * (1 - sm(5, 8, h))
r = np.c_[ax, np.zeros(len(P)), z + 1.8]; rn = np.linalg.norm(r, axis=1)
D_m += r / (rn[:, None] + 1e-6) * (0.45 * nk * (ax < 6))[:, None]

D = D_m * K
P2 = P + D * np.array([1, 1, 1]) * np.c_[s, np.ones(len(P)), np.ones(len(P))]  # mirror x back

# --- normals from the morphed surface, welded across seam duplicates --------
key = np.round(P * 64).astype(np.int64)
_, weld = np.unique(key, axis=0, return_inverse=True); weld = weld.ravel()
fn = np.cross(P2[F[:, 1]] - P2[F[:, 0]], P2[F[:, 2]] - P2[F[:, 0]])
acc = np.zeros((weld.max() + 1, 3))
for k in range(3):
    np.add.at(acc, weld[F[:, k]], fn)
Nn = acc[weld]; Nn /= np.linalg.norm(Nn, axis=1, keepdims=True) + 1e-9
# keep the authored normal where the surface hardly moved; flip to match
Nn *= np.sign(np.einsum('ij,ij->i', Nn, N) + 1e-9)[:, None]
moved = np.linalg.norm(D, axis=1)
w = np.clip(moved / 0.25, 0, 1)[:, None]
N2 = N * (1 - w) + Nn * w
N2 /= np.linalg.norm(N2, axis=1, keepdims=True) + 1e-9
np.savez(out, p=P2, n=N2, d=moved)
print('max move %.2f, moved verts %d' % (moved.max(), int((moved > 0.05).sum())))
