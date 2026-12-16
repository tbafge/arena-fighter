# Paint the Storm Fist atlas.
import sys, numpy as np
sys.path.insert(0, __import__('os').path.dirname(__file__))
from paint_kit import Bake
k = Bake(sys.argv[1]); x, y, z, h, part, N = k.x, k.y, k.z, k.h, k.part, k.N
ss = k.ss; ax = np.abs(x); ang = np.arctan2(x, z - 0.5)
silk = (k.tri(2.4, 1) - 0.5) * 0.025 + 0.035 * ss(0.55, 0.95, N[..., 2] * 0.8 + N[..., 1] * 0.4)
# bandages: cotton weave, overlapping band edges, slightly worn
bd = part == 1
weave = (np.sin(h * 14 + x * 1.5) * 0.5 + 0.5) * 0.015 + (np.sin((x + z) * 11) * 0.5 + 0.5) * 0.01
lap = ss(0.0, 0.3, ((h * 0.62 + x * 0.05) % 1.0)) * 0.03
k.val = np.where(bd, 0.86 + weave + lap - 0.05 * (k.tri(3.0, 7) > 0.82), k.val)
# scarf: red silk with a sheen; diagonal wrap folds round the neck
sc = part == 2
fold = np.where(h < 9, 0.03 * np.sin(ang * 3.0 + h * 1.6) - 0.025 * (np.abs(np.sin(ang * 1.5 + h * 0.8)) < 0.12), 0.0)
k.val = np.where(sc, 0.27 + silk + fold + 0.015 * np.sin(h * 0.9 + x * 0.4), k.val)
# trousers: heavy cotton with soft folds; gold lightning embroidered down each outer seam, gold cuff lines
tr = part == 3
k.val = np.where(tr, 0.24 + (k.tri(2.2, 5) - 0.5) * 0.05 + np.sin((x * 0.6 + h) * 7) * 0.006, k.val)
outn = N[..., 0] * np.sign(x)
per = 9.0; amp = 3.0; ph_ = ((h - 52) / per) % 1.0
zl = 0.6 + np.where(ph_ < 0.8, ph_ / 0.8, (1 - ph_) / 0.2) * amp - amp / 2    # jagged lightning: long slant, sharp kick back
thick = 0.28 * np.where(ph_ < 0.8, np.hypot(1, amp / (0.8 * per)), np.hypot(1, amp / (0.2 * per)))
k.gold |= tr & (h > 50) & (h < 106) & (outn > 0.5) & (np.abs(z - zl) < thick)
k.gold |= tr & (h > 113.6) & ((np.abs(h - 114.75) < 0.17) | (np.abs(h - 116.55) < 0.17))
k.gold |= tr & (h < 41.5) & (np.abs(h - 37.65) < 0.14)
# drawstring cord
k.val = np.where(part == 7, 0.25 + 0.04 * np.sin(h * 30 + x * 30), k.val)
# gloves: leather grain
gl = part == 5
k.val = np.where(gl, 0.16 + 0.1 * ss(0.5, 0.95, N[..., 1] * 0.5 + N[..., 2] * 0.7), k.val)
# slippers: canvas with a darker sole
sl = part == 6
k.val = np.where(sl, 0.2 + (k.tri(2.0, 2) - 0.5) * 0.04, k.val)
k.val = np.where(sl & (h > 130.4), 0.09, k.val)
k.save(gold_parts=())
