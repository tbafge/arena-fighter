# Paint the Academy Unbuttoned atlas.
import sys, numpy as np
sys.path.insert(0, __import__('os').path.dirname(__file__))
from paint_kit import Bake
k = Bake(sys.argv[1]); x, y, z, h, part, N = k.x, k.y, k.z, k.h, k.part, k.N
ss = k.ss; ax = np.abs(x); ang = np.arctan2(x, z - 0.5)
GW_H = [0.0, 6.0, 12.0, 20.0, 27.0, 33.0, 39.0, 45.0]
GW_X = [3.8, 4.6, 5.0, 5.1, 5.0, 5.3, 6.2, 8.0]
gw = np.interp(h, GW_H, GW_X)
vee = 0.7 + 5.6 * np.clip((21.5 - h) / 19.5, 0, 1) ** 0.9

# --------------------------------------------------------------- blazer --
bl = part == 11
twill = np.sin((x + h) * 11) * 0.008 + np.sin((z - h) * 11) * 0.008 + (k.tri(2.6, 1) - 0.5) * 0.035
val = 0.25 + twill
front = bl & (z > 0)
# drape: soft vertical shadows on the open front panels, chest roll
val -= 0.035 * np.exp(-((ax - gw - 2.2) / 1.1) ** 2) * ss(22, 30, h) * (z > 0)
val += 0.03 * np.exp(-((ax - gw - 1.2) / 0.9) ** 2) * ss(24, 32, h) * (z > 0)
val -= 0.04 * np.exp(-((h - 16.5) / 2.2) ** 2) * (z > 0) * (ax > 8)
# princess seams, back centre seam, side panels
val = np.where(bl & (z > 0) & (np.abs(ax - 8.4 + 0.05 * (h - 20)) < 0.07) & (h > 17) & (h < 44), 0.16, val)
val = np.where(bl & (z < -1) & (np.abs(x) < 0.07) & (h > 2) & (h < 44), 0.16, val)
val = np.where(bl & (np.abs(z + 1.2) < 0.08) & (ax > 7) & (h > 13) & (h < 44), 0.17, val)
# pick stitching along the open front edges and the hem
edge = front & (ax - gw > 0.35) & (ax - gw < 0.5) & (h > 22) & (h < 44.4)
val = np.where(edge & (np.sin(h * 9) > 0), 0.36, val)
val = np.where(bl & (h > 43.6) & (h < 43.75) & (np.sin(ang * 90) > 0), 0.34, val)
# breast welt pocket (wearer's left) and two flap pockets at the hips
wp = front & (x > 7.4) & (x < 11.0) & (np.abs(h - 15.6 + (x - 7.4) * 0.06) < 0.5)
val = np.where(wp, 0.21, val)
val = np.where(front & (x > 7.4) & (x < 11.0) & (np.abs(h - 16.1 + (x - 7.4) * 0.06) < 0.06), 0.14, val)
for s in (-1, 1):
    fl = front & (np.sign(x) == s) & (ax > gw + 1.8) & (ax < gw + 6.6) & (h > 35.6) & (h < 38.4)
    val = np.where(fl, val - 0.02, val)
    val = np.where(front & (np.sign(x) == s) & (ax > gw + 1.8) & (ax < gw + 6.6) & (np.abs(h - 38.4) < 0.08), 0.13, val)
    val = np.where(front & (np.sign(x) == s) & (ax > gw + 1.8) & (ax < gw + 6.6) & (np.abs(h - 35.6) < 0.07), 0.15, val)
# sleeves: pushed-up bunching near the end and elbow creases
sl = bl & (ax > 13.5)
val = np.where(sl, val - 0.045 * (np.sin(h * 2.6 + ang * 2.0) > 0.55) * ss(18, 26, h), val)
val = np.where(sl & (np.abs(np.sin(h * 1.3)) < 0.08) & (h > 12) & (h < 27), 0.18, val)
k.val = np.where(bl, val, k.val)
# gold academy crest below the welt: shield with a dark chevron
cx, ch_ = 9.2, 18.4
dx, dh = x - cx, h - ch_
shield = front & (dh > -1.3) & (dh < 1.8) & (np.abs(dx) < 1.25 - np.clip(dh - 0.6, 0, None) * 0.9)
k.gold |= shield & ~(np.abs(np.abs(dx) * 0.8 - (dh + 0.1)) < 0.17) & ~(np.hypot(dx, dh + 0.7) < 0.24)
k.val = np.where(shield, 0.12, k.val)

# ---------------------------------------------------------------- lapels --
la = part == 12
k.val = np.where(la, 0.12 + twill * 0.5 + 0.03 * ss(0.5, 0.95, N[..., 2]), k.val)
# lapel buttonhole (wearer's left), satin facing sheen
k.val = np.where(la & (x > 3) & (np.abs(h - 12.5) < 0.16) & (np.abs(x - 6.6) < 0.8), 0.26, k.val)

