#!/bin/sh
# The README's three square loops (walk, find, chart): plain footage, no pages, 400 x 400.
#   sh tools/assets/readme/loops.sh FOOTAGE_DIR OUTDIR
set -e
F=$1; O=$2; mkdir -p "$O"
loop() { # name input start dur crop speed
  ffmpeg -v error -y -ss "$3" -t "$4" -i "$F/$2.mp4" -vf "setpts=PTS/$6,$5,scale=400:400:flags=lanczos,fps=12,split[a][b];[a]palettegen=max_colors=160:stats_mode=diff[p];[b][p]paletteuse=dither=sierra2_4a:diff_mode=rectangle" "$O/$1.gif"
  gifsicle -O3 --lossy=50 -b "$O/$1.gif"
  echo "$1.gif $(du -k "$O/$1.gif" | cut -f1) KB"
}
loop walk cine-run 0.8 5.2 "crop=1080:1080:420:0" 1.0
loop find cine-find 1.0 6.0 "crop=1080:1080:600:0" 1.0
# The chart editor's map: its box in the 1.5x phone capture.
loop chart u-chart 2.4 10.0 "crop=531:531:27:183" 2.2
