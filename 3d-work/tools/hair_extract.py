# Dump the VRoid hair styles in V25 (couture[1]) for reference stats.
import json, re, base64, sys, numpy as np
s = open(sys.argv[1]).read()
i = s.find('const couture=') + len('const couture=')
dec = json.JSONDecoder()
cout, _ = dec.raw_decode(s[i:])
for g in (0, 1):
    for k, st in cout[1][g].items():
        split, enc, vals = st[:3]
        b = base64.b64decode(enc)
        rec = np.frombuffer(b[:split], np.uint8).reshape(-1, 10)
        p = rec[:, :6].copy().view('<i2').reshape(-1, 3) / 160
        fl = rec[:, 9] / 127
        t = np.frombuffer(base64.b64decode(vals), np.int8) / 100
        idx = np.frombuffer(b[split:], '<u2')
        print(g, k, 'n', len(p), 'tris', len(idx) // 3, 'min', p.min(0).round(1), 'max', p.max(0).round(1), 'flow', fl.max().round(2), 'tone', t.min(), t.max(), 'mean', t.mean().round(3))
        np.savez(f'brawler/vroid_hair_{g}_{k}.npz', p=p, n=rec[:, 6:9].view(np.int8) / 126, f=fl, t=t, idx=idx.reshape(-1, 3))
