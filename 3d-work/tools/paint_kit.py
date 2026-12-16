# Shared texture painting helpers for the Blender bakes.
import numpy as np
from PIL import Image


class Bake:
    def __init__(self, out):
        B = np.load(out + '/bakes.npz')
        self.out = out
        self.POS = B['pos']; self.part = np.round(B['pid'].astype(np.float32) * 32).astype(int)
        self.N = B['nrm'].astype(np.float32) * 2 - 1; self.ao = np.clip(B['ao'].astype(np.float32), 0, 1)
        P = (self.POS[..., :3] - 0.5) * 256
        self.x, self.y, self.z = P[..., 0], P[..., 1], P[..., 2]; self.h = -self.y
        self.cover = self.POS[..., 3] > 0.5
        self.val = np.full(self.h.shape, 0.24); self.gold = np.zeros(self.h.shape, bool)
        self.raw = np.zeros(self.h.shape + (3,)); self.rawm = np.zeros(self.h.shape, bool)

    @staticmethod
    def noise2(u, v, f, seed):
        g = np.random.default_rng(seed).random((257, 257))
        u = u * f; v = v * f; iu = np.floor(u).astype(int) % 256; iv = np.floor(v).astype(int) % 256
        fu = u - np.floor(u); fv = v - np.floor(v); fu = fu * fu * (3 - 2 * fu); fv = fv * fv * (3 - 2 * fv)
        return (g[iu, iv] * (1 - fu) + g[iu + 1, iv] * fu) * (1 - fv) + (g[iu, iv + 1] * (1 - fu) + g[iu + 1, iv + 1] * fu) * fv

    def tri(self, f, seed):
        w = np.abs(self.N) ** 4; w /= w.sum(-1, keepdims=True) + 1e-6
        return (w[..., 0] * self.noise2(self.y, self.z, f, seed) + w[..., 1] * self.noise2(self.x, self.z, f, seed + 1)
                + w[..., 2] * self.noise2(self.x, self.y, f, seed + 2))

    @staticmethod
    def ss(a, b, v):
        t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

    def set_raw(self, mask, rgb):
        self.raw[mask] = rgb if np.ndim(rgb) == 1 else rgb[mask]; self.rawm |= mask

    def save(self, gold_parts=(), ao_k=0.55):
        col = np.repeat(self.val[..., None], 3, -1)
        GOLD = np.array([0.66, 0.5, 0.2])
        gcol = GOLD * (0.8 + 0.4 * self.tri(3, 8))[..., None]
        gm = self.gold.copy()
        for p in gold_parts:
            gm |= self.part == p
        col = np.where(gm[..., None], gcol, col)
        col = col * ((1 - ao_k) + ao_k * self.ao)[..., None]
        # raw colours (metal, skin-tone details, straw) keep their brightness so
        # the shader never mistakes them for dye
        col = np.where(self.rawm[..., None], self.raw * (0.9 + 0.1 * self.ao)[..., None], col)
        col = np.where(self.cover[..., None], col, 0.2)
        Image.fromarray((np.clip(col, 0, 1) * 255).astype(np.uint8)).save(self.out + '/atlas.jpg', quality=90)
        Image.fromarray(np.clip(self.part * 8, 0, 255).astype(np.uint8)).save(self.out + '/parts.png')
        print('painted')
