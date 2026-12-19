#!/bin/sh
# Asmau post pictures: hand-written SVG in brand/src/posts/ -> PNG in brand/kit/posts/ (never edit the PNGs; change
# the SVG and run this). Firefox headless draws them, so the brand fonts (fonts/) and the lockup
# (brand/kit/lockup/lockup-dark.svg) are used exactly. Usage, from the repo root:  sh brand/src/posts/render.sh
# Rules for these pictures: no people at all (never a prophet, angel or Companion, not even as a shape), no calligraphy,
# brand colours and fonts only, 1080 x 1350.
set -e
root=$(cd "$(dirname "$0")/../../.." && pwd)
src="$root/brand/src/posts"; out="$root/brand/kit/posts"
work=$(mktemp -d); prof=$(mktemp -d)
mkdir -p "$work/parts" "$out"
cp "$root/fonts/baloo2-latin.woff2" "$root/fonts/mada-latin.woff2" "$root/brand/kit/lockup/lockup-dark.svg" "$work/parts/"
for f in "$src"/*.svg; do
  n=$(basename "$f" .svg); cp "$f" "$work/$n.svg"
  w=$(grep -o 'width="[0-9]*"' "$f" | head -1 | tr -dc 0-9)
  h=$(grep -o 'height="[0-9]*"' "$f" | head -1 | tr -dc 0-9)
  timeout 60 firefox --headless --no-remote --profile "$prof" --window-size="$w,$h" \
    --screenshot "$out/$n.png" "file://$work/$n.svg" 2>/dev/null
  echo "made brand/kit/posts/$n.png ($w x $h)"
done
rm -rf "$work" "$prof"
