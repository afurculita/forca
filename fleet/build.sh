#!/usr/bin/env bash
# Build the fleet fork from one commit: the Mac app here, the Linux server on GitHub Actions.
# Both get the same version, `X.Y.Z-fleet.<time>.<commit>`, where X.Y.Z is the patch after
# the newest official release. The `-fleet.` mark is what turns the official updater off
# (src/main/fleet/fleet-updater.ts).
#
# Output: ~/Developer/orca-fleet-builds/<version>/{Forca.app,orca-server-linux-x64.tar.gz,BUILD.txt}
# Flags: --mac-only, --server-only.
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"
GH=/opt/homebrew/bin/gh
FORK_REPO=afurculita/forca
BUILDS_DIR="${ORCA_FLEET_BUILDS:-$HOME/Developer/orca-fleet-builds}"
LOG_DIR="$HOME/Library/Logs/orca-fleet"
GIT_PUSH=(git -c credential.helper= -c 'credential.helper=!/opt/homebrew/bin/gh auth git-credential' push)
mkdir -p "$LOG_DIR"

build_mac=1
build_server=1
case "${1:-}" in
  --mac-only) build_server=0 ;;
  --server-only) build_mac=0 ;;
  '') ;;
  *) echo "usage: fleet/build.sh [--mac-only|--server-only]" >&2; exit 64 ;;
esac

say() { printf 'fleet build: %s\n' "$*"; }

if ! git diff --quiet || ! git diff --cached --quiet; then
  say "there are uncommitted changes. Commit them and run fleet/sync.sh first."
  exit 3
fi
# Why: the server builds on GitHub from the pushed branch, so both halves must use pushed code.
if [ "$build_server" = 1 ]; then
  git fetch --quiet fork fleet
  if [ "$(git rev-parse HEAD)" != "$(git rev-parse fork/fleet)" ]; then
    say "HEAD is not what fork/fleet holds. Run fleet/sync.sh first, so both builds use pushed code."
    exit 3
  fi
fi

latest_release="$(
  git ls-remote --tags --refs origin 'v*' | sed 's#.*refs/tags/v##' |
    grep -E '^[0-9]+\.[0-9]+\.[0-9]+$' | sort -V | tail -1
)"
IFS=. read -r major minor patch <<<"$latest_release"
stack_commit="$(git rev-parse --short=12 HEAD)"
version="${major}.${minor}.$((patch + 1))-fleet.$(date +%s).${stack_commit}"
out="$BUILDS_DIR/$version"
mkdir -p "$out"
say "newest official release is $latest_release; building $version"

run_id=""
if [ "$build_server" = 1 ]; then
  # A copy of HEAD with only package.json's version changed. Made with a temporary index,
  # so the working tree and local main stay untouched. The server tarball reads this version.
  package_blob="$(
    git show HEAD:package.json |
      FLEET_VERSION="$version" node -e '
        let text = require("fs").readFileSync(0, "utf8")
        const next = text.replace(/"version": "[^"]+"/, `"version": "${process.env.FLEET_VERSION}"`)
        if (next === text) throw new Error("package.json has no version field")
        process.stdout.write(next)' |
      git hash-object -w --stdin
  )"
  temp_index="$(mktemp)"
  GIT_INDEX_FILE="$temp_index" git read-tree HEAD
  GIT_INDEX_FILE="$temp_index" git update-index --cacheinfo "100644,$package_blob,package.json"
  build_tree="$(GIT_INDEX_FILE="$temp_index" git write-tree)"
  rm -f "$temp_index"
  build_commit="$(git commit-tree "$build_tree" -p HEAD -m "chore(fleet): build $version")"
  "${GIT_PUSH[@]}" --force fork "$build_commit:refs/heads/fleet-build"
  "$GH" workflow run orca-server-artifact.yml --repo "$FORK_REPO" --ref fleet-build
  say "server build started on GitHub Actions for $(git rev-parse --short "$build_commit")"
  for _ in $(seq 1 30); do
    run_id="$(
      "$GH" run list --repo "$FORK_REPO" --workflow orca-server-artifact.yml --branch fleet-build \
        --limit 5 --json databaseId,headSha \
        --jq ".[] | select(.headSha == \"$build_commit\") | .databaseId" | head -1
    )"
    [ -n "$run_id" ] && break
    sleep 5
  done
  if [ -z "$run_id" ]; then
    say "could not find the GitHub Actions run for $build_commit"
    exit 5
  fi
  say "server run: https://github.com/$FORK_REPO/actions/runs/$run_id"
fi

