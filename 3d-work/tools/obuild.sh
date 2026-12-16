#!/bin/bash
# obuild.sh NAME BASE MORPH CODES PAL : blender build + paint + beauty preview + sheet
set -e
cd "$(dirname "$0")/.."
N=$1; BASE=$2; MORPH=$3
bvenv/bin/python tools/${N}_blender.py $BASE $MORPH $N 2>&1 | grep -E "verts|Error|Traceback|line [0-9]" || true
bvenv/bin/python tools/${N}_paint.py $N 2>&1 | tail -2
bvenv/bin/python tools/garment_preview.py $N $BASE $MORPH $N/beauty.png "$4" "$5" 2>&1 | grep -E "Error|Traceback" || true
python3 tools/rawtile.py $N/sheet.png 520 4 $N/beauty-0.png $N/beauty-1.png $N/beauty-2.png $N/beauty-3.png >/dev/null
echo done
