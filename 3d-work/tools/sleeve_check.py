# Offset between each garment sleeve's centre and the body arm's centre, by height.
import sys, json, base64, numpy as np
sys.path.insert(0, sys.path[0])
from outfit_decode import decode
G = sys.argv[1]
from weight_transfer import OUTFITS  # noqa
