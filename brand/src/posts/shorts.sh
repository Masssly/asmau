#!/bin/sh
# Asmau Shorts: each post picture in brand/kit/posts/*.png (1080 x 1350, made by render.sh) becomes an 8-second, still,
# silent vertical video brand/kit/posts/<name>-short.mp4 (1080 x 1920, H.264 via libopenh264, which Fedora's ffmpeg has, 30 fps, a silent AAC track), the picture
# centred; the background carries on the picture's own night-blue gradient (#1c2d5e to #0c1530 over the picture's rows 285-1635), so there is no seam. For YouTube Shorts ("not made for kids").
# Never edit the MP4s; change the SVG, run render.sh, then this. Usage, from the repo root:  sh brand/src/posts/shorts.sh
set -e
root=$(cd "$(dirname "$0")/../../.." && pwd)
dir="$root/brand/kit/posts"
for f in "$dir"/*.png; do
  n=$(basename "$f" .png)
  ffmpeg -v error -y \
    -f lavfi -i "gradients=s=1080x1920:c0=0x1c2d5e:c1=0x0c1530:x0=540:y0=285:x1=540:y1=1635:nb_colors=2:r=30:d=8:speed=0" \
    -loop 1 -framerate 30 -t 8 -i "$f" \
    -f lavfi -i "anullsrc=r=48000:cl=stereo" \
    -filter_complex "[0:v][1:v]overlay=(W-w)/2:(H-h)/2:shortest=1,format=yuv420p[v]" \
    -map "[v]" -map 2:a -t 8 -c:v libopenh264 -b:v 400k -r 30 \
    -c:a aac -b:a 32k -movflags +faststart -map_metadata -1 -fflags +bitexact "$dir/$n-short.mp4"
  echo "made brand/kit/posts/$n-short.mp4 (1080 x 1920, 8 s)"
done
