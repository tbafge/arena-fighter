# Re-centre the Tripo sleeves on the body's arm, keep them just outside the
# skin, and recompute which arm skin they hide. usage: sleeve_fix.py SRC DST
import sys, json, base64, math, numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter1d
sys.path.insert(0, sys.path[0])
from outfit_decode import decode
SRC, DST = sys.argv[1:3]
# Brawler excluded: its wraps were already refit to the sculpted forearms (brawler_mask.py).
FIX = [('0/10', 'Military_Officer'), ('0/4', 'Shinobi'), ('1/4', 'Kunoichi_Battle_Suit')]
raw = base64.b64decode(open(SRC + '/buffMorph.b64').read()); n = len(raw) // 9
mrec = np.frombuffer(raw[:n * 9], np.uint8).reshape(n, 9)
MP = mrec[:, :6].copy().view('<i2').reshape(n, 3) / 160.0
MN = mrec[:, 6:9].copy().view(np.int8) / 126.0
H = np.arange(0, 66, 0.5)


def centroids(P, sel):
    q = P[sel]; h = -q[:, 1]
    C = np.full((len(H), 2), np.nan); wsum = np.zeros(len(H))
    for i, hh in enumerate(H):
        w = np.exp(-0.5 * ((h - hh) / 1.5) ** 2)
        s = w.sum(); wsum[i] = s
        if s > 3:
            C[i] = (q[:, [0, 2]] * w[:, None]).sum(0) / s
    ok = ~np.isnan(C[:, 0])
    for k in range(2):
        C[:, k] = np.interp(H, H[ok], C[ok, k])
    return C, ok


for key, name in FIX:
    g = int(key[0])
    b = np.load(f'brawler/base{g}.npz', allow_pickle=True)
    bp, bn, breg, bm = b['p'].astype(float), b['n'].astype(float), b['reg'], b['m']
    p, nrm, code, F, reg, d = decode(f'{SRC}/{name}.json')
    if len(d) > 5 and d[5]:
        bp, bn = MP.copy(), MN.copy()
    rec = np.frombuffer(base64.b64decode(d[2])[:d[1]], np.uint8).reshape(-1, 14).copy()
    tail = base64.b64decode(d[2])[d[1]:]
    armi = np.where(np.isin(breg, ['arm', 'Finger', 'Thumb']))[0]
    tori = np.where(np.isin(breg, ['torso', 'neck']))[0]
    da, _ = cKDTree(bp[armi]).query(p); dt, _ = cKDTree(bp[tori]).query(p)
    panel = (reg == 'arm') & (dt < 1.5) & (da > dt + 1.5) & (-p[:, 1] > 12)
    q = p.copy()
    report = []
    for s in (1, -1):
        G = (reg == 'arm') & (p[:, 0] * s > 3) & ~panel
        B = (breg == 'arm') & (bp[:, 0] * s > 3)
        Cg, okg = centroids(p, G); Cb, okb = centroids(bp, B)
        D = Cb - Cg
        hb = -bp[B, 1]; hmax = hb.max()
        D[H > hmax] = D[np.searchsorted(H, hmax) - 1]
        D[~okg] = 0
        D = np.stack([gaussian_filter1d(D[:, k], 3) for k in range(2)], 1)
        hv = -p[G, 1]
        ramp = np.clip((hv - 12) / 10, 0, 1); ramp = ramp * ramp * (3 - 2 * ramp)
        Dx = np.interp(hv, H, D[:, 0]) * ramp; Dz = np.interp(hv, H, D[:, 1]) * ramp
        q[np.where(G)[0], 0] += Dx; q[np.where(G)[0], 2] += Dz
        report.append(f"{'R' if s > 0 else 'L'} max shift {np.hypot(Dx, Dz).max():.1f}")
    # keep sleeves just outside the arm skin
    moved = np.where((reg == 'arm') & ~panel)[0]
    tree = cKDTree(bp[armi])
    for it in range(3):
        dd, ii = tree.query(q[moved], 4)
        j = armi[ii[:, 0]]
        sd = np.sum((q[moved] - bp[j]) * bn[j], 1)
        push = np.clip(0.35 - sd, 0, None)
        q[moved] += bn[j] * push[:, None]
    # The hide mask stays as converted: these sleeves always cover the upper
    # arms, and each hand is hidden only where the outfit has its own glove.
    bits = np.unpackbits(np.frombuffer(base64.b64decode(d[4]), np.uint8), bitorder='little')[:len(bp)]
    old = new = int(bits[armi].sum())
    rec[:, 0:6] = np.round(q * 160).astype('<i2').view(np.uint8).reshape(-1, 6)
    d[2] = base64.b64encode(rec.tobytes() + tail).decode()
    json.dump(d, open(f'{DST}/{name}.json', 'w'), separators=(',', ':'))
    print(f'{key:5s} {name:22s} panels-on-torso {panel.sum():4d}  {"  ".join(report)}  hidden arm skin kept {old}')
