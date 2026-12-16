# Paint the Gothic Rose Corset atlas.
import sys, numpy as np
sys.path.insert(0, __import__('os').path.dirname(__file__))
from paint_kit import Bake
k = Bake(sys.argv[1]); x, y, z, h, part, N = k.x, k.y, k.z, k.h, k.part, k.N
ss = k.ss; ax = np.abs(x); ang = np.arctan2(x, z - 0.5)

# satin corset with boning channels and a soft sheen
co = part == 1
sheen = 0.05 * ss(0.3, 0.9, N[..., 2] * 0.8 + N[..., 1] * 0.3)
val = 0.26 + sheen + (k.tri(3, 1) - 0.5) * 0.03
for bx in (2.9, 5.6, 7.6):
    val = np.where(co & (np.abs(ax - bx - (h - 28) * 0.02) < 0.1) & (z > -1), 0.17, val)
for bx in (1.6, 4.4, 7.0):
    val = np.where(co & (np.abs(ax - bx) < 0.1) & (z < -1), 0.17, val)
k.val = np.where(co, val, k.val)
# stomacher: lining colour with gold criss-cross lacing and eyelets
st = part == 3
k.val = np.where(st, 0.3 + (k.tri(4, 2) - 0.5) * 0.03, k.val)
halfw = np.interp(h, [15, 20, 38, 44.6], [2.8, 2.5, 1.5, 0.15])
phase = (h * 0.9) % 2.0
lace = st & (np.abs(np.abs(x) - (np.abs(phase - 1.0)) * halfw * 0.8) < 0.16) & (h > 16) & (h < 43.5)
k.gold |= lace
k.gold |= st & (np.abs(np.abs(x) - halfw * 0.85) < 0.2) & (np.abs(((h * 0.9) % 1.0) - 0.5) < 0.12)
k.gold |= st & (np.abs(np.abs(x) - halfw) < 0.12)                       # edge piping
# lace: scalloped edges and open-work dots
la = part == 4
k.val = np.where(la, 0.33 + (k.tri(9, 3) - 0.5) * 0.05, k.val)
k.val = np.where(la & (np.abs(np.sin(ang * 26 + h * 0.5)) > 0.85), 0.2, k.val)
k.val = np.where(la & ((np.sin(x * 9) * np.sin(h * 9) * np.sin(z * 9)) > 0.35), 0.24, k.val)
# skirt: satin folds, bustle gathers, darker underside
sk = part == 7
folds = 0.05 * np.sin(ang * 9 + np.sin(h * 0.3)) * ss(44, 60, h)
gathers = 0.04 * np.sin(ang * 22) * np.exp(-((h - 45) / 3.0) ** 2) * (z < 0)
val = 0.26 + folds + gathers + 0.04 * ss(0.4, 0.95, N[..., 2] * 0.7 + N[..., 1] * 0.3) + (k.tri(2.5, 4) - 0.5) * 0.03
k.val = np.where(sk, val, k.val)
# gloves: satin with a seam on the back of the hand
gl = part == 8
k.val = np.where(gl, 0.3 + 0.05 * ss(0.4, 0.95, N[..., 2] * 0.8 + N[..., 0] * 0.3) + (k.tri(5, 5) - 0.5) * 0.02, k.val)
# sheer stockings: lighter over the knee and shin fronts
so = part == 9
k.val = np.where(so, 0.2 + 0.08 * ss(0.5, 0.95, N[..., 2]) + (k.tri(6, 6) - 0.5) * 0.02, k.val)
k.val = np.where(so & (np.abs(z + 4.0) < 0.12) & (h > 62), 0.12, k.val)       # back seam
# polished boots with front lacing
bo = part == 10
shine = ss(0.55, 0.95, N[..., 0] * 0.4 + N[..., 2] * 0.85)
val = 0.17 + 0.12 * shine + (k.tri(5, 7) - 0.5) * 0.02
front = bo & (z > 2.5) & (h > 86) & (h < 121)
val = np.where(front & (np.abs(np.abs(x - np.sign(x) * np.interp(h, [86, 120], [9.5, 11.5])) - np.abs(((h * 0.7) % 2.0) - 1.0) * 1.0) < 0.14), 0.3, val)
k.val = np.where(bo, val, k.val)
k.save(gold_parts=(2,))
