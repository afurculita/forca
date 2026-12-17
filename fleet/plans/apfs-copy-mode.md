# Plan: "Fast copy" workspaces (APFS copy-on-write)

Status: dropped 2026-12-17, not built (goal "Fast copy workspaces (APFS)", LOCAL-351).
Step 0 test: cloning node_modules took 5.5 s in forca (fresh pnpm install 4.3 s) and 332 s
in workspace (fresh bun install 19.6 s). pnpm and bun already clone from their caches, so
this mode would make new workspaces slower. Only .env files are worth adding to Linked paths.

Original goal: a new workspace starts with `node_modules`, `.env`
and build caches already in place, so it is ready in seconds without a reinstall.

## What happens today

- Every workspace is a git worktree made by `performAddWorktree`
  (`src/main/git/worktrees/creation/worktree-add.ts:220`). Two callers reach it: the desktop
  UI (`src/main/ipc/worktrees/worktree-remote.ts:1060`) and the runtime/CLI path
  (`src/main/runtime/workspaces/creation/runtime-local-git-worktree-create.ts:197`).
- After creation, three things fill in files git does not track:
  - **Linked paths** (`Repo.symlinkPaths`, Settings → Repository → Worktrees). Each listed
    path is **already APFS-cloned** on macOS when it can be, and symlinked otherwise
    (`src/main/ipc/worktrees/linked-paths/worktree-apfs-clone.ts`).
  - `orca.yaml` `worktree.sharedDirectories` (always symlinked) and `.worktreeinclude` copies.
  - The setup script (`orca.yaml` `scripts.setup` or the repo hook settings).
- The app finds workspaces only through `git worktree list`. Removal uses
  `git worktree remove`. Archive, PR lookup and branch checks all assume linked worktrees.

**Step 0, no code needed:** add `node_modules` (and other big ignored folders) to Linked
paths for a repo. That already gives instant APFS copies of those folders. Try this
first. Build the mode below only if listing paths by hand is not enough.

## Why not a separate clone

A copied folder with its own `.git` would break the app. It would not show in the sidebar,
removal would refuse it, and archive would lose its commits. So the copy must stay a
**registered linked worktree**. Only the way its files are filled in changes.

## The recipe (tested)

1. `git worktree add --no-checkout -b <branch> <path> <base>`. This registers the worktree
   but writes no files. `performAddWorktree` already supports `noCheckout`.
2. APFS-copy every top-level entry of the primary checkout into `<path>`, except `.git`
   (`cp -c -R`). This is instant and uses no extra disk until files change.
3. `git reset -q`. This builds the index for the new branch.
4. `git checkout -- .`. This rewrites only the tracked files that differ from the branch.
5. `git clean -fdq`. This removes untracked files copied from the primary checkout.
   Ignored files (`node_modules`, `.env`, caches) are kept, because there is no `-x`.

Tested on 2026-12-13 in a throwaway repo. The primary checkout was on `main` with an edited
file, a stray untracked file, `node_modules` and `.env`. The new worktree was based on
`feature`. Result: `git status` was clean, the files matched `feature`, the edit and stray
file were gone, `node_modules` and `.env` were present, and `git worktree list` showed it.

## Where it fits

| Change                                                                           | Where                                                                         |
| -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Per-repo setting `worktreeCreationMode: 'checkout' \| 'apfs-copy'`               | `src/shared/repository/repo-types.ts` (next to `symlinkPaths`, line 101)      |
| Allow the field in repo updates                                                  | `repo-update-handler.ts:47–66`                                                |
| Toggle "Fast copy (macOS)" under "Worktree location"                             | `RepositoryWorktreeDefaultsSection.tsx` (~line 146)                           |
| Steps 2–5 after the `--no-checkout` add                                          | New helper next to `worktree-add.ts`, called when the mode is set             |
| Skip the prewarmed-checkout pool for this mode (like sparse checkout does)       | `runtime-local-git-worktree-create.ts:200`                                    |
| Skip linked paths, shared dirs and `.worktreeinclude` entries that already exist | `runtime-local-worktree-materialization.ts:219` and `worktree-remote.ts:2073` |
| Fall back to a normal checkout when not on the same APFS volume                  | Reuse `canCloneWithApfs` (`worktree-apfs-clone.ts:125`)                       |

The setup script still runs. `pnpm install` becomes a quick check instead of a full install.

## Risks

- **Stale dependencies.** `node_modules` comes from the primary checkout's branch. If the
  new branch has a different lockfile, the setup script must still run an install.
- **Copy time.** `cp -c` is fast, but it still visits every file. A `node_modules` with
  100k files may take several seconds. Measure on a real repo before shipping.
- **Junk from the primary checkout.** Lock files, sockets, or a running dev server's cache
  (for example `.next/`) come along. A short exclude list may be needed.
- **Linked-path clash.** Step 2 creates paths that linked-path cloning would also create.
  That step throws `WorktreeLinkedPathTargetExistsError` today, so the skip in the table
  above is required, not optional.
- **Upstream sync cost.** This touches about 6 upstream files, including the large
  `worktree-remote.ts`. Each is a possible conflict on every sync. List them in the fork's
  upstream-touch map if this is built.
- macOS only. Linux would need btrfs/ZFS reflinks (`cp --reflink`); not planned.

## Open questions

1. Is Step 0 (linked paths) enough for your repos? If yes, skip this build.
2. Should the copy come from the primary checkout, or from the workspace you are in now?
