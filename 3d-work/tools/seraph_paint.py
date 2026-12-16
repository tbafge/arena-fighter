# Paint the Seraph's Grace atlas.
import sys, numpy as np
sys.path.insert(0, __import__('os').path.dirname(__file__))
from paint_kit import Bake
k = Bake(sys.argv[1]); x, y, z, h, part, N = k.x, k.y, k.z, k.h, k.part, k.N
ss = k.ss; ax = np.abs(x); ang = np.arctan2(x, z - 0.5)
satin = (k.tri(2.4, 1) - 0.5) * 0.025 + 0.03 * ss(0.55, 0.95, N[..., 2] * 0.8 + N[..., 1] * 0.4)

# ---------------------------------------------------- bodice: pearl satin --
bo = part == 1
val = 0.3 + satin
val -= 0.03 * np.exp(-((h - 23.5) / 1.4) ** 2) * (z > 0)          # under-bust shadow
val -= 0.025 * (np.sin(x * 1.6) * 0.5 + 0.5) * ss(24, 30, h)       # soft waist gathers
k.val = np.where(bo, val, k.val)

# ------------------------------------------------------- skirts: chiffon --
for p_, base in ((4, 0.29), (5, 0.3)):
    m = part == p_
    fold = 0.04 * np.cos(np.arctan2(x, z - 0.6) * 14) * ss(36, 48, h)
    k.val = np.where(m, base + fold + (k.tri(3, 2 + p_) - 0.5) * 0.02, k.val)

# --------------------------------------------- feathers: raw pearl white --
fe = (part == 6)
vane = 0.5 + 0.5 * np.sin((x * 1.7 + z * 1.3 + h * 2.1) * 3.0)
pearl = 0.9 + 0.06 * ss(0.3, 0.9, N[..., 1] * 0.5 + N[..., 2] * 0.7) - 0.03 * (vane > 0.82) + (k.tri(6, 4) - 0.5) * 0.02
k.set_raw(fe, np.stack([pearl, pearl * 0.985, pearl * 1.0], -1).clip(0, 1))
# gold-tipped feathers: painted gold -> trim colour in game
k.gold |= part == 7
k.val = np.where(part == 7, 0.62, k.val)

# --------------------------------------------------------- ribbon, cuffs --
k.val = np.where(part == 8, 0.29 + satin + 0.02 * np.sin(h * 3.0), k.val)
cu = part == 9
k.val = np.where(cu, 0.3 + 0.03 * np.sin(ang * 10 + h) + satin, k.val)

# ------------------------------------------------ stockings, boots ------
st = part == 10
k.val = np.where(st, 0.29 + 0.03 * ss(0.6, 1.0, N[..., 2]) + (k.tri(6, 5) - 0.5) * 0.015, k.val)
bt = part == 11
shine = ss(0.55, 0.95, N[..., 0] * 0.3 + N[..., 2] * 0.85 + N[..., 1] * 0.3)
k.val = np.where(bt, 0.27 + 0.06 * shine, k.val)
k.val = np.where(bt & (h > 130.6), 0.18, k.val)
gb = part == 15                                            # corset: gold with engraved bands
k.gold |= gb
k.val = np.where(gb, 0.6 + 0.08 * ss(0.3, 0.9, N[..., 1]) - 0.1 * (np.abs(((h + 0.4) % 1.5) - 0.75) < 0.07), k.val)
k.save(gold_parts=())
