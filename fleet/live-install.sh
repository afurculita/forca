#!/usr/bin/env bash
# Keep Forca running from source on this Mac (fleet/live.sh), always.
#
#   fleet/live-install.sh            set it up in build mode (fleet/live.sh --build) and start it
#   fleet/live-install.sh instant    the same in instant mode (a dev server, about 3.5 GB more)
#   fleet/live-install.sh uninstall  remove the login item and the Dock app (keeps the dev profile)
#
# It sets up two things:
# 1. A login item (launchd agent com.afurculita.forca.live) that runs fleet/live.sh when you log
#    in. It starts the app again if it stops with an error. Quitting the app normally (⌘Q) leaves
#    it closed until the next login or until you open "Forca Dev".
# 2. A Dock app in /Applications that starts the login item if it is not running, and brings
#    the window forward if it is: "Forca.app" once the live build is the only Forca
#    (fleet/live-cutover.sh moves the installed app to "Forca Backup.app"), else "Forca Dev.app".
#
# After a crash loop it runs the last good commit on its own (FORCA_LIVE_ON_CRASH=last-good),
# since there is no terminal to ask in. Output goes to ~/Library/Logs/orca-fleet/live.log.
set -euo pipefail

label=com.afurculita.forca.live
repo_root="$(cd "$(dirname "$0")/.." && pwd)"
plist="$HOME/Library/LaunchAgents/$label.plist"
dev_app="/Applications/Forca Dev.app"
app="$dev_app"
log_dir="$HOME/Library/Logs/orca-fleet"
domain="gui/$(id -u)"

say() { printf 'fleet live-install: %s\n' "$*" >&2; }

live_args="<string>--build</string>"
# After fleet/live-cutover.sh, Forca Dev is the only Forca: it runs on the real profile and may
# become the default browser.
only_env=""
if [ -e "$HOME/.config/forca-live/only" ]; then
  app="/Applications/Forca.app"
  only_env="<key>ORCA_DEV_USER_DATA_PATH</key><string>$HOME/Library/Application Support/orca</string>
    <key>FORCA_LIVE_ONLY</key><string>1</string>"
fi
[ "${1:-}" = "instant" ] && live_args=""

# Never replace a real Forca build: only the small launcher this script makes.
is_launcher() {
  [ ! -e "$1" ] && return 0
  [ "$(defaults read "$1/Contents/Info.plist" CFBundleIdentifier 2>/dev/null)" != "com.stablyai.orca" ] &&
    [ -f "$1/Contents/Resources/Scripts/main.scpt" ]
}

if [ "${1:-}" = "uninstall" ]; then
  launchctl bootout "$domain/$label" 2>/dev/null || true
  rm -f "$plist"
  for launcher in "$dev_app" "/Applications/Forca.app"; do
    if [ -e "$launcher" ] && is_launcher "$launcher"; then rm -rf "$launcher"; fi
  done
  say "removed the login item and the Dock app. Remove it from the Dock by hand if it is still there."
  exit 0
fi

mkdir -p "$log_dir" "$(dirname "$plist")"

# launchd starts with a bare PATH: give it Homebrew's bash (macOS's bash 3.2 cannot parse
# live.sh), node and pnpm. Homebrew's pnpm goes first because a
# broken one in ~/Library/pnpm fails before running anything (see fleet/live.sh).
cat >"$plist" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$label</string>
  <key>ProgramArguments</key>
  <array><string>/usr/bin/env</string><string>bash</string><string>$repo_root/fleet/live.sh</string>$live_args</array>
  <key>WorkingDirectory</key><string>$repo_root</string>
  <key>EnvironmentVariables</key>
  <dict>
    <key>PATH</key><string>/opt/homebrew/bin:/usr/local/bin:$HOME/Library/pnpm:/usr/bin:/bin:/usr/sbin:/sbin</string>
    <key>FORCA_LIVE_ON_CRASH</key><string>last-good</string>
    $only_env
  </dict>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><dict><key>SuccessfulExit</key><false/></dict>
  <key>ThrottleInterval</key><integer>30</integer>
  <key>ProcessType</key><string>Interactive</string>
  <key>StandardOutPath</key><string>$log_dir/live.log</string>
  <key>StandardErrorPath</key><string>$log_dir/live.log</string>
