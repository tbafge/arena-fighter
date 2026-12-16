# Post-fixes from the perfection scan, applied to the outfit records in glb2/
# (and the Tripo dye maps in dye/). Idempotent: running it twice changes nothing more.
#   - push_inside: an inner layer (e.g. trousers) that pokes out through an outer one
#     (vest / tunic) when the spine bends is moved back under it, margin below the surface.
#   - merge_dye: a Tripo texture whose painted shading of ONE fabric was split by k-means
#     into several dye channels (hard-edged blotches in game) gets those clusters merged.
# usage: python3 tools/scanfix.py glb2 dye
import sys, json, base64, io
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree

G, DYE = sys.argv[1], sys.argv[2]
import os
LOG = f'{G}/scanfix_applied.json'          # steps already applied (keeps the tool idempotent)
done = json.load(open(LOG)) if os.path.exists(LOG) else []


def step(tag):
    if tag in done:
        print(f'{tag}: already applied'); return False
    done.append(tag); json.dump(done, open(LOG, 'w'), indent=0); return True


def load(name):
    d = json.load(open(f'{G}/{name}.json'))
    raw = base64.b64decode(d[2]); end = d[1]
    rec = np.frombuffer(raw[:end], np.uint8).reshape(-1, 14).copy()
    return d, raw, end, rec


def save(name, d, raw, end, rec):
    d[2] = base64.b64encode(rec.tobytes() + raw[end:]).decode()
    json.dump(d, open(f'{G}/{name}.json', 'w'))


def push_inside(name, inner, outer, margin, hmax, hmin=-99.0):
    if not step(f'push_inside {name}'):
        return
    d, raw, end, rec = load(name)
    p = rec[:, :6].copy().view('<i2').reshape(-1, 3) / 160.0
    n = rec[:, 6:9].copy().view(np.int8).astype(float) / 126.0
    code = rec[:, 9]; h = -p[:, 1]
    o = np.isin(code, outer); kd = cKDTree(p[o]); po, no = p[o], n[o]
    sel = np.where(np.isin(code, inner) & (h < hmax) & (h > hmin))[0]
    dist, j = kd.query(p[sel])
    sd = np.einsum('ij,ij->i', p[sel] - po[j], no[j])
    move = (dist < 3.0) & (sd > -margin)
    p[sel[move]] -= no[j[move]] * (sd[move] + margin)[:, None]
    rec[:, :6] = np.round(p * 160).astype('<i2').view(np.uint8).reshape(-1, 6)
    save(name, d, raw, end, rec)
    print(f'{name}: moved {move.sum()} of {len(sel)} inner verts under the outer layer')


def smooth_normals(name, iters):
    """Laplacian-smooth vertex normals (welding UV-split duplicates by position):
    noisy Tripo normals break the toon shadow into ragged blotches."""
    if not step(f'smooth_normals {name}'):
        return
    d, raw, end, rec = load(name)
    p = rec[:, :6].copy().view('<i2').reshape(-1, 3)
    n = rec[:, 6:9].copy().view(np.int8).astype(float) / 126.0
    F = np.frombuffer(raw[end:], '<u2').reshape(-1, 3).astype(int)
    _, weld = np.unique(p, axis=0, return_inverse=True); weld = weld.ravel()
    m = weld.max() + 1
    nw = np.zeros((m, 3)); np.add.at(nw, weld, n)
    e = np.vstack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); e = weld[e]
    for _ in range(iters):
        acc = nw.copy(); np.add.at(acc, e[:, 0], nw[e[:, 1]]); np.add.at(acc, e[:, 1], nw[e[:, 0]])
        nw = acc / (np.linalg.norm(acc, axis=1, keepdims=True) + 1e-9)
    nn = nw[weld]
    rec[:, 6:9] = np.round(nn * 126).astype(np.int8).view(np.uint8)
    save(name, d, raw, end, rec)
    print(f'{name}: normals smoothed x{iters}')


