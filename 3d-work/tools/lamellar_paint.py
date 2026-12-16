# Paint the Lamellar War General atlas.
import sys, numpy as np
sys.path.insert(0, __import__('os').path.dirname(__file__))
from paint_kit import Bake
k = Bake(sys.argv[1]); x, y, z, h, part, N = k.x, k.y, k.z, k.h, k.part, k.N
ss = k.ss; ang = np.arctan2(x, z - 0.6); ax = np.abs(x)


def lamellar(u, v_, pw=1.15, ph=1.7):
    """rows of small laced plates: light plate faces, dark gaps, lacing dots"""
    row = np.floor(v_ / ph); uu = u / pw - 0.5 * (row % 2); fu = uu - np.round(uu); fv = v_ / ph - row
    face = (np.abs(fu) < 0.42) & (fv > 0.08)
    shade = 0.34 + 0.08 * (1 - fv) + 0.04 * (k.tri(5, 11) - 0.5)
    lace = (np.abs(fu) < 0.12) & (np.abs(fv - 0.86) < 0.07)
    return np.where(face, shade, 0.14), lace


cu = part == 1
val_l, lace = lamellar(ang * 10.5, h)
k.val = np.where(cu, val_l, k.val)
k.val = np.where(cu & lace, 0.5, k.val)
# lames, tassets, gorget, vambraces: same lamellar on local coordinates
pl = part == 3
val_p, lace_p = lamellar(np.where(np.abs(N[..., 0]) > 0.6, z, x) * 1.0, h, 1.25, 1.5)
k.val = np.where(pl, val_p + 0.05 * ss(0.2, 0.8, N[..., 1]), k.val)
k.val = np.where(pl & lace_p, 0.5, k.val)
# under-robe: cloud brocade, gold hem band
robe = part == 4
cl = np.sin(x * 1.1 + np.sin(h * 0.9) * 1.5) * np.sin(h * 0.8 + np.sin(x * 0.7))
k.val = np.where(robe, 0.25 + 0.04 * (cl > 0.55) + (k.tri(3, 2) - 0.5) * 0.04, k.val)
k.gold |= robe & (h > 94) & (h < 96.6) & (np.sin(x * 2.4 + z * 2.4) > -0.2)
# leather: belt and straps with stitch lines
lea = part == 5
k.val = np.where(lea, 0.24 + (k.tri(6, 4) - 0.5) * 0.07, k.val)
st = lea & (((np.abs(h - 42.9) < 0.1) | (np.abs(h - 47.3) < 0.1)) & (np.sin(ang * 60) > 0.2))
k.val = np.where(st, 0.42, k.val)
# lion face on the buckle (darker gold ridges)
buckle = (part == 2) & (np.abs(h - 45.1) < 2.7) & (z > 9) & (ax < 2.8)
rr = np.sqrt(x ** 2 + (h - 45.4) ** 2)
mane = buckle & (np.abs(np.sin(np.arctan2(h - 45.4, x) * 9)) > 0.75) & (rr > 1.6)
eyes = buckle & (np.abs(h - 44.6) < 0.28) & (np.abs(ax - 0.8) < 0.3)
k.set_raw(mane | eyes, np.array([0.36, 0.26, 0.08]))
# mirror: burnished bronze (follows trim) with engraved rings and a darker boss
mir = part == 8
rm = np.sqrt(x ** 2 + (h - 20) ** 2)
k.gold |= mir & ~((np.abs(rm - 1.6) < 0.14) | (np.abs(rm - 2.9) < 0.12))
k.set_raw(mir & ((np.abs(rm - 1.6) < 0.14) | (np.abs(rm - 2.9) < 0.12) | (z < -2)), np.array([0.36, 0.26, 0.08]))
# trousers, boots, sash
k.val = np.where(part == 6, 0.21 + (k.tri(2, 5) - 0.5) * 0.05, k.val)
bo = part == 7
k.val = np.where(bo, 0.2 + (k.tri(5, 6) - 0.5) * 0.05 + 0.07 * ss(0.5, 0.95, N[..., 2]), k.val)
k.gold |= bo & (np.abs(h - 104) < 0.3)
k.val = np.where(part == 9, 0.28 + 0.05 * np.sin(h * 3 + ax), k.val)
k.save(gold_parts=(2,))
