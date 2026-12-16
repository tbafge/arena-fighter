# Paint the Executive Tailored Suit atlas.
import sys, numpy as np
sys.path.insert(0, __import__('os').path.dirname(__file__))
from paint_kit import Bake
k = Bake(sys.argv[1]); x, y, z, h, part, N = k.x, k.y, k.z, k.h, k.part, k.N
ss = k.ss; ax = np.abs(x); ang = np.arctan2(x, z - 0.5)

# ---------------------------------------------------------------- shirt --
sh = part == 1
weave = np.sin(x * 22) * 0.006 + np.sin(h * 22) * 0.006 + (k.tri(3.0, 1) - 0.5) * 0.03
val = 0.3 + weave
# soft folds: diagonal pulls from the armpits to the waist, gathers at the tuck
val -= 0.05 * np.exp(-((ax - 9.5 + (h - 16) * 0.12) / 1.2) ** 2) * ss(14, 20, h) * (1 - ss(36, 40, h))
val -= 0.035 * (np.sin(x * 2.4) * 0.5 + 0.5) * ss(34, 41, h)
val -= 0.03 * np.exp(-((h - 21) / 1.4) ** 2) * (z > 0)                  # under the chest
k.val = np.where(sh, val, k.val)
# button placket with stitch lines and buttons
front = sh & (z > 0)
k.val = np.where(front & (ax < 0.95) & (h > 7) & (h < 42), 0.33 + weave, k.val)
k.val = np.where(front & (np.abs(ax - 0.95) < 0.07) & (h > 7) & (h < 42), 0.22, k.val)
for bh in (11, 16, 21, 26, 31, 36, 40):
    k.val = np.where(front & (np.hypot(x, h - bh) < 0.34), 0.42, k.val)
# chest pocket (wearer's left)
pk = front & (x > 3.2) & (x < 6.8) & (h > 12) & (h < 16.6)
k.val = np.where(pk & ((np.abs(x - 3.2) < 0.07) | (np.abs(x - 6.8) < 0.07) | (np.abs(h - 16.6) < 0.07) | (np.abs(h - 12.0) < 0.07)), 0.22, k.val)
k.val = np.where(pk & (h > 15.6) & (h < 16.5), 0.27, k.val)
# back yoke seam, side seams
k.val = np.where(sh & (z < -1) & (np.abs(h - 8.5 - 0.02 * ax ** 2) < 0.07), 0.22, k.val)
k.val = np.where(sh & (np.abs(z + 0.6) < 0.08) & (ax > 8) & (h > 12), 0.24, k.val)
# sleeves: seam along the underside, soft elbow folds
k.val = np.where(sh & (ax > 14) & (np.abs(np.sin(h * 1.1 + x * 0.3)) < 0.1) & (h > 22), 0.25, k.val)
# collar and rolled cuffs: stitched edges
co = part == 2
k.val = np.where(co, 0.32 + weave, k.val)
k.val = np.where(co & ((np.abs(h - 2.4) < 0.08) | (np.abs(h - 6.2) < 0.08)), 0.24, k.val)
ro = part == 8
k.val = np.where(ro, 0.28 + weave - 0.04 * (np.sin(h * 3.2) > 0.6), k.val)

# ------------------------------------------------------------- trousers --
tr = part == 6
twill = np.sin((x + h) * 9) * 0.01 + np.sin((z - h) * 9) * 0.01 + (k.tri(2.2, 5) - 0.5) * 0.04
val = 0.24 + twill
for s in (-1, 1):
    cx = np.interp(h, [45, 88, 120], [6.6, 11.0, 14.0]) * s
    legside = (np.sign(x) == s) & (h > 46)
    crease = legside & (np.abs(x - cx) < 0.12) & (z > 0)
    val = np.where(crease, 0.36, val)
    val = np.where(legside & (np.abs(x - cx) < 0.6) & (z > 0) & ~crease, val + 0.03, val)   # pressed sheen
    val = np.where(legside & (np.abs(x - cx) < 0.12) & (z < 0) & (h > 56), 0.31, val)       # back crease
    val = np.where(legside & (np.abs(z - 0.4) < 0.1) & (np.abs(x - cx) > 3), 0.18, val)      # outseam
# slanted front pockets, back pocket welts, fly
val = np.where(tr & (z > 0) & (np.abs(ax - 6.6 - (h - 39) * 0.45) < 0.1) & (h > 39) & (h < 46), 0.17, val)
val = np.where(tr & (z < 0) & (np.abs(h - 42.5) < 0.12) & (ax > 2.5) & (ax < 7.0), 0.15, val)
val = np.where(tr & (z > 0) & (np.abs(x - 1.2) < 0.09) & (h > 39) & (h < 47), 0.18, val)
val = np.where(tr & (h > 115.5), val - 0.03, val)
k.val = np.where(tr, val, k.val)

# ------------------------------------------------- belt, shoes, watch --
be = part == 4
k.val = np.where(be, 0.2 + (k.tri(6, 3) - 0.5) * 0.05, k.val)
k.val = np.where(be & ((np.abs(h - 36.6) < 0.07) | (np.abs(h - 38.2) < 0.07)) & (np.sin(ang * 70) > 0.2), 0.34, k.val)
k.val = np.where(be & (np.abs(x - 3.2) < 0.15) & (z > 0), 0.14, k.val)                  # belt loop shadow
shoes = part == 7
shine = ss(0.55, 0.95, N[..., 0] * 0.4 + N[..., 2] * 0.85 + N[..., 1] * 0.3)
k.val = np.where(shoes, 0.17 + 0.13 * shine + (k.tri(5, 6) - 0.5) * 0.02, k.val)
k.val = np.where(shoes & (np.abs(z - 6.6) < 0.08) & (h > 125), 0.1, k.val)               # toe cap seam
k.val = np.where(shoes & (h > 130.6), 0.1, k.val)                                       # sole edge
k.val = np.where(part == 9, 0.17 + (k.tri(8, 7) - 0.5) * 0.03, k.val)
dial = part == 10
dial_col = np.array([0.93, 0.93, 0.9])
k.set_raw(dial, dial_col)
# hour marks: dark ticks round the dial (dial faces outward-left: use the y-z angle)
dz = z - np.median(z[dial]) if dial.any() else z
dy = y - np.median(y[dial]) if dial.any() else y
ticks = dial & (np.abs(np.sin(np.arctan2(dy, dz) * 6)) < 0.18) & (np.hypot(dy, dz) > 0.45)
k.set_raw(ticks, np.array([0.12, 0.12, 0.15]))
k.save(gold_parts=(5,))
