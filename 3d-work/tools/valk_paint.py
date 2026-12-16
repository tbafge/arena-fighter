# Paint the Astral Valkyrie atlas.
import sys, numpy as np
sys.path.insert(0, __import__('os').path.dirname(__file__))
from paint_kit import Bake
k = Bake(sys.argv[1]); x, y, z, h, part, N = k.x, k.y, k.z, k.h, k.part, k.N
ss = k.ss; ax = np.abs(x); ang = np.arctan2(x, z - 0.5)
# polished metal: a bright specular band facing the key light + dark rim
spec = ss(0.55, 0.95, N[..., 0] * -0.25 + N[..., 1] * 0.55 + N[..., 2] * 0.8)
rim = 1 - ss(0.05, 0.45, np.abs(N[..., 2]) + 0.3 * N[..., 1])
metal = 0.27 + 0.2 * spec - 0.07 * rim + (k.tri(6, 2) - 0.5) * 0.015

# ------------------------------------------------- bodysuit + tights ---
su = part == 1
k.val = np.where(su, 0.25 + (k.tri(3, 1) - 0.5) * 0.03 + 0.02 * np.sin(h * 1.4 + x), k.val)
# seam lines on the sleeves and sides
k.val = np.where(su & (np.abs(np.abs(x) - 9.2) < 0.08) & (h > 10) & (h < 45) & (ax < 10), 0.18, k.val)
ti = part == 6
k.val = np.where(ti, 0.24 + 0.04 * ss(0.6, 1.0, N[..., 2]) + (k.tri(5, 5) - 0.5) * 0.02, k.val)

# ------------------------------------------------------ cuirass ------
cu = part == 2
k.val = np.where(cu, metal, k.val)
# central ridge + engraved wing feathers sweeping out from the core gem
k.val = np.where(cu & (z > 0) & (ax < 0.12) & (h > 16), metal + 0.08, k.val)
for j in range(3):
    # one feather line per row: rises outward from the gem, then droops at the tip
    u_ = np.clip((ax - 2.6) / (6.4 - j * 0.9), 0, 1)
    curve = np.abs(h - (13.2 + j * 1.6 - 2.2 * np.sin(u_ * np.pi * 0.85) + 1.2 * u_ ** 3))
    wing = cu & (z > 0) & (ax > 2.6) & (u_ < 1) & (curve < 0.15 - 0.06 * u_)
    k.gold |= wing
# under-bust plate seam and back plate lines
k.val = np.where(cu & (z > 0) & (np.abs(h - 24.5 - 0.02 * x ** 2) < 0.09), metal - 0.1, k.val)
k.val = np.where(cu & (z < 0) & (ax < 0.1), metal - 0.08, k.val)

# --------------------------------------------- pauldrons / bracers / greaves --
for p_ in (8, 9, 10):
    m_ = part == p_
    k.val = np.where(m_, metal, k.val)
k.val = np.where((part == 8) & (N[..., 1] < -0.2), metal - 0.04, k.val)
# feather vanes on the pauldron blades
k.val = np.where((part == 8) & (np.sin((h + ax * 1.2) * 4.2) > 0.85), k.val - 0.05, k.val)
# greave ridge down the shin
k.val = np.where((part == 10) & (z > 3.2) & (np.abs(np.abs(x) - np.interp(h, [88, 120], [9.5, 11.5])) < 0.15), metal + 0.08, k.val)
k.val = np.where((part == 9) & (np.sin(h * 2.2) > 0.94), metal - 0.06, k.val)

# --------------------------------------------- battle skirt + tassets --
sk = part == 5
pleat = np.cos(np.arctan2(x, z - 0.4) * 18)
k.val = np.where(sk, 0.25 + 0.04 * pleat * ss(33, 45, h) + (k.tri(3, 7) - 0.5) * 0.03, k.val)
k.val = np.where(sk & (h > 51.4), 0.2, k.val)
ta = part == 11
silver = np.clip(0.84 + 0.12 * spec - 0.05 * rim + (k.tri(7, 4) - 0.5) * 0.02, 0, 1)
rgb = np.stack([silver * 0.96, silver * 0.98, silver * 1.03], -1)
k.set_raw(ta, np.clip(rgb, 0, 1))

# ---------------------------------------------------------- boots -----
bo = part == 7
shine = ss(0.55, 0.95, N[..., 0] * 0.4 + N[..., 2] * 0.85 + N[..., 1] * 0.3)
k.val = np.where(bo, 0.19 + 0.12 * shine, k.val)
k.val = np.where(bo & (h > 130.8), 0.1, k.val)
k.save(gold_parts=(3,))
