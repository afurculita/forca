# Plan: tasks inside the chat

Status: approved 2026-12-16, phases 1 to 3 done (the user picked variant 8 of
[`tasks-in-chat-mockups/index.html`](./tasks-in-chat-mockups/index.html)). Goal "Tasks in the chat"
(forca project): phases LOCAL-245 to LOCAL-247.

## What the user asked for

"I want the project tasks to be more integrated into the chat. When I click on that I want to
remain in the chat. When the agent works on a task, I want to know which one quickly."

Before this, the chat's goal line ("Work in Forca 4 of 4 phases") opened the goal's page on the
Tasks page, and nothing in the chat said which task the agent was on.

## Phases

| #   | Phase                                    | What ships                                                                                                                                                                     |
| --- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Now chip and task list on the goal line  | The goal line shows the task this chat works on as a green chip. A click opens the goal's tasks in place: phases, Needs you (answer inline), other open tasks, handoff notes.  |
| 2   | Task cards in the transcript             | When the agent runs `orca fleet-tasks create/update/finish/comment add`, the transcript shows a small card (Started, Finished with handoff, Asked, Logged) that stays visible. |
| 3   | Task key on the chat tab and sidebar row | The chat's tab shows the key of the task it works on, with the title on hover; the sidebar row's key gets the same hover.                                                      |

## Phase 1 notes

- Main's `fleetChatWork` now returns `current` for each goal: the goal's task in progress that the
  chat is linked to, the latest changed first, never a decision or check (`chatCurrentTask` in
  `src/shared/fleet/trackers/chat-goal-tasks.ts`).
- `ChatWorkLines` shows it as a chip with a pulsing green dot. In the recap strip a line opens
  `ChatGoalTaskList` under it instead of the Tasks page; the hover card still opens the goal page.
- The list reads the goal's tasks (`fleetTrackers.scope`) and reloads on task changes. Each task
  opens in place: a decision shows its answer box, other tasks their description and handoff note,
  plus "Open the task page". "Open in Tasks" stays as a small link.

## Phase 2 notes

- `fleetTaskEventsFrom` (`src/shared/fleet/trackers/fleet-task-tool-events.ts`) reads a shell call
  that ran `orca fleet-tasks create|update|finish|comment add`, and the task it printed (text or
  `--json`): Started, Finished (with the handoff note), Asked (a decision), Logged a check or a
  follow-up, Created, Updated, Commented on.
- The cards are timed rows (`use-fleet-task-timed-rows.tsx`), added to the worker approvals' rows in
  `NativeChatStructuredSession.tsx`. A turn folds its tool runs when it settles; timed rows stay, so
  the cards show where the calls happened. A card opens the task in place, the same view as the
  goal line's list: description, handoff note, or the answer box for a decision.
- A call made through a shell alias (`${=C} update …`) is not read; agents use `orca fleet-tasks`.

## Phase 3 notes

- `ChatTaskKey` (`src/renderer/src/fleet/trackers/sidebar/ChatTaskKey.tsx`) shows the key of the
  task a chat works on, with a pulsing green dot while it is in progress and "KEY · title · status"
  on hover. It sits after the title of a chat's tab (`SortableTab.tsx`) and on the chat's sidebar
  row, where a click still opens the task page.
- It reads `useChatTask`, which the sidebar's Work section fills. With the sidebar closed the tab
  shows no key; the goal line in the chat still does.
