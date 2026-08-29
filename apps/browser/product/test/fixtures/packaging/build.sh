#!/usr/bin/env bash
set -euo pipefail
[[ -n "${BASH_VERSION:-}" ]]
_root_dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
# Apply patches, substitutions and translations
# Generate and apply Helium resources
printf '%s %s\n' "$0" "$1" > invocation-witness
: "${DUNTON_TOOLCHAIN_EVIDENCE:?}"
printf '%s\n' '{"actool_path":"/Applications/Xcode.app/Contents/Developer/usr/bin/actool","mac_deployment_target":"12.0","macos_sdk_version":"26.6","schema":"dunton-browser-toolchain-evidence/v1","xcodebuild_version":"Xcode 26.6\\nBuild version 17G86"}' > "$DUNTON_TOOLCHAIN_EVIDENCE"
chmod 600 "$DUNTON_TOOLCHAIN_EVIDENCE"
app=build/src/out/Default/Dunton.app
mkdir -p "$app/Contents/MacOS" "$app/Contents/Frameworks/Dunton Framework.framework/Versions/A" "$app/Contents/Frameworks/Dunton Framework.framework/Versions/A/Helpers/Dunton Helper.app/Contents"
printf '%s\n' '<plist><dict><key>CFBundleIdentifier</key><string>com.dunton.browser</string><key>CFBundleName</key><string>Dunton Browser</string><key>CFBundleExecutable</key><string>Dunton</string></dict></plist>' > "$app/Contents/Info.plist"
printf '%s\n' '<plist><dict><key>CFBundleIdentifier</key><string>com.dunton.browser.helper</string></dict></plist>' > "$app/Contents/Frameworks/Dunton Framework.framework/Versions/A/Helpers/Dunton Helper.app/Contents/Info.plist"
ln -s A "$app/Contents/Frameworks/Dunton Framework.framework/Versions/Current"
printf '%s\n' '#!/bin/sh' 'exit 0' > "$app/Contents/MacOS/Dunton"
printf '%s\n' 'fixture build complete'
