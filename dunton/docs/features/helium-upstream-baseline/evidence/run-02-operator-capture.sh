#!/usr/bin/env bash
set -euo pipefail

RUN02_ROOT=${1:?fresh run root required}
RUN02_PORT=${2:?unused loopback CDP port required}
RUN02_PACKET=${3:?operator packet path required}
RUN02_OPERATOR_ID=${4:?non-secret distinct operator id required}
RUN02_LEASE_ID=a9fc56cb-f938-4c1b-bd9e-b94b86cb55af
PACKET_DIR=$(cd "$(dirname "$0")" && pwd)
RUN02_WORKTREE=$(git -C "$PACKET_DIR" rev-parse --show-toplevel)
CORE_COMMIT=971d367d47ef82b3b6e3a4454aaf67e82c3e5f03
PACKAGING_COMMIT=88cfff0878eaf8891dd1c64f3c0db48778f7a25e
DMG_NAME=helium_151.0.7922.173-7.1_macos.dmg
BROWSER_PID=""
APP_EXECUTABLE=""
SMOKE_PROFILE=""
SMOKE_ROOT=""

require_command() {
  command -v "$1" >/dev/null 2>&1 || { printf 'missing required command: %s\n' "$1" >&2; exit 2; }
}

assert_clean_tree() {
  local repository=$1
  local output=$2
  git -C "$repository" status --porcelain=v1 >"$output"
  test ! -s "$output"
}

wait_for_cdp() {
  local endpoint=$1
  local output=$2
  local attempt
  for attempt in $(seq 1 80); do
    if curl --silent --show-error --fail "$endpoint/json/version" >"$output"; then
      return 0
    fi
    sleep 0.25
  done
  return 1
}

wait_for_exit() {
  local process_id=$1
  local attempt
  for attempt in $(seq 1 120); do
    if ! ps -p "$process_id" >/dev/null 2>&1; then
      return 0
    fi
    sleep 1
  done
  return 1
}

cleanup_recorded_child() {
  local status=$?
  trap - EXIT
  if [[ -n "$BROWSER_PID" && -n "$APP_EXECUTABLE" && -n "$SMOKE_PROFILE" ]] && ps -p "$BROWSER_PID" >/dev/null 2>&1; then
    local child_command
    child_command=$(ps -p "$BROWSER_PID" -o command=)
    if [[ "$child_command" == *"$APP_EXECUTABLE"* && "$child_command" == *"--user-data-dir=$SMOKE_PROFILE"* ]]; then
      printf 'fallback_cleanup=true\nverified_child_pid=%s\n' "$BROWSER_PID" >>"$SMOKE_ROOT/fallback-cleanup.txt"
      kill -TERM "$BROWSER_PID" >/dev/null 2>&1 || true
    fi
  fi
  exit "$status"
}

browser_close() {
  local version_json=$1
  local output=$2
  python3 - "$version_json" "$output" <<'PY'
import json
import os
import socket
import struct
import sys
from urllib.parse import urlparse

version = json.load(open(sys.argv[1], encoding="utf-8"))
parsed = urlparse(version["webSocketDebuggerUrl"])
connection = socket.create_connection((parsed.hostname, parsed.port), timeout=10)
connection.sendall((f"GET {parsed.path} HTTP/1.1\r\nHost: {parsed.hostname}:{parsed.port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dW50b24tcnVuLTAyLWNsb3Nl\r\nSec-WebSocket-Version: 13\r\n\r\n").encode())
response = connection.recv(4096)
assert b" 101 " in response.split(b"\r\n", 1)[0]
payload = json.dumps({"id": 1, "method": "Browser.close"}, separators=(",", ":")).encode()
mask = os.urandom(4)
masked = bytes(byte ^ mask[index % 4] for index, byte in enumerate(payload))
header = bytes([0x81, 0x80 | len(payload)])
connection.sendall(header + mask + masked)
frame = connection.recv(4096)
length = frame[1] & 0x7f
offset = 2 + (2 if length == 126 else 8 if length == 127 else 0)
body = frame[offset:offset + length]
message = json.loads(body.decode())
assert message == {"id": 1, "result": {}}
open(sys.argv[2], "w", encoding="utf-8").write("browser_close_acknowledged=true\nfallback_cleanup=false\n")
PY
}

