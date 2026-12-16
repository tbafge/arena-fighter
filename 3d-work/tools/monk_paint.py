# Paint the Asura Monk Garb atlas.
import sys, numpy as np
sys.path.insert(0, __import__('os').path.dirname(__file__))
from paint_kit import Bake
k = Bake(sys.argv[1]); x, y, z, h, part, N = k.x, k.y, k.z, k.h, k.part, k.N
ss = k.ss; ax = np.abs(x); ang = np.arctan2(x, z - 0.5)

# ------------------------------------------------- patchwork kasaya ----
ka = part == 1
weave = np.sin((x + h) * 12) * 0.008 + np.sin((x - h) * 12) * 0.008 + (k.tri(2.4, 1) - 0.5) * 0.05
# rice-field patches: columns slanted with the drape, rows every ~6 units
col = np.floor((x * 0.97 + h * 0.18 + 40) / 4.6); row = np.floor((h - x * 0.12 + 40) / 6.2)
patch = (np.sin(col * 12.9898 + row * 78.233) * 43758.5453) % 1.0
val = 0.25 + weave + (patch - 0.5) * 0.05
fx = ((x * 0.97 + h * 0.18 + 40) % 4.6); fy = ((h - x * 0.12 + 40) % 6.2)
seam = (np.minimum(fx, 4.6 - fx) < 0.09) | (np.minimum(fy, 6.2 - fy) < 0.09)
stitch = ((np.minimum(fx, 4.6 - fx) > 0.22) & (np.minimum(fx, 4.6 - fx) < 0.3) & (np.sin(h * 8) > 0.3)) | \
         ((np.minimum(fy, 6.2 - fy) > 0.22) & (np.minimum(fy, 6.2 - fy) < 0.3) & (np.sin(x * 8) > 0.3))
val = np.where(seam, 0.15, val)
val = np.where(stitch, val + 0.07, val)
# diagonal drape folds pulling from the left shoulder to the right hip
dd = x * 0.78 + h * 0.62
val -= 0.05 * (np.sin(dd * 1.3) * 0.5 + 0.5) ** 3 * ss(8, 18, h)
val += 0.025 * (np.sin(dd * 1.3 + 1.2) * 0.5 + 0.5) ** 4 * ss(8, 18, h)
# sleeve: soft hanging folds
sl = ka & (x > 13)
val = np.where(sl, 0.25 + weave - 0.05 * (np.sin(ang * 9 + h * 0.4) > 0.55), val)
k.val = np.where(ka, val, k.val)

# ------------------------------------------- brocade band, gold edged ---
bd = part == 2
bro = 0.24 + 0.05 * (np.sin(x * 3.1) * np.sin(h * 3.1) > 0.25) - 0.03 * (np.sin((x + h) * 2.2) > 0.85) + (k.tri(5, 2) - 0.5) * 0.03
k.val = np.where(bd, bro, k.val)

# ----------------------------------------------------------- obi ----
ob = part == 3
k.val = np.where(ob, 0.26 + 0.035 * (np.sin(h * 7.5) > 0.6) + (k.tri(5, 3) - 0.5) * 0.04, k.val)
k.val = np.where(ob & ((np.abs(h - 35.5) < 0.12) | (np.abs(h - 40.1) < 0.12)), 0.17, k.val)

# ------------------------------------------------------ trousers ----
tr = part == 6
val = 0.25 + (k.tri(2.2, 5) - 0.5) * 0.05 + np.sin((x + h) * 10) * 0.008
for s in (-1, 1):
    cx_ = np.interp(h, [45, 88, 96], [6.8, 11.0, 12.0]) * s
    legside = (np.sign(x) == s) & (h > 44)
    # gathered pleats from the waist and the blouse over the wraps
    val = np.where(legside, val - 0.05 * (np.sin((x - cx_) * 2.4 + ang * 2) > 0.6) * (ss(40, 48, h) * (1 - ss(58, 70, h)) + ss(84, 92, h)), val)
    val = np.where(legside & (np.abs(z - 0.5) < 0.1), 0.17, val)
k.val = np.where(tr, val, k.val)

# ------------------------------------- kyahan wraps / tabi / binding --
wr = (part == 7) | (part == 11)
cloth = 0.27 + (k.tri(4, 6) - 0.5) * 0.04
# criss-cross binding cords on the shins and the forearms
t1 = np.abs(((ang * 2.2 + h * 0.75) % 3.2) - 1.6) < 0.12
t2 = np.abs(((-ang * 2.2 + h * 0.75) % 3.2) - 1.6) < 0.12
shin = (part == 7) & (h > 92) & (h < 122.5)
k.val = np.where(wr, cloth, k.val)
k.val = np.where(shin & (t1 | t2), 0.15, k.val)
k.val = np.where(shin & (np.abs(((h - 92) % 2.2) - 1.1) < 0.06), 0.2, k.val)
fa = part == 11
k.val = np.where(fa & (np.abs(((h * 1.4 + ang * 0.6) % 1.8) - 0.9) < 0.1), 0.17, k.val)
tabi = (part == 7) & (h > 122.5)
k.val = np.where(tabi & (np.abs(x - np.sign(x) * 13.2) < 0.12) & (z > 6.5), 0.16, k.val)   # split toe

# -------------------------------------------- straw, straps, talisman --
st = part == 8
weave_s = 0.5 + 0.5 * np.sin(z * 9.0 + np.sin(x * 4) * 0.8)
k.set_raw(st, np.stack([0.66 + 0.1 * weave_s, 0.53 + 0.08 * weave_s, 0.32 + 0.05 * weave_s], -1))
k.val = np.where(part == 9, 0.27 + 0.04 * (np.sin(np.arctan2(y, x) * 40 + h * 6) > 0.3), k.val)
ta = part == 10
paper = np.full(h.shape, 0.9)
glyph = ta & (np.abs(x + 4.6) < 0.75) & ((np.sin(h * 5.5) > 0.2) & (np.sin(x * 9 + h * 2) > -0.3)) & (h > 40.2) & (h < 46.8)
rgb = np.stack([paper, paper * 0.97, paper * 0.9], -1)
rgb[glyph] = np.array([0.62, 0.1, 0.08])
rgb[ta & (np.abs(np.abs(x + 4.6) - 1.05) < 0.1)] = np.array([0.62, 0.1, 0.08])
k.set_raw(ta, rgb)
k.save(gold_parts=(4,))
