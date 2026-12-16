# Paint the Tang Vest v2 atlas from the Blender bakes.
# usage: python3 tang_paint.py OUTDIR
import sys, numpy as np
OUTDIR = sys.argv[1]
B = np.load(OUTDIR + '/bakes.npz')
POS = B['pos']; PIDI = np.stack([B['pid'].astype(np.float32)] * 4, -1); NRM = np.concatenate([B['nrm'].astype(np.float32), np.ones(B['nrm'].shape[:2] + (1,), np.float32)], -1)
AO = np.stack([B['ao'].astype(np.float32)] * 4, -1); prof = B['prof'].tolist(); hem_h = float(B['hem_h'])
P = (POS[..., :3] - 0.5) * 256; px_, py_, pz_ = P[..., 0], P[..., 1], P[..., 2]; hh = -py_
part = np.round(PIDI[..., 0] * 32).astype(int); cover = POS[..., 3] > 0.5
Nn = NRM[..., :3] * 2 - 1
ao = np.clip(AO[..., 0], 0, 1)
rng = np.random.default_rng(7)


def noise2(u, v, freq, seed=0):
    """cheap value noise on two coordinates (bilinear of a random lattice)"""
    g = np.random.default_rng(seed).random((257, 257))
    u = u * freq; v = v * freq; iu = np.floor(u).astype(int) % 256; iv = np.floor(v).astype(int) % 256
    fu = u - np.floor(u); fv_ = v - np.floor(v); fu = fu * fu * (3 - 2 * fu); fv_ = fv_ * fv_ * (3 - 2 * fv_)
    a = g[iu, iv]; b_ = g[iu + 1, iv]; c = g[iu, iv + 1]; d = g[iu + 1, iv + 1]
    return (a * (1 - fu) + b_ * fu) * (1 - fv_) + (c * (1 - fu) + d * fu) * fv_


def tri_noise(freq, seed=0):
    """position noise blended by normal (no stretching on any face)"""
    w = np.abs(Nn) ** 4; w /= w.sum(-1, keepdims=True) + 1e-6
    return (w[..., 0] * noise2(py_, pz_, freq, seed) + w[..., 1] * noise2(px_, pz_, freq, seed + 1)
            + w[..., 2] * noise2(px_, py_, freq, seed + 2))


ss = lambda a, b_, x: np.clip((x - a) / (b_ - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b_ - a), 0, 1))
val = np.full(hh.shape, 0.24)
col = np.zeros(hh.shape + (3,))
GOLD = np.array([0.66, 0.5, 0.2])
weave = (np.sin(px_ * 9.0 + pz_ * 9.0) * np.sin(py_ * 9.0)) * 0.012 + (tri_noise(2.2, 1) - 0.5) * 0.05
gold_mask = np.zeros(hh.shape)

# vest body: brocade of small coin roundels + cloud scrolls, gold hem border,
# gold medallion on the back, cloud embroidery on the chest
vest = part == 1
u = px_ * 0.55; v_ = py_ * 0.55
cell_u = u - np.round(u); cell_v = v_ - np.round(v_ + 0.5 * (np.round(u) % 2))
rr = np.sqrt(cell_u ** 2 + cell_v ** 2)
coin = ss(0.06, 0.0, np.abs(rr - 0.3)) * 1.0 + ss(0.05, 0.0, np.abs(cell_u) * (rr < 0.18)) * 0.5
val = np.where(vest, 0.22 + weave + 0.085 * coin, val)
border = vest & (hh > hem_h - 4.3) & (hh < hem_h - 1.1)
scroll = np.sin(px_ * 1.3 + 1.8 * np.sin(hh * 1.6 + px_ * 0.4)) > 0.55
lines = (np.abs(hh - (hem_h - 4.3)) < 0.25) | (np.abs(hh - (hem_h - 1.1)) < 0.25)
gold_mask += border & (scroll | lines)
rb = np.sqrt(px_ ** 2 + (hh - 21.0) ** 2)
back = vest & (pz_ < -1)
med = back & ((np.abs(rb - 5.4) < 0.42) | (np.abs(rb - 3.8) < 0.28) | ((rb < 3.4) & (np.sin(np.arctan2(hh - 21, px_) * 8 + rb * 1.6) > 0.55)))
gold_mask += med
for sx in (-1, 1):
    rc = np.sqrt(((px_ - sx * 6.3) / 1.0) ** 2 + ((hh - 16.0) / 0.85) ** 2)
    cloud = vest & (pz_ > 0) & (rc < 3.4) & (np.sin(rc * 3.4 - np.arctan2(hh - 16, px_ - sx * 6.3) * 1.0) > 0.45)
    gold_mask += cloud
# stitch lines (lighter dashes) beside the placket and above the hem border
dash = (np.sin(hh * 7.0) > 0.2)
stitch = vest & (pz_ > 0) & (np.abs(np.abs(px_) - 1.9) < 0.07) & dash
stitch |= vest & (np.abs(hh - (hem_h - 5.0)) < 0.07) & (np.sin(px_ * 7.0 + pz_ * 7.0) > 0.2)
val = np.where(stitch, 0.36, val)
# painted pankou trefoil loops, placket edge cords and back yoke cord (gold)
for hk in (11.5, 17.5, 23.5, 29.5, 35.5, 41.0):
    for sx in (-1, 1):
        dx = (px_ - sx * 2.35) / 1.05; dy = (hh - hk) / 0.8
        th = np.arctan2(dy, dx); rr_ = np.sqrt(dx * dx + dy * dy)
        r0 = 0.95 + 0.42 * np.cos(3 * th)
        gold_mask += vest & (pz_ > 0) & (np.abs(rr_ - r0) < 0.2)
