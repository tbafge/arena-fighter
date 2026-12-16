# Paint the Immortal Hanfu Robe atlas.
import sys, numpy as np
sys.path.insert(0, __import__('os').path.dirname(__file__))
from paint_kit import Bake
k = Bake(sys.argv[1]); x, y, z, h, part, N = k.x, k.y, k.z, k.h, k.part, k.N
ss = k.ss; ax = np.abs(x); ang = np.arctan2(x, z - 0.5)

# silk robe: small brocade dots, drape folds on the skirt and sleeves
ro = part == 1
silk = (k.tri(3, 1) - 0.5) * 0.03 + 0.04 * ss(0.4, 0.95, N[..., 2] * 0.7 + N[..., 1] * 0.3)
gx, gh = (x * 0.62) % 1.0, (h * 0.62 + 0.5 * np.floor(x * 0.62)) % 1.0
dots = (np.hypot(gx - 0.5, gh - 0.5) < 0.12)
val = 0.25 + silk + 0.06 * dots
val -= 0.05 * (np.sin(ang * 8 + np.sin(h * 0.25)) * 0.5 + 0.5) * ss(46, 64, h)
val -= 0.04 * (np.sin(h * 0.9 + x * 0.5) * 0.5 + 0.5) * (ax > 15)
k.val = np.where(ro, val, k.val)
# inner robe and sleeve lining: soft off-white cotton
for p_ in (2, 10):
    m = part == p_
    k.val = np.where(m, 0.32 + (k.tri(4, 2) - 0.5) * 0.03 - 0.03 * (np.sin(x * 3.0) > 0.7), k.val)
# collar bands: gold cloud scrolls along the band
bd = part == 3
k.val = np.where(bd, 0.26 + (k.tri(5, 3) - 0.5) * 0.03, k.val)
u = (h * 0.75 + x * 0.25) % 1.6
v_ = (x * 0.75 - h * 0.25) % 1.6
r = np.hypot(u - 0.8, v_ - 0.8)
k.gold |= bd & (np.abs(r - 0.42) < 0.09) & (np.arctan2(v_ - 0.8, u - 0.8) > -2.0)
k.gold |= bd & (np.hypot(u - 0.8, v_ - 0.8) < 0.09)
# sash: woven stripes; cords
sa = part == 5
k.val = np.where(sa, 0.25 + 0.035 * (np.sin(h * 6.0) > 0.4) + (k.tri(6, 4) - 0.5) * 0.03, k.val)
k.val = np.where(part == 9, 0.27 + 0.04 * (np.sin((h + ang * 3) * 7) > 0.3), k.val)
# trousers and cloth boots
tr = part == 6
k.val = np.where(tr, 0.24 + (k.tri(2.5, 5) - 0.5) * 0.05 - 0.04 * (np.sin(ang * 7 + h * 0.2) > 0.6), k.val)
bo = part == 7
k.val = np.where(bo, 0.2 + (k.tri(4, 6) - 0.5) * 0.04 + 0.04 * ss(0.5, 0.95, N[..., 2]), k.val)
k.val = np.where(bo & (h > 130.5), 0.1, k.val)
k.val = np.where(bo & (np.abs(z - 0.4) < 0.1) & (h < 128) & (np.abs(x) > 10), 0.14, k.val)
k.save(gold_parts=(4,))
