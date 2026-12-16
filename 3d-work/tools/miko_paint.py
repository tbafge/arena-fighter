# Paint the Shrine Maiden Haori atlas.
import sys, numpy as np
sys.path.insert(0, __import__('os').path.dirname(__file__))
from paint_kit import Bake
k = Bake(sys.argv[1]); x, y, z, h, part, N = k.x, k.y, k.z, k.h, k.part, k.N
ss = k.ss; ax = np.abs(x); ang = np.arctan2(x, z - 0.5)
silk = np.sin((x + h) * 13) * 0.006 + np.sin((x - h) * 13) * 0.006 + (k.tri(2.6, 1) - 0.5) * 0.03

# ------------------------------------------------------------ kosode ---
ko = part == 1
val = 0.27 + silk
val -= 0.04 * (np.sin(x * 1.6 + h * 0.25) * 0.5 + 0.5) ** 3 * ss(22, 32, h)          # gathered into the hakama
val -= 0.035 * np.exp(-((ax - 7.5) / 1.2) ** 2) * ss(8, 16, h) * (1 - ss(24, 30, h))   # soft side folds
# overlapped panel edge shadow along the wearer's left lapping line
val = np.where(ko & (z > 0) & (h > 15.6) & (np.abs(x - (h - 15.6) * 0.51 - 1.9) < 0.35), val - 0.04, val)
val = np.where(ko & (z < -1) & (ax < 0.08) & (h > 4), 0.2, val)                       # back seam
k.val = np.where(ko, val, k.val)

# ------------------------------------------- collar bands / juban -----
k.val = np.where(part == 2, 0.3 + silk, k.val)
k.val = np.where(part == 3, 0.26 + silk, k.val)

# ----------------------------------------------------------- sleeves ---
sl = part == 10
val = 0.27 + silk - 0.05 * (np.sin(ang * 6 + h * 0.35) > 0.6) * ss(22, 36, h) - 0.03 * ss(0.4, 0.9, -N[..., 1])
k.val = np.where(sl, val, k.val)
k.val = np.where(part == 11, 0.28 + silk, k.val)
k.val = np.where(part == 12, 0.25 + 0.05 * (np.sin(h * 9 + ang * 9) > 0.2), k.val)

# ------------------------------------------------------------ hakama ---
hk = part == 4
pl = np.cos(np.arctan2(x - np.sign(x) * np.interp(h, [44, 80], [5.2, 8.4]), z - 0.6) * 5)
val = 0.25 + 0.05 * pl * ss(34, 46, h) + (k.tri(2.2, 3) - 0.5) * 0.04 + np.sin((x + h) * 9) * 0.006
val = np.where(h < 44, 0.25 + 0.04 * np.cos(np.arctan2(x, z - 0.6) * 10) * ss(31, 40, h) + (k.tri(2.2, 3) - 0.5) * 0.04, val)
val = np.where(hk & (h > 79.6), 0.2, val)
k.val = np.where(hk, val, k.val)
k.val = np.where(part == 6, 0.24 + 0.04 * ss(0.5, 0.95, N[..., 2]), k.val)

# ------------------------------------------------ socks, zori, straps --
so = part == 7
k.val = np.where(so, 0.28 + (k.tri(5, 6) - 0.5) * 0.02, k.val)
k.val = np.where(so & (h > 122.6) & (np.abs(x - np.sign(x) * 10.9) < 0.12) & (z > 6.2), 0.2, k.val)   # split toe
k.val = np.where(so & (np.abs(h - 75.0) < 0.6), 0.25, k.val)
zo = part == 8
grain = 0.5 + 0.5 * np.sin(z * 3.0 + np.sin(x * 2.0) * 1.5)
k.set_raw(zo, np.stack([0.72 + 0.06 * grain, 0.6 + 0.05 * grain, 0.44 + 0.04 * grain], -1))
k.val = np.where(part == 9, 0.25 + 0.05 * (np.sin(h * 8 + x * 8) > 0.4), k.val)
k.save(gold_parts=(5,))
