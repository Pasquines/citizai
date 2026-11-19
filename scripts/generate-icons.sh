#!/usr/bin/env bash
# Rebuild the committed app icons from the original upload; requires ImageMagick.
# No tracing, recoloring, or redrawing. Small sizes are sampled directly from
# the original, never from another resized icon.
set -euo pipefail
cd "$(dirname "$0")/.."
source_image="attached_assets/Citizai_icon_1773704198364.png"
test -s "$source_image"
image_tool="$(command -v magick || command -v convert)" || {
  echo "ImageMagick is required to rebuild the icons." >&2
  exit 1
}
public="client/public"

render() {
  local size="$1" output="$2"
  "$image_tool" "$source_image" -background white -alpha remove -alpha off \
    -filter Lanczos -resize "${size}x${size}" \
    -unsharp 0x0.35+0.7+0.02 -strip -depth 8 "PNG24:$output"
}

render 16 "$public/favicon-16x16.png"
render 32 "$public/favicon-32x32.png"
render 180 "$public/apple-touch-icon.png"
render 192 "$public/app-icon-192.png"
render 512 "$public/app-icon-512.png"

# 288px centered inside 512px keeps even the mark's bounding-box corners
# inside Android's 80%-diameter circular safe zone. The background is opaque.
"$image_tool" "$source_image" -background white -alpha remove -alpha off \
  -filter Lanczos -resize 288x288 -gravity center -extent 512x512 \
  -strip -depth 8 "PNG24:$public/app-icon-maskable-512.png"

# Include three separately sampled images, not one size stretched by the OS.
"$image_tool" "$public/favicon-16x16.png" "$public/favicon-32x32.png" \
  \( "$source_image" -background white -alpha remove -alpha off \
     -filter Lanczos -resize 48x48 -unsharp 0x0.35+0.7+0.02 -strip \) \
  "$public/favicon.ico"

echo "Generated Citizai's ICO, PNG favicons, Apple touch icon, and app icons."
