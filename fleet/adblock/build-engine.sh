#!/usr/bin/env bash
# Rebuilds Brave's ad-blocking engine (adblock-rust's Node module, MPL-2.0) for Mac arm64 and
# Linux x64, and puts it in resources/fleet/adblock/<platform>-<arch>/adblock.node.
# Needs Rust (cargo) for the Mac copy and Docker for the Linux copy. Usage:
#   fleet/adblock/build-engine.sh [version]      # default: the version below
set -euo pipefail
VERSION="${1:-0.13.7}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
cd "$WORK"
npm pack "adblock-rs@$VERSION" --silent >/dev/null
tar xzf "adblock-rs-$VERSION.tgz"

echo "Building for Mac arm64…"
(cd package/js && cargo build --release -q)
mkdir -p "$ROOT/resources/fleet/adblock/darwin-arm64"
cp package/target/release/libadblock_rs.dylib "$ROOT/resources/fleet/adblock/darwin-arm64/adblock.node"
strip -x "$ROOT/resources/fleet/adblock/darwin-arm64/adblock.node" 2>/dev/null || true
codesign --force -s - "$ROOT/resources/fleet/adblock/darwin-arm64/adblock.node"

echo "Building for Linux x64 (Docker)…"
mkdir -p "$WORK/linux"
docker run --rm --platform linux/amd64 -v "$WORK/package:/src:ro" -v "$WORK/linux:/out" \
  rust:1-bookworm bash -c 'cp -r /src /build && cd /build/js && cargo build --release -q &&
    strip -o /out/adblock.node /build/target/release/libadblock_rs.so'
mkdir -p "$ROOT/resources/fleet/adblock/linux-x64"
cp "$WORK/linux/adblock.node" "$ROOT/resources/fleet/adblock/linux-x64/adblock.node"
echo "$VERSION" > "$ROOT/resources/fleet/adblock/VERSION"
echo "Done: adblock-rs $VERSION"
