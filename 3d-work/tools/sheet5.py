import sys
from PIL import Image
rows = []
for pre in sys.argv[2:]:
    ims = [Image.open(f'{pre}-{n}.png').convert('RGB') for n in ['front', 'q34', 'side', 'back', 'top']]
    W = sum(i.width for i in ims); S = Image.new('RGB', (W, ims[0].height)); x = 0
    for i in ims: S.paste(i, (x, 0)); x += i.width
    rows.append(S)
T = Image.new('RGB', (rows[0].width, sum(r.height for r in rows))); y = 0
for r in rows: T.paste(r, (0, y)); y += r.height
T.save(sys.argv[1])
