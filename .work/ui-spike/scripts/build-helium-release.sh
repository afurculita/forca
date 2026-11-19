#!/bin/bash
# Spike week 1: the release build of the pinned Helium (0.21.1.1) for the performance gates.
# Usage: build-helium-release.sh [configure|build]...   (default: configure build)
# Uses Helium's own release flags (official build with link-time optimization, plus
# profile-guided optimization) through its own write_gn_args, so the result matches what
# Helium ships. Output goes to out/Release; the dev build in out/Default is untouched.
# Run sources with `build-helium.sh setup` first. No signing or packaging.
# LOCAL_JOBS (default 8 of 12 cores) leaves room for the founder's other work.
# GOROOT is cleared: ~/.zshenv points it at an old Go, which breaks Dawn's bundled Go.
set -euo pipefail
export PATH="$HOME/chromium-build/shims:$PATH"
unset GOROOT
renice -n 10 $$ >/dev/null
root="$HOME/chromium-build/helium-macos"
_root_dir="$root"
source "$root/devutils/shared.sh"
_out_dir="$_src_dir/out/Release"

steps=("$@")
[ ${#steps[@]} -eq 0 ] && steps=(configure build)
for step in "${steps[@]}"; do
  case "$step" in
    configure) write_gn_args arm64 release && gn_gen ;;
    build) helium_build -k 0 -local_jobs "${LOCAL_JOBS:-8}" ;;
    *) echo "unknown step: $step" >&2; exit 2 ;;
  esac
done
