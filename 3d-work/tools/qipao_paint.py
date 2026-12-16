# Paint the Club Qipao dye-map atlas from the Blender bakes.
import sys, numpy as np
from PIL import Image
OUT = sys.argv[1]
B = np.load(OUT + '/bakes.npz')
POS = B['pos']; part = np.round(B['pid'].astype(np.float32) * 32).astype(int)
N = B['nrm'].astype(np.float32) * 2 - 1; ao = np.clip(B['ao'].astype(np.float32), 0, 1)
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


dress = part == 1
gold = np.zeros(h.shape, bool)
# silk: soft diagonal sheen streaks + fine weave + scattered brocade florets
sheen = 0.06 * np.sin((h * 0.9 + x * 0.6) + 2.0 * np.sin(h * 0.21)) + 0.03 * np.sin(h * 2.3 - x * 1.4)
weave = (tri(3.0, 1) - 0.5) * 0.035
u = x * 0.5; w_ = h * 0.5; cu = u - np.round(u); cw = w_ - np.round(w_ + 0.5 * (np.round(u) % 2))
rr = np.sqrt(cu ** 2 + cw ** 2); th = np.arctan2(cw, cu)
floret = ss(0.05, 0.0, np.abs(rr - (0.16 + 0.05 * np.cos(5 * th))))
val = np.where(dress, 0.25 + sheen + weave + 0.06 * floret, 0.24)


def peony(cx, ch, R, mask):
    dx = x - cx; dy = h - ch; r = np.sqrt(dx * dx + dy * dy); a = np.arctan2(dy, dx)
    outer = R * (0.72 + 0.28 * np.abs(np.cos(2.5 * a)))
    inner = R * 0.5 * (0.7 + 0.3 * np.abs(np.cos(2.5 * a + 0.6)))
    return mask & ((np.abs(r - outer) < 0.22) | (np.abs(r - inner) < 0.18) | (r < R * 0.14))


def leaf(cx, ch, L, ang, mask):
    dx = x - cx; dy = h - ch; ca, sa = np.cos(ang), np.sin(ang)
    u_ = dx * ca + dy * sa; v_ = -dx * sa + dy * ca
    edge = np.abs(np.abs(v_) - 0.35 * L * np.sqrt(np.clip(1 - (u_ / L) ** 2, 0, 1))) < 0.16
    vein = (np.abs(v_) < 0.1) & (np.abs(u_) < L)
    return mask & (np.abs(u_) < L) & (edge | vein)


front = dress & (z > 0)
backm = dress & (z < 0)
# branch winding up the front skirt toward the right hip
t_ = np.linspace(0, 1, 80)
bx = -7.5 + 10.0 * t_ + 1.6 * np.sin(t_ * 6); bh = 86 - 36 * t_
for i in range(len(t_) - 1):
    seg = front & (np.abs(x - bx[i]) < 0.6) & (np.abs(h - bh[i]) < 0.6) & (((x - bx[i]) ** 2 + (h - bh[i]) ** 2) < 0.07)
    gold |= seg
for (cx, ch, R) in ((-5.6, 78.0, 2.6), (0.6, 63.0, 3.1), (3.2, 52.5, 2.0)):
    gold |= peony(cx, ch, R, front)
for (cx, ch, L, a) in ((-3.8, 82.0, 1.8, 0.7), (-1.2, 70.0, 2.0, -0.5), (2.4, 58.0, 1.6, 0.9), (-6.6, 72.0, 1.5, -0.9)):
    gold |= leaf(cx, ch, L, a, front)
# smaller spray over the right shoulder (front) and the left shoulder blade (back)
gold |= peony(5.4, 15.5, 1.8, front)
gold |= leaf(3.6, 18.0, 1.3, 0.6, front)
gold |= peony(-4.5, 17.0, 2.2, backm)
gold |= leaf(-1.8, 20.0, 1.5, -0.4, backm)
# boots: leather with a long shine line and a seam at the back
boot = part == 4
val = np.where(boot, 0.21 + (tri(6.0, 3) - 0.5) * 0.04 + 0.08 * ss(0.65, 0.95, N[..., 0] * 0.6 + N[..., 2] * 0.8), val)
val = np.where(boot & (z < -2.5) & (np.abs(x - np.sign(x) * 10.5) < 0.12) & (h < 118), 0.12, val)
val = np.where(part == 5, 0.15, val)

col = np.repeat(val[..., None], 3, -1)
GOLD = np.array([0.66, 0.5, 0.2])
gcol = GOLD * (0.8 + 0.4 * tri(3, 8))[..., None]
col = np.where(((part == 2) | gold)[..., None], gcol, col)
col = col * (0.45 + 0.55 * ao)[..., None]
col = np.where(cover[..., None], col, 0.2)
Image.fromarray((np.clip(col, 0, 1) * 255).astype(np.uint8)).save(OUT + '/atlas.jpg', quality=90)
Image.fromarray(np.clip(part * 8, 0, 255).astype(np.uint8)).save(OUT + '/parts.png')
print('painted')
