# Plan: how planning and building work in Forca

Status: approved 2026-12-14. Goal "Work in Forca" (forca project): phases LOCAL-220 to LOCAL-223, decision LOCAL-224 (answered: main checkout by default, own worktree as a setting, LOCAL-238). A, B, C and D done.

## What the user asked for

Now that Tasks has goals and projects, rethink how work is done: how a plan is made, approved and
built. Show the goals and the project's task status in the left sidebar, for the current workspace.

## What went wrong before (the task-trackers, task-projects and work-tracking chat)

1. One chat planned and built many phases. It was compacted several times, and the user had to say
   "yes, start phase B" each time.
2. Open questions and the user's answers lived in long replies.
3. Several chats share the main checkout. On 2026-12-14 another chat's unsaved work blocked a
   build, and a commit swept in another chat's lines.

## The flow

1. **Plan.** A planning chat writes `fleet/plans/<plan>.md`, then the goal and one task per phase
   (AGENTS.md, "tracking plans as tasks").
2. **Approve** (phase D). The goal starts as Draft; the user approves it or sends it back.
3. **Start a phase** (phase B). "Start" on the next phase opens a fresh chat linked to the task,
   given the plan file and the last phase's handoff note.
4. **Build and commit.** Commits carry `Task: <KEY>`. Side work becomes follow-up, Decide and
   Verify tasks.
5. **Done and handoff** (phase D). The chat marks the task done and writes a short handoff note.
   The user answers Decide tasks where they show (phase C), and the answer reaches the chat that
   asked.

## Phases

| #   | Phase                   | What ships                                                                                                                                                                                                                                                                   |
| --- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A   | Work in the sidebar     | A Work section for the current workspace's project: Now (tasks this workspace's chats and workspaces work on), Needs you (open decisions and things to verify), Goals (progress bar, "left" line, phases inline). Rows open the task or goal. Chat rows show their task key. |
| B   | Start a phase           | "Start" on a phase task opens a new chat in the workspace, linked to the task, with a prompt built from the task, the plan file and the last handoff note.                                                                                                                   |
| C   | Answer decisions inline | Answer a Decide task from the sidebar or task page. The answer becomes a comment, the task is done, and the chat that asked gets the answer as a message.                                                                                                                    |
| D   | Approval and handoffs   | Goals get Draft / Approved; Approve and Send back buttons. A handoff note on each phase task, which the next phase's chat reads.                                                                                                                                             |

A separate decision, logged as a Decide task: whether parallel chats each get their own worktree
instead of sharing the main checkout.

## Phase A design

- One component, `fleet/trackers/sidebar/WorkSection`, for both sidebars: the classic Projects
  sidebar and the Spaces sidebar (Tabs, Chats, Folders). Spaces gets it once the other chat's
  Spaces work is committed.
- Data: `fleetTrackers.scope` for the active workspace's project (every task, done ones too) and
  its goals. Read again when tasks change in this window, when a chat's turn ends, and every
  minute while the section is on screen.
- "Now": tasks linked to a workspace of this project that has a running agent, and tasks whose
  `chats` include a chat in the active workspace.
- Goals: goals with a task in this project, open ones first; done goals hidden behind "Show done".
  Each shows `workProgressText`; open phases list under it.
- The section folds, and remembers that.

## Phase A notes

- `FleetWorkSection` (`src/renderer/src/fleet/trackers/sidebar/`) sits in the Spaces sidebar's top
  slot, under the cross-space Needs you list, and above the project list in the classic sidebar.
  No upstream file changed.
- The model is `sidebarWork` in `src/shared/fleet/trackers/sidebar-work.ts`: Now (open tasks the
  workspace is linked to, or whose `chats` include a chat open in it, in progress first), Needs
  you (open decisions, then things to verify), open goals by latest change, done goals behind
  "Show all goals".
- The first goal shows its phases; "Plan phase B: Name" reads "B · Name". Under a badge, "Decide:"
  and "Verify:" are dropped from titles.
