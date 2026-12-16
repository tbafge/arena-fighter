# Paint the Sovereign Haori dye-map atlas from the Blender bakes.
# Grey = dyed by the part's colour channel (value is relief); gold = trim; very light = raw.
import sys, numpy as np
from PIL import Image
OUT = sys.argv[1]
B = np.load(OUT + '/bakes.npz')
POS = B['pos']; part = np.round(B['pid'].astype(np.float32) * 32).astype(int)
N = B['nrm'].astype(np.float32) * 2 - 1; ao = np.clip(B['ao'].astype(np.float32), 0, 1); prof = B['prof']
P = (POS[..., :3] - 0.5) * 256; x, y, z = P[..., 0], P[..., 1], P[..., 2]; h = -y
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


weave = np.sin(x * 9 + z * 9) * np.sin(y * 9) * 0.012 + (tri(2.2, 1) - 0.5) * 0.05
val = np.full(h.shape, 0.24); gold = np.zeros(h.shape, bool)
GOLD = np.array([0.66, 0.5, 0.2])

# robe + sleeves: kikko (hexagon) brocade, five family crests (back, sleeves, chest)
robe = part == 1
q = x * 0.62; r_ = h * 0.62 / 0.866
row = np.floor(r_); qx = q - 0.5 * (row % 2); fx = qx - np.round(qx); fy = r_ - row - 0.5
hexd = np.maximum(np.abs(fx) * 0.866 + np.abs(fy) * 0.5, np.abs(fy))
kikko = ss(0.06, 0.0, np.abs(hexd - 0.46))
val = np.where(robe, 0.23 + weave + 0.06 * kikko, val)


def crest(cx, ch, rad, mask):
    """mitsudomoe-style crest: a ring and three comma swirls"""
    dx = x - cx; dy = h - ch; rr = np.sqrt(dx * dx + dy * dy) / rad; th = np.arctan2(dy, dx)
    ring = np.abs(rr - 0.92) < 0.08
    swirl = (rr < 0.8) & (np.sin(th * 3 + rr * 7.5) > 0.35) & (rr > 0.12)
    return mask & (ring | swirl)


back = robe & (z < -1.5)
gold |= crest(0.0, 12.5, 3.6, back)
for sx in (-1, 1):
    gold |= crest(sx * 21.5, 22.0, 1.9, robe & (np.sign(x) == sx) & (np.abs(x) > 17) & (z < 0))
    gold |= crest(sx * 8.6, 10.5, 1.7, robe & (z > 0))
# collar stitching just outside the band
val = np.where(robe & (np.sin(h * 7 + x * 3) > 0.5) & (np.abs(np.abs(x) - (0.6 + 6.6 * np.clip((37 - h) / 35.5, 0, 1) ** 0.85) - 2.6) < 0.08) & (z > 0), 0.36, val)

# gold collar band with a woven diamond pattern
collar = part == 2
diam = (np.abs(np.sin((h + x) * 2.2)) * np.abs(np.sin((h - x) * 2.2))) > 0.35
gold |= collar
band_shade = np.where(diam, 0.82, 1.0)

# obi: woven silk stripes with darker edges and small diamonds
obi = part == 5
stripe = 0.04 * np.sin(h * 6.5) + 0.03 * (np.sin(h * 1.6) > 0.7)
edge = ss(0.6, 0.0, np.minimum(np.abs(h - 36.8), np.abs(h - 45.8)))
val = np.where(obi, 0.27 + stripe - 0.08 * edge + (tri(3, 3) - 0.5) * 0.04, val)
gold |= obi & (np.abs(h - 41.3) > 2.4) & (np.abs(h - 41.3) < 2.75)

# hakama: pleat valleys, side seams, darker hem band
hak = part == 6
hp = prof[:, 0]
cxh = np.interp(h, hp, prof[:, 1])
side = np.sign(x)
ang = np.arctan2(x - side * cxh, z - 0.5)
pleatv = ss(-0.6, -0.95, np.cos(5 * ang)) * (np.cos(ang) > -0.2) * ss(48, 60, h)
val = np.where(hak, 0.21 + weave * 0.8 - 0.07 * pleatv + 0.03 * ss(110, 114, h), val)
val = np.where(hak & (np.abs(np.abs(ang) - 1.75) < 0.05) & (h > 50), 0.3, val)

# tabi: split toe and stitched sole edge; zori: woven straw (raw)
tabi = part == 8
val = np.where(tabi, 0.24 + weave * 0.6, val)
val = np.where(tabi & (z > 7) & (np.abs(x - side * 13.0) < 0.12), 0.1, val)
zori = part == 9
straw = 0.86 + 0.05 * np.sin(z * 9) * np.sin(x * 3) + (tri(4, 6) - 0.5) * 0.04
val = np.where(part == 7, 0.3 + 0.05 * np.sin(h * 8), val)
val = np.where(part == 10, 0.3 + (tri(6, 7) - 0.5) * 0.1, val)

col = np.repeat(val[..., None], 3, -1)
gcol = GOLD * (0.8 + 0.4 * tri(3, 8))[..., None]
goldpart = (part == 4) | gold
col = np.where(goldpart[..., None], gcol * np.where(collar, band_shade, 1.0)[..., None], col)
col = np.where(zori[..., None], np.stack([straw, straw * 0.93, straw * 0.72], -1), col)
col = col * (0.42 + 0.58 * ao)[..., None]
col = np.where(cover[..., None], col, 0.2)
Image.fromarray((np.clip(col, 0, 1) * 255).astype(np.uint8)).save(OUT + '/atlas.jpg', quality=90)
Image.fromarray(np.clip(part * 8, 0, 255).astype(np.uint8)).save(OUT + '/parts.png')
print('painted')
