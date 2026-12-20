#!/usr/bin/env bash
# Install a fleet build made by fleet/build.sh.
#
#   fleet/install.sh mac [version]       Forca.app into /Applications (quit Forca first)
#   fleet/install.sh server [version]    server into /opt/orca-server on the Coolify box
#   fleet/install.sh mac-rollback        put the previous Mac app back
#   fleet/install.sh server-rollback     put the previous server back
#
# [version] defaults to the newest build (~/Developer/orca-fleet-builds/latest).
# FLEET_INSTALL_NO_OPEN=1 installs the Mac app without opening it (fleet/mac-updater.sh).
set -euo pipefail

BUILDS_DIR="${ORCA_FLEET_BUILDS:-$HOME/Developer/orca-fleet-builds}"
MAC_BACKUPS="$BUILDS_DIR/mac-backups"
SERVER_HOST="${ORCA_FLEET_SERVER_HOST:-root@188.40.67.182}"
APP=/Applications/Forca.app
# After fleet/live-cutover.sh the live build (run from source) is the only Forca. There is then no
# Mac app to install: `mac` and `mac-rollback` stop with a note. `fleet/live-cutover.sh back` undoes it.
# Why no fallback copy: an app on disk with the same bundle id can take over web links.
live_only() { [ -e "$HOME/.config/forca-live/only" ]; }
# Installs before the rename used this path; the next install removes it.
OLD_APP=/Applications/Orca.app
CLI_LINK=/opt/homebrew/bin/orca
LSREGISTER=/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister

say() { printf 'fleet install: %s\n' "$*"; }

build_dir() {
  local dir="$BUILDS_DIR/${1:-latest}"
  if [ ! -f "$dir/BUILD.txt" ]; then
    say "no finished build at $dir"
    exit 3
  fi
  (cd "$dir" && pwd -P)
}

require_orca_closed() {
  # Why: match only the main app; its detached helpers (serve-sim) run the same binary.
  local program
  for program in "$APP/Contents/MacOS/Forca" "$APP/Contents/MacOS/Orca" "$OLD_APP/Contents/MacOS/Orca"; do
    if pgrep -xqf "$program"; then
      say "Forca is running. Quit it (Cmd-Q), then run this again from Terminal.app."
      exit 3
    fi
  done
}

# Why zip: a backup app on disk has the same bundle id, so macOS could send links to it.
back_up_and_remove() {
  local app="$1" current
  current="$(defaults read "$app/Contents/Info.plist" CFBundleShortVersionString)"
  if [ ! -f "$MAC_BACKUPS/Orca-$current.zip" ]; then
    ditto -c -k --keepParent "$app" "$MAC_BACKUPS/Orca-$current.zip"
    say "kept the current app ($current) in $MAC_BACKUPS"
  fi
  "$LSREGISTER" -u "$app" 2>/dev/null || true
  rm -rf "$app"
}

# Builds before the rename are named Orca.app.
app_in() {
  if [ -d "$1/Forca.app" ]; then echo "$1/Forca.app"; else echo "$1/Orca.app"; fi
}

swap_in_mac_app() {
  local source_app="$1"
  mkdir -p "$MAC_BACKUPS"
  if [ -d "$APP" ]; then back_up_and_remove "$APP"; fi
  if [ -d "$OLD_APP" ]; then back_up_and_remove "$OLD_APP"; fi
  ditto "$source_app" "$APP"
  xattr -dr com.apple.quarantine "$APP" 2>/dev/null || true
  "$LSREGISTER" -f "$APP" 2>/dev/null || true
  # The orca command links into the app; point it at the new path.
  if [ -L "$CLI_LINK" ] && [ "$(readlink "$CLI_LINK")" != "$APP/Contents/Resources/bin/orca" ]; then
    ln -sfn "$APP/Contents/Resources/bin/orca" "$CLI_LINK"
  fi
  # Keep the three newest backups.
  ls -1t "$MAC_BACKUPS"/Orca-*.zip 2>/dev/null | tail -n +4 | while IFS= read -r old; do rm -f "$old"; done
  if [ "${FLEET_INSTALL_NO_OPEN:-0}" = 1 ]; then
    say "installed $(defaults read "$APP/Contents/Info.plist" CFBundleShortVersionString)."
  else
    say "installed $(defaults read "$APP/Contents/Info.plist" CFBundleShortVersionString). Opening Forca…"
    open "$APP"
  fi
}

