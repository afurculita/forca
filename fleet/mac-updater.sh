#!/bin/bash
# Forca Mac updater. A LaunchAgent runs this every minute. When fleet/build.sh has made a
# newer Mac app than the one in /Applications:
#   - Forca is closed: install it quietly, without opening it (it was closed on purpose).
#   - Forca is open: ask once per build in a panel in the top-left corner
#     (fleet/updater-panel/) that lists what changed (CHANGES.txt in the build folder). "Restart" quits Forca, installs and reopens it. "Later" waits
#     until Forca is next closed, then installs.
#
#   fleet/mac-updater.sh enable    start the LaunchAgent (survives restarts)
#   fleet/mac-updater.sh disable   stop it
#   fleet/mac-updater.sh           one check (what the LaunchAgent runs)
#
# Log: ~/Library/Logs/orca-fleet/mac-updater.log. Runs under macOS's /bin/bash 3.2.
set -uo pipefail
export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin"

REPO="$(cd "$(dirname "$0")/.." && pwd -P)"
BUILDS_DIR="${ORCA_FLEET_BUILDS:-$HOME/Developer/orca-fleet-builds}"
STATE_DIR="$HOME/.config/orca-fleet"
LOG_DIR="$HOME/Library/Logs/orca-fleet"
LOG="$LOG_DIR/mac-updater.log"
APP=/Applications/Forca.app
# After fleet/live-cutover.sh, keep the fallback "Forca Backup.app" up to date instead (install.sh).
[ -e "$HOME/.config/forca-live/only" ] && APP="/Applications/Forca Backup.app"
LABEL=com.afurculita.forca.mac-updater
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
mkdir -p "$STATE_DIR" "$LOG_DIR"

log() { echo "$(date '+%F %T') $*" >>"$LOG"; }
state() { cat "$STATE_DIR/$1" 2>/dev/null || true; }
# The build time inside X.Y.Z-fleet.<time>.<commit>; 0 for an official build.
stamp() { echo "$1" | sed -n 's/.*-fleet\.\([0-9]*\)\..*/\1/p' | grep . || echo 0; }
# Same programs as install.sh's require_orca_closed: older builds still run as "Orca".
forca_running() {
  pgrep -xqf "$APP/Contents/MacOS/Forca" || pgrep -xqf "$APP/Contents/MacOS/Orca" ||
    pgrep -xqf "/Applications/Orca.app/Contents/MacOS/Orca"
}

case "${1:-check}" in
  enable)
    mkdir -p "$(dirname "$PLIST")"
    cat >"$PLIST" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$LABEL</string>
  <key>ProgramArguments</key>
  <array><string>/bin/bash</string><string>$REPO/fleet/mac-updater.sh</string><string>check</string></array>
  <key>StartInterval</key><integer>60</integer>
  <key>RunAtLoad</key><true/>
  <key>StandardOutPath</key><string>$LOG</string>
  <key>StandardErrorPath</key><string>$LOG</string>
</dict>
</plist>
EOF
    launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
    launchctl bootstrap "gui/$(id -u)" "$PLIST"
    echo "Forca Mac updater is on. Log: $LOG"
    exit 0
    ;;
  disable)
    launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
    rm -f "$PLIST"
    echo "Forca Mac updater is off."
    exit 0
    ;;
  check) ;;
  *) echo "usage: fleet/mac-updater.sh [enable|disable]" >&2; exit 64 ;;
esac

latest_dir="$(cd "$BUILDS_DIR/latest" 2>/dev/null && pwd -P)" || exit 0
latest="$(sed -n 's/^version //p' "$latest_dir/BUILD.txt" 2>/dev/null)"
[ -n "$latest" ] && [ -d "$latest_dir/Forca.app" ] || exit 0
installed="$(defaults read "$APP/Contents/Info.plist" CFBundleShortVersionString 2>/dev/null || echo none)"
[ "$latest" = "$installed" ] && exit 0
[ "$(stamp "$latest")" -gt "$(stamp "$installed")" ] || exit 0
# A rolled-back or failed build is never tried again; the next build is.
[ "$(state skip-version)" = "$latest" ] && exit 0

install() {
  log "installing $latest (was $installed)"
  if ! FLEET_INSTALL_NO_OPEN="$1" "$REPO/fleet/install.sh" mac "$(basename "$latest_dir")" >>"$LOG" 2>&1; then
    log "install failed; will not retry $latest"
    echo "$latest" >"$STATE_DIR/skip-version"
    osascript -e 'display notification "The update failed. See ~/Library/Logs/orca-fleet/mac-updater.log" with title "Forca"' || true
    # The fallback never opens on its own once the live build is the only Forca.
    [ "$1" = 0 ] && ! forca_running && [ ! -e "$HOME/.config/forca-live/only" ] && open "$APP"
    return 1
  fi
  log "installed $latest"
}

