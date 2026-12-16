# Paint the Kung-Fu Tang Top atlas.
import sys, numpy as np
sys.path.insert(0, __import__('os').path.dirname(__file__))
from paint_kit import Bake
k = Bake(sys.argv[1]); x, y, z, h, part, N = k.x, k.y, k.z, k.h, k.part, k.N
ss = k.ss; ax = np.abs(x); ang = np.arctan2(x, z - 0.5)

top = part == 1
u = x * 0.6; w_ = h * 0.6; cu = u - np.round(u); cw = w_ - np.round(w_ + 0.5 * (np.round(u) % 2))
rr = np.sqrt(cu ** 2 + cw ** 2)
coin = ss(0.05, 0.0, np.abs(rr - 0.28)) + ss(0.04, 0.0, np.abs(cu) * (rr < 0.16)) * 0.6
sheen = 0.05 * np.sin(h * 0.8 + x * 0.5 + 1.6 * np.sin(h * 0.2))
k.val = np.where(top, 0.25 + sheen + 0.04 * coin + (k.tri(3, 1) - 0.5) * 0.03, k.val)


def blossom(cx, ch, R, mask):
    dx = x - cx; dh = h - ch; r = np.sqrt(dx * dx + dh * dh); a = np.arctan2(dh, dx)
    petal = R * (0.62 + 0.38 * np.abs(np.cos(2.5 * a)))
    return mask & ((np.abs(r - petal) < 0.17) | (r < R * 0.18) | ((r < R * 0.5) & (np.abs(np.sin(5 * a)) < 0.12)))


front = top & (z > 0); back = top & (z < 0)
# branch across the left chest and a spray near the right hem; one on the back
for (pts, mask) in (([(-8.5, 26), (-6.0, 22), (-3.8, 19.5), (-2.0, 15.5)], front), ([(4.0, 57), (6.5, 53), (8.5, 50.5)], front),
                    ([(-5.5, 30), (-2.0, 25), (1.5, 21), (4.0, 17)], back)):
    p = np.array(pts, float)
    for i in range(len(p) - 1):
        for t in np.linspace(0, 1, 10):
            q = p[i] * (1 - t) + p[i + 1] * t
            k.gold |= mask & ((x - q[0]) ** 2 + (h - q[1]) ** 2 < 0.06)
for (cx, ch, R, m) in ((-6.0, 22.0, 1.5, front), (-3.4, 18.6, 1.2, front), (-7.6, 25.0, 1.0, front), (6.6, 52.8, 1.4, front),
                       (8.6, 50.0, 1.0, front), (-1.5, 24.2, 1.6, back), (2.6, 19.4, 1.3, back)):
    k.gold |= blossom(cx, ch, R, m)
# sash: folded silk
k.val = np.where(part == 3, 0.28 + 0.06 * np.sin(h * 3.2 + np.sin(ang * 8) * 1.3) + (k.tri(4, 2) - 0.5) * 0.03, k.val)
# pants: soft cotton with gathered folds near the ankle
pa = part == 4
k.val = np.where(pa, 0.21 + (k.tri(2, 3) - 0.5) * 0.05 + 0.03 * ss(108, 116, h) * np.sin(ang * 14), k.val)
k.val = np.where(part == 5, 0.17 + (k.tri(5, 4) - 0.5) * 0.04, k.val)
so = part == 6
k.set_raw(so, np.array([0.94, 0.92, 0.88]))
k.set_raw(so & (h < 130.9) & (np.sin((x + z) * 6) > 0.3), np.array([0.84, 0.83, 0.8]))
k.save(gold_parts=(2,))
