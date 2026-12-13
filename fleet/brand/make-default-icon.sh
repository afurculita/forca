#!/usr/bin/env bash
# Redraws the bundled app icon from the Forca icon code (Liquid Glass, Sunset, Fin Orb).
# Writes resources/build/icon.icns (macOS), resources/build/icon.png and resources/icon.png.
# Needs bun, Google Chrome and macOS sips/iconutil. Run after changing the default design.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

render() { # frame, output png
  bun "$ROOT/fleet/brand/default-icon-svg.ts" "$1" > "$WORK/$1.svg"
  printf '<html><body style="margin:0;background:transparent"><img src="%s.svg" width="1024" height="1024"></body></html>' "$1" > "$WORK/$1.html"
  "$CHROME" --headless=new --hide-scrollbars --force-device-scale-factor=1 --default-background-color=00000000 \
    --window-size=1024,1024 --virtual-time-budget=2000 --screenshot="$2" "file://$WORK/$1.html" >/dev/null 2>&1
}

render mac "$WORK/mac.png"
render full "$WORK/full.png"

ICONSET="$WORK/icon.iconset"
mkdir -p "$ICONSET"
for size in 16 32 128 256 512; do
  sips -z "$size" "$size" "$WORK/mac.png" --out "$ICONSET/icon_${size}x${size}.png" >/dev/null
  sips -z $((size * 2)) $((size * 2)) "$WORK/mac.png" --out "$ICONSET/icon_${size}x${size}@2x.png" >/dev/null
done
iconutil -c icns "$ICONSET" -o "$ROOT/resources/build/icon.icns"
cp "$WORK/full.png" "$ROOT/resources/build/icon.png"
sips -z 256 256 "$WORK/full.png" --out "$ROOT/resources/icon.png" >/dev/null
echo "Wrote resources/build/icon.icns, resources/build/icon.png, resources/icon.png"
