#!/usr/bin/env bash
# Bring upstream Orca into the fleet fork: rebase our commits onto stablyai/orca main,
# install, check, then publish the stack to afurculita/forca branch `fleet`.
#
# Exit codes: 0 done, 2 rebase conflict (resolve, `git rebase --continue`, run again),
# 3 not safe to start (wrong branch, uncommitted changes), 4 checks failed.
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"
LOG_DIR="$HOME/Library/Logs/orca-fleet"
mkdir -p "$LOG_DIR"
STAMP="$(date +%Y%m%d-%H%M%S)"
# Why: the osxkeychain helper has no GitHub login here; gh does.
GIT_PUSH=(git -c credential.helper= -c 'credential.helper=!/opt/homebrew/bin/gh auth git-credential' push)

say() { printf 'fleet sync: %s\n' "$*"; }

if [ -d "$(git rev-parse --git-path rebase-merge)" ] || [ -d "$(git rev-parse --git-path rebase-apply)" ]; then
  say "a rebase is still in progress. Resolve it, run 'git rebase --continue', then run this again."
  git status --short
  exit 2
fi
if [ "$(git branch --show-current)" != main ]; then
  say "check out main first (the fleet stack lives on local main)."
  exit 3
fi
if ! git diff --quiet || ! git diff --cached --quiet; then
  say "there are uncommitted changes. Commit or drop them first."
  git status --short
  exit 3
fi

git fetch --quiet origin main
git fetch --quiet fork fleet 2>/dev/null || true
before="$(git rev-parse --short HEAD)"
behind="$(git rev-list --count HEAD..origin/main)"
say "upstream has $behind new commits."

if [ "$behind" != 0 ]; then
  # What upstream added, for the plain-English summary after each sync (fleet/README.md).
  changes="$LOG_DIR/upstream-changes-$STAMP.txt"
  git log --no-merges --format='%h %s' "$(git merge-base HEAD origin/main)..origin/main" >"$changes"
  say "upstream changes listed in $changes"
  # Why: Orca's commit hooks reformat staged files; a rebase must replay our commits as-is.
  # Why unsigned: a locked 1Password stops the rebase midway; fork commits are not signed.
  if ! git -c core.hooksPath=/dev/null -c commit.gpgsign=false rebase origin/main 2>&1 | tee "$LOG_DIR/rebase-$STAMP.log"; then
    say "CONFLICT. Keep upstream's change, re-apply our small hook on top (fleet/SEAMS.md and 'git log -1 REBASE_HEAD' say how), then 'git rebase --continue' and run this again."
    git status --short
    exit 2
  fi
  if [ -d "$(git rev-parse --git-path rebase-merge)" ]; then
    say "CONFLICT. Resolve it, run 'git rebase --continue', then run this again."
    git status --short
    exit 2
  fi
  if grep -q "skipped previously applied commit" "$LOG_DIR/rebase-$STAMP.log"; then
    say "some of our commits are now upstream and were dropped:"
    grep "skipped previously applied commit" "$LOG_DIR/rebase-$STAMP.log"
  fi
fi

say "our stack ($(git rev-list --count origin/main..HEAD) commits):"
git log --oneline origin/main..HEAD

say "installing dependencies…"
pnpm install --frozen-lockfile >"$LOG_DIR/install-$STAMP.log" 2>&1 || {
  say "pnpm install failed. Log: $LOG_DIR/install-$STAMP.log"
  exit 4
}

say "typechecking…"
pnpm typecheck >"$LOG_DIR/typecheck-$STAMP.log" 2>&1 || {
  say "typecheck failed. Log: $LOG_DIR/typecheck-$STAMP.log"
  exit 4
}

# Why: the full suite is long and upstream already runs it. We run every test in the
# folders our stack touches (vitest's `related` missed tests there and took 7 minutes).
say "running tests in the folders our stack touches…"
# Why test files, not folders: vitest reads a folder as a path prefix, so `src/main` (from
# src/main/index.ts) pulled in every upstream test below it, some of which only pass on CI.
tests=()
while IFS= read -r file; do tests+=("$file"); done < <(
  git diff --name-only --diff-filter=AM origin/main...HEAD -- 'src/*.ts' 'src/*.tsx' |
    xargs -n1 dirname | sort -u |
    xargs -I{} find {} -maxdepth 1 \( -name '*.test.ts' -o -name '*.test.tsx' \) | sort -u
)
if [ "${#tests[@]}" -gt 0 ]; then
  node config/scripts/test-runtime/execution-policy/run-vitest.mjs run \
    --config config/vitest.config.ts "${tests[@]}" >"$LOG_DIR/tests-$STAMP.log" 2>&1 || {
    say "tests failed. Log: $LOG_DIR/tests-$STAMP.log"
    exit 4
  }
  grep -E "Test Files|Tests " "$LOG_DIR/tests-$STAMP.log" || true
fi

remote_fleet="$(git rev-parse --verify --quiet fork/fleet || true)"
if [ "$remote_fleet" = "$(git rev-parse HEAD)" ]; then
  say "fork/fleet is already at $(git rev-parse --short HEAD). Nothing to push."
else
  "${GIT_PUSH[@]}" --force-with-lease="refs/heads/fleet:${remote_fleet}" fork HEAD:refs/heads/fleet
  say "pushed $(git rev-parse --short HEAD) to fork/fleet (was $before locally)."
fi
say "done. Next: fleet/build.sh"
