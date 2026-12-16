# Paint the Abyssal Dragon Sovereign atlas.
import sys, numpy as np
sys.path.insert(0, __import__('os').path.dirname(__file__))
from paint_kit import Bake
k = Bake(sys.argv[1]); x, y, z, h, part, N = k.x, k.y, k.z, k.h, k.part, k.N
ss = k.ss; ax = np.abs(x); ang = np.arctan2(x, z - 0.5)
silk = (k.tri(2.4, 1) - 0.5) * 0.025 + 0.035 * ss(0.55, 0.95, N[..., 2] * 0.8 + N[..., 1] * 0.4)


def scales(u, v, size):
    """overlapping dragon scales: row-offset arcs, darker rims, lighter crowns"""
    r = np.floor(v / size); uu = u / size + 0.5 * (r % 2)
    fu = uu - np.floor(uu) - 0.5; fv = v / size - r
    d = np.hypot(fu * 1.0, (fv - 0.05) * 1.25)
    crown = np.clip(1 - d * 1.6, 0, 1)
    rim = (np.abs(d - 0.55) < 0.07) & (fv > 0.2)
    return crown, rim


# fitted shirt: fine scale weave
sh = part == 1
cr, rim = scales(x + z * 0.4, h, 0.9)
k.val = np.where(sh, 0.25 + 0.02 * cr - 0.03 * rim + silk, k.val)
# dragon-scale coat, tails, pauldron, bracers, greaves
sc = part == 9
cr, rim = scales(ang * 9.0 + x * 0.2, h, 1.6)
val = 0.24 + 0.07 * cr - 0.08 * rim + (k.tri(5, 3) - 0.5) * 0.02 + 0.03 * ss(0.5, 0.95, N[..., 1])
k.val = np.where(sc, val, k.val)
# violet lining + sash: silk with a sheen
k.val = np.where(part == 3, 0.27 + silk, k.val)
sa = part == 6
k.val = np.where(sa, 0.26 + silk + 0.03 * np.sin(h * 2.6 + x * 0.3), k.val)
k.val = np.where(sa & (np.abs(h - 38.2) < 0.12), 0.18, k.val)
# trousers, boots
tr = part == 7
k.val = np.where(tr, 0.24 + (k.tri(2.2, 5) - 0.5) * 0.04 + np.sin((x + h) * 9) * 0.008, k.val)
bo = part == 8
shine = ss(0.55, 0.95, N[..., 0] * 0.3 + N[..., 2] * 0.85 + N[..., 1] * 0.3)
k.val = np.where(bo, 0.18 + 0.12 * shine, k.val)
k.val = np.where(bo & (h > 130.6), 0.1, k.val)
# buckle plate: painted gold with an engraved rim
gp = part == 10
k.gold |= gp
k.val = np.where(gp, 0.62 + 0.06 * ss(0.3, 0.9, N[..., 1]), k.val)
k.save(gold_parts=())
