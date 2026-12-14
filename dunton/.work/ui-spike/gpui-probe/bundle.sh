#!/bin/zsh
# Spike only: build the probe and assemble GPUIProbe.app the way CEF needs it:
#   Contents/MacOS/gpui-probe
#   Contents/Frameworks/Chromium Embedded Framework.framework   (APFS clone)
#   Contents/Frameworks/cefsimple Helper*.app                   (reused helpers)
#   Contents/Resources/probe.html, anim.html
set -e
D=${0:a:h}
CEF=~/chromium-build/cef-std/cef_binary_156.0.26+g8ea0c73+chromium-156.0.8078.88_macosarm64
SIMPLE=$CEF/build/tests/cefsimple/Release/cefsimple.app/Contents/Frameworks
APP=$D/GPUIProbe.app
PROFILE=${PROFILE:-debug}
if [[ $PROFILE == release ]]; then nice -n 10 cargo build --release --manifest-path $D/Cargo.toml; else nice -n 10 cargo build --manifest-path $D/Cargo.toml; fi
mkdir -p $APP/Contents/{MacOS,Frameworks,Resources}
if [[ ! -d "$APP/Contents/Frameworks/Chromium Embedded Framework.framework" ]]; then
  for f in $SIMPLE/*; do cp -cR "$f" $APP/Contents/Frameworks/; done
fi
\cp -f $D/target/$PROFILE/gpui-probe $APP/Contents/MacOS/gpui-probe
\cp -f $D/pages/*.html $APP/Contents/Resources/
cat > $APP/Contents/Info.plist <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleExecutable</key><string>gpui-probe</string>
  <key>CFBundleIdentifier</key><string>dev.dunton.gpui-probe</string>
  <key>CFBundleName</key><string>GPUIProbe</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>0.0.0</string>
  <key>NSHighResolutionCapable</key><true/>
  <key>LSMinimumSystemVersion</key><string>13.0</string>
</dict></plist>
PLIST
echo "bundled $APP"
