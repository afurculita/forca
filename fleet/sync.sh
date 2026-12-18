#!/usr/bin/env bash
# Bring upstream Orca into the fleet fork: rebase our commits onto stablyai/orca main,
# install, check, then publish the stack to afurculita/forca branch `fleet`.
#
# --resume skips the fetch and rebase (main must already contain origin/main).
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

# Why: an import merge (Dunton came in this way) brings a separate history in under one
# folder. A plain rebase flattens it and replays that history at the repo root, where it
# conflicts with Orca. So the rebase drops the imported commits and rebuilds each merge:
# our rebased tree plus the merge's folder, with the imported history as second parent.
import_folder() { # the one top-level folder a merge changes; fails if it changes more
  local folders
  folders="$(git diff --name-only "$1^1" "$1" | cut -d/ -f1 | sort -u)"
  [ -n "$folders" ] && [ "$(printf '%s\n' "$folders" | wc -l | tr -d ' ')" = 1 ] || return 1
  printf '%s\n' "$folders"
}

# GIT_SEQUENCE_EDITOR: drop the imported commits; rebuild each merge before its first child.
edit_todo() {
  local todo="$1" out line sha merge drop=" " pending=()
  for merge in $FLEET_IMPORT_MERGES; do
    drop+="$(git rev-list "$merge^1..$merge^2" | tr '\n' ' ')"
    pending+=("$merge")
  done
  out="$(mktemp)"
  while IFS= read -r line; do
    case "$line" in
      pick\ *)
        sha="$(git rev-parse "$(printf '%s\n' "$line" | awk '{print $2}')^{commit}")"
        case "$drop" in *" $sha "*) continue ;; esac
        while [ "${#pending[@]}" -gt 0 ] && git merge-base --is-ancestor "${pending[0]}" "$sha"; do
          printf 'exec bash "%s" --import-merge %s\n' "$FLEET_SYNC_HELPER" "${pending[0]}" >>"$out"
          pending=("${pending[@]:1}")
        done
        ;;
    esac
    printf '%s\n' "$line" >>"$out"
  done <"$todo"
  for merge in "${pending[@]+"${pending[@]}"}"; do
    printf 'exec bash "%s" --import-merge %s\n' "$FLEET_SYNC_HELPER" "$merge" >>"$out"
  done
  mv "$out" "$todo"
}

# Runs mid-rebase: rebuild import merge $1 on top of HEAD.
import_merge() {
  local merge="$1" folder index tree new
  folder="$(import_folder "$merge")" || {
    say "merge $merge changes more than one folder. Rebuild it by hand, then 'git rebase --continue'."
    exit 1
  }
  index="$(mktemp -d)/index"
  GIT_INDEX_FILE="$index" git read-tree HEAD
  GIT_INDEX_FILE="$index" git rm -r -q --cached --ignore-unmatch -- "$folder"
  GIT_INDEX_FILE="$index" git read-tree --prefix="$folder/" "$merge:$folder"
  tree="$(GIT_INDEX_FILE="$index" git write-tree)"
  new="$(GIT_AUTHOR_NAME="$(git log -1 --format=%an "$merge")" \
    GIT_AUTHOR_EMAIL="$(git log -1 --format=%ae "$merge")" \
    GIT_AUTHOR_DATE="$(git log -1 --format=%aD "$merge")" \
    git commit-tree "$tree" -p HEAD -p "$merge^2" -m "$(git log -1 --format=%B "$merge")")"
  git reset -q --hard "$new"
  say "rebuilt import merge $(git rev-parse --short "$merge") as $(git rev-parse --short "$new") ($folder/)."
}

# Why a copy in .git: mid-rebase the checked-out fleet/sync.sh can be an older version.
resume=0
case "${1:-}" in
  --edit-todo) edit_todo "$2"; exit 0 ;;
  --import-merge) import_merge "$2"; exit 0 ;;
  # After a fix on an already rebased main: skip the fetch and rebase, redo the checks and push.
  --resume) resume=1 ;;
esac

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

before="$(git rev-parse --short HEAD)"
if [ "$resume" = 1 ]; then
  git fetch --quiet fork fleet 2>/dev/null || true
  if ! git merge-base --is-ancestor origin/main HEAD; then
    say "--resume: main does not contain origin/main yet. Run this without --resume."
    exit 3
  fi
  behind=0
  say "--resume: skipping the fetch and rebase."
