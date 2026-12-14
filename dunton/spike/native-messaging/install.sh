#!/bin/bash
# Registers the Dunton spike native-messaging host for Arc and Chrome (user level, macOS).
set -euo pipefail

SPIKE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
HOST_PATH="$SPIKE_DIR/host/dunton-spike-host"
EXT_ID="gbplipnpepeboknlaiklnkbehbddljlp"
HOST_NAME="com.arki.dunton_spike"

chmod +x "$HOST_PATH"

MANIFEST=$(cat <<JSON
{
  "name": "$HOST_NAME",
  "description": "Dunton Phase-1 native-messaging spike host",
  "path": "$HOST_PATH",
  "type": "stdio",
  "allowed_origins": ["chrome-extension://$EXT_ID/"]
}
JSON
)

for DIR in \
  "$HOME/Library/Application Support/Arc/User Data/NativeMessagingHosts" \
  "$HOME/Library/Application Support/Google/Chrome/NativeMessagingHosts"; do
  mkdir -p "$DIR"
  printf '%s\n' "$MANIFEST" > "$DIR/$HOST_NAME.json"
  echo "installed: $DIR/$HOST_NAME.json"
done
