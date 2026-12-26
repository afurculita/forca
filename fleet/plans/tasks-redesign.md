# Plan: Tasks redesign (a Tasks tab in each workspace)

Mockups: [`tasks-redesign-mockups/index.html`](./tasks-redesign-mockups/index.html) (8 screens).

## Goal

Tasks opens as a tab inside the current workspace, next to its chats, pages, files and terminals;
it is never a full page that hides the workspace. The tab shows the project of that workspace.
From it the founder sees at a glance:

- what waits on them (decisions, checks, plans to approve),
- what agents are working on right now,
- the roadmap: features, their plans, and each plan's phases,
- for any task: the work done (chats, commits, handoff) and the decisions made,
- the project's decision log and its day-by-day history.

Everything the work harness already records shows up here. Where the harness does not record
something yet (status moves, who did what, check results), phase 1 adds it.

## What is wrong today

- Tasks takes over the whole window (upstream's task page view), so the workspace and its chats
  disappear while you read a task.
- One shared page for all projects, with two project pickers that mean different things (the
  toolbar picker drives List and Board; the Overview has its own filter).
- "Needs you" lists different things in the sidebar (decisions + checks) and on the Overview
  (decisions + permission waits).
- The task page is one long stack. Linked chats are saved but never shown. Times are never shown.
  A decision's answer looks like any comment. There is no history of status moves.
- The plan page stacks an editor, approval box, bars and counts before the first task. The plan
  log shows only in one of four views. The planning chat is saved but not shown.
- Kind shows twice ("Decision" badge plus "Decide: …" title). Style drift: `bg-primary/60` used as
  decoration, mixed hover tints, one-off font sizes.

## Design

### Where it opens: a tab in the workspace

- **A workspace tab, not a page.** A new tab kind, `fleet-tasks`, joins the workspace like the
  pull request and git graph tabs do (`src/shared/workspace-layout/tab-groups/tab-types.ts`,
  `renderableWithoutRecord: true`, shown in the editor area). It can sit in a split like any tab,
  and its sidebar row shows the "needs you" count.
- **One fixed Tasks tab per workspace.** Every workspace has a Tasks row pinned at the top of its
  tabs in the sidebar. It is always there and cannot be closed, moved out or removed: it has no
  close button, close shortcuts and "close all" skip it. The sidebar Tasks button, ⌘K "Tasks", a
  `forca-task://` link and a sidebar Work row all show this tab and navigate inside it. Task and
  plan pages open inside the tab, with back and forward in the pane head.
- **Scoped to the workspace's project.** No project picker. A link to another project's task opens
  in a workspace of that project. The cross-project "needs you" list stays in the sidebar Work
  section.
- **Folder workspaces** use the folder's project the same way; **rooms** treat the tab like any
  other view (it joins the room on screen when opened from it).
- **Works narrow.** A split pane can be ~500 px wide. Below ~720 px the right columns of the plan
  and task pages drop under the main column, and the Roadmap shows its List layout.
- The old full-page task view stays for upstream's GitHub, GitLab and Linear sources; only the
  Forca (`fleet`) source moves to the tab.

### Tab layout (all screens)

- Head row: **Tasks** with the project name, pill tabs **Now · Roadmap · Tasks · Decisions ·
  Activity**, search (`/`) and **+ New**. Counts show only where they ask for action (Now: things
  that need you; Decisions: open questions).
- The tab saves which view, filters and page it shows, so it reopens where you left it.

### Now (the tab opens here)

1. **Needs you**: decisions with their options as buttons (number keys answer the top one),
   checks with Show steps / Passed / Failed, plans waiting for approval with Approve / Send back.
   Same list as the sidebar Work section.
2. **Working now**: one card per running chat on a task: agent, chat name, plan and phase, its
   last step from the recap, time, commits. A waiting chat shows why it waits.
3. **In review**: built and waiting for a look, with commits, PR state and open checks.
4. **Up next**: the next ready phase of each active plan, with Start.
5. A one-line count strip above: need you · working · in review · to do · backlog · done this week.

### Roadmap

Rows are features. Columns are **Now / Next / Later / Done**. Each card is a plan; its bar has one
block per phase, coloured by state. Drafts are dashed. Dragging a card sets its horizon. Ideas
lists (plans with no phases) sit under "No feature".

Both layouts ship, with a Board / List switch in the Roadmap toolbar (saved per project). List is
one line per plan with its phase steps spelled out. A pane narrower than ~720 px shows List
whatever the switch says.

### Plan page

Phases run top to bottom. A done phase shows its handoff (Shipped / Left / Watch). The running
phase shows its live chat. The next phase has Start. The right column: decisions, checks,
follow-ups and the plan log. The header links the plan file, the mockups and the planning chat.

### Tasks

The full list, grouped by plan by default (also by status, feature or none). Kind is an icon:
◆ decision, ✓ check, ↳ follow-up, a number for a phase. Backlog folds away per group. Board view
stays as a toggle. Filters: Open / Done / All, kind, label.

### Task page

- Header: breadcrumb (plan › phase › key), title, status, time span, chats, commits, lines changed.
  One main button (Start, Open chat or Finish); the rest in a ⋯ menu.
- Top card: the handoff, or the live chat while it runs.
- **Story**: one timeline of everything, each with who did it and when: created, started, each
  chat (agent, name, length, recap line), commits, questions asked and the answer, decisions saved
  to memory, checks and their result, follow-ups made, status moves, finish. Filter chips: All,
  Chats, Commits, Decisions, Comments. The comment box sits at the end.
- Right column: details (status, plan, feature, next phase, labels, workspace, created), chats,
  and tasks made from this one.

### Decisions

The project's decision log, newest first, searchable. Two sources: questions from
`fleet-tasks ask` with the answer, and "Decided" memory notes saved from a chat linked to a task.
Each entry links to its task, plan and chat.

### Activity

The project's history by day: phases finished (with handoff), commits, decisions answered, checks
passed, tasks created, tidy moves (with Undo). Filters: everything, finished, commits, decisions,
by you.

## Tasks in chats and bots

Working with tasks must be as easy from a chat or a bot as from the Tasks tab, and a task must
show, live, what is being done on it.

### In a chat

- **Task bar.** Every chat shows its task at the top of the transcript: key, title, status,
  "phase n of m". It does not depend on the sidebar being open or on the task having a plan.
  Click opens the task in the workspace's Tasks tab. Its menu: Switch task…, Unlink, Mark in
  review, Finish (with a handoff note), New follow-up.
- **No task yet:** the bar reads "Not on a task" with **Work on a task…** (a picker of open
  tasks, newest and ready phases first, plus "New task from this chat").
- **`#` in the chat composer** opens the same task picker. Choosing a task inserts its key; on
  send, the agent gets the task's title, description and the last handoff, and the chat is linked
  to it. "Work on" in the picker also moves the task to In progress.
- **Make a task from a message.** Hovering an assistant or user message shows "Make task"; it
  opens a small create form prefilled from the message (title = first line), linked to the chat
  and, if the chat has a task, coming from it.
- **`/task <title>`** in the composer makes a follow-up of the chat's task without leaving the
  keyboard.
- **The command box `#` "Start … on KEY" row** starts a chat that is really linked to the task and
  moves it to In progress (it only sent a prompt before). Chats started on a task get `ORCA_TASK`
  set at launch, so CLI calls inside them always find their task.

### Live view of the work, from the task

- **Task page "Live" section** while a linked chat works: the chat's recap (what it is doing now,
  files changed, workers), its worker rows, a read-only live tail of the last messages, and a
  one-line **message box that sends to that chat** (so you can steer it without opening it).
  Open chat and Stop are next to it. Several working chats stack.