case "${1:-}" in
  mac | mac-rollback)
    if live_only; then
      say "Forca runs from source on this Mac (fleet/live-cutover.sh), so there is no Mac app to install. Skipped."
      exit 0
    fi
    ;;
esac

case "${1:-}" in
  mac)
    require_orca_closed
    dir="$(build_dir "${2:-}")"
    swap_in_mac_app "$(app_in "$dir")"
    ;;

  mac-rollback)
    require_orca_closed
    # Why: fleet/mac-updater.sh would otherwise put the newest build straight back in.
    mkdir -p "$HOME/.config/orca-fleet"
    sed -n 's/^version //p' "$BUILDS_DIR/latest/BUILD.txt" >"$HOME/.config/orca-fleet/skip-version" 2>/dev/null || true
    current="$(defaults read "$APP/Contents/Info.plist" CFBundleShortVersionString)"
    previous="$(ls -1t "$MAC_BACKUPS"/Orca-*.zip 2>/dev/null | grep -v "Orca-$current.zip" | head -1 || true)"
    if [ -z "$previous" ]; then
      say "no backup to roll back to. Get the official app from https://github.com/stablyai/orca/releases"
      exit 3
    fi
    unpacked="$(mktemp -d)"
    ditto -x -k "$previous" "$unpacked"
    swap_in_mac_app "$(find "$unpacked" -maxdepth 1 -name '*.app' | head -1)"
    rm -rf "$unpacked"
    ;;

  server)
    dir="$(build_dir "${2:-}")"
    version="$(sed -n 's/^version //p' "$dir/BUILD.txt")"
    tarball="$dir/orca-server-linux-x64.tar.gz"
    [ -f "$tarball" ] || { say "this build has no server tarball"; exit 3; }
    say "copying $version to $SERVER_HOST…"
    ssh "$SERVER_HOST" 'mkdir -p /root/orca-fleet'
    scp -q "$tarball" "$SERVER_HOST:/root/orca-fleet/$version.tar.gz"
    # shellcheck disable=SC2087 # $version expands here on purpose.
    ssh "$SERVER_HOST" bash -s <<EOF
set -euo pipefail
as_orca() { runuser -u orca -- env XDG_RUNTIME_DIR=/run/user/2000 "\$@"; }
rm -rf /opt/orca-server.new
mkdir -p /opt/orca-server.new
strip=1
if tar -tzf /root/orca-fleet/$version.tar.gz | grep -qE '^(\./)?bin/'; then strip=0; fi
tar -xzf /root/orca-fleet/$version.tar.gz -C /opt/orca-server.new --strip-components=\$strip
/opt/orca-server.new/bin/orca-ide --version | grep -q "$version" || {
  echo "the new server does not report $version; not installing"; exit 1; }
as_orca systemctl --user stop orca-serve
rm -rf /opt/orca-server.prev
mv /opt/orca-server /opt/orca-server.prev
mv /opt/orca-server.new /opt/orca-server
as_orca systemctl --user start orca-serve
sleep 15
if ! as_orca systemctl --user is-active --quiet orca-serve; then
  echo "the new server did not stay up; rolling back"
  as_orca systemctl --user stop orca-serve || true
  rm -rf /opt/orca-server.failed
  mv /opt/orca-server /opt/orca-server.failed
  mv /opt/orca-server.prev /opt/orca-server
  as_orca systemctl --user start orca-serve
  exit 1
fi
ls -1t /root/orca-fleet/*.tar.gz | tail -n +4 | xargs -r rm -f
/opt/orca-server/bin/orca-ide --version | head -1
EOF
    say "server is running $version"
    ;;

  server-rollback)
    ssh "$SERVER_HOST" bash -s <<'EOF'
set -euo pipefail
as_orca() { runuser -u orca -- env XDG_RUNTIME_DIR=/run/user/2000 "$@"; }
[ -d /opt/orca-server.prev ] || { echo "no previous server to roll back to"; exit 1; }
as_orca systemctl --user stop orca-serve
rm -rf /opt/orca-server.rolled-back
mv /opt/orca-server /opt/orca-server.rolled-back
mv /opt/orca-server.prev /opt/orca-server
as_orca systemctl --user start orca-serve
/opt/orca-server/bin/orca-ide --version | head -1
EOF
    ;;

  *)
    sed -n '2,9p' "$0" | sed 's/^# \{0,1\}//'
    exit 64
    ;;
esac
