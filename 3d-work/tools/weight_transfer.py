# Bone weights for the custom garments, copied from the body underneath.
# The game weights garment arms by height alone, so coat panels labelled
# 'arm' swing with the arm and puffy sleeves kink. Here each arm/glove vertex
# (and each torso vertex that actually sits on the arm) takes the blended
# two-bone weights of its nearest body vertices.
# Output per outfit: uint8 triples (boneA, boneB, w*255); boneA=255 = keep the game's default.
import sys, json, base64, numpy as np
from scipy.spatial import cKDTree
sys.path.insert(0, sys.path[0])
from outfit_decode import decode

G = sys.argv[1]
# Only the Tripo conversions: their sleeves were segmented automatically. The
# Blender-built outfits were modelled on the arm with correct regions.
OUTFITS = [('0/1', 'Shirtless_Brawler'), ('0/4', 'Shinobi'), ('1/4', 'Kunoichi_Battle_Suit'), ('1/9', 'Celestial_Ruqun'),
           ('0/10', 'Military_Officer')]


def body_weights(P, reg):
    """the game's bindPose rules for the VRoid body"""
    A = np.zeros(len(P), int); B = np.zeros(len(P), int); W = np.zeros(len(P))
    for i, (x, y, z) in enumerate(P):
        h = -y; side = 12 if x > 0 else 4; r = reg[i]
        def bl(pa, ch, lo, hi):
            t = min(1, max(0, (h - lo) / (hi - lo))); return pa, ch, t * t * (3 - 2 * t)
        if r == 'neck': a, b, w = bl(2, 3, 3, -1)
        elif r == 'head': a, b, w = 3, 3, 0.0
        elif r == 'torso': a, b, w = bl(2, 1, 12, 23) if h < 23 else bl(1, 0, 23, 39)
        elif r == 'arm':
            if h < 19: a, b, w = bl(2, side, 7, 15)
            elif h < 37: a, b, w = bl(side, side + 1, 23, 31)
            else: a, b, w = bl(side + 1, side + 2, 43, 49)
        elif r == 'Thumb': a, b, w = bl(side + 2, side + 4, 49, 52)
        elif r == 'Finger':
            a, b, w = bl(side + 2, side + 3, 52, 54) if h < 55 else bl(side + 3, 24 if x < 0 else 25, 55, 57)
        elif r == 'leg':
            if h < 69: a, b, w = bl(0, side + 5, 44, 54)
            elif h < 106: a, b, w = bl(side + 5, side + 6, 82, 94)
            else: a, b, w = bl(side + 6, side + 7, 116, 124)
        else: raise ValueError(r)
        A[i], B[i], W[i] = a, b, w
    return A, B, W


morph_p = None
raw = base64.b64decode(open(G + '/buffMorph.b64').read())
n = len(raw) // 9
morph_p = np.frombuffer(raw[:n * 9], np.uint8).reshape(n, 9)[:, :6].copy().view('<i2').reshape(n, 3) / 160.0

out = {}
for key, name in OUTFITS:
    g = int(key[0])
    b = np.load(f'{G}/../brawler/base{g}.npz', allow_pickle=True)
    bp, breg = b['p'].astype(float), b['reg']
    p, nrm, code, F, reg, d = decode(f'{G}/{name}.json')
    if len(d) > 5 and d[5]:
        bp = morph_p.copy()
    A, B, W = body_weights(bp, breg)
    armi = np.where(np.isin(breg, ['arm', 'Finger', 'Thumb']))[0]
    tori = np.where(np.isin(breg, ['torso', 'neck']))[0]
    t_arm, t_tor = cKDTree(bp[armi]), cKDTree(bp[tori])
    K = 6
    da, ia = t_arm.query(p, K)
    dt, it = t_tor.query(p, K)
    res = np.full((len(p), 3), 255, np.uint8)
    to_torso = to_arm = 0

    def blend(nb, dist):
        acc = {}
        q = 1.0 / (dist + 0.3)
        for k in range(len(nb)):
            j = nb[k]
            acc[A[j]] = acc.get(A[j], 0) + q[k] * (1 - W[j])
            acc[B[j]] = acc.get(B[j], 0) + q[k] * W[j]
        top = sorted(acc.items(), key=lambda kv: -kv[1])[:2]
        if len(top) == 1 or top[1][1] < 1e-6:
            return top[0][0], top[0][0], 0
        (a_, sa), (b_, sb) = top
        return a_, b_, int(round(255 * sb / (sa + sb)))

    for v in range(len(p)):
        r = reg[v]
        if r in ('arm', 'Finger', 'Thumb'):
            if dt[v, 0] < 1.5 and da[v, 0] > dt[v, 0] + 1.5 and -p[v, 1] > 12:
                res[v] = blend(tori[it[v]], dt[v]); to_torso += 1      # a coat panel on the torso
            else:
                res[v] = blend(armi[ia[v]], da[v])                     # sleeve: follow the arm under it
    print(f'{key:5s} {name:22s} verts {len(p):6d}  arm->torso {to_torso:5d}  torso->arm {to_arm:5d}')
    out[key] = base64.b64encode(res.tobytes()).decode()
json.dump(out, open(G + '/garment_weights.json', 'w'))
