# Build a per-texel dye map for a Tripo garment so the colour pickers recolour it.
#  R = channel*40 (0 raw, 1 outfit, 2 accent, 3 pants, 4 shoes, 5 trim)
#  G = the channel's mean luminance (relative shading reference)
# Also returns the outfit's original palette (channel mean colours) for defaults.
# usage: python3 tripo_dyemap.py garment.json out_prefix
import sys, io, json, base64, colorsys, numpy as np
from PIL import Image
src, pre = sys.argv[1:3]
d = json.load(open(src))
pan, end, enc, jpg = d[:4]
raw = base64.b64decode(enc)
a = np.frombuffer(raw[:end], dtype=np.uint8).reshape(-1, 14)
P = a[:, :6].copy().view('<i2').reshape(-1, 3) / 160
UV = a[:, 10:14].copy().view('<u2').reshape(-1, 2) / 65535
I = np.frombuffer(raw[end:], dtype='<u2').reshape(-1, 3).astype(int)
reg = np.concatenate([[r] * c for r, c, e in pan])
tex = Image.open(io.BytesIO(base64.b64decode(jpg))).convert('RGB')
R = 512
img = np.asarray(tex.resize((R, R), Image.BILINEAR)).astype(np.float32) / 255

# --- rasterise UV triangles: height and region per texel -----------------------
hmap = np.full((R, R), np.nan); rmap = np.full((R, R), -1)
RID = {'head': 0, 'arm': 1, 'torso': 2, 'robe': 3, 'leg': 4}
h = -P[:, 1]; rid = np.array([RID[r] for r in reg])
for t in I:
    uv = UV[t] * (R - 1)
    x0, y0 = np.floor(uv.min(0)).astype(int); x1, y1 = np.ceil(uv.max(0)).astype(int)
    if x1 - x0 > R / 2 or y1 - y0 > R / 2:
        continue
    xs, ys = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1))
    p = np.c_[xs.ravel() + 0.5, ys.ravel() + 0.5]
    A, B, C = uv
    den = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1])
    if abs(den) < 1e-9:
        continue
    l1 = ((B[1] - C[1]) * (p[:, 0] - C[0]) + (C[0] - B[0]) * (p[:, 1] - C[1])) / den
    l2 = ((C[1] - A[1]) * (p[:, 0] - C[0]) + (A[0] - C[0]) * (p[:, 1] - C[1])) / den
    l3 = 1 - l1 - l2
    ins = (l1 >= -0.02) & (l2 >= -0.02) & (l3 >= -0.02)
    px, py = xs.ravel()[ins], ys.ravel()[ins]
    ok = (px >= 0) & (px < R) & (py >= 0) & (py < R)
    px, py = px[ok], py[ok]
    hv = (l1[ins][ok] * h[t[0]] + l2[ins][ok] * h[t[1]] + l3[ins][ok] * h[t[2]])
    hmap[py, px] = hv; rmap[py, px] = rid[t[np.argmax([l1[ins][ok].mean(), l2[ins][ok].mean(), l3[ins][ok].mean()])]]
cov = ~np.isnan(hmap)
# dilate coverage a few texels so seams sample sensible values
for _ in range(3):
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        sh = np.roll(np.roll(hmap, dy, 0), dx, 1); sr = np.roll(np.roll(rmap, dy, 0), dx, 1)
        fill = ~cov & ~np.isnan(sh)
        hmap[fill] = sh[fill]; rmap[fill] = sr[fill]; cov = ~np.isnan(hmap)

# --- colour clusters --------------------------------------------------------------
X = img[cov]
rng = np.random.default_rng(1)
K = 8
cent = X[rng.choice(len(X), 1)]
for _ in range(K - 1):          # k-means++ seeding
    dmin = ((X[:, None] - cent[None]) ** 2).sum(-1).min(1)
    cent = np.vstack([cent, X[rng.choice(len(X), 1, p=dmin / dmin.sum())]])
for _ in range(25):
    lab = ((X[:, None] - cent[None]) ** 2).sum(-1).argmin(1)
    cent = np.array([X[lab == k].mean(0) if (lab == k).any() else cent[k] for k in range(K)])
