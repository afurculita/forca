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

## Phase 2 — per chat (LOCAL-253, done)

- While a chat is empty (no message, nothing running), the folder chip in its composer footer is a menu: Work here
  (current) / Work in its own worktree / Copy folder name. The footer shows only with Settings > Chat UI > composer
  details on.
- "Work in its own worktree" makes a child worktree (as in phase 1), opens a new chat of the same agent there,
  moves the draft (text and images) once the new chat has its session id, and closes the old chat.
- The chat session reports "still empty" into `chat-empty-registry.ts`; nothing in the app store says it.

## Phase 3 — merging back (LOCAL-254, done)

- "Merge into <parent>" in the workspace's sidebar menu, and in the chat footer's folder chip menu, for a worktree
  whose sidebar parent is a git worktree of the same repo on this computer.
- Main process (`src/main/fleet/chat-worktrees/merge-into-parent.ts`, RPC `fleetWorktreeMerge.intoParent`):
  checks both are worktrees of one repo and on branches; stops if either has edits not committed (it names up to
  five files) or there is nothing to merge; rebases the child's branch onto the parent's (undoing the rebase on a
  conflict); then fast-forwards the parent's branch (`merge --ff-only`).
- After a merge the toast offers "Remove worktree" (the usual delete flow, which asks first).
- Teammates can't call the method (`teammate-method-classes.json`, `refused`).

## Moving back (LOCAL-285, done)

- An empty chat in a chat worktree gets "Work in <parent>" in its footer menu instead of "Work in its own worktree".
  It moves the chat and its draft into the parent, like phase 2 in reverse.
- Then the worktree is removed if nothing was done in it: no tabs left, no nested workspaces, no edits, and no
  commits the parent's branch lacks (`fleetWorktreeMerge.isPristine`). The removal is not forced, so git itself
  refuses a worktree with edits. Otherwise it stays and a toast says so.
- A chat that has started can't move. The host's chat fork refuses another workspace
  (`structured-agent-session-fork-source.ts`, the location check), and Claude and Codex copy the conversation into
  the source folder's own storage. Allowing it would mean changing that core session code. For a chat that did
  work, use Merge into <parent>.
