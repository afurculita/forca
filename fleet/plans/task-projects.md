# Manage projects from the Tasks view

Builds on the Local tracker (`fleet/plans/task-trackers.md`). Local tasks are saved on this
machine: in Orca's app data folder, or as Markdown in a repo's `.orca/tasks/`.

## What the user asked for

- Manage work from the Tasks view, saved locally.
- **Projects**: each Orca project (repo) holds its tasks, and the user can also group tasks into
  their own cross-repo groups, called **Goals** in the UI. "Goal" avoids a clash with Orca's word
  "project", which already means a repo.
- **Status follows the work**: starting a workspace moves a task to In progress; the agent
  waiting for the user shows "Needs you"; a PR opened moves it to In review; the PR merged or
  the workspace archived moves it to Done.
- **Blocked**: a task can be marked blocked with a reason, or wait on other tasks. A waiting task
  counts as blocked until every task it waits on is done; nothing has to unblock it by hand.
- **Overview** on the Tasks home, plus a page per goal and per Orca project.

## Data (Local tracker only)

Statuses become: Backlog, To do, In progress, **In review** (new, category "doing"), Done.
Blocked is a flag, not a status, so a blocked task keeps its column on the board.

New task fields, in both stores (JSON in app data, front matter in repo Markdown):

| Field      | Meaning                                                                      |
| ---------- | ---------------------------------------------------------------------------- |
| `goal`     | id of a goal, or none                                                        |
| `blocked`  | the reason text when marked blocked by hand, or none                         |
| `waits_on` | `forca-task:///` links of tasks this one waits on (any project, any tracker) |

A project's goals (features and plans, with their logs) live next to its tasks, one Markdown file
each in `<task folder>/goals/` (by default `.orca/tasks/goals/`), so git keeps them with the code
(`src/main/fleet/trackers/goals/goal-files.ts`). Goals for every project, and goals of a project
that keeps its tasks in app data, stay in `~/.orca/fleet-trackers/goals.json`. Goals saved there
before this move into their project's folder the first time the goal list loads. A task that
names a goal this machine doesn't have shows "Unknown goal" and keeps the id.

"Needs you" and the live agent and PR state are never saved. They are computed in the renderer
from Orca's own state, so they are always current.

## Live state (renderer)

- **Task to workspaces**: every workspace whose linked items hold the task's `forca-task:///` link
  (or its web URL, for Asana).
