# Paint the female Officer Greatcoat atlas.
import sys, numpy as np
sys.path.insert(0, __import__('os').path.dirname(__file__))
from paint_kit import Bake
k = Bake(sys.argv[1]); x, y, z, h, part, N = k.x, k.y, k.z, k.h, k.part, k.N
ss = k.ss; ax = np.abs(x); ang = np.arctan2(x, z - 0.5)

coat = part == 1
twill = np.sin((x + h) * 7.5) * 0.012 + np.sin((z - h) * 7.5) * 0.012 + (k.tri(2.0, 1) - 0.5) * 0.04
k.val = np.where(coat, 0.24 + twill, k.val)
# front overlap edge (right panel over left) with gold piping; seam lines
k.gold |= coat & (z > 0) & (np.abs(x - 5.6) < 0.18) & (h > 6) & (h < 42)
k.val = np.where(coat & (z < 0) & (np.abs(x) < 0.1) & (h > 52), 0.14, k.val)              # back vent seam
k.val = np.where(coat & (z > 0) & (np.abs(np.abs(x) - 8.0) < 0.08) & (h > 14) & (h < 42), 0.32, k.val)   # princess seams
k.val = np.where(coat & (h > 38) & (np.abs(x) > 17), 0.2, k.val)                        # darker cuff bands on the sleeves
# stand collar: gold braid zig-zag
col = part == 3
k.val = np.where(col, 0.27 + twill, k.val)
k.gold |= col & (np.abs(np.abs(((ang * 6) % 2) - 1) - (h - 3.0) / 3.0) < 0.12) & (h > 2.6) & (h < 6.4)
# belt: leather with stitched edges
be = part == 4
k.val = np.where(be, 0.22 + (k.tri(6, 3) - 0.5) * 0.05, k.val)
k.val = np.where(be & ((np.abs(h - 42.4) < 0.08) | (np.abs(h - 45.0) < 0.08)) & (np.sin(ang * 60) > 0.2), 0.42, k.val)
# gloves: white leather with seams on the back of the hand
gl = part == 5
k.val = np.where(gl, 0.3 + (k.tri(5, 4) - 0.5) * 0.03, k.val)
k.val = np.where(gl & (np.abs(np.sin(z * 2.6)) < 0.08) & (h < 52), 0.24, k.val)
# breeches and polished boots
k.val = np.where(part == 6, 0.22 + (k.tri(2, 5) - 0.5) * 0.05, k.val)
bo = part == 7
shine = ss(0.55, 0.95, N[..., 0] * 0.5 + N[..., 2] * 0.85)
k.val = np.where(bo, 0.18 + 0.1 * shine + (k.tri(5, 6) - 0.5) * 0.03, k.val)
k.save(gold_parts=(2,))
