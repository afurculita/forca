#!/usr/bin/env bash
# Run Forca from source, so agents can change it while you work in it.
#
# - Screen code (src/renderer) updates in the open window. No rebuild, no restart.
# - Preload code reloads the window.
# - Main-process code rebuilds and restarts the app on its own (`--watch`). Terminals and
#   agents keep running through the restart and the restarted app reconnects to them.
# - Native modules or package.json changes still need you to stop this and run it again.
#
# Run it from the main checkout, so only code merged into main goes live. Agents work in
# their own worktrees. The first run copies projects and settings from the
# installed app into the dev profile (`orca-dev`). Extra arguments go to `pnpm dev`.
#
# Ctrl+C stops the app but leaves terminals running; the next run reconnects to them.
# ORCA_DEV_KEEP_TERMINALS=1 (src/main/fleet/dev-keep-terminals.ts) keeps them running even
# when this script dies suddenly, for example when its terminal window is closed.
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"

if [ "$(git rev-parse --path-format=absolute --git-dir)" != "$(git rev-parse --path-format=absolute --git-common-dir)" ]; then
  echo "fleet live: this is a linked worktree, so it runs on its own profile, not orca-dev." >&2
fi

pnpm_bin=pnpm
# Why: a broken pnpm earlier on PATH (~/Library/pnpm) fails before running anything.
if ! pnpm --version >/dev/null 2>&1 && [ -x /opt/homebrew/bin/pnpm ]; then
  pnpm_bin=/opt/homebrew/bin/pnpm
fi

export ORCA_DEV_KEEP_TERMINALS=1
exec "$pnpm_bin" dev --watch --seed-profile "$@"
