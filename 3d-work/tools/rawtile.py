# rawtile.py OUT W cols path... : tile raw screenshots (no crop), each scaled to width W
import sys
from PIL import Image
out, W, cols = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
ims = [Image.open(p).convert('RGB') for p in sys.argv[4:]]
ims = [im.resize((W, int(W * im.height / im.width))) for im in ims]
h = ims[0].height; rows = (len(ims) + cols - 1) // cols
S = Image.new('RGB', (W * cols, h * rows))
for k, im in enumerate(ims): S.paste(im, ((k % cols) * W, (k // cols) * h))
S.save(out); print(S.size)