- **Now tab:** each Working now card opens the same live peek in place.

### In bots

- **Assign a task to a bot.** The task page's ⋯ menu and the Tasks list row menu get
  **Assign to bot ▾**. It sends the task brief (same prompt as Start phase) to the bot's Home chat
  and links that chat; the task shows the bot's name as who works on it.
- **Bot home shows its Forca tasks.** A "Tasks" section in the bot's activity panel lists the tasks
  its chats are linked to (working, needs you, done recently), opening them in the Tasks tab.
- **Bot items and Forca tasks.** A bot item can link a Forca task (a new link kind next to
  workers, PRs and files), and a bot item can be moved to Tasks in one click.
- **Bots know Tasks.** Bot session instructions gain a short Forca Tasks block (how to see the
  chat's task, finish with a handoff, ask, follow), so bots record their work like other agents.
  History names the bot (agent + bot name).

## Data changes (what the harness must start recording)

1. **Task history.** A capped list of events on each task: created, status move, started, chat
   linked, asked, answered, check result, follow-up made, finished, tidy move. Each event names who
   did it: the founder, or an agent (claude, codex, …) with its chat id. Stored in the task file
   next to comments. Commits stay found through `Task:` lines, not stored.
2. **Structured kinds.** Decision options and the chosen answer, and check steps with a result,
   become fields instead of body text. Labels stay so old tasks and the CLI keep working.
3. **Horizon on plans.** `now | next | later` plus an order inside a feature, set from the CLI
   (`goals update --horizon`) and by dragging on the Roadmap.
4. **Chat facts.** Resolve linked chat ids to name, agent, length and last recap line from the
   agent session store, for the task page and Now.
5. **Memory decisions linked to tasks.** `orca memory add --kind decided` records the chat id
   (`ORCA_AGENT_SESSION_ID`); Tasks maps that chat to its task.

## Phases

| Phase                         | What ships                                                                                                                                                                                  |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Record what happens        | Task history with who did it; structured decisions and checks; CLI verbs write events                                                                                                       |
| 2. Tasks tab in the workspace | `fleet-tasks` tab kind, one per workspace, in-tab navigation with back/forward, pill tabs, narrow layout; the Forca source leaves the full-page view; old Overview and duplicate pickers go |
| 3. Now tab                    | Needs you (shared with sidebar), Working now, In review, Up next, count strip                                                                                                               |
| 4. Task page with its story   | Header, handoff card, Story timeline, facts column, chat facts                                                                                                                              |
| 5. Plan page and Roadmap      | Plan horizon field, Roadmap board, phase stepper plan page                                                                                                                                  |
| 6. Decisions and Activity     | Memory decisions linked to tasks, Decisions log, Activity feed, style-guide fixes                                                                                                           |
| 7. Tasks in chats             | Task bar in every chat, Work on a task picker, `#` in the chat composer, Make task from a message, `/task`, command box start links the chat, `ORCA_TASK` at launch                         |
| 8. Tasks in bots              | Assign to bot, Tasks section in the bot home, bot item and task link and move, bot instructions, bot name in history                                                                        |

Status: tracked in Forca Tasks as the goal **Tasks redesign** (`g-ed0390d8`, draft), phases FOR-542 to FOR-547.

## Cross-platform, remote, mobile

- The tab kind needs one-line hooks in upstream's tab types and editor content switch (rows in
  `fleet/SEAMS.md`).
- All data comes through the existing runtime RPC, so a remote Forca server's projects work the
  same way.
- Keyboard keys use the platform modifier helpers; number keys need no modifier.
- Mobile: the Now tab's Needs you list is the part worth showing on the phone later; not in scope.
- Folder workspaces: commits come from `git log` only when the project is a git repo; otherwise
  the commit parts hide.

## Open decisions

- Roadmap layout: both, with a switch (founder, Dec 26, FOR-548).
- A plan's log shows in the plan page's right column (recommended default; not yet confirmed).
- Tasks is a fixed, non-removable tab in each workspace's sidebar (founder, Dec 26).