require_command git
require_command python3
require_command curl
require_command shasum
require_command xcodebuild
require_command xcrun
require_command sw_vers
require_command codesign
require_command hdiutil
require_command ioreg
require_command file
require_command rg
require_command lsof

case "$RUN02_ROOT" in
  /*) ;;
  *) printf 'run root must be absolute and outside the Git worktree\n' >&2; exit 2 ;;
esac
RUN02_ROOT_PARENT=$(cd "$(dirname "$RUN02_ROOT")" && pwd -P)
RUN02_ROOT="$RUN02_ROOT_PARENT/$(basename "$RUN02_ROOT")"
RUN02_WORKTREE=$(cd "$RUN02_WORKTREE" && pwd -P)
case "$RUN02_ROOT" in
  "$RUN02_WORKTREE"|"$RUN02_WORKTREE"/*) printf 'run root must be absolute and outside the Git worktree\n' >&2; exit 2 ;;
esac
test "$(uname -m)" = arm64
test ! -e "$RUN02_ROOT"
test -f "$RUN02_PACKET"
test -n "$RUN02_OPERATOR_ID"
mkdir -p "$RUN02_ROOT"/{artifacts,checkout,comparison,host,logs,metadata,smoke,toolchain}
trap cleanup_recorded_child EXIT
printf 'lease_id=%s\n' "$RUN02_LEASE_ID" >"$RUN02_ROOT/metadata/lease.txt"
ps -axo pid=,ppid=,command= >"$RUN02_ROOT/smoke/preflight-existing-helium-processes.txt"
if pgrep -fl 'Helium' >>"$RUN02_ROOT/smoke/preflight-existing-helium-processes.txt" || rg -F '/Helium.app/Contents/MacOS/Helium' "$RUN02_ROOT/smoke/preflight-existing-helium-processes.txt"; then
  printf 'refusing existing Helium process\n' >&2
  exit 1
fi
if lsof -nP -iTCP:"$RUN02_PORT" -sTCP:LISTEN >"$RUN02_ROOT/smoke/preflight-port-listener.txt" 2>&1; then
  printf 'refusing occupied CDP port: %s\n' "$RUN02_PORT" >&2
  exit 1
fi
test ! -s "$RUN02_ROOT/smoke/preflight-port-listener.txt"
shasum -a 256 "$RUN02_PACKET" | awk '{print $1}' >"$RUN02_ROOT/operator-packet.sha256"
cp "$RUN02_PACKET" "$RUN02_ROOT/operator-packet.md"

{
  date -u +%FT%TZ
  printf 'model_identifier='; sysctl -n hw.model
  printf 'chip='; sysctl -n machdep.cpu.brand_string
  printf 'physical_cores='; sysctl -n hw.physicalcpu
  printf 'logical_cores='; sysctl -n hw.logicalcpu
  printf 'memory_bytes='; sysctl -n hw.memsize
  printf 'os_product_version='; sw_vers -productVersion
  printf 'firmware_version='; sysctl -n kern.osversion
} >"$RUN02_ROOT/host/fingerprint.txt"
shasum -a 256 "$RUN02_ROOT/host/fingerprint.txt" | awk '{print $1}' >"$RUN02_ROOT/host/fingerprint.sha256"
RUN02_IO_PLATFORM_UUID=$(ioreg -rd1 -c IOPlatformExpertDevice | awk -F '"' '/IOPlatformUUID/{print $4; exit}')
test -n "$RUN02_IO_PLATFORM_UUID"
RUN02_STABLE_HOST_DIGEST=$(printf '%s' "dunton-helium-run-02-io-platform-uuid-v1:$RUN02_IO_PLATFORM_UUID" | shasum -a 256 | awk '{print $1}')
unset RUN02_IO_PLATFORM_UUID
printf 'derivation_version=dunton-helium-run-02-io-platform-uuid-v1\nio_platform_uuid_sha256=%s\n' "$RUN02_STABLE_HOST_DIGEST" >"$RUN02_ROOT/host/stable-identity.txt"
unset RUN02_STABLE_HOST_DIGEST
{
  xcodebuild -version
  xcrun --sdk macosx --show-sdk-path
  git --version
  python3 --version
  curl --version
  rg --version
  printf 'PATH=present-redacted-for-portability\n'
  for variable_name in DEVELOPER_DIR GOROOT SDKROOT CPATH CPLUS_INCLUDE_PATH C_INCLUDE_PATH TOOLCHAINS CC CXX CFLAGS CXXFLAGS CPPFLAGS LDFLAGS MACOS_CERTIFICATE_NAME PROD_MACOS_NOTARIZATION_APPLE_ID PROD_MACOS_NOTARIZATION_TEAM_ID PROD_MACOS_NOTARIZATION_PWD PROD_MACOS_SPECIAL_ENTITLEMENTS_PROFILE_PATH; do
    if printenv "$variable_name" >/dev/null 2>&1; then
      printf '%s=SET\n' "$variable_name"
    else
      printf '%s=UNSET\n' "$variable_name"
    fi
  done
} >"$RUN02_ROOT/toolchain/fingerprint.txt"

git clone --recurse-submodules https://github.com/imputnet/helium-macos.git "$RUN02_ROOT/checkout/helium-macos" >"$RUN02_ROOT/logs/clone.log" 2>&1
git -C "$RUN02_ROOT/checkout/helium-macos" checkout --detach "$PACKAGING_COMMIT" >>"$RUN02_ROOT/logs/clone.log" 2>&1
git -C "$RUN02_ROOT/checkout/helium-macos" submodule update --init --recursive >>"$RUN02_ROOT/logs/clone.log" 2>&1
test "$(git -C "$RUN02_ROOT/checkout/helium-macos" rev-parse HEAD)" = "$PACKAGING_COMMIT"
test "$(git -C "$RUN02_ROOT/checkout/helium-macos/helium-chromium" rev-parse HEAD)" = "$CORE_COMMIT"
printf 'packaging=%s\ncore=%s\n' "$PACKAGING_COMMIT" "$CORE_COMMIT" >"$RUN02_ROOT/metadata/checkout-identities.txt"
assert_clean_tree "$RUN02_ROOT/checkout/helium-macos" "$RUN02_ROOT/metadata/packaging-status-pre.txt"
assert_clean_tree "$RUN02_ROOT/checkout/helium-macos/helium-chromium" "$RUN02_ROOT/metadata/core-status-pre.txt"

BUILD_START_ISO=$(date -u +%FT%TZ)
BUILD_START_EPOCH=$(date -u +%s)
printf './build.sh arm64\n' >"$RUN02_ROOT/logs/official-build-command.txt"
set +e
(
  cd "$RUN02_ROOT/checkout/helium-macos"
  /usr/bin/time -lp ./build.sh arm64
) >"$RUN02_ROOT/logs/official-build.log" 2>&1
BUILD_EXIT=$?
set -e
BUILD_END_ISO=$(date -u +%FT%TZ)
BUILD_END_EPOCH=$(date -u +%s)
BUILD_ELAPSED=$((BUILD_END_EPOCH - BUILD_START_EPOCH))
printf 'start_iso=%s\nstart_epoch=%s\nentrypoint=./build.sh arm64\nend_iso=%s\nend_epoch=%s\nelapsed_seconds=%s\nexit_code=%s\n' "$BUILD_START_ISO" "$BUILD_START_EPOCH" "$BUILD_END_ISO" "$BUILD_END_EPOCH" "$BUILD_ELAPSED" "$BUILD_EXIT" >"$RUN02_ROOT/metadata/build-timing.txt"
if test "$BUILD_EXIT" -ne 0; then
  printf 'build failed; retained root: %s\n' "$RUN02_ROOT" >&2
  exit "$BUILD_EXIT"
fi
assert_clean_tree "$RUN02_ROOT/checkout/helium-macos" "$RUN02_ROOT/metadata/packaging-status-post.txt"
assert_clean_tree "$RUN02_ROOT/checkout/helium-macos/helium-chromium" "$RUN02_ROOT/metadata/core-status-post.txt"

APP_PATH="$RUN02_ROOT/checkout/helium-macos/build/src/out/Default/Helium.app"
APP_EXECUTABLE="$APP_PATH/Contents/MacOS/Helium"
DMG_PATH="$RUN02_ROOT/checkout/helium-macos/build/$DMG_NAME"
test -x "$APP_EXECUTABLE"
test -f "$DMG_PATH"
ps -axo pid=,ppid=,command= >"$RUN02_ROOT/smoke/prelaunch-existing-helium-processes.txt"
if pgrep -fl 'Helium' >>"$RUN02_ROOT/smoke/prelaunch-existing-helium-processes.txt" || rg -F '/Helium.app/Contents/MacOS/Helium' "$RUN02_ROOT/smoke/prelaunch-existing-helium-processes.txt"; then
  printf 'refusing existing Helium process\n' >&2
  exit 1
fi
if lsof -nP -iTCP:"$RUN02_PORT" -sTCP:LISTEN >"$RUN02_ROOT/smoke/prelaunch-port-listener.txt" 2>&1; then
  printf 'refusing occupied CDP port: %s\n' "$RUN02_PORT" >&2
  exit 1
fi
test ! -s "$RUN02_ROOT/smoke/prelaunch-port-listener.txt"
shasum -a 256 "$APP_EXECUTABLE" >"$RUN02_ROOT/artifacts/app-executable.sha256"
file "$APP_EXECUTABLE" >"$RUN02_ROOT/artifacts/executable-file.txt"
(
  cd "$APP_PATH"
  find . -type f -print | LC_ALL=C sed 's#^./##' | LC_ALL=C sort -u | while IFS= read -r relative_path; do
    shasum -a 256 "$relative_path"
  done
) >"$RUN02_ROOT/artifacts/app-files.sha256"
shasum -a 256 "$RUN02_ROOT/artifacts/app-files.sha256" >"$RUN02_ROOT/artifacts/app-tree-manifest.sha256"
shasum -a 256 "$DMG_PATH" >"$RUN02_ROOT/artifacts/dmg.sha256"
du -sk "$APP_PATH" >"$RUN02_ROOT/artifacts/app-size-kib.txt"
codesign --verify --deep --strict --verbose=4 "$APP_PATH" >"$RUN02_ROOT/artifacts/codesign-verify.txt" 2>&1
codesign -dvv "$APP_PATH" >"$RUN02_ROOT/artifacts/codesign-display.txt" 2>&1
hdiutil verify "$DMG_PATH" >"$RUN02_ROOT/artifacts/dmg-verify.txt" 2>&1

SMOKE_ROOT="$RUN02_ROOT/smoke"
SMOKE_PROFILE="$SMOKE_ROOT/profile"
SMOKE_NETLOG="$SMOKE_ROOT/chromium-netlog.json"
CDP_ENDPOINT="http://127.0.0.1:$RUN02_PORT"
mkdir -p "$SMOKE_PROFILE"
test -z "$(find "$SMOKE_PROFILE" -mindepth 1 -print -quit)"
date -u +%FT%TZ >"$SMOKE_ROOT/started-at.txt"
"$APP_EXECUTABLE" --user-data-dir="$SMOKE_PROFILE" --no-first-run --no-default-browser-check --remote-debugging-address=127.0.0.1 --remote-debugging-port="$RUN02_PORT" --log-net-log="$SMOKE_NETLOG" --net-log-capture-mode=Everything https://example.com/ >"$SMOKE_ROOT/chromium-stdout.log" 2>"$SMOKE_ROOT/chromium-stderr.log" &
BROWSER_PID=$!
printf '%s\n' "$BROWSER_PID" >"$SMOKE_ROOT/browser.pid"
printf '%q ' "$APP_EXECUTABLE" --user-data-dir="$SMOKE_PROFILE" --no-first-run --no-default-browser-check --remote-debugging-address=127.0.0.1 --remote-debugging-port="$RUN02_PORT" --log-net-log="$SMOKE_NETLOG" --net-log-capture-mode=Everything https://example.com/ >"$SMOKE_ROOT/launch-command.txt"
printf '\n' >>"$SMOKE_ROOT/launch-command.txt"
wait_for_cdp "$CDP_ENDPOINT" "$SMOKE_ROOT/cdp-version.json"
ps -p "$BROWSER_PID" -o pid=,ppid=,command= >"$SMOKE_ROOT/child-process.txt"
rg -F "$APP_EXECUTABLE" "$SMOKE_ROOT/child-process.txt" >/dev/null
rg -F -- "--user-data-dir=$SMOKE_PROFILE" "$SMOKE_ROOT/child-process.txt" >/dev/null
lsof -nP -a -p "$BROWSER_PID" -iTCP:"$RUN02_PORT" -sTCP:LISTEN >"$SMOKE_ROOT/port-ownership.txt"
python3 - "$SMOKE_ROOT/port-ownership.txt" "$BROWSER_PID" "$RUN02_PORT" <<'PY'
import re
import sys
text = open(sys.argv[1], encoding="utf-8").read()
assert re.search(rf"(?m)^\S+\s+{re.escape(sys.argv[2])}\s+.*\bTCP\s+[^\s]*:{re.escape(sys.argv[3])}\s+\(LISTEN\)$", text)
PY
curl --silent --show-error --fail "$CDP_ENDPOINT/json/list" >"$SMOKE_ROOT/cdp-targets-initial.json"
python3 - "$SMOKE_ROOT/cdp-targets-initial.json" <<'PY'
import json
import sys
targets = json.load(open(sys.argv[1], encoding="utf-8"))
assert any(target.get("type") == "page" and target.get("url") == "https://example.com/" and target.get("title") == "Example Domain" for target in targets)
PY
curl --silent --show-error --fail --request PUT "$CDP_ENDPOINT/json/new?https://example.org/" >"$SMOKE_ROOT/cdp-second-tab.json"
SECOND_TAB_ID=$(python3 - "$SMOKE_ROOT/cdp-second-tab.json" <<'PY'
import json
import sys
print(json.load(open(sys.argv[1], encoding="utf-8"))["id"])
PY
)
curl --silent --show-error --fail "$CDP_ENDPOINT/json/list" >"$SMOKE_ROOT/cdp-targets-two-tabs.json"
python3 - "$SMOKE_ROOT/cdp-targets-two-tabs.json" <<'PY'
import json
import sys
targets = json.load(open(sys.argv[1], encoding="utf-8"))
urls = {target.get("url") for target in targets if target.get("type") == "page"}
assert {"https://example.com/", "https://example.org/"}.issubset(urls)
PY
curl --silent --show-error --fail --request PUT "$CDP_ENDPOINT/json/close/$SECOND_TAB_ID" >"$SMOKE_ROOT/cdp-close-second-tab.json"
curl --silent --show-error --fail "$CDP_ENDPOINT/json/list" >"$SMOKE_ROOT/cdp-targets-final.json"
python3 - "$SMOKE_ROOT/cdp-targets-final.json" <<'PY'
import json
import sys
targets = json.load(open(sys.argv[1], encoding="utf-8"))
pages = [target for target in targets if target.get("type") == "page"]
assert len(pages) == 1 and pages[0].get("url") == "https://example.com/"
PY
browser_close "$SMOKE_ROOT/cdp-version.json" "$SMOKE_ROOT/natural-shutdown.txt"
wait_for_exit "$BROWSER_PID"
if ps -p "$BROWSER_PID" -o pid=,ppid=,command= >"$SMOKE_ROOT/post-close-process.txt"; then
  printf 'browser child remained after Browser.close\n' >&2
  exit 1
fi
printf 'post_close_process_absent=true\n' >>"$SMOKE_ROOT/post-close-process.txt"
BROWSER_PID=""
if curl --silent --show-error --fail "$CDP_ENDPOINT/json/version" >"$SMOKE_ROOT/cdp-after-close.json" 2>"$SMOKE_ROOT/cdp-after-close.stderr"; then
  printf 'CDP port remained open; retained root: %s\n' "$RUN02_ROOT" >&2
  exit 1
fi
find /Library/Logs/DiagnosticReports -type f -iname '*Helium*' -newer "$SMOKE_ROOT/started-at.txt" -print >"$SMOKE_ROOT/crash-reports.txt"
find "$SMOKE_PROFILE" -type f \( -iname '*crash*' -o -iname '*.dmp' \) -print >>"$SMOKE_ROOT/crash-reports.txt"
test ! -s "$SMOKE_ROOT/crash-reports.txt"
if rg -n -i 'fatal|crash|segmentation fault|check failed' "$SMOKE_ROOT/chromium-stdout.log" "$SMOKE_ROOT/chromium-stderr.log" >"$SMOKE_ROOT/fatal-log-scan.txt"; then
  printf 'fatal log scan was non-empty\n' >&2
  exit 1
fi
test ! -s "$SMOKE_ROOT/fatal-log-scan.txt"
test -s "$SMOKE_NETLOG"
shasum -a 256 "$SMOKE_NETLOG" >"$SMOKE_ROOT/chromium-netlog.sha256"

cat >"$RUN02_ROOT/comparison/run-01-difference.md" <<EOF
# Run 02 comparison against Run 01

Run 01 anchors: core=$CORE_COMMIT; packaging=$PACKAGING_COMMIT; build command=./build.sh arm64; executable SHA-256=0585db142494b72d052d223095a58be90268b0c51322e04e650ded45f6d9108e; tree-manifest SHA-256=3ed834488fbce9597c74281299de0de24b1b42bddf84c63ca2c16e93a071be3c; DMG SHA-256=42beb559aadd058e3f27941ba65a39c1bb072bff40ceb69d641800eeab9729ea.

For each row, replace `PENDING` with `same` or `different` and explain why. A `same` row still needs an explanation.

| Item | Run 01 | Run 02 | Result | Explanation |
| --- | --- | --- | --- | --- |
| host fingerprint | Run 01 retained separately | host/fingerprint.txt | PENDING | PENDING |
| toolchain fingerprint | metadata/environment.txt | toolchain/fingerprint.txt | PENDING | PENDING |
| exact pins | $CORE_COMMIT / $PACKAGING_COMMIT | metadata/checkout-identities.txt | PENDING | PENDING |
| executable SHA-256 | 0585db142494b72d052d223095a58be90268b0c51322e04e650ded45f6d9108e | artifacts/app-executable.sha256 | PENDING | PENDING |
| bundle tree SHA-256 | 3ed834488fbce9597c74281299de0de24b1b42bddf84c63ca2c16e93a071be3c | artifacts/app-tree-manifest.sha256 | PENDING | PENDING |
| DMG SHA-256 | 42beb559aadd058e3f27941ba65a39c1bb072bff40ceb69d641800eeab9729ea | artifacts/dmg.sha256 | PENDING | PENDING |
EOF

python3 - "$RUN02_ROOT" "$RUN02_OPERATOR_ID" <<'PY'
import hashlib
import json
from pathlib import Path
import sys

root = Path(sys.argv[1])
operator_id = sys.argv[2]
def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()
candidate = {
    "run_id": "run-02",
    "status": "unreviewed-candidate",
    "operator_id": operator_id,
    "operator_evidence_only": True,
    "packet_sha256": sha(root / "operator-packet.md"),
    "requires": ["independent maintainer review", "custody materialization", "comparison completion"],
}
(root / "completion-candidate.json").write_text(json.dumps(candidate, indent=2) + "\n", encoding="utf-8")
PY
python3 "$PACKET_DIR/run-02-custody-seal.py" "$RUN02_ROOT" "runs/run-02-custody"
printf 'capture complete for human review; retained root: %s\n' "$RUN02_ROOT"
