# Paint the Starfall Oracle atlas.
import sys, numpy as np
sys.path.insert(0, __import__('os').path.dirname(__file__))
from paint_kit import Bake
k = Bake(sys.argv[1]); x, y, z, h, part, N = k.x, k.y, k.z, k.h, k.part, k.N
ss = k.ss; ax = np.abs(x); ang = np.arctan2(x, z - 0.5)
silk = (k.tri(2.4, 1) - 0.5) * 0.025 + 0.035 * ss(0.55, 0.95, N[..., 2] * 0.8 + N[..., 1] * 0.4)


def starfield(mask, density, seed, big=0.03):
    """painted stars: tiny 4-point sparkles (raw white) + a few pale-gold ones"""
    g = np.random.default_rng(seed)
    cell = 1.6
    cx, cy = np.floor((x + z * 0.6) / cell), np.floor(h / cell)
    hsh = np.sin(cx * 12.9898 + cy * 78.233 + seed) * 43758.5453 % 1.0
    on = mask & (hsh < density)
    fx = ((x + z * 0.6) / cell - cx) - 0.5 - (hsh - 0.5) * 0.4
    fy = (h / cell - cy) - 0.5 + (hsh - 0.5) * 0.4
    r = 0.16 + 0.5 * big * (hsh * 97 % 1.0)
    star = on & ((np.abs(fx) * np.abs(fy) < 0.0025) & (np.abs(fx) + np.abs(fy) < r * 1.6) | (np.hypot(fx, fy) < r * 0.35))
    warm = (hsh * 31 % 1.0) < 0.25
    col = np.where(warm[..., None], np.array([0.98, 0.9, 0.62]), np.array([0.92, 0.95, 1.0]))
    k.set_raw(star, col)


# halter, mini skirt: deep satin with stars
for p_, base in ((1, 0.26), (5, 0.25)):
    m = part == p_
    fold = 0.03 * np.cos(np.arctan2(x, z - 0.6) * 16) * ss(38, 46, h) if p_ == 5 else 0
    k.val = np.where(m, base + silk + fold, k.val)
    starfield(m, 0.16, 3 + p_)
# sash: indigo silk with a sheen band
sa = part == 4
k.val = np.where(sa, 0.25 + silk + 0.03 * np.sin(h * 3.2), k.val)
# long panels + sleeves: pale sheer chiffon, faint stars
for p_ in (6, 7):
    m = part == p_
    k.val = np.where(m, 0.3 + silk + 0.02 * np.sin(x * 1.4 + h * 0.2), k.val)
    starfield(m, 0.06, 9 + p_)
# ribbons
k.val = np.where(part == 9, 0.27 + silk, k.val)
# boots: glossy
bo = part == 8
shine = ss(0.55, 0.95, N[..., 0] * 0.3 + N[..., 2] * 0.85 + N[..., 1] * 0.3)
k.val = np.where(bo, 0.21 + 0.1 * shine, k.val)
starfield(bo & (h < 118), 0.05, 21)
k.val = np.where(bo & (h > 130.6), 0.12, k.val)
k.save(gold_parts=())
