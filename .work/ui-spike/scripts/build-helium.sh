#!/bin/bash
# Spike week 1: fetch, patch and build the pinned Helium (0.21.1.1) with its own dev settings.
# Usage: build-helium.sh <he command>...   e.g. setup | push configure | build
# Runs each `he` subcommand in order and stops at the first failure.
# Helium's dev.sh is written for zsh: it finds its root from $0, which zsh sets to the
# sourced file's path (bash does not), and its quilt options live in an alias.
# zsh -f skips the person's startup files: ~/.zshenv sets GOROOT to an old Go, which breaks
# Dawn's bundled Go (stdlib and compiler versions must match).
set -euo pipefail
export PATH="$HOME/chromium-build/shims:$PATH"
cd "$HOME/chromium-build/helium-macos"
exec nice -n 10 zsh -f -c 'unset GOROOT; source ./dev.sh; for c in "$@"; do he "$c" || exit $?; done' zsh "$@"