if ! forca_running; then
  install 1
  exit 0
fi

# Forca is open: ask once per build.
[ "$(state asked-version)" = "$latest" ] && exit 0
changes="$latest_dir/CHANGES.txt"
# Why wait: the daily automation writes CHANGES.txt after the build. A build without one
# (made by hand) still gets asked about after 30 minutes.
if [ ! -f "$changes" ] && [ -z "$(find "$latest_dir/BUILD.txt" -mmin +30)" ]; then exit 0; fi

# A build made by hand has no CHANGES.txt. Then list the commit titles between the
# installed build and this one, so the panel never says "no change list".
if [ ! -f "$changes" ]; then
  commit_of() { echo "$1" | sed -n 's/.*-fleet\.[0-9]*\.\([0-9a-f]*\)$/\1/p'; }
  old_commit="$(commit_of "$installed")"
  new_commit="$(commit_of "$latest")"
  if [ -n "$old_commit" ] && [ -n "$new_commit" ] \
    && git -C "$REPO" cat-file -e "$old_commit^{commit}" 2>/dev/null \
    && git -C "$REPO" cat-file -e "$new_commit^{commit}" 2>/dev/null; then
    changes="$STATE_DIR/changes-$latest.txt"
    # --cherry-pick drops commits a rebase only moved, so only new work shows.
    git -C "$REPO" log --no-merges --cherry-pick --right-only --format='%s' \
      "$old_commit...$new_commit" 2>>"$LOG" | awk '
        {
          if (!match($0, /^[a-z]+(\([^)]*\))?!?: /)) next
          type = $0; sub(/[(!:].*/, "", type)
          body = substr($0, RLENGTH + 1)
          body = toupper(substr(body, 1, 1)) substr(body, 2)
          if (type == "feat") group = "New"
          else if (type == "fix") group = "Fixed"
          else if (type == "perf" || type == "refactor" || type == "style") group = "Better"
          else next
          if (count[group]++ < 60) items[group] = items[group] "- " body "\n"
        }
        END {
          split("New Better Fixed", order, " ")
          for (i = 1; i <= 3; i++) if (items[order[i]] != "") printf "# %s\n%s", order[i], items[order[i]]
        }' >"$changes"
  fi
fi

built_at="$(stamp "$latest")"
built="$(date -r "$built_at" '+%b %-d at %H:%M')"
[ "$(date -r "$built_at" +%F)" = "$(date +%F)" ] && built="today at $(date -r "$built_at" +%H:%M)"

# The panel (fleet/updater-panel/) is compiled again whenever its source changes.
panel_bin="$STATE_DIR/UpdatePanel"
panel_src="$REPO/fleet/updater-panel/UpdatePanel.swift"
if [ ! -x "$panel_bin" ] || [ "$panel_src" -nt "$panel_bin" ]; then
  swiftc -O -o "$panel_bin" "$panel_src" >>"$LOG" 2>&1 || rm -f "$panel_bin"
fi

if [ -x "$panel_bin" ]; then
  # Prints Restart, Later, or Closed (Forca quit while the panel was open).
  answer="$("$panel_bin" --html "$REPO/fleet/updater-panel/panel.html" --changes "$changes" \
    --version "$latest" --built "$built" --app "$APP" 2>>"$LOG")"
else
  # Fallback when Swift is missing: the plain macOS dialog.
  text="A new Forca build is ready (made $built)."
  [ -f "$changes" ] && text="$text"$'\n\n'"$(grep -v '^#' "$changes" | head -c 1800)"
  text="$text"$'\n\n'"Restart Forca now to update? Later installs it the next time you quit Forca."
  answer="$(osascript - "$text" <<'EOF' 2>>"$LOG"
on run argv
  activate
  try
    set r to display dialog (item 1 of argv) with title "Forca update" buttons {"Later", "Restart"} default button "Restart" giving up after 3600
    if gave up of r then return "no answer"
    return button returned of r
  on error number -128
    return "Later"
  end try
end run
EOF
)"
fi
log "asked about $latest: $answer"
case "$answer" in
  Later) echo "$latest" >"$STATE_DIR/asked-version" ;;
  Closed) install 1 ;;
  Restart)
    echo "$latest" >"$STATE_DIR/asked-version"
    osascript -e "tell application \"$APP\" to quit" >>"$LOG" 2>&1 || true
    # Up to 5 minutes: Forca may ask to confirm quitting while agents run.
    for _ in $(seq 1 60); do forca_running || break; sleep 5; done
    if forca_running; then
      log "Forca did not quit; will install when it is closed"
      exit 0
    fi
    install 0
    ;;
  *) ;; # No answer within an hour: ask again on the next check.
esac
