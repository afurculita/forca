#!/usr/bin/env bash
# Start Forca from its login item (fleet/live-install.sh). The dev app bundle runs this when it
# is opened with no app path, for example from its Dock tile while Forca is closed
# (config/scripts/development/electron-bundle-cache/fleet-dev-bundle-dock-open.mjs).
# Exits 1 when the login item is missing or runs another checkout, so the caller falls back.
set -euo pipefail

label=com.afurculita.forca.live
plist="$HOME/Library/LaunchAgents/$label.plist"
domain="gui/$(id -u)"
repo_root="$(cd "$(dirname "$0")/.." && pwd)"

[ -f "$plist" ] || exit 1
[ "$(/usr/bin/plutil -extract WorkingDirectory raw "$plist" 2>/dev/null)" = "$repo_root" ] || exit 1
launchctl print "$domain/$label" >/dev/null 2>&1 || launchctl bootstrap "$domain" "$plist"
# Starts it if it is stopped; does nothing while it runs.
launchctl kickstart "$domain/$label"