else
  git fetch --quiet origin main
  git fetch --quiet fork fleet 2>/dev/null || true
  behind="$(git rev-list --count HEAD..origin/main)"
  say "upstream has $behind new commits."
fi

if [ "$behind" != 0 ]; then
  # What upstream added, for the plain-English summary after each sync (fleet/README.md).
  changes="$LOG_DIR/upstream-changes-$STAMP.txt"
  git log --no-merges --format='%h %s' "$(git merge-base HEAD origin/main)..origin/main" >"$changes"
  say "upstream changes listed in $changes"
  # Why: Orca's commit hooks reformat staged files; a rebase must replay our commits as-is.
  # Why unsigned: a locked 1Password stops the rebase midway; fork commits are not signed.
  rebase=(git -c core.hooksPath=/dev/null -c commit.gpgsign=false rebase origin/main)
  import_merges="$(git rev-list --merges --topo-order --reverse origin/main..HEAD | tr '\n' ' ')"
  if [ -n "${import_merges// /}" ]; then
    for merge in $import_merges; do
      import_folder "$merge" >/dev/null || {
        say "merge $(git rev-parse --short "$merge") changes more than one folder; sync only keeps one-folder import merges."
        exit 3
      }
    done
    helper="$(cd "$(git rev-parse --git-dir)" && pwd)/fleet-sync-helper.sh"
    cp fleet/sync.sh "$helper"
    export FLEET_IMPORT_MERGES="$import_merges" FLEET_SYNC_HELPER="$helper"
    rebase=(env GIT_SEQUENCE_EDITOR="bash '$helper' --edit-todo" "${rebase[@]}" --interactive)
  fi
  if ! "${rebase[@]}" 2>&1 | tee "$LOG_DIR/rebase-$STAMP.log"; then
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
    # Why: some upstream tests time out only when the whole run loads the machine. Run the
    # failed files once more on their own; only a failure there stops the sync.
    failed=()
    while IFS= read -r file; do [ -n "$file" ] && failed+=("$file"); done < <(
      sed -nE 's/^ FAIL +(\|[^|]*\| +)?([^ ]+\.test\.tsx?).*/\2/p' "$LOG_DIR/tests-$STAMP.log" | sort -u
    )
    if [ "${#failed[@]}" -eq 0 ]; then
      say "tests failed. Log: $LOG_DIR/tests-$STAMP.log"
      exit 4
    fi
    say "tests failed in ${#failed[@]} file(s); running them again on their own: ${failed[*]}"
    node config/scripts/test-runtime/execution-policy/run-vitest.mjs run \
      --config config/vitest.config.ts "${failed[@]}" >"$LOG_DIR/tests-retry-$STAMP.log" 2>&1 || {
      say "tests failed again on their own. Logs: $LOG_DIR/tests-$STAMP.log, $LOG_DIR/tests-retry-$STAMP.log"
      exit 4
    }
    say "they pass on their own (flaky under load): ${failed[*]}"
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
# Why: upstream CI fails on the fork (no upstream secrets or runners) and mails a failure
# on every push. A workflow upstream adds starts switched on, so turn new ones off here.
# fleet/build.sh needs orca-server-artifact.yml, so it stays on.
KEEP_WORKFLOW=orca-server-artifact.yml
new_workflows="$(
  /opt/homebrew/bin/gh workflow list --repo afurculita/forca --all --limit 500 --json id,state,path \
    --jq ".[] | select(.state == \"active\" and (.path | endswith(\"/$KEEP_WORKFLOW\") | not)) | .id"
)" || { say "could not list fork workflows; skipped turning off upstream CI."; new_workflows=""; }
for id in $new_workflows; do
  /opt/homebrew/bin/gh workflow disable "$id" --repo afurculita/forca >/dev/null ||
    say "could not turn off fork workflow $id."
done
if [ -n "$new_workflows" ]; then
  say "turned off $(echo "$new_workflows" | wc -l | tr -d ' ') new upstream workflow(s) on the fork."
fi
say "done. Next: fleet/build.sh"
