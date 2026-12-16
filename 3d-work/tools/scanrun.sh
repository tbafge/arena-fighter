#!/bin/bash
# scanrun.sh BUILD OUTDIR keys... : six angles + walk + attack per outfit, tiled 4x2
cd "$(dirname "$0")/.."
B=$1; O=$2; shift 2
for k in "$@"; do
  n=${k/\//-}
  PAL=1 ZOOM=7 CY=88 SHOTS=front,q34,side,sideL,q34b,back DSF=1 timeout 400 node tools/closeup.js $PWD/$B $O/s $k > $O/log-$n.txt 2>&1
  python3 tools/rawtile.py $O/sheet-$n.png 520 4 $O/s-$n-front.png $O/s-$n-q34.png $O/s-$n-side.png $O/s-$n-sideL.png $O/s-$n-q34b.png $O/s-$n-back.png $O/s-$n-walk.png $O/s-$n-atk.png >> $O/log-$n.txt 2>&1
  echo "$k done"
done