if [ "$build_mac" = 1 ]; then
  # A stable certificate keeps macOS permissions and Keychain answers across builds
  # (fleet/signing-setup.sh). Without it the build is signed ad hoc.
  sign_identity="Orca Fleet Code Signing"
  sign_keychain="$HOME/Library/Keychains/orca-fleet-signing.keychain-db"
  sign_env=(CSC_IDENTITY_AUTO_DISCOVERY=false)
  if security find-identity -v -p codesigning "$sign_keychain" 2>/dev/null | grep -q "\"$sign_identity\""; then
    security unlock-keychain -p "$(cat "$HOME/.config/orca-fleet/keychain-password")" "$sign_keychain"
    sign_env=(CSC_NAME="$sign_identity" CSC_KEYCHAIN="$sign_keychain")
  else
    say "WARNING: no \"$sign_identity\" certificate; signing ad hoc. Run fleet/signing-setup.sh."
  fi
  # Why not dist/: a Forca opened from dist/mac-arm64 locks its files and the build fails.
  staging="$BUILDS_DIR/.staging"
  /bin/rm -rf "$staging"
  say "building the Mac app (log: $LOG_DIR/build-mac-$version.log)…"
  {
    # The desktop build bundles the mobile web app, which has its own dependencies.
    pnpm -C mobile install --frozen-lockfile &&
      pnpm run build:desktop &&
      pnpm run build:native &&
      pnpm run ensure:electron-runtime &&
      env "${sign_env[@]}" ORCA_BUILD_COMMIT="$stack_commit" ORCA_LOCAL_BUILD_VERSION="$version" \
        FLEET_BUILDER_OUTPUT="$staging" \
        pnpm exec electron-builder --config fleet/electron-builder.fleet.cjs --mac dir --arm64 --publish never
  } >"$LOG_DIR/build-mac-$version.log" 2>&1 || {
    say "Mac build failed. Log: $LOG_DIR/build-mac-$version.log"
    exit 4
  }
  app_path="$(find "$staging" -maxdepth 2 -name 'Forca.app' -type d -newer "$out" | head -1)"
  if [ -z "$app_path" ]; then
    say "the Mac build finished but no new Forca.app was found in $staging"
    exit 4
  fi
  built_version="$(defaults read "$app_path/Contents/Info.plist" CFBundleShortVersionString)"
  if [ "$built_version" != "$version" ]; then
    say "the Mac app says version $built_version, expected $version. Not keeping it."
    exit 4
  fi
  if ! codesign --verify --deep --strict "$app_path"; then
    say "the Mac app's signature does not verify. Not keeping it."
    exit 4
  fi
  ditto "$app_path" "$out/Forca.app"
  # Why: build copies share the app id; macOS must not open links in them.
  lsregister=/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister
  "$lsregister" -u "$app_path" 2>/dev/null || true
  "$lsregister" -u "$out/Forca.app" 2>/dev/null || true
  say "Mac app ready: $out/Forca.app"
fi

if [ -n "$run_id" ]; then
  # Why only x64: the server is x86_64. The arm64 package can fail on its own (its smoke
  # test's temp folder cleanup races), and that must not block the x64 server.
  say "waiting for the server build (x64 package)…"
  x64_state=""
  for _ in $(seq 1 180); do
    x64_state="$("$GH" run view "$run_id" --repo "$FORK_REPO" --json jobs \
      --jq '.jobs[] | select(.name | startswith("package (x64")) | "\(.status) \(.conclusion)"' \
      2>/dev/null | head -1 || true)"
    case "$x64_state" in completed\ *) break ;; esac
    sleep 30
  done
  if [ "$x64_state" != "completed success" ]; then
    say "server build failed (x64 package: ${x64_state:-not found}): https://github.com/$FORK_REPO/actions/runs/$run_id"
    exit 4
  fi
  "$GH" run download "$run_id" --repo "$FORK_REPO" --name orca-server-linux-x64 --dir "$out/server"
  tarball="$(find "$out/server" -name 'orca-server-linux-x64.tar.gz' | head -1)"
  mv "$tarball" "$out/orca-server-linux-x64.tar.gz"
  rm -rf "$out/server"
  say "server ready: $out/orca-server-linux-x64.tar.gz"
fi

{
  echo "version $version"
  echo "official base release $latest_release"
  echo "stack commit $(git rev-parse HEAD)"
  [ -n "$run_id" ] && echo "server build commit $build_commit (fork branch fleet-build)"
  [ -n "$run_id" ] && echo "server run https://github.com/$FORK_REPO/actions/runs/$run_id"
  echo "built $(date -u +%FT%TZ)"
} >"$out/BUILD.txt"
ln -sfn "$out" "$BUILDS_DIR/latest"
say "done: $out"
say "install with: fleet/install.sh mac  |  fleet/install.sh server"