# ------------------------------------------------------------- knit vest --
ve = part == 4
cable = np.abs(((x + 30) % 1.1) - 0.55) / 0.55
chev = np.abs(((h + np.abs(((x + 30) % 1.1) - 0.55) * 1.2) % 1.4) - 0.7) / 0.7
val = 0.31 + 0.035 * (cable < 0.25) - 0.025 * (chev < 0.25) + (k.tri(4, 3) - 0.5) * 0.03
val -= 0.04 * np.exp(-((h - 20) / 1.6) ** 2) * (z > 0)
# ribbed hem band
hem = ve & (h > 37.2)
val = np.where(hem, 0.23 + 0.05 * (np.sin(x * 5.5) > 0.3), val)
k.val = np.where(ve, val, k.val)
# gold ribbed V-neck trim
vtrim = ve & (z > 0) & (h < 22.5) & (ax - vee > -0.1) & (ax - vee < 1.0)
k.gold |= vtrim
k.val = np.where(vtrim & (np.sin((h + ax) * 6) > 0.4), 0.3, k.val)

# ------------------------------------------------------- white shirt ----
wh = (part == 1) | (part == 2) | (part == 8) | (part == 13)
weave = np.sin(x * 22) * 0.006 + np.sin(h * 22) * 0.006 + (k.tri(3.0, 1) - 0.5) * 0.02
sv = 0.95 + weave
sv -= 0.05 * (np.sin(x * 2.2 + h * 0.3) * 0.5 + 0.5) * ss(37, 41, h) * (part == 1)   # loose tail folds
placket = (part == 1) & (z > 0) & (ax < 0.9) & (h > 7)
sv = np.where(placket & (np.abs(ax - 0.85) < 0.07), 0.86, sv)
for bh in (11, 16, 21, 26, 31, 36, 40):
    sv = np.where(placket & (np.hypot(x, h - bh) < 0.3), 0.87, sv)
sv = np.where((part == 2) & ((np.abs(h - 2.4) < 0.08) | (np.abs(h - 6.2) < 0.08)), 0.87, sv)
sv = np.where((part == 8) & (np.sin(h * 3.2) > 0.6), sv - 0.04, sv)
sv = np.where((part == 13) & (N[..., 1] > 0.5), sv - 0.03, sv)
k.set_raw(wh, np.stack([sv, sv * 0.995, sv * 0.985], -1))

# ------------------------------------------------------------- trousers --
tr = part == 6
tw = np.sin((x + h) * 9) * 0.01 + np.sin((z - h) * 9) * 0.01 + (k.tri(2.2, 5) - 0.5) * 0.04
val = 0.25 + tw
for s in (-1, 1):
    cx_ = np.interp(h, [45, 88, 120], [6.6, 11.0, 14.0]) * s
    legside = (np.sign(x) == s) & (h > 46)
    crease = legside & (np.abs(x - cx_) < 0.12) & (z > 0)
    val = np.where(crease, 0.35, val)
    val = np.where(legside & (np.abs(x - cx_) < 0.6) & (z > 0) & ~crease, val + 0.025, val)
    val = np.where(legside & (np.abs(z - 0.4) < 0.1) & (np.abs(x - cx_) > 3), 0.18, val)
    val = np.where(legside & (h > 112) & (np.sin(h * 1.6 + x) > 0.75), val - 0.03, val)     # break above the loafer
val = np.where(tr & (z > 0) & (np.abs(ax - 6.6 - (h - 39) * 0.45) < 0.1) & (h > 39) & (h < 46), 0.17, val)
val = np.where(tr & (z > 0) & (np.abs(x - 1.2) < 0.09) & (h > 39) & (h < 47), 0.18, val)
val = np.where(tr & (h > 35.5) & (h < 37.2), 0.21 + tw, val)                               # waistband
k.val = np.where(tr, val, k.val)

# -------------------------------------------------- loafers and watch --
shoes = part == 7
shine = ss(0.55, 0.95, N[..., 0] * 0.4 + N[..., 2] * 0.85 + N[..., 1] * 0.3)
k.val = np.where(shoes, 0.18 + 0.13 * shine + (k.tri(5, 6) - 0.5) * 0.02, k.val)
k.val = np.where(shoes & (h > 130.6), 0.1, k.val)
# moc-toe apron stitch: a U around the top of the toe box
for s in (-1, 1):
    u = shoes & (np.sign(x) == s) & (h > 125.6) & (h < 129.8)
    rr = np.hypot((x - s * 14.0) / 2.6, (z - 6.0) / 4.2)
    k.val = np.where(u & (np.abs(rr - 1.0) < 0.05) & (z > 3.5), 0.31, k.val)
st = part == 9
k.val = np.where(st, 0.14 + 0.08 * ss(0.5, 0.9, N[..., 1]) + (k.tri(8, 7) - 0.5) * 0.03, k.val)
k.val = np.where(st & (h > 120) & (np.abs(np.abs(x) - 14.0) < 0.9) & (N[..., 1] > 0.3), 0.07, k.val)   # penny slot
dial = part == 10
k.set_raw(dial, np.array([0.93, 0.93, 0.9]))
dz = z - np.median(z[dial]) if dial.any() else z
dy = y - np.median(y[dial]) if dial.any() else y
ticks = dial & (np.abs(np.sin(np.arctan2(dy, dz) * 6)) < 0.18) & (np.hypot(dy, dz) > 0.45)
k.set_raw(ticks, np.array([0.12, 0.12, 0.15]))
k.save(gold_parts=(5,))
