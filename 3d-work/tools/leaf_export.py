# Leaf hair npz + baked AO -> game hair style record (same format as hair_kit).
# usage: python3 leaf_export.py HAIR.npz AO.npy OUT.json
import sys, json, base64, numpy as np
hp, aop, out = sys.argv[1:4]
d = np.load(hp); V, F, A = d['v'], d['f'].astype(int), d['attr']
ao = np.load(aop)
lock, t, s, top, layer, flow, mat = [A[:, k] for k in range(7)]
rng = np.random.default_rng(4)
per = rng.normal(0, 0.035, int(lock.max()) + 2)
tone = (-0.3 + 0.52 * np.clip(ao, 0, 1) ** 0.7
        - 0.05 * (layer == 0) + 0.03 * (layer == 2)
        - 0.06 * (1 - t) ** 2 + 0.04 * top
        + per[lock.astype(int) + 1])
# the scalp layer (lock -1, hair material) reads as short dark hair where it shows
scalp = (lock < 0) & (mat == 4) & (layer == 0)   # braids etc. absorbed as layer 3 keep normal shading
tone = np.where(scalp, -0.29 + 0.12 * np.clip(ao, 0, 1), tone)
tone = np.clip(tone, -0.3, 0.3)
mat = mat.astype(int)
reg = np.where(V[:, 1] < -1.0, 'hairback', 'head')
fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
N = np.zeros_like(V)
for k in range(3):
    np.add.at(N, F[:, k], fn)
N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
order = np.r_[np.where(reg == 'head')[0], np.where(reg != 'head')[0]]
inv = np.empty(len(V), int); inv[order] = np.arange(len(V))
m = len(V); assert m < 65536
rec = np.zeros((m, 10), np.uint8)
rec[:, 0:6] = np.round(V[order] * 160).astype('<i2').view(np.uint8).reshape(m, 6)
rec[:, 6:9] = np.round(N[order] * 126).astype(np.int8).view(np.uint8)
rec[:, 9] = np.round(np.clip(flow[order], 0, 1) * 127).astype(np.uint8)
idx = inv[F].astype('<u2').ravel()
tones = np.round(tone[order] * 100).astype(np.int8)
nh = int((reg == 'head').sum())
spans = [['head', nh]] + ([['hairback', m - nh]] if m > nh else [])
style = [m * 10, base64.b64encode(rec.tobytes() + idx.tobytes()).decode(), base64.b64encode(tones.tobytes()).decode(),
         base64.b64encode(mat[order].astype(np.uint8).tobytes()).decode(), spans]
json.dump(style, open(out, 'w'))
print(out, 'verts', m, 'tone mean', tone.mean().round(3), 'std', tone.std().round(3), 'back', m - nh)
