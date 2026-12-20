#!/usr/bin/env bash
# Run Forca from source, so agents can change it while you work in it.
#
# Two modes:
# - `fleet/live.sh` (instant mode): a dev server sends each saved change into the window at once.
#   It costs about 3.5 GB of memory more than the installed app.
# - `fleet/live.sh --build`: the app runs from a real build, like the installed app, with no dev
#   server. fleet/live-build/builder.mjs rebuilds the changed part on save (about 10–15 seconds)
#   and the app shows "Update ready": click it, or it applies after 30 seconds without typing or
#   clicking. Screen code reloads the window; main code restarts the app (exit code 75).
#   If the first build fails, the run falls back to instant mode.
#
# Instant mode details:
# - Screen code (src/renderer) updates in the open window. No rebuild, no restart.
# - Preload code reloads the window.
# - Main-process code rebuilds and restarts the app on its own (`--watch`). Terminals and
#   agents keep running through the restart and the restarted app reconnects to them.
# - Native modules or package.json changes still need you to stop this and run it again.
#
# Run it from the main checkout, so only code merged into main goes live. Agents work in
# their own worktrees. The first run copies projects and settings from the installed app
# into the dev profile (`orca-dev`). Extra arguments go to `pnpm dev`.
#
# Ctrl+C stops the app but leaves terminals running; the next run reconnects to them.
# ORCA_DEV_KEEP_TERMINALS=1 (src/main/fleet/dev-keep-terminals.ts) keeps them running even
# when this script dies suddenly, for example when its terminal window is closed.
#
# Crash recovery:
# - Once the app has run for 2 minutes on one commit, that commit is saved as "last good".
# - If the app crashes, it starts again. If it crashes again within 2 minutes, you choose:
#   run the last good commit, open the installed Forca.app, or stop.
# - The last good commit runs from its own worktree (default ../forca-last-good) on the same
#   profile, so your terminals reconnect. The main checkout is never touched.
# - `fleet/live.sh --last-good` runs the last good commit straight away.
#
# Settings (environment variables):
#   FORCA_LIVE_ON_CRASH    last-good | app | stop. Skips the question after a crash loop.
#                          Without a terminal to ask in, the default is stop.
#   FORCA_LIVE_GOOD_AFTER  seconds of clean running before a commit counts as good (120).
#   FORCA_LIVE_RESCUE_DIR  where the last good worktree goes (../forca-last-good).
#   FORCA_LIVE_STATE_DIR   where the last good commit is saved (<git dir>/forca-live).
set -uo pipefail

cd "$(git rev-parse --show-toplevel)"
repo_root="$(pwd)"

say() { printf 'fleet live: %s\n' "$*" >&2; }

if [ "$(git rev-parse --path-format=absolute --git-dir)" != "$(git rev-parse --path-format=absolute --git-common-dir)" ]; then
  say "this is a linked worktree, so it runs on its own profile, not orca-dev."
fi

pnpm_bin=pnpm
# Why: a broken pnpm earlier on PATH (~/Library/pnpm) fails before running anything.
if ! pnpm --version >/dev/null 2>&1 && [ -x /opt/homebrew/bin/pnpm ]; then
  pnpm_bin=/opt/homebrew/bin/pnpm
fi

state_dir="${FORCA_LIVE_STATE_DIR:-$(git rev-parse --path-format=absolute --git-common-dir)/forca-live}"
good_after="${FORCA_LIVE_GOOD_AFTER:-120}"
rescue_dir="${FORCA_LIVE_RESCUE_DIR:-$(dirname "$repo_root")/forca-last-good}"
mkdir -p "$state_dir"
last_good_file="$state_dir/last-good"
start_file="$state_dir/electron-start"
running_file="$state_dir/running"