gold_mask += vest & (pz_ > 0) & (np.abs(np.abs(px_) - 1.4) < 0.2) & (hh > 6.5)
yoke_h = 12.5 + 2.2 * np.cos(np.clip(px_ / 9.5, -1, 1) * np.pi / 2) ** 2
gold_mask += vest & (pz_ < -1) & (np.abs(hh - yoke_h) < 0.22) & (np.abs(px_) < 9.5)

val = np.where(part == 2, 0.21 + weave + 0.02 * np.sin(hh * 2.2), val)                       # placket
collar = part == 3
val = np.where(collar, 0.23 + weave, val)
gold_mask += collar & (np.abs(Nn[..., 1]) < 0.7) & (np.sin(np.arctan2(px_, pz_ + 1.8) * 22) > 0.6) & (hh > 3) & (hh < 6.5)
# sash silk: sheen bands across the folds
ang = np.arctan2(px_, pz_ - 0.8)
sash = part == 5
val = np.where(sash, 0.27 + 0.07 * np.sin(hh * 2.6 + np.sin(ang * 9) * 1.2) + (tri_noise(4.0, 3) - 0.5) * 0.04, val)
# pants: twill weave, side seam stitching, darker inner thigh
pants = part == 6
twill = np.sin((px_ + py_) * 7.0) * 0.012 + np.sin((pz_ - py_) * 7.0) * 0.012
seam = pants & (np.abs(np.abs(px_) - (np.interp(hh, [p[0] for p in prof], [p[1] + p[2] for p in prof]) - 0.3)) < 0.35) & (hh > 50)
val = np.where(pants, 0.2 + twill + (tri_noise(1.3, 4) - 0.5) * 0.06, val)
val = np.where(seam & (np.sin(hh * 6) > 0), 0.3, val)
val = np.where(part == 7, 0.27 + 0.05 * np.sin(hh * 5.5 + ang * 2) + weave, val)            # wraps / straps
val = np.where(part == 8, 0.16 + weave * 0.8, val)                                              # shoe cloth
sole = part == 9
col_sole = np.array([0.93, 0.91, 0.86])
sole_stitch = sole & (hh < 130.9) & (np.sin((px_ + pz_) * 6) > 0.3)
leather = part == 10
grain = (tri_noise(5.0, 5) - 0.5) * 0.09 + (tri_noise(1.5, 6) - 0.5) * 0.05
val = np.where(leather, 0.24 + grain, val)
gstitch = leather & ((np.abs(hh - 33.6) < 0.1) | (np.abs(hh - 44.8) < 0.1)) & (np.sin(np.arctan2(px_, pz_) * 28) > 0.1)
val = np.where(gstitch, 0.4, val)
# painted studs (gold) on the outer face and a criss-cross lace on the inner face
ga = np.arctan2(px_ - np.sign(px_) * 23.0, pz_ - 0.5)
stud = leather & (np.abs(np.sin((hh - 34.0) * np.pi / 2.2)) > 0.86) & (np.abs(np.abs(np.sin(ga * 1.0)) - 0.94) < 0.06)
lace = leather & (np.abs(np.abs(((hh - 33.5) % 2.2) - 1.1) - np.abs(np.sin(ga * 0.5)) * 1.6) < 0.18) & (np.cos(ga) < -0.75)
val = np.where(lace, 0.1, val)
val = np.where(part == 11, 0.12, val)                                                           # lacing
val = np.where(part == 13, 0.5, val)                                                            # cord (dyed accent)
val = np.where(part == 14, 0.3 + 0.05 * np.sin(px_ * 20), val)                                  # fringe

# compose colour: grey dye map + gold + raw sole + raw jade
col[:] = val[..., None]
gm = np.clip(gold_mask, 0, 1)[..., None] * vest[..., None] + np.clip(gold_mask, 0, 1)[..., None] * collar[..., None] + stud[..., None]
goldpart = (part == 4)[..., None]
gold_col = GOLD * (0.8 + 0.4 * tri_noise(3.0, 8)[..., None])
col = np.where(goldpart, gold_col, col)
col = col * (1 - gm) + gold_col * gm
col = np.where(sole[..., None], np.where(sole_stitch[..., None], np.array([0.35, 0.33, 0.3]), col_sole), col)
jade = part == 12
jcol = np.array([0.55, 0.92, 0.72]) * (0.9 + 0.15 * tri_noise(2.0, 9)[..., None])
col = np.where(jade[..., None], np.clip(jcol, 0, 1), col)
# ambient occlusion
shade = 0.42 + 0.58 * ao
col = col * shade[..., None]
col = np.where(cover[..., None], col, np.array([0.2, 0.2, 0.2]))
from PIL import Image
Image.fromarray((np.clip(col, 0, 1) * 255).astype(np.uint8)).save(OUTDIR + '/tang_atlas.jpg', quality=90)
Image.fromarray((np.clip(ao, 0, 1) * 255).astype(np.uint8)).save(OUTDIR + '/tang_ao.png')


# part map for previews
Image.fromarray(np.clip(part * 8, 0, 255).astype(np.uint8)).save(OUTDIR + '/tang_parts.png')
print('painted')