- **Agent state**: `selectWorktreeActivityStatus(state, worktreeId)` (Orca's sidebar dot).
  `permission` = Needs you; `working` / `monitoring` = working; `done`, `failed`, `interrupted`
  = finished.
- **PR state**: `selectWorktreeCardReviewState(state, worktree, repo)` (Orca's card badge):
  open, draft, merged, closed. Orca refreshes PRs only for workspaces on screen, so the overview
  registers its workspaces the way bot item pages do (`setVisibleItemPageReviewWorktreeIds`).

## Status follows the work

One store observer (a fork file, installed with one line in Orca's `STORE_OBSERVER_INSTALLERS`)
watches workspaces that link a fleet task. It works for Asana and Custom tasks too, matching
status by name, then by kind, like the board sync does today.

| Event                                          | Task moves to                         |
| ---------------------------------------------- | ------------------------------------- |
| a workspace linked to the task appears         | In progress                           |
| its PR is opened (or a draft)                  | In review (Asana: no move if no such) |
| its PR is merged, or the workspace is archived | Done                                  |
| its agent waits for an answer or approval      | nothing saved; shows **Needs you**    |

Rules, so it never fights the user:

- **Forward only**: a task never moves back (Done never becomes In review).
- **Once per event**: each workspace and event fires once, remembered across restarts. If the user
  drags the task back, the same event does not move it again.
- **Undo**: every automatic move shows a toast with Undo.
- **A switch**: "Move linked tasks as work moves" in Settings > Integrations, on by default.
- Deleting a workspace moves nothing: deleting often means "dropped".

## Overview (Tasks home)

The fleet Tasks page gets a third view, **Overview**, next to List and Board. It opens first.

```
Tasks › Local                                  [Overview] [List] [Board]   + New task
Goals
  Launch v2      ███████░░░  14/20   due Jan 10     Docs refresh  ██░░░░  2/9
Needs you (2)
  LOCAL-4  Fix login redirect    ● waiting for approval   forca      Launch v2
  LOCAL-9  Pricing copy          ● waiting for answer     website
Blocked (2)
  LOCAL-7  Billing page          waits on LOCAL-2 (In progress)
  LOCAL-12 Upgrade Node          "waiting on infra ticket"
In progress (3)
  LOCAL-2  Dark mode             ● working 12m   PR #41 draft   forca
In review (1)
  LOCAL-5  Search filters        PR #38 open, checks passing
Up next (5 of 18)        by priority, then due date
Done this week (6)
```

- Filters: goal, Orca project. Each row opens the task; the workspace chip jumps to the workspace.
- One new runtime method, `fleetTrackers.overview`, returns every Local task across projects (open
  ones, plus done in the last 7 days) and the goals, in one call.

## Goal and project pages

Clicking a goal or an Orca project opens its page: name, description, target date, a progress bar
(done of total), counts by status, then the same sections as the overview, scoped. List and Board
on that page show only its tasks.

## Task detail additions

Goal picker; Blocked switch with a reason; "Waits on" picker (searches tasks); a **Work** panel
listing linked workspaces with agent state, PR state and an Open button.

## CLI

`orca fleet-tasks create|update` get `--goal`, `--blocked <reason|none>`, `--waits-on <task>`;
new `orca fleet-tasks goals list|create|update` and `orca fleet-tasks overview`. Agents can then
mark their own task blocked or in review.

## Phases

| #   | Phase             | What ships                                                                                   | Upstream seams |
| --- | ----------------- | -------------------------------------------------------------------------------------------- | -------------- |
| 1   | Data              | In review status; goal, blocked, waits on fields; goals store and RPC; detail editors; CLI.  | 0              |
| 2   | Status follows    | Task-to-workspace map; Work panel; store observer for the 3 moves; switch; Undo toast.       | 1              |
| 3   | Overview          | `fleetTrackers.overview`; Overview view with goals, Needs you, Blocked and the other groups. | 0–1            |
| 4   | Goal and projects | Goal and project pages; scoped list and board; goal editing (rename, color, target, done).   | 0              |

Phase 3's possible seam: keeping PRs fresh for off-screen workspaces, if the bot-page route only
works while the right sidebar can show.

## Known limits

- Goals, blocked and waits-on are Local features. Asana and Custom tasks still get status moves
  and appear in Needs you / In progress when linked to a workspace, but not goals or blocked.
- Goals are per machine (app data). Repo-stored tasks keep goal ids, so a second machine shows
  "Unknown goal" until the goal exists there too.
- The mobile app (official Orca) will not show any of this.

## Status

| Phase | Status |
| ----- | ------ |
| 1     | done   |
| 2     | done   |
| 3     | done   |
| 4     | done   |

### Phase 1 notes

- In review sits between In progress and Done. Blocked is a flag, so a blocked task keeps its column.
- "Mark blocked" with no reason saves the reason "Blocked", so every hand-blocked task has one.
- Waits-on links to other trackers' tasks are kept, but their done state shows as unknown, and an
  unknown task still counts as blocking. The waits-on picker offers Local tasks only.
- The CLI prints a goal as its name and id; `--goal` takes either.

### Phase 2 notes

- The observer (`src/renderer/src/fleet/trackers/work/`) loads its deciding code only when
  workspaces or PR caches change, 1.5 seconds after things settle.
- Workspaces made before the switch first ran are adopted: whatever they show in their first two
  minutes is recorded, not acted on. Later changes move their tasks.
- Archived workspaces leave Orca's renderer list. When a linked one vanishes, the new
  `fleetTrackers.archivedWorkspaces` method asks its host whether it was archived or deleted.
- The switch and the record of handled events live in the renderer's localStorage.
- Checked in the hidden app: start, Undo, no second move, archive to Done, the Work panel, and the
  open task page refreshing. The PR moves (open, merged) are covered by the rules test, not the
  hidden app, which has no GitHub. Orca refreshes PR state only for workspaces on screen, so a merge
  done elsewhere moves the task once that workspace's card is visible.

### Phase 3 notes

- Overview is the Tasks page's first view unless the user last picked List or Board. It shows Local
  tasks from every project; the tracker and project pickers above it only choose where New task
  goes.
- Each task sits in one section, the first that fits: Needs you, Blocked, In review, In progress,
  Up next (most urgent, then nearest due date). Done this week starts folded.
- Asana and Custom tasks linked to a workspace show under Needs you or In progress, by their linked
  title; a goal or project filter hides them.
- The Tasks page is one of the views where Orca ignores the "keep these PRs fresh" list, so the
  overview queues a PR refresh (GitHub) for its workspaces on open and every 2 minutes. It reloads
  every minute and after any automatic move.
- No upstream seams.

### Phase 4 notes

- Goal and project cards on the overview open their pages. A done goal, or the only project, is
  reached through the filter and its "Goal page" or "Project page" button.
- A page shows progress over all its tasks (old done ones too), counts by status, and its own
  Overview, List and Board. The new `fleetTrackers.scope` method returns the page's tasks.
- A goal page edits the goal in place: rename, color, target date, mark done or reopen, description,
  delete. Deleting clears the goal from its tasks first, so none show "Unknown goal".
- A project page has New task. A goal page has none, because a task needs a project first.
- A task opened from a page comes back to that page.
- No upstream seams.