</dict>
</plist>
EOF
plutil -lint "$plist" >/dev/null

# The Dock app: start the login item when it is not running, then bring the window forward.
script_file="$(mktemp -t forca-dev-app).applescript"
cat >"$script_file" <<EOF
set domainLabel to "$domain/$label"
do shell script "launchctl print " & domainLabel & " >/dev/null 2>&1 || launchctl bootstrap $domain " & quoted form of "$plist" & "; launchctl kickstart " & domainLabel
if application id "com.stablyai.orca.dev" is running then
  tell application id "com.stablyai.orca.dev" to activate
end if
EOF
if ! is_launcher "$app"; then
  say "$app is a Forca build, not the Dock app; run fleet/live-cutover.sh to move it aside first."
  exit 1
fi
# The Forca icon, from whichever real build is on disk (read before $app is replaced).
icon_file="$(mktemp -t forca-icon).icns"
for candidate in "/Applications/Forca Backup.app" "/Applications/Forca.app" "$repo_root/resources/build/icon.icns"; do
  [ -d "$candidate" ] && candidate="$candidate/Contents/Resources/icon.icns"
  if [ -f "$candidate" ]; then cp -f "$candidate" "$icon_file" && break; fi
done
rm -rf "$app"
[ "$app" != "$dev_app" ] && [ -e "$dev_app" ] && is_launcher "$dev_app" && rm -rf "$dev_app"
osacompile -o "$app" "$script_file"
rm -f "$script_file"
[ -s "$icon_file" ] && cp -f "$icon_file" "$app/Contents/Resources/applet.icns"
rm -f "$icon_file"
touch "$app"

# One Dock tile for it, where the old one was: drop tiles for the other launcher name and for the
# backup (the Dock follows an app that moves), then add this one in the first dropped place.
python3 - "$app" "$dev_app" "/Applications/Forca Backup.app" <<'PY'
import plistlib, subprocess, sys, urllib.parse
target, *others = sys.argv[1:]
url = lambda path: "file://" + urllib.parse.quote(path) + "/"
data = plistlib.loads(subprocess.run(["defaults", "export", "com.apple.dock", "-"], capture_output=True, check=True).stdout)
apps = data.get("persistent-apps", [])
tile_url = lambda tile: tile.get("tile-data", {}).get("file-data", {}).get("_CFURLString", "")
drop = {url(p) for p in others}
place = next((i for i, tile in enumerate(apps) if tile_url(tile) in drop | {url(target)}), len(apps))
kept = [tile for tile in apps if tile_url(tile) not in drop | {url(target)}]
place = min(place, len(kept))
kept.insert(place, {"tile-data": {"file-data": {"_CFURLString": url(target), "_CFURLStringType": 15}}})
if [tile_url(t) for t in kept] != [tile_url(t) for t in apps]:
    data["persistent-apps"] = kept
    subprocess.run(["defaults", "import", "com.apple.dock", "-"], input=plistlib.dumps(data), check=True)
    subprocess.run(["killall", "Dock"], check=False)
PY

# Start it now (a fresh load runs it at once; an existing one is started if stopped).
launchctl bootout "$domain/$label" 2>/dev/null || true
# Loading again while the old one still shuts down fails (error 5), so wait for it to go.
for _ in $(seq 1 30); do
  launchctl print "$domain/$label" >/dev/null 2>&1 || break
  sleep 1
done
launchctl bootstrap "$domain" "$plist"
say "started. Log: $log_dir/live.log. The window opens once the first build is done."
