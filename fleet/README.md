# Forca: our fork of Orca

This folder never exists upstream. It holds the tools that keep our fork of Orca
(`afurculita/forca`, branch `fleet`) in step with official Orca (`stablyai/orca`, branch `main`).

- **Mac app and Coolify server** run the fork.
- **Mobile app** stays the official one. It talks to the fork through Orca's runtime
  protocol (a version number, `RUNTIME_PROTOCOL_VERSION`), so small gaps are fine. Sync
  every day so the gap stays small.

## How the fork is laid out

Local `main` in `~/Developer/forca` is our stack: a short list of our own commits on top of
upstream `main`. We rebase it, never merge. `fleet/sync.sh` publishes it to the fork as
branch `fleet`.

Rules that keep syncing cheap:

1. **New features go in new files.** Put them under a `fleet/` folder next to the code
   they extend, like `src/main/fleet/`. Upstream never touches those files, so they never
   conflict.
2. **Touch upstream files only with small hooks**: one import and one call. Conflicts
   happen only in shared files.
3. **One feature per commit.** A commit that upstream already merged is dropped by the
   rebase.
4. **Send good features upstream as PRs** (`~/Developer/orca-pr`). Each merged PR makes
   the stack shorter.
5. **Write every commit for the next conflict.** Its message says what the feature does and
   why, then:
   - `Upstream:` the PR or issue, and when to drop the commit (for example "drop once
     stablyai/orca#63349 merges").
   - `Conflicts:` one line per upstream file it changes: what our change is and how to put
     it back on top of upstream's new code.
6. **Keep `fleet/SEAMS.md` current.** It lists every upstream file the stack changes, with
   the fix for a conflict in it. A commit that adds or moves a seam updates its row in the
   same commit.
7. **Build on `main` in the main checkout, not in a separate worktree.** `fleet/live.sh`
   runs it, so a saved change goes live: screen code at once, main-process code after an
   automatic restart. If a change breaks startup, `live.sh` falls back to the last good
   commit (`fleet/live.sh --last-good`).
8. **Commit only your own changes.** Other agents edit the main checkout at the same time,
   and their unfinished work sits next to yours. Right before `git add`, run `git diff` on
   each file and check that every change in it is yours. Stage by path, never with
   `git add -A` or `git add .`. In a file someone else also changed (often `fleet/SEAMS.md`),
   stage only your own lines with `git add -p`. Another agent may already have staged its own
   files, so commit with `git -c commit.gpgsign=false commit --only -- <your paths>`, which leaves theirs staged. After
   the commit, check `git show --stat HEAD`.

## Updates are off in fork builds

The fork installs over the official app with the same app id (`com.stablyai.orca`), so it
keeps your settings and sessions. Orca's own updater would replace it with an official
release, so `src/main/fleet/fleet-updater.ts` turns the updater off for any build whose
version contains `-fleet.`. Only `fleet/build.sh` stamps that version. **Never install a
build made with plain `pnpm build:mac`**: it has no mark and updates itself back to official.

## CLI commands the fork adds

Agents change settings, MCP servers and shortcuts without editing files or restarting:

| Command                                                     | What it does                                                                                                             |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `orca settings get [key]`                                   | Lists the host's settings, or shows one. `--json` for scripts.                                                           |
| `orca settings set <key> <value>`                           | Changes one setting at once. The value is JSON when it parses, else text. An unknown key fails with the closest matches. |
| `orca mcp add <name> [--env K=V]... -- <command> [args...]` | Adds a command MCP server for every workspace. `--url <url> [--header "Name: value"]` adds an HTTP one.                  |
| `orca mcp remove <name or id>`                              | Removes an MCP server.                                                                                                   |
| `orca keybindings reload`                                   | Re-reads `~/.orca/keybindings.json`, like Settings > Shortcuts > Reload, and lists problems in the file.                 |

Code: `src/cli/fleet/`, `src/main/fleet/keybindings/`, `src/main/runtime/rpc/methods/fleet/fleet-keybindings.ts`.

## Scripts

| Script                                              | What it does                                                                                                                                                                                                                                                                                                                                                                                                                               |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `fleet/sync.sh`                                     | Fetch upstream, rebase our stack, install, typecheck, run tests for our changed files, push to `fork/fleet`. Exit 2 = rebase conflict to resolve. Failed test files run once more on their own; only a second failure stops it. `--resume` skips the fetch and rebase after a fix on an already rebased main. Keeps import merges (like Dunton's): drops the imported commits from the rebase and rebuilds each merge from its one folder.                                                                                                                                                             |
| `fleet/build.sh`                                    | Build the Mac app here and the Linux server on GitHub Actions from the same commit, with the same version `X.Y.Z-fleet.<time>.<commit>`. Output in `~/Developer/orca-fleet-builds/<version>/`. It waits only for the x64 server package (the server is x86_64), so an arm64 failure does not block it.                                                                                                                                                                                                                                             |
| `fleet/install.sh mac [version]`                    | Install the Mac app as `/Applications/Forca.app` (it must be closed). Keeps the old app as a zip backup.                                                                                                                                                                                                                                                                                                                                   |
| `fleet/install.sh server [version]`                 | Install the server on the Coolify box (`/opt/orca-server`), restart it, and roll back if it does not come up.                                                                                                                                                                                                                                                                                                                              |
| `fleet/install.sh mac-rollback` / `server-rollback` | Put the previous version back.                                                                                                                                                                                                                                                                                                                                                                                                             |
| `fleet/mac-updater.sh enable`                       | Turn on automatic Mac installs (a LaunchAgent that checks every minute). When a newer build is ready and Forca is open, a panel in the top-left corner (`fleet/updater-panel/`, Swift + HTML) shows the new features, with a button to see all changes, and offers Restart or Later. Later, or Forca already closed, installs it the next time Forca is closed. `disable` turns it off. A rollback marks that build so it is not put back. |
| `fleet/live.sh`                                     | Run Forca from source (`pnpm dev --watch`) so agents can change it while you work in it. Screen code updates live, main-process code restarts the app on its own, and terminals and agents keep running. If the app crashes twice soon after starting, it offers the last commit that ran cleanly. `--last-good` runs that commit straight away.                                                                                           |
| `fleet/live-install.sh`                             | Keeps Forca always on from source: a login item (`com.afurculita.forca.live`) that runs `fleet/live.sh --build` at login and again after a crash, and a Dock app that starts it or brings it forward ("Forca.app" once the live build is the only Forca, else "Forca Dev.app"). `instant` uses the dev server instead; `uninstall` removes both. Log: `~/Library/Logs/orca-fleet/live.log`.                                                |
| `fleet/live-build/builder.mjs`                      | For `fleet/live.sh --build`: builds the app into `out/.fleet-live/app` (a mirror of the repo that test builds never touch) and rebuilds the changed part on save. The app shows "Update ready" and applies it on click or after 30 quiet seconds (fleet/plans/live-build.md).                                                                                                                                                              |
| `fleet/live-cutover.sh`                             | Makes Forca Dev the only Forca: quits Forca.app, runs Forca Dev on the real profile, points `orca` on PATH at the source CLI, moves link handling to it, and moves the installed app to "Forca Backup.app" (`install.sh` and the daily update then keep that backup current and leave `orca` and links alone). `back` undoes it; `status` says which mode the Mac is in.                                                                   |

The version is the next patch after the newest official release, so a fork build sits
between that release and the next one. The server build commit (a copy of our stack with
only `package.json`'s version changed) goes to the fork branch `fleet-build`, and GitHub
Actions runs upstream's own `orca-server-artifact.yml` on it.

## Checking your own change

Run `pnpm check:changed --base=HEAD` before you commit. It checks only your uncommitted edits
and takes about a minute. Without `--base`, the check compares against upstream's `origin/main`,
so it covers the whole fork: it takes about 9 minutes and reports problems in files you did not
touch. Some checks scan the whole repo either way, so read which files a failure names before
you treat it as yours.

## Daily automation

An Orca automation runs `fleet/sync.sh` every morning. On a conflict, the agent resolves
it: look up the file in `fleet/SEAMS.md` (or the `Conflicts:` section of the commit being
replayed, `git log -1 REBASE_HEAD`), keep upstream's change and re-apply our hook on top, then
`git rebase --continue` and run `fleet/sync.sh` again. Then it runs `fleet/build.sh`, installs the server with `fleet/install.sh server`, and writes a
plain list of what changed to `CHANGES.txt` in the build folder. `fleet/mac-updater.sh` shows that
list when it offers the restart. Nobody runs an install by hand.

Before you install the Mac app by hand, read the end of `~/Library/Logs/orca-fleet/mac-updater.log`
and run `defaults read /Applications/Forca.app/Contents/Info.plist CFBundleShortVersionString`.
The updater often installs the new build within a minute of `fleet/build.sh` finishing. It installs
without asking when `/Applications/Forca.app` is closed, even if a development copy from
`dist/mac-arm64/` is open. Then the person only needs to quit that copy and open Forca from
`/Applications`.

After a sync that brought upstream changes, summarize them for the founder in plain English.
`fleet/sync.sh` lists the new upstream commits in `upstream-changes-<time>.txt` in its log folder.
Group them: new features, changes to how existing things work (workflows, shortcuts, settings,
defaults), then fixes worth knowing. Skip dependency bumps, releases, tests and translations.
Name anything that touches the fork's own code (`fleet/`, the seams).

After a sync that brought upstream changes, run the fork's own check before building. It runs
the link window flow hidden and fails when an upstream change broke one of our seams:

```sh
ORCA_BACKGROUND_LAUNCH=1 pnpm exec playwright test tests/e2e/fleet --config tests/playwright.config.ts --project electron-headless --workers=1
```

Installing stays a manual step.

Logs: `~/Library/Logs/orca-fleet/`.
