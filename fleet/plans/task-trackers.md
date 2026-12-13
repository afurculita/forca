# Plan: Asana, Local and Custom task trackers

Adds three task trackers to Forca, next to Orca's GitHub, GitLab, Linear and Jira:

- **Asana**: a remote tracker. Signs in with an Asana personal access token.
- **Local**: tasks Forca keeps itself. Each project picks where they live: the app data folder
  (default) or Markdown files inside the repo.
- **Custom**: you point Forca at your own script. The script answers in JSON, so any tool can be
  hooked up later without changing Forca.

Target: the same features Jira has (list, search, filters, detail, edit, comments, create, board,
start a workspace, sidebar badge, AI summary). Built in phases; each phase ships on its own.

Upstream status: fork only. Orca has no plug-in system for trackers; each one is hand-wired into
about 100 files (Jira is about 25,000 lines). Not planned as an upstream PR.

## Decisions (founder, 2026-12-13)

1. **One adapter slot.** Orca gets one new task source, `fleet`. Asana, Local and Custom are
   adapters behind it, in our own `fleet/` files. Upstream files are touched once, when the slot
   goes in. Every later tracker adds only our own files.
2. **Custom = a command adapter.** Forca runs a script you choose and talks JSON with it.
3. **Local storage is chosen per project.** App data folder by default; a project can switch to
   Markdown in the repo.
4. **Scope: full Jira parity**, in phases.

## How this stays easy to rebase

Same rules as `fleet/README.md`:

1. All tracker code lives in fork folders: `src/shared/fleet/trackers/`,
   `src/main/fleet/trackers/`, `src/renderer/src/fleet/trackers/`.
