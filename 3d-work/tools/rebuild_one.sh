#!/bin/bash
# rebuild_one.sh NAME RECORD m|f : blender + paint + encode into glb2/ and glb/
set -e
cd "$(dirname "$0")/.."
N=$1; REC=$2
if [ "$3" = m ]; then ARGS="brawler/base0.npz morph/buff.npz $N"; else ARGS="brawler/base1.npz $N"; fi
bvenv/bin/python tools/${N}_blender.py $ARGS 2>&1 | grep -E "export verts|Error|Traceback|line [0-9]+" || true
bvenv/bin/python tools/${N}_paint.py $N 2>&1 | tail -1
python3 tools/tang_encode2.py $N/garment.npz $N/atlas.jpg glb2/$REC.json | tail -1
if [ "$3" = f ]; then python3 -c "import json;p='glb2/$REC.json';d=json.load(open(p));d[5]=0;json.dump(d,open(p,'w'))"; fi
cp glb2/$REC.json glb/
