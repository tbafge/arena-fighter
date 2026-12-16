#!/bin/bash
# ozoom.sh NAME BASE MORPH CODES PAL ZOOM CY : close-up beauty sheet
set -e
cd "$(dirname "$0")/.."
N=$1
ZOOM=$6 CY=$7 bvenv/bin/python tools/garment_preview.py $N $2 $3 $N/zoom.png "$4" "$5" 2>&1 | grep -E "Error|Traceback" || true
python3 tools/rawtile.py $N/zoomsheet.png 520 4 $N/zoom-0.png $N/zoom-1.png $N/zoom-2.png $N/zoom-3.png >/dev/null
