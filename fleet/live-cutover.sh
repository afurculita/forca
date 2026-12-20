#!/usr/bin/env bash
# Make Forca Dev (fleet/live.sh --build) the only Forca on this Mac, or go back.
# fleet/plans/live-build.md, step 2.
#
#   fleet/live-cutover.sh          switch: Forca Dev runs on your real profile, the installed app rests
#   fleet/live-cutover.sh back     undo: the installed Forca.app runs again, Forca Dev on orca-dev
#   fleet/live-cutover.sh status   say which mode this Mac is in
#
# The switch:
# 1. Quits the installed Forca.app (it asks first). Two apps never share a profile: the second
#    one to start exits (single-instance lock), so it must be closed.
# 2. Sets the login item to run on the real profile (~/Library/Application Support/orca) with
#    FORCA_LIVE_ONLY=1, which lets it become the default browser.
# 3. Points `orca` on PATH (/opt/homebrew/bin/orca) at the source CLI on that profile.
# 4. Tells macOS that Forca Dev opens orca:// and web links, and that Forca.app no longer does.
# 5. Moves the installed app aside as "/Applications/Forca Backup.app" (the daily update keeps it
#    current), so the one Forca in Spotlight and the Dock is the live build's launcher, Forca.app.
#    Nothing updates the backup after that (install.sh skips the Mac app); it can be deleted.
# 6. Stops what is left of Forca Dev on orca-dev (its test terminals), so its app bundle is
#    rebuilt with the link types, then starts it. Terminals the installed app kept running are
#    handed over to it.
#
# After the switch, in Forca Dev: Forca menu → "Make Forca Your Default Browser…" (macOS asks to
# confirm), and allow notifications and Keychain access once when macOS asks.
#
# Going back: an older Forca.app may not open data a newer build has changed; the daily build
# (fleet/mac-updater.sh) brings it up to date.
set -euo pipefail

repo_root="$(cd "$(dirname "$0")/.." && pwd)"
state_dir="$HOME/.config/forca-live"
only_flag="$state_dir/only"
old_link_file="$state_dir/orca-link-before"
real_profile="$HOME/Library/Application Support/orca"
installed_app="/Applications/Forca.app"
backup_app="/Applications/Forca Backup.app"
installed_id="com.stablyai.orca"
cli_link="/opt/homebrew/bin/orca"
lsregister="/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister"

say() { printf 'fleet live-cutover: %s\n' "$*" >&2; }

# Stops Forca Dev and what is left of it. Its terminal helpers run from the dev app bundle, and
# the dev launcher will not rebuild a bundle that is in use (with the new link types).
stop_forca_dev() {
  launchctl bootout "gui/$(id -u)/com.afurculita.forca.live" 2>/dev/null || true
  sleep 3
  pkill -f "$repo_root/out/electron-dev/" 2>/dev/null || true
  sleep 2
}

# True for a real Forca build (not the Dock launcher fleet/live-install.sh makes).
is_forca_build() {
  [ "$(defaults read "$1/Contents/Info.plist" CFBundleIdentifier 2>/dev/null)" = "$installed_id" ]
}

# The installed app becomes the backup; the Forca.app name is left for the launcher.
move_installed_aside() {
  if [ -d "$installed_app" ] && is_forca_build "$installed_app"; then
    if [ -e "$backup_app" ]; then
      # The daily update may have filled the backup already; then this copy is not needed.
      local version_key=CFBundleShortVersionString
      if [ "$(defaults read "$installed_app/Contents/Info.plist" $version_key)" = \
        "$(defaults read "$backup_app/Contents/Info.plist" $version_key 2>/dev/null)" ]; then
        "$lsregister" -u "$installed_app" 2>/dev/null || true
        rm -rf "$installed_app"
        say "$backup_app already has this version; removed $installed_app"
        return 0
      fi
      say "both $installed_app and $backup_app exist, with different versions; leaving them."
      return 1
    fi
    "$lsregister" -u "$installed_app" 2>/dev/null || true
    mv "$installed_app" "$backup_app"
    "$lsregister" -u "$backup_app" 2>/dev/null || true
    say "moved the installed app to $backup_app"
  fi
}