export ORCA_DEV_KEEP_TERMINALS=1
# A source build has no cloud sign-in defaults, so sign-in and the mobile Relay would stay off.
# Sign in with Orca (so Orca's connector and push work), but keep our own relay and share server
# (fleet/plans/forca-cloud.md, 2026-12-20). Relay tokens come from fleet/relay-auth, which accepts
# Orca's sign-in for emails on its ALLOWED_EMAILS. It is reached only over Tailscale (tailscale
# serve on fleet-orca). Port 8443, not 443: a tailscale serve on 443 takes the port before
# Coolify's proxy at boot and takes every site down. Phones meet the Mac at relay.fork.works.
export ORCA_CLOUD_API_URL="${ORCA_CLOUD_API_URL:-https://login.onorca.dev}"
export ORCA_CLOUD_CLIENT_ID="${ORCA_CLOUD_CLIENT_ID:-orca-desktop}"
export ORCA_CLOUD_RELAY_TOKEN_URL="${ORCA_CLOUD_RELAY_TOKEN_URL:-https://fleet-orca.tailfdcb79.ts.net:8443/v1/desktop/auth/relay-token}"
export ORCA_RELAY_URL="${ORCA_RELAY_URL:-https://relay.fork.works}"
# Artifacts (orca artifacts share, the Share button) go to our own server, fleet/artifacts-server.
# It checks the sign-in by asking fleet/relay-auth, so Orca sign-ins work there too.
export ORCA_ARTIFACTS_API_URL="${ORCA_ARTIFACTS_API_URL:-https://share.fork.works}"
# The Dock name, and the dev app bundle's folder name (out/electron-dev/<hash>/<name>.app):
# Forca once it is the only Forca (fleet/live-cutover.sh), Forca Dev next to the installed app.
if [ "${FORCA_LIVE_ONLY:-}" = 1 ]; then
  export ORCA_DEV_DOCK_TITLE="${ORCA_DEV_DOCK_TITLE:-Forca}"
else
  export ORCA_DEV_DOCK_TITLE="${ORCA_DEV_DOCK_TITLE:-Forca Dev}"
fi

describe() { git log -1 --format='%h %s' "$1" 2>/dev/null || echo "$1"; }

# Run the last good commit from its own worktree. Never touches the main checkout.
run_last_good() {
  if [ ! -s "$last_good_file" ]; then
    say "no last good commit saved yet. It is saved after the app runs cleanly for ${good_after}s."
    return 1
  fi
  local sha
  sha="$(cat "$last_good_file")"
  say "running the last good commit: $(describe "$sha")"
  if [ -e "$rescue_dir" ]; then
    if ! git -C "$rescue_dir" rev-parse --git-dir >/dev/null 2>&1; then
      say "$rescue_dir exists and is not a git worktree. Move it or set FORCA_LIVE_RESCUE_DIR."
      return 1
    fi
    if [ -n "$(git -C "$rescue_dir" status --porcelain --untracked-files=no)" ]; then
      say "$rescue_dir has uncommitted changes. Clean it up first."
      return 1
    fi
    git -C "$rescue_dir" checkout --quiet --detach "$sha" || return 1
  else
    git worktree add --quiet --detach "$rescue_dir" "$sha" || return 1
  fi
  cd "$rescue_dir" || return 1
  "$pnpm_bin" install --frozen-lockfile || return 1
  # Why: --shared-profile keeps the main checkout's orca-dev profile, so terminals reconnect.
  exec "$pnpm_bin" dev --shared-profile
}

build_mode=0
if [ "${1:-}" = "--build" ]; then
  build_mode=1
  shift
fi

if [ "${1:-}" = "--last-good" ]; then
  run_last_good
  exit $?
fi

# Save HEAD as last good once the app has run on it, without a restart, for $good_after s.
record_last_good() {
  local seen_head="" seen_since=0 head now start since
  while sleep 10; do
    kill -0 $$ 2>/dev/null || exit 0
    [ -e "$running_file" ] && [ -s "$start_file" ] || continue
    head="$(git rev-parse HEAD 2>/dev/null)" || continue
    now="$(date +%s)"
    if [ "$head" != "$seen_head" ]; then
      seen_head="$head"
      seen_since="$now"
    fi
    start="$(cat "$start_file")"
    since=$((start > seen_since ? start : seen_since))
    if [ $((now - since)) -ge "$good_after" ] && [ "$(cat "$last_good_file" 2>/dev/null)" != "$head" ]; then
      echo "$head" >"$last_good_file"
      say "saved last good commit: $(describe "$head")"
    fi
  done
}

