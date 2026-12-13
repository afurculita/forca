#!/usr/bin/env bash
# Draws the images the fork's GitHub page uses (.github/README.md) into .github/assets/forca/:
# the icon + wordmark banner (light and dark), sheets of icon styles and palettes, and the
# social preview image (Settings > General > Social preview; GitHub has no API for it).
# Needs bun, curl (to fetch the Outfit font once) and Google Chrome. Its own profile folder lets it
# run while your Chrome is open. Run after changing the icon code.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
OUT="$ROOT/.github/assets/forca"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
mkdir -p "$OUT"

# Google Fonts serves woff2 only to browsers it knows, so ask as Chrome.
UA='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36'
FONT_URL="$(curl -fsSL -A "$UA" 'https://fonts.googleapis.com/css2?family=Outfit:wght@800' | grep -o 'https://[^)]*\.woff2' | tail -1)"
curl -fsSL "$FONT_URL" -o "$WORK/outfit.woff2"

render() { # kind width height [scale]
  bun "$ROOT/fleet/brand/readme-art.ts" "$1" > "$WORK/$1.html"
  "$CHROME" --headless=new --hide-scrollbars --force-device-scale-factor="${4:-2}" --default-background-color=00000000 \
    --allow-file-access-from-files --user-data-dir="$WORK/chrome" --window-size="$2,$3" --virtual-time-budget=4000 \
    --screenshot="$OUT/$1.png" "file://$WORK/$1.html" >/dev/null 2>&1
  echo "Wrote .github/assets/forca/$1.png"
}

render banner-light 880 240
render banner-dark 880 240
render styles 880 400
render palettes 880 140
# GitHub wants the social preview at exactly 1280x640; upload it in the repo settings.
render social 1280 640 1
