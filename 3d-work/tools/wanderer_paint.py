# Paint the Jianghu Wanderer atlas.
import sys, numpy as np
sys.path.insert(0, __import__('os').path.dirname(__file__))
from paint_kit import Bake
k = Bake(sys.argv[1]); x, y, z, h, part, N = k.x, k.y, k.z, k.h, k.part, k.N
ss = k.ss; ax = np.abs(x); ang = np.arctan2(x, z - 0.6)

jacket = part == 1
weave = np.sin(x * 8 + z * 8) * np.sin(h * 8) * 0.012 + (k.tri(2.4, 1) - 0.5) * 0.06
wear = (k.tri(0.6, 2) - 0.5) * 0.06
k.val = np.where(jacket, 0.25 + weave + wear, k.val)
# darned patches with stitched borders (back right, left sleeve)
for cx, ch, w, hgt, zs in ((4.5, 30.0, 3.4, 3.0, -1), (-20.0, 22.0, 2.4, 2.6, 0)):
    inside = jacket & (np.abs(x - cx) < w) & (np.abs(h - ch) < hgt) & ((z < 0) if zs < 0 else (np.abs(x) > 15))
    border = inside & ((np.abs(np.abs(x - cx) - w) < 0.25) | (np.abs(np.abs(h - ch) - hgt) < 0.25))
    k.val = np.where(inside, 0.2 + weave, k.val)
    k.val = np.where(border & (np.sin((x + h) * 6) > 0), 0.4, k.val)
# ink-wash bamboo on the back
back = jacket & (z < -1.5)
for sx, lean in ((-3.5, 0.08), (-1.0, -0.05), (1.8, 0.04)):
    stalk = back & (np.abs(x - (sx + lean * (h - 30))) < 0.35) & (h > 14) & (h < 44)
    node = stalk & (np.abs(((h - 14) % 5.5) - 0.2) < 0.25)
    k.val = np.where(stalk, 0.17, k.val); k.val = np.where(node, 0.3, k.val)
for lx, lh, la in ((-2.5, 18.0, 0.6), (0.2, 22.0, -0.5), (2.8, 17.0, 0.4), (-4.8, 26.0, -0.7), (3.2, 27.0, 0.8)):
    dx = x - lx; dh = h - lh; u = dx * np.cos(la) + dh * np.sin(la); v = -dx * np.sin(la) + dh * np.cos(la)
    leaf = back & (np.abs(u) < 2.6) & (np.abs(v) < 0.5 * (1 - (u / 2.6) ** 2))
    k.val = np.where(leaf, 0.16, k.val)
# inner robe + rolled cuffs: fine twill; collar band: key-fret border
k.val = np.where(part == 2, 0.27 + np.sin((x + h) * 6) * 0.015, k.val)
band = part == 3
fret = (np.abs(np.sin(h * 3.2)) > 0.85) | (np.abs(np.sin((h + x) * 3.2)) > 0.92)
k.val = np.where(band, 0.27 + 0.07 * fret, k.val)
# scarf: knit with a striped end band
sc = part == 4
k.val = np.where(sc, 0.27 + np.sin(ang * 30 + h) * 0.015 + 0.06 * ((h > 33) & (np.sin(h * 3) > 0.3)), k.val)
# rope: twisted straw (raw, stays bright)
rope = part == 5
tw = 0.9 + 0.05 * np.sin((h * 4 + ang * 6) * 2.0)
k.set_raw(rope, np.stack([tw, tw * 0.88, tw * 0.62], -1))
# gourd: lacquered calabash with speckles, raw
gd = part == 9
g = 0.9 + 0.06 * (k.tri(4, 7) - 0.5)
k.set_raw(gd, np.stack([g, g * 0.66, g * 0.32], -1))
k.val = np.where(part == 10, 0.45, k.val)                    # red cord (accent)
# trousers, wraps, boots
k.val = np.where(part == 6, 0.21 + (k.tri(2, 5) - 0.5) * 0.06, k.val)
k.val = np.where(part == 8, 0.3 + 0.04 * np.sin(h * 9), k.val)
bo = part == 7
k.val = np.where(bo, 0.19 + (k.tri(5, 6) - 0.5) * 0.05, k.val)
k.val = np.where(bo & (h > 129.5) & (h < 130.3), 0.42, k.val)
k.save()