installed_running() {
  osascript -e "application id \"$installed_id\" is running" 2>/dev/null | grep -q true
}

# Forca Dev's app bundle, made by the dev launcher (out/electron-dev/<hash>/<name>.app).
dev_bundle() {
  ls -td "$repo_root"/out/electron-dev/*/*.app 2>/dev/null | head -1
}

case "${1:-switch}" in
  status)
    if [ -e "$only_flag" ]; then
      say "Forca Dev is the only Forca (real profile). \`orca\` → $(readlink "$cli_link" 2>/dev/null)"
    else
      say "side by side: Forca.app on the real profile, Forca Dev on orca-dev."
    fi
    exit 0
    ;;

  switch)
    if [ -e "$only_flag" ]; then
      # Switched before the backup name existed: tidy up names only.
      if [ -d "$installed_app" ] && is_forca_build "$installed_app"; then
        move_installed_aside
        "$repo_root/fleet/live-install.sh"
      fi
      say "already switched. Use \`fleet/live-cutover.sh back\` to undo."
      exit 0
    fi
    [ -d "$real_profile" ] || { say "no profile at $real_profile"; exit 1; }
    if installed_running; then
      say "quitting the installed Forca.app…"
      osascript -e "tell application id \"$installed_id\" to quit" || true
      for _ in $(seq 1 60); do
        installed_running || break
        sleep 1
      done
      if installed_running; then
        say "Forca.app is still open (a question may be waiting in it). Quit it, then run this again."
        exit 1
      fi
    fi
    mkdir -p "$state_dir"
    touch "$only_flag"
    # `orca` on PATH: remember where it pointed, then use the source CLI on the real profile.
    [ -L "$cli_link" ] && readlink "$cli_link" >"$old_link_file"
    ln -sfn "$repo_root/out/bin/orca" "$cli_link"
    # The installed app stays on disk as a fallback, but no longer opens links.
    move_installed_aside
    stop_forca_dev
    "$repo_root/fleet/live-install.sh"
    say "waiting for Forca Dev to start…"
    for _ in $(seq 1 120); do
      grep -q "ORCA_USER_DATA_PATH='$real_profile'" "$repo_root/out/bin/orca" 2>/dev/null && break
      sleep 2
    done
    bundle="$(dev_bundle)"
    [ -n "$bundle" ] && "$lsregister" -f "$bundle"
    say "done. In Forca Dev: Forca menu → \"Make Forca Your Default Browser…\"."
    ;;

  back)
    if [ ! -e "$only_flag" ]; then
      say "not switched; nothing to undo."
      exit 0
    fi
    rm -f "$only_flag"
    # The login item goes back to the orca-dev profile; that restarts Forca Dev. It also makes the
    # launcher "Forca Dev.app" again and removes the Forca.app launcher.
    stop_forca_dev
    if [ -d "$installed_app" ] && ! is_forca_build "$installed_app"; then rm -rf "$installed_app"; fi
    if [ -d "$backup_app" ] && [ ! -e "$installed_app" ]; then mv "$backup_app" "$installed_app"; fi
    "$repo_root/fleet/live-install.sh"
    if [ -s "$old_link_file" ]; then
      ln -sfn "$(cat "$old_link_file")" "$cli_link"
    else
      ln -sfn "$installed_app/Contents/Resources/bin/orca" "$cli_link"
    fi
    if [ ! -d "$installed_app" ]; then
      say "done, but there is no Forca.app (the backup was deleted). Install one: fleet/install.sh mac"
      exit 0
    fi
    "$lsregister" -f "$installed_app"
    open -a "$installed_app"
    say "done. In Forca.app: Forca menu → \"Make Forca Your Default Browser…\" if links should open there."
    ;;

  *)
    say "use: fleet/live-cutover.sh [switch|back|status]"
    exit 2
    ;;
esac