def hide_poking(name, base, regions, hmin, hmax, reach=2.5, out=-0.1):
    """hide body skin that pokes OUT through the garment (outside its surface, close to it)
    by setting those vertices' bits in the coverage mask"""
    if not step(f'hide_poking {name}'):
        return
    d = json.load(open(f'{G}/{name}.json'))
    raw = base64.b64decode(d[2]); end = d[1]
    rec = np.frombuffer(raw[:end], np.uint8).reshape(-1, 14)
    p = rec[:, :6].copy().view('<i2').reshape(-1, 3) / 160.0
    n = rec[:, 6:9].copy().view(np.int8).astype(float) / 126.0
    b = np.load(base, allow_pickle=True); BP = b['p'].astype(float); R = b['reg']; BH = -BP[:, 1]
    bits = np.unpackbits(np.frombuffer(base64.b64decode(d[4]), np.uint8), bitorder='little')
    mask = bits[:len(BP)].astype(bool)
    dist, j = cKDTree(p).query(BP)
    sd = np.einsum('ij,ij->i', BP - p[j], n[j])
    hide = (~mask) & np.isin(R, regions) & (BH > hmin) & (BH < hmax) & (dist < reach) & (sd > out)
    bits[:len(BP)][hide] = 1
    d[4] = base64.b64encode(np.packbits(bits, bitorder='little').tobytes()).decode()
    json.dump(d, open(f'{G}/{name}.json', 'w'))
    print(f'{name}: hid {hide.sum()} skin verts poking through')


def merge_dye(name, keep_clusters, to_channel=1):
    """re-assign every dye texel whose source colour is nearest to a cluster NOT in
    keep_clusters to `to_channel`; recompute that channel's mean luminance + palette."""
    if not step(f'merge_dye {name}'):
        return
    j = json.load(open(f'{DYE}/{name}_dye.json'))
    d = json.load(open(f'{G}/{name}.json'))
    tex = np.asarray(Image.open(io.BytesIO(base64.b64decode(d[3]))).convert('RGB')).astype(float) / 255
    dm = np.asarray(Image.open(f'{DYE}/{name}_dye.png').convert('RGB')).copy()
    R = dm.shape[0]; T = tex.shape[0]
    ys, xs = np.mgrid[0:R, 0:R]
    src = tex[(ys * T // R), (xs * T // R)]
    cent = np.array([c[:3] for c in j['clusters']])
    lab = np.argmin(((src[..., None, :] - cent[None, None]) ** 2).sum(-1), -1)
    ch = np.round(dm[..., 0] / 40).astype(int)
    cov = dm[..., 0] > 0
    roles = {int(k): v for k, v in j['roles'].items()}
    for k, r in roles.items():
        if k not in keep_clusters and r != 'trim':
            ch[cov & (lab == k) & np.isin(ch, [0, 1, 2, 6])] = to_channel
    L = src @ np.array([0.299, 0.587, 0.114])
    G_ = dm[..., 1].astype(float) / 255
    names = {1: 'outfit', 2: 'accent', 3: 'pants', 4: 'shoes', 5: 'trim', 6: 'lining'}
    pal = {}
    for c, nm in names.items():
        m = (ch == c) & cov
        if m.any():
            G_[m] = L[m].mean()
            pal[nm] = '#%02x%02x%02x' % tuple(int(round(v * 255)) for v in np.median(src[m], 0))
    dm[..., 0] = np.where(cov, ch * 40, 0); dm[..., 1] = np.clip(G_ * 255, 0, 255).astype(np.uint8)
    Image.fromarray(dm).save(f'{DYE}/{name}_dye.png', optimize=True)
    j['palette'] = pal; j['merged'] = sorted(set(roles) - set(keep_clusters))
    json.dump(j, open(f'{DYE}/{name}_dye.json', 'w'))
    print(f'{name}: channels now', dict(zip(*np.unique(ch[cov], return_counts=True))), 'palette', pal)


# Tang Vest: trouser waistband pokes out above the sash at the lower back
push_inside('Tang_Vest', inner=[26], outer=[24], margin=0.6, hmax=42.0)
# Tang Top: trousers poke through the tunic skirt around the sash
push_inside('Tang_Top', inner=[26], outer=[24], margin=0.6, hmax=60.0)
# Celestial Ruqun: one pale-teal fabric was split into outfit / lining / accent / raw by its
# painted shading; keep only the two darkest teal clusters (trims) as accent.
merge_dye('Celestial_Ruqun', keep_clusters=[0, 3])
smooth_normals('Celestial_Ruqun', 4)
# Kunoichi: nape skin pokes out over the back of the high collar (pale triangles beside the neck)
hide_poking('Kunoichi_Battle_Suit', 'brawler/base1.npz', ['neck'], 2.5, 9.0)
