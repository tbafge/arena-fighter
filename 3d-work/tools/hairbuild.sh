#!/bin/bash
# hairbuild.sh SCRIPT BASE OUTNAME : generate leaf hair, bake AO in Blender, export game record
set -e
cd "$(dirname "$0")/.."
NAME=$3
python3 tools/$1 leaf/$NAME.npz $2
bvenv/bin/python tools/leaf_bake.py leaf/$NAME.npz $2 leaf/${NAME}_ao.npy 2>&1 | grep -i "error\|Traceback" || true
python3 tools/leaf_export.py leaf/$NAME.npz leaf/${NAME}_ao.npy leafout/$NAME.json