- Chat rows show the key of the task their chat is busiest on (in progress first); clicking it
  opens the task. The index is published by the Work section, so it covers the current project.
- Tasks are read again every minute and when a task changes in this window. A change made by the
  CLI shows within a minute.

## Phase B notes

- The goal row's next phase gets a Start button: the first phase that is not started, not done and
  waits on nothing unfinished, and only while no phase of the goal is in progress
  (`SidebarGoal.startable`, `canStartPhase` in `src/shared/fleet/trackers/phase-start.ts`).
- The task page has Start chat for any open Local task whose project is open: in the workspace on
  screen when it is in the project, else the project's main workspace.
- Start opens a new chat with the default agent (`start-phase-chat.ts`). Its first message
  (`phaseStartPrompt`) names the task and goal, the plan file (`Plan: <path>` or a path into a
  `plans/` folder, from the task's description first, then the goal's), the task's description,
  the last comment on each finished task it waits on (cut at 1,500 characters), and the rules:
  `Task:` lines, side work as tasks, a handoff comment when done.
- Once the chat has a session id, the task moves to In progress and remembers the chat, and the
  sidebar reads tasks again at once.
- Until phase D adds handoff notes, the last comment on the phase before is the handoff (phase D
  keeps this as the fallback).

## Phase C notes

- Decisions under Needs you get Answer, which opens the answer box under the row. The task page
  shows the same box for an open decision, under its description (`DecisionAnswerBox`).
- The box shows the task's options as buttons (`decisionChoices` in
  `src/shared/fleet/trackers/decision-answer.ts`): inline `(1) … (2) …`, or a list `1. …`, `2) …`,
  `- A: …`; the one named by "Recommendation: (n)" or "I recommend n" is marked. Picking one fills
  the answer, which can be edited or written from scratch. ⌘Enter sends.
- Answering (`answer-decision.ts`) adds the comment `Answer: …`, moves the task to Done, and sends
  the chat that made the task (the oldest of its chats) a message: "Answer to KEY (title): …".
  The message goes through the same send path as the design view; a chat mid-turn takes it next.
- When that chat is closed, or none is known, the answer stays on the task and a toast says so.
- Main now tells every app window when tasks or goals change, from any caller: the CLI, an agent,
  another window (`fleetTrackers` write methods call `noteFleetTasksChanged`; channel
  `fleet:trackers:tasksChanged`). Open task views read tasks again within 150 ms, so a decision an
  agent creates shows under Needs you at once (LOCAL-225). Remote hosts still rely on the minute's
  poll.
- Decisions and checks stay out of Now and out of a chat row's task key: they wait on the user.

## Phase D notes

- Goals have `approval` (`draft` or `approved`), `planChat` and `sentBack`
  (`src/shared/fleet/trackers/goal-types.ts`). Goals saved before phase D read as approved.
- `orca fleet-tasks goals create` run from a chat makes a draft and remembers the chat; from a
  terminal it makes an approved goal unless `--draft` is passed. `goals update --approve` approves;
  `--draft` puts a sent-back plan up for review again and clears the note.
- A draft goal shows a `draft` or `sent back` tag in the sidebar, and a box with Approve and Send
  back under it; the goal page shows the same box (`GoalApprovalBox`). Start stays hidden until the
  goal is approved (`SidebarGoal.startable`). Start chat on a task page still works: the user chose it.
- Send back asks what should change, saves it on the goal, and sends the planning chat "The plan for
  the goal … was sent back. Change it: …" with the `--draft` command to ask again
  (`goal-approval-actions.ts`, `sendBackMessage`).
- `orca fleet-tasks finish <KEY> --handoff "…"` marks a task done and saves a `Handoff: …` comment.
  The task page marks that comment as the handoff note. Start on the next phase gives its chat the
  last `Handoff:` comment of each finished phase it waits on, or the last comment when there is none
  (`handoffNote`).
- Goal lists on the Tasks page now reload when tasks or goals change anywhere, like the sidebar.
