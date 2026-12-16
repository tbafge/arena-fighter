# Decode a custom outfit record -> positions, regions, faces
import json, base64, numpy as np
def decode(path):
    d = json.load(open(path))
    panels, end, b64 = d[0], d[1], d[2]
    raw = base64.b64decode(b64)
    rec = np.frombuffer(raw[:end], np.uint8).reshape(-1, 14)
    p = rec[:, :6].copy().view('<i2').reshape(-1, 3) / 160.0
    n = rec[:, 6:9].copy().view(np.int8) / 126.0
    code = rec[:, 9]
    F = np.frombuffer(raw[end:], '<u2').reshape(-1, 3).astype(int)
    reg = np.concatenate([[r] * c for r, c, *_ in panels])
    return p, n, code, F, reg, d
