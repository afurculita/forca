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
# 2. "Forca Dev.app" in /Applications and the Dock. It starts the login item if it is not
#    running, and brings the window forward if it is.
#
# After a crash loop it runs the last good commit on its own (FORCA_LIVE_ON_CRASH=last-good),
# since there is no terminal to ask in. Output goes to ~/Library/Logs/orca-fleet/live.log.
set -euo pipefail

label=com.afurculita.forca.live
repo_root="$(cd "$(dirname "$0")/.." && pwd)"
plist="$HOME/Library/LaunchAgents/$label.plist"
app="/Applications/Forca Dev.app"
log_dir="$HOME/Library/Logs/orca-fleet"
domain="gui/$(id -u)"

say() { printf 'fleet live-install: %s\n' "$*" >&2; }

live_args="<string>--build</string>"
# After fleet/live-cutover.sh, Forca Dev is the only Forca: it runs on the real profile and may
# become the default browser.
only_env=""
if [ -e "$HOME/.config/forca-live/only" ]; then
  only_env="<key>ORCA_DEV_USER_DATA_PATH</key><string>$HOME/Library/Application Support/orca</string>
    <key>FORCA_LIVE_ONLY</key><string>1</string>"
fi
[ "${1:-}" = "instant" ] && live_args=""

if [ "${1:-}" = "uninstall" ]; then
  launchctl bootout "$domain/$label" 2>/dev/null || true
  rm -f "$plist"
  rm -rf "$app"
  say "removed the login item and $app. Remove Forca Dev from the Dock by hand if it is still there."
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
rm -rf "$app"
osacompile -o "$app" "$script_file"
rm -f "$script_file"
icon="/Applications/Forca.app/Contents/Resources/icon.icns"
[ -f "$icon" ] && cp -f "$icon" "$app/Contents/Resources/applet.icns"
touch "$app"

# Add it to the Dock once.
if ! defaults read com.apple.dock persistent-apps 2>/dev/null | grep -q "Forca%20Dev.app"; then
  defaults write com.apple.dock persistent-apps -array-add \
    "<dict><key>tile-data</key><dict><key>file-data</key><dict><key>_CFURLString</key><string>file://${app// /%20}/</string><key>_CFURLStringType</key><integer>15</integer></dict></dict></dict>"
  killall Dock
fi

# Start it now (a fresh load runs it at once; an existing one is started if stopped).
launchctl bootout "$domain/$label" 2>/dev/null || true
# Loading again while the old one still shuts down fails (error 5), so wait for it to go.
for _ in $(seq 1 30); do
  launchctl print "$domain/$label" >/dev/null 2>&1 || break
  sleep 1
done
launchctl bootstrap "$domain" "$plist"
say "started. Log: $log_dir/live.log. The window opens once the first build is done."
