#!/bin/bash
# usage: render_job.sh <dir> <seconds> <voice> <out.mp4>   (env BEAT/BEATG/GLITCH passed to the mixer)
set -e
d=$1; T=$2; vo=$3; out=$4; SC=${SCRATCH:-/tmp/claude-0/s/953597248500/scratchpad}
F=$SC/fr_$d; rm -rf $F; mkdir -p $F
N=$(python3 -c "print(round($T*30))"); C=$(( (N+3)/4 ))
for c in 0 1 2 3; do F0=$((c*C)) F1=$(((c+1)*C)) node render.js $d/tdm.html $F $T 30 1.25 & done; wait
python3 mix_sfx.py $F/mix.f32 $d/timings.js $vo
FD=$(python3 -c "print($T-2.5)")
ffmpeg -v error -y -framerate 30 -i $F/f%04d.png -f f32le -ar 48000 -ac 2 -i $F/mix.f32 -map 0:v -map 1:a -t $T \
  -c:v libx264 -preset veryfast -crf 20 -pix_fmt yuv420p -af "afade=t=out:st=$FD:d=2.5,loudnorm=I=-14:TP=-1.5:LRA=11" \
  -c:a aac -b:a 192k -ar 48000 -movflags +faststart "$out"
rm -rf $F
