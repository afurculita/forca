# Plan: track plans, phases and side work as tasks

Status: all four phases (A to D) built on 2026-12-14.

## What the user asked for

Long chats split work into plans and phases, and the work forks: testing finds bugs, a phase leaves
things untested, a question waits for an answer. The user lost track of it. They want:

- the phases tracked somewhere, as tasks;
- the chat's summary to show that work;
- one place that says how much work is left and how the work forked.

## Why the user lost track (from the task-trackers and task-projects chat)

1. Plan files said only "done". Bugs, untested items and open questions lived in long chat replies.
2. Questions sat at the end of long reports and were never followed up.
3. Commit hashes quoted in chat changed when `main` was rebased.
4. Two plans in one chat both had a "phase 3". The chat was compacted twice.

## The model

It reuses the Local tracker, goals, waits-on and the Tasks overview (fleet/plans/task-projects.md).

| Thing           | Becomes                                                                                |
| --------------- | -------------------------------------------------------------------------------------- |
| A plan          | A goal named after the plan. Its description names the plan file.                      |
| A phase         | A task in the goal, label `phase`, waiting on the phase before it.                     |
| Side work       | A task in the goal, label `follow-up`, plus `from:<KEY>` naming the task it came from. |
| A question      | A task titled "Decide: …", label `decision`, with the options and a recommendation.    |
| Untested things | A task titled "Verify: …", label `verify`.                                             |
| A commit        | Its message gets a `Task: <KEY>` line; a rebase keeps messages, not hashes.            |

Status lives in the tasks. The plan file keeps the design and its status table names the goal.

## Phases

| #   | Phase                  | What ships                                                                                                                                                                                                      | Upstream seams                   |
| --- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| A   | Rule and backfill      | The AGENTS.md rule that agents track plans this way. The task-trackers and task-projects chat loaded as goals and tasks. Labels stand in for "came from" and the task kinds.                                    | 0 (AGENTS.md has a fork section) |
| B   | Came from, kinds, tree | A `from` field on Local tasks (CLI `--from`). Kinds `decision` and `verify`; open decisions show under Needs you. A Tree view on the goal page. A "left" line on the page.                                      | 0                                |
| C   | Chat link and recap    | A task remembers the chat that made it (the CLI reads the chat from its environment). The session recap strip and hover card get a line: "Plan · 3 of 5 phases · 2 follow-ups · 1 decision". It opens the goal. | 0 (the recap is fork code)       |
| D   | Commits name tasks     | `Task: <KEY>` lines link commits to tasks; the task page lists them, found by message, so rebases do not break it. A phase can be marked done from its commit.                                                  | 0                                |

## The "left" line (phase B)

On each goal page, above the progress bar: phases left, follow-ups open, decisions waiting, things
to verify. The Overview's goal cards show the same numbers in short form.

## Known limits

- Local tasks in app data are per machine. A plan worked on from two machines needs the repo store
  (`.orca/tasks`), which is tracked by git.
- Phase A relies on agents following the AGENTS.md rule. Nothing checks it until phase C shows the
  work in the recap, where a missing goal is easy to see.

## Phase A notes

- Loaded into the `forca` project (Local, app data) with `orca fleet-tasks`: goals "Task trackers",
  "Projects in Tasks" and "Work tracking", each phase as a task, plus every open item and decision
  from the chat, with `from:<KEY>` labels.
- Keys LOCAL-1 to LOCAL-23 in `forca`. This plan is the goal "Work tracking"; phase A is LOCAL-20.
- Commit hashes in task bodies are the ones on `main` on 2026-12-14, after the rebase.

## Phase B notes

- "Came from" is a real field on Local tasks (`from` in the JSON and Markdown stores,
  `planning.cameFrom` in the task, `--from <task|none>` in the CLI). A task cannot come from itself.
- Kinds stay labels (`phase`, `follow-up`, `decision`, `verify`); a Kind picker on the task page
  edits the label. A decision wins when a task has several.
- Open decisions sit under Needs you on the overview and on goal and project pages.
- Goal and project pages show a "Left:" line and a Tree view (tasks nested under where they came
  from; folding shows "n open below"). Goal cards name open decisions and things to verify.
- Every `orca fleet-tasks` command takes a Local key like `LOCAL-12` as well as a link. The key is
  looked up in the task's own project, `--source`, or the project the command runs in.
- Phase A's `from:LOCAL-n` labels move into the field once the installed app has phase B; until
  then an older app silently drops `--from`.

## Phase C notes

- A Local task keeps `chats`: the Orca chat session ids that made or changed it, latest first, 10
  at most. The CLI sends the chat from `ORCA_AGENT_SESSION_ID` on `create` and `update` for Local
  tasks; changes from the Tasks page or a plain terminal link no chat. `show` prints them.
- `fleetTrackers.chatWork` returns the goals holding a task the chat touched (3 at most, latest
  first), each with a line like "1 of 2 phases · 1 follow-up · 1 decision". A goal with no phases
  says "3 of 7 done" instead.
- The recap strip shows one line per goal under its own line; the sidebar hover card shows the
  same. A line opens the goal's page on the Tasks page. The copied recap gets a **Work** list.
- The strip reads again when the chat starts or ends a turn, every 30 s while it works, and when
  a task changes in this window. No upstream file changed (the recap is fork code).
- Limits: a shared tool process (one Codex server for several chats) has no single chat id, so its
  tasks link no chat. A chat on another host opens the goal on this window's Tasks page.

## Phase D notes

- `fleetTrackers.commits` (CLI `orca fleet-tasks commits <KEY>`) runs `git log` in the project's
  folder for messages with a `Task:` line naming the key, the last 100 on the checked-out branch
  and then those only on other local branches (named by branch). Keys are matched exactly, so
  `LOCAL-22` never matches `LOCAL-220`.
- Links survive rebases because they live in messages. A branch still holding a pre-rebase copy
  is hidden when a commit on the checked-out branch has the same subject and author date.
- The Local task page has a Commits section: short hash (click copies the full one), subject,
  branch badge when not merged, author and date. An open task with a commit on the checked-out
  branch gets a Mark done button.
- Projects reached over SSH show a note instead of a list.
