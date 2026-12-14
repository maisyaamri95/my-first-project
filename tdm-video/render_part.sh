#!/bin/bash
# usage: render_part.sh <part> <seconds> <audio.f32> <out.mp4>  (renders v12/tdm.html?part=N)
set -e
k=$1; T=$2; A=$3; out=$4; SC=${SCRATCH:-/tmp/claude-0/s/953597248500/scratchpad}
F=$SC/fr_p$k; rm -rf $F; mkdir -p $F
N=$(python3 -c "print(round($T*30))"); C=$(( (N+3)/4 ))
for c in 0 1 2 3; do QS="&part=$k" F0=$((c*C)) F1=$(((c+1)*C)) node render.js ${PAGE:-v12}/tdm.html $F $T 30 1.25 & done; wait
FD=$(python3 -c "print($T-1.5)")
ffmpeg -v error -y -framerate 30 -i $F/f%04d.png -f f32le -ar 48000 -ac 2 -i $A -map 0:v -map 1:a -t $T \
  -c:v libx264 -preset veryfast -crf 20 -pix_fmt yuv420p -af "afade=t=out:st=$FD:d=1.5,loudnorm=I=-14:TP=-1.5:LRA=11" \
  -c:a aac -b:a 192k -ar 48000 -movflags +faststart "$out"
rm -rf $F