builder_pid=""
if [ "$build_mode" = 1 ]; then
  say "building Forca (main, preload and screen code)…"
  if node fleet/live-build/builder.mjs --once; then
    export FORCA_LIVE_BUILD_DIR="$repo_root/out/.fleet-live/app"
    node fleet/live-build/builder.mjs --watch &
    builder_pid=$!
  else
    say "the first build failed, so this run uses the dev server (instant mode)."
    build_mode=0
  fi
fi
dev_args=(--watch)
[ "$build_mode" = 1 ] && dev_args=()

record_last_good &
recorder_pid=$!
interrupted=0
trap 'interrupted=1' INT TERM
trap 'kill "$recorder_pid" ${builder_pid:+"$builder_pid"} 2>/dev/null; rm -f "$running_file"' EXIT

seed_args=(--seed-profile)
# Why: an explicit profile path is managed by whoever set it; do not copy real data into it.
[ -n "${ORCA_DEV_USER_DATA_PATH:-}" ] && seed_args=()

quick_crashes=0
while :; do
  rm -f "$start_file"
  touch "$running_file"
  # Why: electron-vite prints these lines each time it (re)starts Electron; their time tells
  # a crash right after a restart from one after a long clean run. Output goes through a
  # process substitution, not a pipe: helpers the app leaves running (the terminal daemon,
  # the crash reporter) can hold the output open, and a pipe would wait for them forever.
  "$pnpm_bin" dev ${dev_args[@]+"${dev_args[@]}"} "${seed_args[@]+"${seed_args[@]}"}" ${@+"$@"} > >(
    while :; do
      if IFS= read -r -t 5 line; then
        printf '%s\n' "$line"
        case "$line" in
          (*'starting electron app'* | *'restarting electron app'*) date +%s >"$start_file" ;;
        esac
      elif [ $? -le 128 ] || [ ! -e "$running_file" ]; then
        # End of output, or the app has exited and only its helpers hold the output open.
        break
      fi
    done
  ) 2>&1
  code=$?
  rm -f "$running_file"

  # 75: the app asked to start again on a newer build (fleet/live-build).
  if [ "$interrupted" = 0 ] && [ "$code" = 75 ]; then
    say "starting the app again on the newest build."
    continue
  fi

  # 0 is a normal quit; 130 and 143 are Ctrl+C and a stop signal.
  if [ "$interrupted" = 1 ] || [ "$code" = 0 ] || [ "$code" = 130 ] || [ "$code" = 143 ]; then
    exit "$code"
  fi

  started="$(cat "$start_file" 2>/dev/null || echo 0)"
  if [ $(($(date +%s) - started)) -lt "$good_after" ]; then
    quick_crashes=$((quick_crashes + 1))
  else
    quick_crashes=1
  fi

  if [ "$quick_crashes" -lt 2 ]; then
    say "the app stopped with code $code. Starting it again."
    continue
  fi

  say "the app crashed twice within ${good_after}s of starting (last code $code)."
  say "current commit: $(describe HEAD)"
  [ -s "$last_good_file" ] && say "last good commit: $(describe "$(cat "$last_good_file")")"
  choice="${FORCA_LIVE_ON_CRASH:-}"
  if [ -z "$choice" ]; then
    if [ -t 0 ]; then
      read -r -p "fleet live: [l] run the last good commit, [a] open the installed Forca.app, [s] stop: " answer
      case "$answer" in
        l*) choice=last-good ;;
        a*) choice=app ;;
        *) choice=stop ;;
      esac
    else
      choice=stop
    fi
  fi
  case "$choice" in
    last-good)
      kill "$recorder_pid" 2>/dev/null
      run_last_good
      exit $?
      ;;
    app)
      # The installed app has its own profile, so it does not show the dev terminals.
      open -a Forca
      exit "$code"
      ;;
    *) exit "$code" ;;
  esac
done
