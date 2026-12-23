# Never steal focus

- Run tests and agent-launched apps with `ORCA_BACKGROUND_LAUNCH=1`. Never show, focus or activate windows on the user's desktop; use CDP screenshots of hidden renderers.

# Checks

For end-to-end branch review and PR submission, use [review-and-submit](docs/agents-md-refs/review-and-submit/SKILL.md).

CI runs everything on every push, and this machine is shared with other agents. Local checks only catch what you'd be embarrassed to push.

- **Your own scripts count too.** Fuzzers, simulators, benchmarks and before/after comparisons use at most 2 workers and the smallest sample that answers the question. Never one worker per core.
- `/tmp` is RAM on many Linux machines. Put checkouts, builds, installs and captures in `~/.cache/<task>`, and delete them when you finish.
- Run them under `timeout`, not detached (`nohup`, `setsid`), and stop every app, emulator, container and server you started before you finish.
- In a comparison loop, close any database a case opened for itself in `finally` with `db.close()`. Even `:memory:` databases hold native memory, and test teardown runs after the whole loop.
- In `mobile/`, `pnpm android:check <AVD> -- <command>` runs a foreground command on a temporary headless emulator and closes it afterward. [Several checks can share one boot](mobile/README.md#run-checks-on-a-temporary-android-emulator).

- Run `pnpm check:changed` once, right before pushing. Never `--no-verify`. It queues behind other agents' runs, so give it time and don't wrap it in your own lock.
- `pnpm test:targets <source-file>` lists direct tests before you edit. Omit the path to preview preflight's selection for the current diff. Neither command starts test workers.
- While iterating, run only what you touched: `pnpm test <file> --maxWorkers=2`, `pnpm tc:node|tc:web|tc:cli`, `oxlint --threads=2`/`oxfmt --threads=2` on your files. Never run the full suite or tests for code you didn't change. That's CI's job ([details](.github/CONTRIBUTING.md#targeting-local-tests)).
- If a check fails, fix the cause before re-running. If it fails twice, stop and report.
- **Never run raw `tsc`** (`tsc`, `npx tsc`, `node_modules/.bin/tsc`, `pnpm exec tsc`). Use `pnpm tc:node|tc:web|tc:cli` (or `node config/scripts/typecheck/project-execution/run-typecheck-projects-in-parallel.mjs --project=...` when avoiding `pnpm`), which runs incremental `bun check`.
- **Never run raw `vitest`** (`npx vitest`, `node_modules/.bin/vitest`, `node node_modules/vitest/vitest.mjs`, `pnpm exec vitest`): it skips the shared transform cache and costs twice the CPU, so the config refuses it. Use `pnpm test <file>` (or `node config/scripts/test-runtime/execution-policy/run-vitest.mjs run --config config/vitest.config.ts <file>` when avoiding `pnpm`), which uses the pinned Bun and the transform cache.

# Architecture

[`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) maps the processes, what each owns, and where new code goes.

# Repo Rules

- **Do not add tests by default, including for bug fixes.** Prove the change by running it (app via CDP screenshot, CLI, script).
  - Write one only if you can name the data loss, security hole, race, wire/parser break or cross-platform path bug it catches. Can't name it? Don't write it.
  - Add a case to the existing test that owns the behavior before creating a file. Call real code with minimal mocks, hardcode expectations, and make sure it fails if the fix is reverted.
  - To check a regression, replay the relevant case (`-t <name>`) on the actual pre-fix code under an external process timeout. A stuck promise loop can starve Vitest’s own timer.
  - Never create a `.test.tsx`. Never test UI, wiring/IPC glue, mock calls, copy, constants or timing. Critical user flows go in `tests/e2e/golden-journeys`.
  - Delete low-value tests you touch instead of updating them. Read the [checklist](./docs/agents-md-refs/test-antipatterns.md) before adding any test; [perf contracts](./docs/agents-md-refs/test-antipatterns.md#perf-contracts) go only in `*.performance.test.*`.

# React update loops

- Keep render pure, including memo factories. Derive values directly, update state in the owning event, and use `CollapsePresence` from `@/components/ui/collapse` to retain content while closing. A fresh object can defeat a conditional setter on every retry (#89180).
- Measure an independent container or hidden sizing row. If a layout choice affects its own inputs, bound the number of synchronous retries. Preserve snapshot identity for unchanged store data.
- `pnpm check:render-write-ratchet` rejects `if (value !== last) setLast(value)` in render when `value` is a new object each time. Compare an id or revision instead; don't move the loop into an effect.

# Renderer store

Use `useAppStoreKey`, `useAppStoreEntry` or `useAppStoreFields` from `@/store/use-app-store-keys` for reactive reads and `appStoreActions` for commands. See [store guidance](src/renderer/src/store/AGENTS.md) when editing a store reader or writer, including in components.

# Design System

All UI work — layout, color, typography, spacing, component selection, UX behavior — must follow [`docs/STYLEGUIDE.md`](./docs/STYLEGUIDE.md). Use the tokens defined in `src/renderer/src/assets/main.css` (the canonical source) and the shadcn primitives in `src/renderer/src/components/ui/`. Don't invent new color values, font sizes, or shadow tiers when a documented one already covers the role.

# Electron UI Validation

- Always run tests and agent-launched apps in the background with `ORCA_BACKGROUND_LAUNCH=1`.
- Never steal monitor focus or reveal test windows: no `show()`, `showInactive()`, `bringToFront()`, `app.focus()`, or OS activation. Use CDP screenshots of hidden renderers.
- Keep native-focus and visible-window tests paused on the user's desktop; run them on an isolated display or CI.
- Rebuild modified launch-policy code before running an app (stale build wrappers are not safe).
- Use the `$electron` skill and Playwright CDP for rendered Orca UI checks. Do not use computer-use for Orca UI validation.
- Rendered UI E2E checks need an explicit, reproducible viewport and state.
- Screenshot presentational components without Electron: `pnpm fixtures:shot <id>` ([fixtures](docs/agents-md-refs/component-fixtures.md)).
- Screenshots/GIFs: dev build with seeded data, fixtures or mockups only; never real data.

# Code Style

## Avoid Comments

- Only use when code does not describe
- BE CONCISE. 1 LINE if possible (why not how)

# First Class Citizens

Every change must consider these areas:

1. Cross-Platform Support (mac/linux/windows)
   - Guard platform-specific behavior at runtime; use platform-aware shortcuts, paths, and existing process wrappers. Before changing platform-specific code, processes, shells, shortcuts, paths, or native modules, read [`docs/agents-md-refs/cross-platform-support.md`](./docs/agents-md-refs/cross-platform-support.md).
2. Remote hosts
   - Features should work locally and on remote hosts
3. Mobile
4. Folder Workspaces
   - Don't assume every workspace is a git worktree.

# Footguns

## Git / GitHub

If changing code around `git`, `gh`, source-control, or review behavior read [`docs/agents-md-refs/git-workflow.md`](./docs/agents-md-refs/git-workflow.md).

In a shared clone, fetch just the ref you need with `git fetch --no-tags origin <ref>`. A fetch with `--depth` can cut off history and slow down pushes in every worktree. Use a separate clone for shallow history.

To find lines matching any of several literal names in one commit, search once with `git grep -nF -e parsePaneKey -e getWorkspaceSession HEAD -- src/main/`. For a longer list, `git grep -nF -f - HEAD -- src/main/` reads one name per line from stdin.

To list files whose contents match a pattern across local commits, try `git rev-list --max-count=6 HEAD | pnpm -s history:grep 'runtime-electron-ratchet' config/scripts`. It reads one full commit ID per line and prints one JSON result per commit, reusing matches in unchanged files.

# Forca fork: changing how Forca behaves

- To change how Forca behaves (a panel, command, theme, shortcut, status bar item, setting, MCP server, or a hook on agent launches, prompts, tool calls or terminal input), build an Orca plugin first: use the `orca-plugin-authoring` skill, then `orca plugin create` and `orca plugin dev watch`, which reloads it live. A plugin is contained, asks for its permissions, and never conflicts with upstream syncs.
- Edit Forca's source only when a plugin cannot do it. Then follow [`fleet/README.md`](./fleet/README.md): new files under `src/*/fleet/`, one-line hooks in upstream files, a row in `fleet/SEAMS.md`. Build on `main` in the main checkout, not in a separate worktree; `fleet/live.sh` runs it, so saved changes go live, and it falls back to the last good commit if a change breaks startup.
- Other agents edit the main checkout at the same time. Commit only your own changes: check `git diff` right before `git add`, stage by path (never `git add -A` or `git add .`), and in shared files such as `fleet/SEAMS.md` stage only your own lines. Others may have staged files already, so commit with `git commit --only -- <your paths>`.
- The shell is zsh, which does not split a plain variable into words: with `files="a b"`, `git add $files` gets one path named `a b`, and a multi-line list fails the same way. Pass lists with an array (`"${files[@]}"`) or `xargs`, and write commands out in full instead of keeping them in a variable.
- Playwright e2e runs build the app themselves (`tests/e2e/global-setup.ts`). Don't run `electron-vite build --mode e2e` first; it is wasted work. To re-run specs when only test files changed, set `SKIP_BUILD=1` to reuse the last e2e build.
- Shells inside the live Forca carry `ELECTRON_RENDERER_URL` (its dev server), and a test app started from them loads the live screens instead of its own build. Start Playwright with `env -u ELECTRON_RENDERER_URL -u ORCA_DEV_RENDERER_PORT -u NODE_ENV_ELECTRON_VITE`.
- When an e2e test fails and the cause isn't clear (for example, an agent "couldn't start"), re-run it with `ORCA_E2E_FORWARD_APP_LOGS=1`. That prints the app's own logs, which usually show the real error. Try this before bisecting.

# Forca fork: tracking plans as tasks

Long work splits into plans, phases and side work. Track it as Local tasks in the project, so the founder sees on the Tasks page what is done, what is left and what forked (plan: [`fleet/plans/work-tracking.md`](./fleet/plans/work-tracking.md)). Use `orca fleet-tasks` (`--help` on each command); a task can be given by its key, like `FOR-12`. Inside a chat, commands that take a task use the chat's task when you leave the key out: the one in progress that the chat was started on or last moved. New tasks then come from it and join its goal, and `--tracker local` and `--source` default to the project you are in. Each project has its own key prefix (`orca fleet-tasks store --source <projectId>` shows it), so a key finds its project from any folder. Older keys like `LOCAL-12` still work inside their project, and old commit lines keep counting.

- **A plan with phases** gets a goal named after the plan (`goals create`, description `Plan: fleet/plans/<file>.md`). Goals belong to the project the command runs in. When the plan builds a lasting part of the project (a feature, like "Link routing"), put it in that feature with `--in <feature>`; make the feature once with `goals create --kind feature`. `goals list` shows plans under their feature. Each phase is a task in it: title `<Plan> phase <n>: <name>`, label `phase`, `--waits-on` the phase before it. The plan's status table names the goal instead of copying statuses. A goal created from your chat starts as a Draft, and its phases cannot be started until the founder approves it in the sidebar or on the goal page. Never approve it yourself: `goals update --approve` and turning a draft into a feature are refused from a shell. If the founder sends it back, your chat gets a message starting `The plan for the goal`: change the plan and tasks, then run `goals update <id> --draft` to ask again.
- **Starting and finishing a phase:** set its task to In progress (`update <KEY> --status "In progress"`). When it is committed, run `orca fleet-tasks finish --handoff "…"`: it marks the task Done and saves a `Handoff:` note for the next phase: what shipped, what is left, what to watch for. The founder's Start button (sidebar Work section, or Start chat on the task page) opens the next phase's chat with the task, the plan named in the goal's description and that note, and links the chat to the task. The commit's `Task:` line links it; `orca fleet-tasks commits <KEY>` checks the link, so there is no need to copy hashes.
- **Side work** found along the way (a bug, a follow-up, something left for later): `orca fleet-tasks follow "…"`. `orca fleet-tasks next` prints the next ready task in your plan.
- **A question for the founder:** `orca fleet-tasks ask "…" --option "…" --option "…" --recommend <n>`, from your chat. The options show as buttons. Ask in chat as well. The founder answers in the sidebar or on the task page: the answer is saved as a comment, the task is closed, and your chat gets a message starting `Answer to <KEY>`. An answer given in chat instead: comment it and mark the task Done yourself.
- **Anything not tested** (no account, no real service, only a unit test): `orca fleet-tasks check "…" --steps "…"`. Open decisions show under Needs you on the Tasks overview.
- **Run `create` and `update` from the chat doing the work.** The task then remembers the chat (from `ORCA_AGENT_SESSION_ID`), and the chat's recap strip shows the goal's progress. A chat that picks up someone else's plan links itself by updating a task, such as setting a phase In progress.
- **Tasks tidies itself:** a plan closes when its last task closes, and a task left In progress for a day after all its chats closed goes back to To do with a comment. The founder gets a receipt with Undo. Keep a task you still work on In progress from an open chat.
- **Commits** for a tracked task end their body with a `Task: <KEY>` line (several keys may share it: `Task: FOR-3, FOR-4`), above the co-author line. The task page lists these commits, found by message, so rebases keep the link.
- **Reports** to the founder end with the goal's state in one line, e.g. "Task trackers: 5 of 5 phases done, 1 decision and 4 checks open".

# Forca fork: commits and upstream PRs

- `gh` is aliased to a 1Password shell plugin, which fails in agent shells. Call `command gh` instead.
- Commits are signed through 1Password. A hook in `~/.claude/settings.json` adds `-c commit.gpgsign=false` to any shell command that contains `git commit`, even inside heredoc text, so a plain commit comes out unsigned with no error. Always pass `-S` (`git commit -S ...`); it wins over the hook. Check that `git cat-file -p HEAD | grep -c 'BEGIN SSH SIGNATURE'` prints 1. If signing fails, stop and tell the founder.