lab_all = np.full((R, R), -1); lab_all[cov] = lab
role = {}; hsv = {}; area = {}
for k in range(K):
    r_, g_, b_ = cent[k]; hsv[k] = colorsys.rgb_to_hsv(r_, g_, b_); area[k] = (lab == k).mean()
    hh_, s_, v_ = hsv[k]; hue = hh_ * 360
    if 5 <= hue <= 45 and 0.18 <= s_ <= 0.7 and v_ > 0.55:
        role[k] = 'raw'                        # skin
    elif 28 <= hue <= 62 and s_ > 0.35 and v_ > 0.42 and r_ - b_ > 0.18:
        role[k] = 'trim'                       # gold / brass
    elif s_ < 0.14 and v_ > 0.7 and area[k] < 0.12:
        role[k] = 'raw'                        # white gloves, shirts, highlights
rest = [k for k in range(K) if k not in role]
base = max(rest, key=lambda k: area[k]) if rest else int(np.bincount(lab).argmax())
bh, bs, bv = hsv[base]
def hue_gap(a_, b2):
    d_ = abs(a_ - b2) * 360; return min(d_, 360 - d_)
acc_area = 0
for k in sorted(rest, key=lambda k: -hsv[k][1]):
    hh_, s_, v_ = hsv[k]
    distinct = (s_ > 0.3 and v_ > 0.12 and (hue_gap(hh_, bh) > 35 or bs < 0.2)) or (s_ > 0.35 and v_ > 1.6 * bv)
    if k != base and distinct and acc_area + area[k] < 0.4:
        role[k] = 'accent'; acc_area += area[k]
    else:
        role[k] = 'cloth'
# a second, clearly different cloth (e.g. a white top over a teal dress)
# follows the lining colour
cands = [k for k in rest if role[k] == 'cloth' and k != base and area[k] > 0.04
         and np.linalg.norm(cent[k] - cent[base]) > 0.28]
if cands:
    role[max(cands, key=lambda k: area[k])] = 'lining'
ch = np.zeros((R, R), int)
for k, r in role.items():
    m = lab_all == k
    if r == 'raw':
        ch[m] = 0
    elif r == 'trim':
        ch[m] = 5
    elif r == 'accent':
        ch[m] = 2
    elif r == 'lining':
        ch[m] = 6
    else:
        lower = (rmap == 4) & (hmap > 48)
        feet = (rmap == 4) & (hmap > 112)
        ch[m & ~lower] = 1
        ch[m & lower] = 3
        ch[m & feet] = 4
L = img @ np.array([0.299, 0.587, 0.114])
Lref = np.zeros((R, R)); palette = {}
names = {1: 'outfit', 2: 'accent', 3: 'pants', 4: 'shoes', 5: 'trim', 6: 'lining'}
for c in names:
    m = (ch == c) & cov
    if m.any():
        Lref[m] = L[m].mean()
        palette[names[c]] = '#%02x%02x%02x' % tuple(int(round(v * 255)) for v in np.median(img[m], 0))
out = np.zeros((R, R, 3), np.uint8)
out[..., 0] = np.where(cov, ch * 40, 0); out[..., 1] = np.clip(Lref * 255, 0, 255).astype(np.uint8)
Image.fromarray(out).save(pre + '_dye.png', optimize=True)
# debug overlay
cols = np.array([[0.9, 0.9, 0.9], [0.2, 0.4, 1], [1, 0.2, 0.2], [0.2, 0.9, 0.3], [0.9, 0.5, 0.1], [1, 0.9, 0], [0.8, 0.3, 0.9]])
dbg = np.where(cov[..., None], img * 0.45 + cols[ch] * 0.55, img * 0.3)
Image.fromarray((dbg * 255).astype(np.uint8)).save(pre + '_dye_debug.png')
json.dump({'palette': palette, 'roles': {int(k): v for k, v in role.items()},
           'clusters': [[round(float(x), 3) for x in c] + [round(float((lab == k).mean()), 3)] for k, c in enumerate(cent)]},
          open(pre + '_dye.json', 'w'))
print(src.split('/')[-1], 'palette', palette)
