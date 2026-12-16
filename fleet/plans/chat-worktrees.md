# Where a chat works

Goal g-4e766f6f, task LOCAL-238. Mockups: `fleet/plans/chat-worktrees-mockups/index.html`.

Two chats in one workspace edit the same files. The founder's choice (LOCAL-224): chats work in this
workspace by default, with an easy way to give a chat its own worktree. A Settings default, and a choice per chat.

## Phase 1 — the setting (LOCAL-252, done)

- Settings > Agents > **Where new chats work**: This workspace (default) / Own worktree / Own worktree when busy.
  Stored as `chatWorkspace` in the global settings; absent means this workspace.
- "Busy" means the workspace's sidebar status is working or waiting for permission.
- An own worktree is a child workspace: a new branch `<workspace>-chat-<4 chars>` from the current branch, the
  repo's setup choice, shown as "Chat from <workspace>" and nested under it in the sidebar.
- The New tab menu, the new-agent shortcut (⌥⌘T) and Start on a phase follow the setting. Notes sent to a new
  agent stay in this workspace (their send result is needed at once).
- Only local git worktrees on a branch can branch. Folders, floating terminals and workspaces another window or
  server owns keep the chat here.
- If the worktree can't be made, the chat starts here (with a toast), so a typed prompt is not lost.

Code: `src/shared/fleet/chat-worktrees/chat-workspace-choice.ts` (the rule),
`src/renderer/src/fleet/chat-worktrees/chat-worktree-launch.ts` (making the worktree and starting the chat),
`ChatWorkspaceSetting.tsx`. E2E: `tests/e2e/fleet/chat-worktrees.spec.ts`.

## Phase 2 — per chat (LOCAL-253)

While a chat is empty, the folder chip in its composer footer becomes a menu: "Work here" / "Work in its own
worktree". Switching moves the chat and keeps the draft.

## Phase 3 — merging back (LOCAL-254)

In a chat worktree: "Merge into <parent>" rebases the branch onto the parent's branch, then fast-forwards the
parent. It stops on conflicts or unsaved edits and says why. "Remove worktree" cleans up after.
