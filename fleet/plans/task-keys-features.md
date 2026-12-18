# Plan: project keys, features, and less clerk work in Tasks

Status: approved 2026-12-18; all 5 phases built. Goal "Tasks: project keys and features" (forca
project, g-c9e72101): phases FOR-379, FOR-381 to FOR-384, decision FOR-385. Keys were LOCAL-n
before phase 1; both forms still work. Follows `task-trackers.md`, `task-projects.md` and `work-in-forca.md`.

Source: a review of the whole Tasks area by Fable on 2026-12-17, run against the real task data
(378 tasks, 28 goals). Astra could not run (usage limit until 2026-12-19); its review will be added
as a check before phase 2 starts if it is ready by then.

## Why now

The Avocabo move is next: 112 issues, 321 worklog entries and 39 features. Two things would be
baked into that import and are hard to change later:

- Every project names its tasks `LOCAL-n`. Avocabo would get its own LOCAL-12 next to Forca's.
  A chat tab, a commit line or a search cannot tell them apart, and agents must pass
  `--source <projectId>` to say which one they mean.
- Goals are global and flat. A goal is used as a plan, as an idea bucket (four "ideas" goals hold
  174 tasks) and as a feature area. Avocabo's 39 features would bury Forca's 28 goals.

So the Avocabo import waits until phases 1 and 2 are done.

Three smaller gaps found in the same review fit here too:

- A chat can approve its own plan: `goals update --approve` works from any shell
  (`src/cli/fleet/fleet-tasks-goals.ts:169`). Only a sentence in AGENTS.md forbids it.
- Agents do clerk work: `--tracker local --source <id>` on every create and list, a title prefix,
  a label, `--from` and `--goal` for each Decide task. 292 of 378 tasks have no kind label.
- The picture goes stale: 13 of 23 open goals have nothing open, LOCAL-64 sat In progress for
  75 hours after its chat ended, and an answer to a closed chat reaches no one.

## Phases

| #   | Phase                      | What ships                                                                                                      |
| --- | -------------------------- | --------------------------------------------------------------------------------------------------------------- |
| 1   | Project keys               | Each project gets its own key prefix (FOR-372, AVO-12). Old LOCAL-n keys keep working.                          |
| 2   | Features and project goals | A goal belongs to a project and is a plan or a feature. Plans can sit in a feature. Import can bring features.  |
| 3   | Only you approve           | Approving a plan works only from the app's own buttons, never from a chat's shell.                              |
| 4   | The chat knows its task    | Commands default the project and task from the chat. Short verbs for asks, checks and follow-ups.               |
| 5   | Tidy by itself             | Finished plans close, stale In progress tasks go back, late answers start a chat. Each with a receipt and Undo. |

### 1. Project keys

- A Local project has a key prefix: 2 to 6 letters, A to Z, unique on this computer, never `LOCAL`.
  The default comes from the project name (Forca → FOR, Avocabo → AVO); on a clash a letter is
  added. The person can change it in Settings › Tasks on the project's row, or with
  `orca fleet-tasks store --source <id> --prefix AVO`.
- For a folder store the prefix is also written to `<folder>/project.json`, so a clone on another
  computer shows the same keys. The folder's value wins over the app's.
- Task numbers do not change, and neither do file names (`<id>-<slug>.md`). Only the shown key does.
- A key with a prefix finds its project by itself. `orca fleet-tasks show AVO-12` needs no
  `--source` and works from any folder.
- `LOCAL-n` stays a second name for every task, inside its own project (as today). Old commit
  lines, plan files and chat history keep working:
  - `localTaskCommits` searches for both keys (`FOR-12` and `LOCAL-12`).
  - The CLI task argument, import `from` / `waitsOn`, and Cmd+J search accept both.
- Changing a prefix later keeps the old prefix as another second name, so nothing breaks.
- AGENTS.md: say keys look like `FOR-12` and need no `--source`.

Files: `src/main/fleet/trackers/local/local-adapter.ts` (key, lookup), `local-task-import.ts`,
`local-task-commits.ts`, `tracker-config-store.ts` (prefixes), `local-task-place.ts` /
`local-store-change.ts` (`project.json`), `src/cli/fleet/fleet-task-arg.ts`, `fleet-tasks-store.ts`,
`src/renderer/src/fleet/trackers/settings/LocalTrackerRow.tsx`, `cmd-j/fleet-cmdj-task-search.ts`,
`src/shared/fleet/trackers/tracker-types.ts`, AGENTS.md.

