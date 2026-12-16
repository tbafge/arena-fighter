# Paint the Street Crop Jacket atlas.
import sys, numpy as np
sys.path.insert(0, __import__('os').path.dirname(__file__))
from paint_kit import Bake
k = Bake(sys.argv[1]); x, y, z, h, part, N = k.x, k.y, k.z, k.h, k.part, k.N
ss = k.ss; ax = np.abs(x); ang = np.arctan2(x, z - 0.5)

# bolero: sheen, edge stitching, silver zipper teeth along the open front
bo = part == 1
val = 0.26 + 0.05 * ss(0.4, 0.95, N[..., 2] * 0.7 + N[..., 1] * 0.3) + (k.tri(3, 1) - 0.5) * 0.03
edge = 3.4 + (h - 3.5) * 0.2
val = np.where(bo & (z > 0) & (np.abs(ax - edge - 0.9) < 0.07) & (h > 4) & (h < 25), 0.36, val)     # top-stitch
val = np.where(bo & (z < -1) & (np.abs(h - 9.0 - 0.015 * ax ** 2) < 0.07), 0.18, val)                 # back yoke
val = np.where(bo & (np.abs(z + 0.3) < 0.08) & (ax > 9) & (h > 12), 0.18, val)                        # side seam
k.val = np.where(bo, val, k.val)
zip_ = bo & (z > 0) & (np.abs(ax - edge - 0.35) < 0.22) & (h > 4) & (h < 25) & ((h * 3.2) % 1.0 < 0.55)
k.set_raw(zip_, np.array([0.84, 0.83, 0.82]))
# bustier: smooth knit with trim stitching rows
bu = part == 2
k.val = np.where(bu, 0.3 + (k.tri(5, 2) - 0.5) * 0.03 + 0.04 * ss(0.4, 0.95, N[..., 2]), k.val)
k.gold |= bu & ((np.abs(h - 13.6 - 0.9 * np.exp(-(x / 2.0) ** 2)) < 0.07) | (np.abs(h - 22.4) < 0.07)) & (np.sin(ang * 60) > 0)
# shorts: denim twill, pocket curves, fly, trim-stitched hem
sh = part == 3
twill = np.sin((x + h) * 11) * 0.012 + (k.tri(2.4, 3) - 0.5) * 0.05
val = 0.25 + twill
val = np.where(sh & (z > 0) & (np.abs(np.hypot(ax - 9.0, h - 37.0) - 3.2) < 0.1) & (ax < 9) & (h > 37), 0.15, val)
val = np.where(sh & (z > 0) & (np.abs(x - 1.0) < 0.08) & (h > 37) & (h < 45), 0.15, val)
val = np.where(sh & (z < 0) & (np.abs(h - 40.5) < 0.08) & (ax > 2) & (ax < 7), 0.15, val)
k.val = np.where(sh, val, k.val)
k.gold |= sh & (h > 47.5) & (np.abs(h - (52.0 - 3.0 * np.clip((ax - 7.0) / 5.0, 0, 1) ** 1.2) + 0.8) < 0.07) & (np.sin(ang * 70) > 0)
# socks: fine knit; ribbing on cuffs and bands
so = part == 6
k.val = np.where(so, 0.27 + 0.02 * np.sin(h * 14) + (k.tri(6, 4) - 0.5) * 0.02 + 0.04 * ss(0.5, 0.95, N[..., 2]), k.val)
rb = part == 8
k.val = np.where(rb, 0.3 - 0.05 * (np.sin(ang * 46 + x * 3) > 0.3), k.val)
# sneakers: panels, toe cap, white laces
sn = part == 7
val = 0.25 + 0.06 * ss(0.5, 0.95, N[..., 2] * 0.7 + N[..., 1] * 0.4) + (k.tri(5, 5) - 0.5) * 0.03
val = np.where(sn & (np.abs(np.hypot(z - 4.0, h - 126.0) - 3.2) < 0.1), 0.16, val)
k.val = np.where(sn, val, k.val)
lace = sn & (z > 2.5) & (z < 8.5) & (h < 127) & (np.abs(np.abs(x - np.sign(x) * 11.5) - np.abs(((z * 1.3) % 2.0) - 1.0) * 1.3) < 0.16)
k.set_raw(lace, np.array([0.95, 0.95, 0.95]))
k.save(gold_parts=())
