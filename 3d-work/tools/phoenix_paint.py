# Paint the Phoenix Battle Armor dye-map atlas from the Blender bakes.
import sys, numpy as np
from PIL import Image
OUT = sys.argv[1]
B = np.load(OUT + '/bakes.npz')
POS = B['pos']; part = np.round(B['pid'].astype(np.float32) * 32).astype(int)
N = B['nrm'].astype(np.float32) * 2 - 1; ao = np.clip(B['ao'].astype(np.float32), 0, 1)
P = (POS[..., :3] - 0.5) * 256; x, y, z = P[..., 0], P[..., 1], P[..., 2]; h = -y; ax = np.abs(x)
cover = POS[..., 3] > 0.5


def noise2(u, v, f, seed):
    g = np.random.default_rng(seed).random((257, 257))
    u = u * f; v = v * f; iu = np.floor(u).astype(int) % 256; iv = np.floor(v).astype(int) % 256
    fu = u - np.floor(u); fv = v - np.floor(v); fu = fu * fu * (3 - 2 * fu); fv = fv * fv * (3 - 2 * fv)
    return (g[iu, iv] * (1 - fu) + g[iu + 1, iv] * fu) * (1 - fv) + (g[iu, iv + 1] * (1 - fu) + g[iu + 1, iv + 1] * fu) * fv


def tri(f, seed):
    w = np.abs(N) ** 4; w /= w.sum(-1, keepdims=True) + 1e-6
    return w[..., 0] * noise2(y, z, f, seed) + w[..., 1] * noise2(x, z, f, seed + 1) + w[..., 2] * noise2(x, y, f, seed + 2)


def ss(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


val = np.full(h.shape, 0.24); gold = np.zeros(h.shape, bool)
ang = np.arctan2(x, z)

# bodice: overlapping scale mail (wraps around the body by angle)
bod = part == 1
u = ang * 4.2; v_ = h * 0.85
row = np.floor(v_); uu = u - 0.5 * (row % 2); fu = uu - np.round(uu); fv = v_ - row
scale_d = np.sqrt(fu ** 2 * 1.3 + (fv - 0.05) ** 2)
scale = np.where(scale_d < 0.62, 0.30 - 0.13 * fv, 0.16)
rim = np.abs(scale_d - 0.6) < 0.06
val = np.where(bod, scale + (tri(4, 1) - 0.5) * 0.04, val)
val = np.where(bod & rim, 0.12, val)
# gold phoenix crest across the chest: spread wings, body, tail
front = bod & (z > 1)
wing_top = 11.2 + 0.55 * ax - 0.055 * ax ** 2
wing_bot = wing_top + np.clip(5.4 - 0.45 * ax, 0.6, None)
wing = front & (ax > 0.8) & (ax < 9.2) & (h > wing_top) & (h < wing_bot)
plumes = np.sin(ax * 3.1 - (h - wing_top) * 0.9) > 0.35
gold |= wing & (plumes | (np.abs(h - wing_top) < 0.3))
gold |= front & (((x / 1.0) ** 2 + ((h - 13.0) / 1.4) ** 2) < 1)
gold |= front & (ax < 0.45 + (h - 14) * 0.09) & (h > 14) & (h < 23) & (np.sin(h * 2.5) > -0.3)

# armor plates: brushed metal, brighter upward-facing, edge lines
plates = part == 3
val = np.where(plates, 0.3 + (noise2(x * 6, h * 0.4, 1, 2) - 0.5) * 0.06 + 0.08 * ss(0.2, 0.8, N[..., 1]), val)
greave = part == 8
val = np.where(greave, 0.27 + (noise2(h * 0.4, ang * 6, 1, 3) - 0.5) * 0.06 + 0.07 * ss(0.3, 0.9, N[..., 2] * np.sign(z + 1e-3)), val)
val = np.where(greave & (np.abs(np.abs(x) - np.where(h < 120, 9.5 + 2.0 * np.clip((h - 88) / 32, 0, 1), 11.5)) < 0.18) & (z > 2) & (h < 118), 0.42, val)
gold |= greave & (np.abs(h - 104) < 0.25) & (z > 0)

# feathers: barbs along the vane, darker eye near the tip
feat = part == 5
barbs = np.sin((h * 1.1 + ax * 1.6) * 3.2)
val = np.where(feat, 0.32 + 0.05 * barbs + (tri(5, 4) - 0.5) * 0.04, val)

# tabard: woven panel, phoenix with a sweeping flame tail on the front, sun crest on the back
tab = part == 6
val = np.where(tab, 0.27 + np.sin(h * 7) * 0.012 + (tri(3, 5) - 0.5) * 0.04, val)
tf = tab & (z > 0)
gold |= tf & (np.abs(ax - (2.6 + 1.2 * np.sin((h - 47) * 0.25))) < 0.22) & (h > 47) & (h < 53)
gold |= tf & (((x / 1.1) ** 2 + ((h - 50.5) / 1.6) ** 2) < 1)
for k_ in range(3):
    tail_x = (0.5 + k_ * 0.9) * np.sin((h - 52) * 0.22 + k_ * 0.8) * (1 + (h - 52) / 30)
    gold |= tf & (h > 52) & (h < 86) & (np.abs(x - tail_x) < 0.24 + 0.006 * (h - 52))
gold |= tf & (np.abs(h - 87.0) < 0.3)
tb = tab & (z < 0)
rr = np.sqrt(x ** 2 + (h - 58) ** 2)
gold |= tb & ((np.abs(rr - 3.2) < 0.3) | ((rr > 3.8) & (rr < 5.4) & (np.cos(np.arctan2(h - 58, x) * 12) > 0.6)))

# leggings: fine knit
val = np.where(part == 7, 0.2 + np.sin(ang * 40) * 0.012 + (tri(4, 6) - 0.5) * 0.03, val)

col = np.repeat(val[..., None], 3, -1)
GOLD = np.array([0.66, 0.5, 0.2])
gcol = GOLD * (0.8 + 0.4 * tri(3, 8))[..., None]
col = np.where(((part == 2) | gold)[..., None], gcol, col)
col = col * (0.45 + 0.55 * ao)[..., None]
col = np.where(cover[..., None], col, 0.2)
Image.fromarray((np.clip(col, 0, 1) * 255).astype(np.uint8)).save(OUT + '/atlas.jpg', quality=90)
Image.fromarray(np.clip(part * 8, 0, 255).astype(np.uint8)).save(OUT + '/parts.png')
print('painted')