Tests: prefix default and clash rules; old and new keys resolve to the same task; a commit with
either key is listed; a prefix change keeps old keys working; an import naming `LOCAL-3` and
`FOR-3` in `waitsOn`.

### 2. Features and project goals

The smallest model that fits: **Project → Feature → Plan → Task.** No new kind of object, only
three fields on today's goal (`src/shared/fleet/trackers/goal-types.ts`):

- `projectId`: the project it belongs to. Null means all projects (kept for a goal whose tasks
  sit in more than one project).
- `kind`: `plan` (today's goals: phases, Draft / Approved) or `feature` (long-lived, no approval).
- `featureId`: for a plan, the feature it builds. Optional.

A task still has one `goalId`. It can point at a plan or straight at a feature (Avocabo's issues
mostly belong to a feature, not to a plan). A feature's progress counts its own tasks plus its
plans' tasks.

- **Old goals** are all plans. Each gets its project once, worked out from its tasks: if all its
  tasks sit in one project, that project is saved. A receipt in the app says how many moved.
- **Lists are scoped.** `goals list`, the sidebar Goals list, the Tasks page goal picker and the
  goal editor show the current project's features and plans, plus all-project goals. Plans
  are grouped under their feature. `goals list --all-projects` shows everything.
- **CLI:** `goals create <name> --feature` makes a feature; `--in <feature>` puts a plan in one.
  The project comes from the working folder, or `--project <id>`. `goals update <id> --in <feature>`
  moves a plan. A feature is never a Draft.
- **Import:** the file may list `features: [{ key, name, description }]`, and each item may name
  a `feature`. A dry run lists the features it would make. Avocabo's 39 features come in this way.
- **UI:** keep today's surfaces. Add the feature as a group heading in the sidebar Goals list and the
  goal picker, a feature line on the goal page, and a "Kind" choice in the goal editor. No new page.

Files: `goal-types.ts`, `src/main/fleet/trackers/goals/goal-store.ts`, goal RPC params and methods
in `src/main/runtime/rpc/methods/fleet/`, `src/cli/fleet/fleet-tasks-goals.ts`,
`local-task-import.ts`, `src/renderer/src/fleet/trackers/sidebar/SidebarGoalRow.tsx`,
`sidebar/FleetWorkSection.tsx`, `scope/GoalEditor.tsx`, `scope/WorkTree.tsx`,
`task-page/use-fleet-goals.ts`, `task-page/FleetTaskPlanning.tsx`, AGENTS.md.

Tests: old goals read as plans; the project backfill (one project, several, none); scoped lists;
feature progress counts plan tasks; import with features, dry run and errors.

Built 2026-12-18 (`bae148c47`, `79fc58bbe`, `d3babcd04`). Notes:

- The backfill ran on the live app: all 31 goals were Forca's. It writes no receipt in the app,
  only a log line (`gave N goals their project`); the plan's receipt was dropped as not worth a
  surface for a one-time step.
- FOR-385 answered yes on 2026-12-18: the app now says "Plan" or "Feature" where it said "Goal".
  Code names, the `goals` CLI commands and the chat's own `/goal` stay as they are.

### 3. Only you approve

- The runtime refuses `approval: 'approved'` on the shell path (the `orca` CLI), with a clear
  message: "Only the person approves a plan. Ask them in the sidebar." The app's Approve button
  keeps working.
- `--draft` (ask again after a send-back) stays allowed from chats.
- AGENTS.md keeps the rule, now backed by the code.

Files: the goal update method in `src/main/runtime/rpc/methods/fleet/`, `fleet-tasks-goals.ts`.
First check how the renderer calls the update (its own IPC or the same runtime method), so only
the shell path is refused.

Built 2026-12-18 (`54bae0122`): the app and phones call the same `fleetTrackers.saveGoal`, but the
runtime knows the caller. A save that is not from a person (`isPersonRpcCaller`: the `orca` CLI,
an agent over a pairing, or a plugin) may not approve a draft plan, nor make it a feature, which
would approve it too. Editing a draft and `--draft` still work. The check sits in `saveGoal`, under
the store's lock (`goals/goal-approval-guard.ts`).

### 4. The chat knows its task

- A chat started from a task (Start, Start chat) gets `ORCA_TASK=<KEY>` in its environment.
  Commands default to it: `finish` and `comment add` need no key, and new tasks default their
  `--from` and `--goal` to it.
- `create` and `list` default `--tracker local` and the project from the working folder.
- Short verbs that set the label and title for the agent:
  - `orca fleet-tasks ask "…" --option "…" --option "…" --recommend 1` makes a Decide task.
  - `orca fleet-tasks check "…" --steps "…"` makes a Verify task.
  - `orca fleet-tasks follow "…"` makes a follow-up.
  - `orca fleet-tasks next` prints the next ready task in the chat's plan (or project).
- `list` gets `--status`, `--goal` and `--label` filters.
- AGENTS.md "tracking plans as tasks" shrinks to the verbs.

Files: `start-phase-chat.ts`, `task-page/StartChatButton.tsx`, the chat launch env,
`src/cli/fleet/fleet-tasks-specs.ts`, `fleet-tasks.ts`, a new `fleet-tasks-verbs.ts`, AGENTS.md.

Built 2026-12-18 (`3a5f65ace`), with one change from the plan: no `ORCA_TASK` is set at launch.
Upstream's chat launch has no way to add environment variables, and every chat already has
`ORCA_AGENT_SESSION_ID`. So "the chat's task" is the one the app's chat goal line already shows
(`chatCurrentTask`): in progress and linked to the chat, the latest moved first. Start links the
chat and moves the task to In progress, so a started chat finds its task. Setting a task In
progress from a chat does the same, so a chat that moves on to the next phase follows it.
`ORCA_TASK=<KEY>` still works when set by hand. `fleetTrackers.chatWork` returns the task as
`current`; search takes `goalId`. The verbs live in `fleet-tasks-verbs.ts`, `list` and `next` in
`fleet-tasks-list.ts`, the defaults in `fleet-task-defaults.ts`.

### 5. Tidy by itself

Each change prints a receipt the person can undo, in the app and as a task comment.

- **A plan with nothing open closes itself** when its last task closes. Plans that are already
  finished close on the first run, with one receipt for all of them.
- **A stale task goes back.** A task In progress whose linked chats have all ended, with no change
  for 24 hours, goes back to To do with a comment that says why.
- **A late answer still lands.** If the chat that asked a Decide task has ended, the answer starts
  a new chat on the task the question came from, with the answer in its first message.

Files: `src/main/fleet/trackers/` (a new `tidy/` folder), `sidebar/answer-decision.ts`,
`work/fleet-auto-status-*.ts`.

Built 2026-12-18. The app window drives it: `fleetTrackers.tidy` runs one pass and returns the
receipts no window has shown yet, and each window asks 2 minutes after opening, every 30 minutes
and 5 seconds after a task changes (`renderer/.../tidy/fleet-tidy-observer.ts`). A chat has
ended only when a person closed it (`observeChatAssignee`, which follows `/clear`); a chat that
cannot be checked counts as open. Receipts and the plans a person reopened live in
`~/.orca/fleet-trackers/tidy.json`; a reopened plan is not closed again by itself. Plans get no
comment (goals have none); a sent-back task does. A late answer starts its chat with Start's
brief plus the answer, and only when the asking chat is closed and the task it came from is open.

## Later, not in this plan

From the same review, worth a plan of their own once these land:

- A review queue for Needs you: one card at a time, number keys for decisions, Try it and
  Pass / Fail for checks, the plan file next to Approve.
- Plans that start their next phase by themselves after approval, with a Stop and a chat limit.
- One Work page instead of the Tasks page's four views.
- Kind as a real field, four states (Later, Next, Now, Closed), typed comments.
- Task files on their own git branch that Forca commits, so the shared checkout stays clean.
  This would change the `.orca/tasks` default chosen on 2026-12-17.

## Open questions

- None open. FOR-385 (rename "Goal" to "Plan" in shown text) was answered yes on 2026-12-18.