2. Every call, desktop and remote, goes through **one** runtime method group, `fleetTrackers.*`
   (`src/main/runtime/rpc/methods/fleet/fleet-trackers.ts`). The same code then serves this Mac
   and the Coolify server. No preload or IPC seams. It is registered in two upstream lists
   (`rpc-method-registry.ts` and the desktop's lazy `lazy-integration-rpc-method-groups.ts`) and
   adds rows to the generated `rpc-params-catalog.generated.ts`. On a conflict in the generated
   file, rerun `pnpm run generate:rpc-params-catalog`.
3. Settings: one `<FleetTrackersSettings />` line in `IntegrationsPane.tsx`, plus allowlist
   entries for the new UI files in `config/localization-coverage-allowlist.json`.
4. Each upstream file gets the smallest hook that works: one import plus one branch, map entry or
   spread. Every hook is marked `Forca fork:` and gets a row in `fleet/SEAMS.md`.

## The adapter contract (`src/shared/fleet/trackers/`)

One TypeScript interface every tracker implements. Capabilities say which parts a tracker
supports, so the UI hides what a tracker cannot do (for example, a Custom script with no
comments).

| Part       | What it does                                                                  |
| ---------- | ----------------------------------------------------------------------------- |
| `describe` | Name, icon, capabilities.                                                     |
| `status`   | Connected or not, account label. `connect` / `disconnect` for Asana.          |
| `sources`  | The places tasks live: Asana workspace → project, Local store, Custom script. |
| `search`   | Tasks for a source, with text, status, assignee, label filters and paging.    |
| `get`      | One task with its Markdown description.                                       |
| `update`   | Change title, description, status, assignee, labels, priority, due date.      |
| `create`   | New task.                                                                     |
| `comments` | List and add comments.                                                        |
| `fields`   | Statuses (board columns), users, labels for the pickers.                      |

A task has a reference `{ adapter, sourceId, id }`, a short key shown in the UI (`ASANA-1203…`,
`LOCAL-12`, or what the script gives), a title, a Markdown description, a status with a
category (`todo` / `doing` / `done`), assignee, labels, priority, due date, URL and update time.

### Asana

- Token stored encrypted with the existing single-key store
  (`src/main/credentials/encrypted-api-key-file-store.ts`), like the other API keys.
- REST API v1: workspaces, projects, task search, sections, stories (comments), users, tags.
- Status = the task's section in the project; `completed` maps to the `done` category.
- Asana descriptions are HTML (`html_notes`). Convert to and from Markdown with a small,
  tested converter (it is a codec, so it gets a round-trip test).

### Local

- **App data store** (default): one JSON file per project under `~/.orca/fleet-tasks/`, written
  atomically. Works for folder workspaces with no repo.
- **Repo store**: one Markdown file per task in `.orca/tasks/` in the repo, with front matter
  (`id`, `status`, `assignee`, `labels`, `priority`, `due`). Git tracks them; agents can edit them
  directly. The parser gets a round-trip test.
- Statuses: a default list (Backlog, To do, In progress, Done), editable per project.
- Comments: kept in the same file (JSON) or a `## Comments` section (Markdown).

### Custom (command adapter)

- A Settings entry holds: name, command, arguments, working folder, environment.
- Forca runs the command once per request. It writes `{"method": "...", "params": {...}}` to
  stdin and reads one JSON answer from stdout. The script's `describe` answer lists which
  methods it supports.
- 30 second timeout; stderr is shown in the error. Runs through Orca's existing process
  helpers so it works on macOS, Linux and Windows, and on the remote host.
- Ships with a documented example script in `examples/fleet-tracker/`.

## Phases

| #   | Phase         | What ships                                                                                                                                                                                                                              | Upstream seams  |
| --- | ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| 1   | Foundation    | Adapter contract; Local (both stores), Custom and Asana adapters in the main process; `window.api.fleet.trackers`; `fleetTrackers.*` RPC for remote hosts; Settings page to connect Asana, add Custom scripts and pick the Local store. | ~3              |
| 2   | The Orca slot | `fleet` task source: sidebar shortcut, Tasks page list with search and status filter, task detail, change status, start a workspace from a task, linked task badge on the workspace card.                                               | ~20 (see below) |
| 3   | Editing       | Create tasks, edit all fields, comments, assignee/label/priority pickers, saved filters.                                                                                                                                                | 0               |
| 4   | Board         | Board view with columns per status; workspace board status pushes to the linked task.                                                                                                                                                   | 1               |
| 5   | Extras        | AI summary of a task, Cmd-J task search, `orca fleet-tasks` CLI, automations can watch a tracker.                                                                                                                                       | ~5              |

### Phase 2 seams (where Orca lists its trackers)

Adding `fleet` to `TaskProvider` breaks typecheck in each place Orca keeps an exhaustive list;
each gets one entry that calls into fork code:

- `src/shared/work-items/task-providers.ts`: the union, `TASK_PROVIDERS`, availability.
- `src/shared/work-items/task-provider-identity.ts`: `FleetTaskProviderIdentity`
  (`adapter`, `sourceId`) in 3 switches and 1 map.
- `src/shared/work-items/task-source-context.ts`: `normalizeTaskProvider`.
- `src/shared/worktree/types.ts`: `fleet` in the two linked-item provider unions, plus a
  `fleetRef` field.
- Linked-item normalization (3 files under `src/shared/workspace-attachments/`).
- Saved settings: existing users' `visibleTaskProviders` will not list `fleet`; add it once,
  the way Orca did for Jira (`visibleTaskProvidersDefaultedForJira`).
- Renderer: `task-page/Content.tsx` (one branch to fork content), `SidebarTaskNavButton.tsx`
  (one shortcut), `TasksPane.tsx` and its readiness map, `task-source-context-summary.ts`,
  `task-page-list-chrome-visibility.ts`, `automation-source-display.ts`,
  `WorktreeCardMetaBadges.tsx` (badge), the new-workspace source unions.
- Zod enums in automation params.

The exact list is written into `fleet/SEAMS.md` in the phase 2 commit.

## Known limits

- **Mobile**: the phone app stays the official Orca app (`fleet/README.md`). It will not show
  these trackers. Phase 2 checks that a `fleet` task source or linked task does not break it:
  the phone should skip what it does not know.
- **Upstream drift**: phase 2 seams sit in busy files (the Tasks page, settings). Expect a
  conflict there every few syncs; each one is a one-line re-add.

## Status

| Phase | Status                         |
| ----- | ------------------------------ |
| 1     | done                           |
| 2     | done                           |
| 3     | done                           |
| 4     | done                           |
| 5     | partly done: see Phase 5 notes |

### Phase 5 notes

- **AI summary**: a Summarize button on the task detail, and `orca fleet-tasks summarize`. It runs
  the agent and model the user picked for branch names, the same choice Orca's Jira title helper
  uses. It reuses Orca's generic one-answer text task (`bot-suggestions`) in its own lane, so it
  needs no upstream edit.
- **Cmd-J**: searches the first 6 sources of every connected tracker (the one last open on the Tasks
  page first), 6 results each. Enter opens the task on the Tasks page; Cmd-Enter starts a workspace.
- **CLI**: `orca fleet-tasks trackers|sources|list|show|create|update|comment list|comment add|summarize`.
  A task is named by its `forca-task:///` link, which `list` and `show` print.
- **Automations (not built)**: Orca starts an automation only from a trigger saved on it, and every
  trigger source (Slack, GitHub, Linear, Gmail…) is listed in about 20 upstream files: the source
  list, its zod schema, run-history labels, the bot pages and the CLI's `--on` words. Adding a
  `tasks` source means a seam in each. Linear's events come from Orca Cloud; ours would be polled on
  the host like Gmail's (`src/main/google/google-trigger-runtime.ts`).
