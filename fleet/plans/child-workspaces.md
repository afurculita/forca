# Child workspaces: one key out, one button back

Goal g-085a8af6 (draft until approved). Mockups: `fleet/plans/child-workspaces-mockups/index.html`.

Child workspaces work today, but they are hard to use, so they rarely get used. The aim: make a child so easy to
start and so safe to bring back that it becomes the normal way to do any piece of work.

How this plan was made (2026-12-18): a blind study. Six designers worked alone, three on Fable and three on Opus,
each from a different starting point (tasks, chat, sidebar, fully automatic, landing first, simplest possible).
Two judges, one Fable and one Opus, scored the six without knowing who wrote them. They picked nearly the same
design (Fable picked P4, Opus picked P3; both are "one key out, one button back"). This plan joins their two
final designs.

## Why it is hard today

- Making a child is buried: right-click > "Parent & Children" > "New Child Worktree..." and then the full
  new-workspace form, or the "Nest under" row hidden in the form's Advanced section.
- A child made that way starts from the repo's default branch, not from the parent's branch.
- The "Child workspaces" section in the Spaces sidebar only lists children. No "+", no actions.
- "Merge into <parent>" shows nothing before it runs: no commits, no files.
- Any uncommitted edit in the parent stops the merge. The main checkout almost always has some, because plain
  chats work there and several sessions edit it at once.
- No row says "this child has work to bring back".
- "Start" on a task phase makes a child only if the "Where new chats work" setting says so, and never records the
  task (`WorktreeLineage.taskId` exists but nothing sets it).

## The rule the person learns

A child is a piece of work you started from here. One key or one click sends work out. Its row always shows the
one button that finishes it.

A child can live in one of three places. The parent link is only a record, so any workspace can be the parent of
any other:

| Where the child lives       | Made as                                          | The finishing button                 |
| --------------------------- | ------------------------------------------------ | ------------------------------------ |
| **This repo** (the default) | a new branch of the parent, from its last commit | **Merge** into the parent            |
| **Another repo**            | a new branch in that repo, from its usual base   | **Create PR** in that repo, as today |
| **A folder** (no git)       | the folder as it is                              | **Done**: no code to move            |

Most children are the first kind, so it is what ⌃Enter and "+" make. The other two are one pick away.

No new settings. No new modes. The name stays "child workspace".

## Start: no form

Two ways in, both through the Start box:

1. **"+" on the "Child workspaces" header** (tooltip "New child"). It opens the Start box with a chip:
   **"In a child of main ×"**. Type and press Enter. × removes the chip, so the chat starts here.
2. **Keyboard:** ⌘T, type, press **⌃Enter**. The hint under the box reads **"Enter: here · ⌃Enter: in a child"**.
   ⌘Enter and ⌥Enter already mean "open in a new room" there, and ⇧Enter means "open in the background", so ⌃Enter
   is the free key.

The header shows for every workspace, even with no children yet, so the "+" is always there. A folder workspace
has no "this repo" place, so its "+" starts with "Another repo or folder" open.

**Picking the place.** The chip is also the place picker. Click it, or type `@` in the box:

- **New branch of main** (the default; shown as "In a child of main")
- Recent repos (for example "forca-site", "arki"): a new branch in that repo
- Recent folders
- **Choose folder…**
- **Existing workspace…**: puts a workspace you already have under this one, with no new branch

The chip then reads "In a child of main · in forca-site" or "· in ~/Notes".

Forca fills in the rest by itself:

- Parent: the workspace you are in.
- Base: in this repo, the parent's current branch at its last commit (fixes today's default-base surprise). In
  another repo, that repo's usual base, as the new-workspace form picks today.
- Name: the task key and title ("FOR-12 fix login"), or the first words of the prompt. Never "Chat from X".
- Branch: `<parent-branch>-<slug>` in this repo; `<slug>` in another repo. A folder gets no branch.
- Agent: the agent of the chat you are in; with no chat, the default agent.
- Setup: the repo's usual setup choice.
- Task: when the text has a # task, link it (`forca-task:///`) and set `lineage.taskId`.
- First message: your text, plus one line. In this repo: "You are in a child of main. Commit your work when you
  finish." In another repo or folder: "You were started from main (path). Read it if you need its code."

The chat opens at once. The row says **"Setting up"** until setup ends, so a slow install never feels frozen.

If the parent has uncommitted edits, one grey line says: **"Started from the last commit. 3 edited files stayed in
main."**

If this repo cannot branch here (a remote workspace, a detached HEAD), "New branch of main" is greyed out with
the reason; the other places still work. If the child cannot be made at all, the chat starts here with a toast.
The typed text is never lost.

## While it works

Each child row shows: status dot · name · task key · one word on the right:

- **Setting up**
- **Working**
- **Needs you** (the agent asked something, or a merge is blocked)
- This repo: **3 to merge** (commits the parent lacks), or **Edits to merge** when nothing is committed yet
- Another repo: **3 commits**, then the PR's state as today (**PR open**, **PR merged**)
- A folder: **Done** once the agent's turn ends with nothing asked

A child in another repo or folder also shows that place in grey after its name ("· forca-site", "· ~/Notes"), so
it is never mistaken for a branch of the parent.

Rows with something to finish sort first and show their button: **Merge**, **Create PR** or **Done**. Other rows
show it on hover. Right-click: the same finishing action, **Throw away** (or **Remove from list** for a folder or
an existing workspace), and **Move under…**. Grandchildren stay folded, as today.

The parent's row gets one small chip, **"1 to finish"**. It takes the waiting colour when a child needs you.

Inside a child, the finishing button sits next to the existing "↖ main" link in the pane head (**"Merge · 3"**,
**"Create PR · 3"** or **"Done"**). It is always shown, not hidden behind the "Show folder and branch" setting.

## Bring it back: 2 clicks (a child in this repo)

**Merge** opens a small preview next to the row:

- Title: **"Merge fix login into main"**
- **"3 commits · 5 files · +120 −14"**, the commit subjects and the file list. Click a file to see its diff.
- Button **"Merge into main"** (Enter), and Cancel (Esc).

It runs today's merge: rebase the child onto the parent, then fast-forward (`merge-into-parent.ts`).

When something is in the way, the preview says so and offers one button:

| Case                                  | Preview says                                 | Button                      |
| ------------------------------------- | -------------------------------------------- | --------------------------- |
| Child has uncommitted files           | lists them                                   | **Commit and merge**        |
| Files clash (rebase undone, as today) | "These files clash with main: a.ts, b.ts"    | **Ask the agent to fix it** |
| Parent has edits in the same files    | "main has edits in x.ts. Commit them first." | **Open main**               |
| Agent still running                   | —                                            | greyed, "Still working"     |

**The key change:** uncommitted edits in the parent stop the merge only when they touch the child's files. Edits
in other files are fine; git's fast-forward keeps them. Forca never commits the parent's files for you.

After a good merge, with no more clicks:

- The child's tabs close. Its chat stays in history.
- The worktree and branch are removed, but only after git confirms the parent holds the child's last commit.
- Toast: **"Merged 3 commits into main."** No "Remove worktree" button any more.

**Throw away** removes at once when there are no commits and no edits. Otherwise it asks once: "Throw away fix
login? 3 commits will be lost." An empty child is removed by itself when you leave it.

## Finishing a child in another repo or folder

- **Another repo:** there is nothing to merge into the parent, because the parent is different code. **Create PR**
  runs the existing Create PR flow in that repo. After the PR merges, the row says "PR merged" and offers
  **Remove**, which deletes the worktree the usual way. Uncommitted files: the button reads **"Commit and create
  PR"** and lists them first.
- **A folder:** **Done** closes the child's tabs and takes it off the list. Forca never deletes or moves the
  folder's files.
- **An existing workspace you moved under this one:** it keeps its own way to finish. **Remove from list** only
  removes the parent link; the workspace stays where it was.

## Forca Tasks

- "Start" on a goal's next phase and "Start chat" on a task page become **"Start in a child"**: one click, the
  same first message as today (plan file and last handoff note). This is the only place a chat goes to a child
  without being asked; plain chats keep working in the main checkout by default.
- To start a task here instead: type #task in the Start box and press Enter.
- Start on a task that already has a live child opens that child. It never makes a second one.
- Place: if the task's project is the repo you are in, the child is a new branch of this workspace. If the
  task's project is another repo, the child is made there, still under the workspace you started from. So a plan
  in one repo can send a phase to another repo with the same one click.
- The task page's Work panel shows the same state word and the same finishing button.
- Status moves by itself: child made → In progress; merged into the default-branch checkout → Done; merged into a
  parent that is itself a child → stays In progress until that parent lands; a child in another repo → today's PR
  rules (PR → In review, merged → Done); a folder child marked Done → Done.
- The toast after merging a phase adds **"Start next: FOR-13 Wire the API"**. A whole plan can then run as: start,
  merge, start next, with no worktree choices.

## What goes away

- The "Parent & Children" submenu and "New Child Worktree...". "New child" and "Merge into main" move to the top
  level of the workspace menu.
- "Set Parent Worktree..." / "Change Parent Worktree..." / "Remove from Parent" become one top-level item,
  **"Move under…"**, with "None" at the top of its list. It is how a workspace from another repo, or a folder,
  becomes a child. Dragging a row still works too.
- The "Nest under" row in the new-workspace form.
- "Work in its own worktree", "Work in <parent>" and "Continue in <parent>" as separate menu items. Merge and Throw
  away cover them; the empty-child cleanup stays automatic.
- The toast's "Remove worktree" button.
- The names "Chat from <name>" and `<slug>-chat-xxxx`, and the word "worktree" in these labels. The setting reads
  "This workspace / A child / A child when busy".

## Not in the first version

- Merging by itself when the agent seems done (P1). Forca would have to guess "done" and then change files in a
  checkout you are editing. A filled Merge button is the nudge instead.
- Undo after a merge. It means moving main back, and other sessions commit to main all the time. The preview is
  the safety check.
- A dry run with `git merge-tree` so the preview says "Fits cleanly" before anything runs (needs git 2.38+). Good
  later step.
- New names ("Branches", "Side work", "Side chats"), `/child` commands, a key in every chat composer, background
  starts, jump keys, "Bring back all", "Start ready phases".

## Steps

1. **Start is easy (this repo)** (FOR-434, done). The "Child workspaces" header shows whenever the active
   workspace can branch, with a "+" (greyed with the reason where it can't) that opens the Start box set to "In a
   child of <name>" (× turns it off). ⌃Enter in the Start box's search field (Ctrl+⇧+Enter off the Mac) sends the
   text to the first "Ask" row in a child. Both go through `launchChatInOwnWorktree`: a new branch from the
   parent's last commit, named after the task's first five words, with the "Commit your work when you finish"
   line. Code: `start-box-child.ts` (the switch), `start-box-keys.ts`, `start-box-pick.ts` (`isChildEnter`),
   `SidebarStartBox.tsx`, `SpaceLineageSection.tsx`, `chat-worktree-launch.ts`; e2e
   `tests/e2e/fleet/child-workspaces.spec.ts`. Moved out: the "Setting up" word and the grey "edits stayed in
   main" line go to step 2 (they need its git call); `lineage.taskId` for a # task goes to step 5; ⌃Enter in the
   Start box's chat input (the command box, not on by default yet) is FOR-459.
   1b. **Other places** (FOR-445). A small ⌄ menu beside the header's "+" (the "+" itself on a workspace that
   can't branch) lists: New branch of <name>, other git repos (a new branch from that repo's usual base), folder
   projects (the folder as it is), and Choose folder… (adds the folder as a project). A pick opens the Start box
   saying "In a child of <name> · in <place>". The child is linked to the workspace it was started from
   (`assignWorktreeParent` takes any repo), and its first message says where it was started from. Rows in another
   repo or a folder show the place in grey after the name. Code: `child-place-launch.ts`, `ChildPlacesMenu.tsx`,
   `child-places.ts`, `start-box-child.ts` (the place). Changed from the first sketch: the place picker sits beside
   the "+" instead of on the Start box chip (a second menu over the box's menu would close it); `@` in the box and
   "Existing workspace…" are left to step 6's "Move under…", which does the same job.
2. **Rows show state** (FOR-435). One main-process call, `fleetWorktreeMerge.childState`
   (`src/main/fleet/chat-worktrees/child-git-state.ts`), returns per child the commits its parent's branch lacks
   (a child in this repo) or the commits ahead of its base branch (another repo), and its uncommitted files. The
   rows read it again when the children change, when an agent starts or ends a turn, after a merge and when the
   window gets focus (`child-state-store.ts`, `use-child-statuses.ts`). A child in another repo shows its PR
   state from the PR cache, which the rows ask to refresh. The rules are in `child-finish.ts`: Working, Needs
   you, N to merge, Edits to merge, N commits, Edits, PR open, PR merged, Done (a folder whose agent stopped).
   Rows with a button sort first. The button: Merge runs today's merge; Create PR opens the child's Source
   Control panel, which holds the Create PR flow (step 4 makes it one click); Done takes a folder child off the
   list and never touches its files (step 4 also closes its tabs). The parent's row in the folders list gets the
   "N to finish" chip, in the waiting colour when a child needs you. When the parent has uncommitted edits, a
   new child says "Started from the last commit. N edited files stayed in <parent>." Left out: the "Setting up"
   word. The setup script runs in an ordinary shell tab and nothing tells the app when it ends, so the word
   needs that signal first; it moves to step 4.
3. **Merge preview** (FOR-436). `merge-into-parent.ts` now stops on parent edits only when they touch the
   child's files (`clashingEdits`; an untracked folder clashes with child files inside it), and can commit the
   child's uncommitted files first (`commitMessage`, the child's name). `fleetWorktreeMerge.preview` returns the
   commits, files with +/− lines, the comparison the diff view needs, the child's uncommitted files, the
   parent's edits in the way, and the clashing files (`git merge-tree`, which touches neither worktree). "Merge"
   on a row opens `MergePreview.tsx`: title, counts, commit subjects, a file list that opens each file's diff in
   the child, and one main button (`merge-preview-model.ts` picks it): **Still working** (greyed while the agent
   runs; the row's button now stays, greyed, instead of hiding), **Open <parent>**, **Ask the agent to fix it**
   (sends the rebase request to the child's chat, or starts one), **Commit and merge**, or **Merge into
   <parent>**. Enter runs it, Esc closes. Also fixed: the first uncommitted file's name lost its first letter
   (git's output was trimmed).
4. **Clean up and the button inside a child** (FOR-437). After a good merge the child goes by itself
   (`child-cleanup.ts`, `removeMergedChild`): back to the parent, then the usual worktree removal (its tabs
   close; its chat stays in history), then its branch, through `fleetWorktreeMerge.dropBranch`, only once git
   confirms the parent holds the branch's last commit. The toast has no "Remove worktree" button any more.
   Right-click on a child row: its finishing action, then **Throw away** for a child Forca made (asks once when
   commits or edits would be lost, then removes worktree and branch), or **Remove from list** for a folder or a
   workspace moved under this one (only the parent link goes). Forca keeps the ids of children it made
   (`markMadeChild`), so one it didn't make, or made before this step, only ever gets "Remove from list".
   Another repo: **Create PR** opens the child's Checks panel, where the Create PR flow starts (the composer's
   open state is local to that panel, so it is one click more); with uncommitted files it reads **Commit and
   create PR** and commits them first (`fleetWorktreeMerge.commitAll`, the child's name as the message); after
   the PR merges the row offers **Remove**, the usual removal. A folder: **Done** closes its tabs and takes it
   off the list; its files are never touched. Inside a child, its first pane head shows "↖ <parent>" and the
   same button with the count, "Merge · 3" (`ChildPaneFinish.tsx`), always shown. On a chat it sits in the
   chat's own header (a room's chat has no pane head); the pane head carries it for other views. It reads the child's state itself, because a
   child in another space has no parent list on screen. A running agent greys the button. Still left out: the
   "Setting up" word (nothing tells the app when the setup shell command ends), and the button on a terminal
   agent's own header when tabs are not switched from the sidebar only (that upstream file is at its line
   limit).
5. **Forca Tasks** (FOR-438, done). "Start" on a phase and "Start chat" on a task page read **"Start in a
   child"** (`start-phase-chat.ts`). The child is a new branch of the workspace you are in when the task's
   project is its repo; otherwise a new branch of the task's repo, still under the workspace you are in. A
   folder project, or a workspace that can't branch, starts the chat in the project's workspace as before.
   The child is named "<key> <title>" and carries a link to the task (`task-child.ts`), so a second Start
   opens it instead, and the task page's button then reads "Open child". The Work panel
   (`FleetTaskWorkPanel.tsx`) shows a child's state word and finishing button. Status: the chat starting
   moves the task to In progress; a merge into the repo's default-branch checkout moves it to Done; a merge
   into any other workspace hands the task link to that parent, so it is done when the parent lands (by
   merge, or by its PR under today's rules); a folder child's Done moves it to Done; a child in another repo
   follows today's PR rules through its link. The merge toast then offers **"Start next: <key> <title>"**,
   the goal's next phase that can start, as a child of the same parent. The task page's own new-workspace
   composer (`fleet-task-composer.ts`) is unchanged: it is the "pick a place yourself" path.
6. **Remove the old paths** (FOR-439, done). A workspace's right-click menu starts with **New child** (the
   Start box set to "In a child of <name>"; it switches to that workspace first), the child's finishing action
   (**Merge into <parent>**, which opens the merge preview at a Merge button on screen, or merges at once when
   none is; or Create PR, Done, Remove) and **Move under…** (`ChildMenuItems.tsx`). The "Parent & Children"
   submenu, "New Child Worktree...", "Set / Change Parent Worktree...", "Remove from Parent" and "Open Parent
   Worktree" are gone from the single-workspace menu. Move under… opens the parent picker, now titled "Move
   <name> under…", with a **None** row at its top while the workspace has a parent (`MoveUnderNone.tsx`); it
   is offered for folder projects too. The new-workspace form has no "Nest under" row. The chat footer's
   folder menu keeps only Merge into <parent> and Copy folder name: "Work in its own worktree", "Work in
   <parent>" and "Continue in <parent>" went, with the code only they used (the empty-chat registry, the
   unused-worktree removal and its `fleetWorktreeMerge.isPristine` call, and the fork's `forkLatestInto`
   change to upstream's fork hook). A child with no task text is named "New child" on a `child-xxxx` branch,
   never "Chat from <name>" or `<slug>-chat-xxxx`. The setting reads "This workspace / A child / A child when
   busy", and the merge messages say "child", not "worktree". The toast's "Remove worktree" button already
   went in step 4. Left as they are: "Remove from Parent" when several workspaces are selected, and in the
   Source Control panel's menu; the upstream `WorktreeLineageSubMenu` code (no longer drawn); the main-process
   changes that let a chat fork into another folder (nothing calls them now).
7. **End-to-end check** (FOR-440, done). `tests/e2e/fleet/child-workspaces.spec.ts` and `start-phase.spec.ts`
   cover the whole loop: "+" → type → a child from the parent's last commit (the parent's loose edit stays
   behind) → its commit → "1 to merge" and "1 to finish" → preview → merge with the parent dirty in another
   file → child gone; the clash case (the parent's edit in the child's file stops it, then Commit and merge);
   a task's "Start in a child" → merge → task Done → "Start next"; a child in another repo → "Commit and
   create PR" commits its files under its name and opens its Checks panel, and its head then reads "Create
   PR · 1"; a folder child → Done with its files untouched; Move under… with another repo's workspace, then
   Remove from list (only the link goes). Fixed on the way: after "Commit and create PR" nothing read the
   child's state again, so its button still said "Commit and create PR".

## Open questions (Decide tasks)

1. Should task "Start" make a child by default? This plan says yes, for task starts only.
2. Which key starts a child in the Start box: ⌃Enter (this plan), or change ⌘Enter to mean "in a child"?
3. When a phase is merged into main, is the task Done (this plan) or In review?
4. After a merge, does the child's chat close (this plan; it stays in history), or does a Claude or Codex chat carry
   on in the parent by itself, as "Continue in <parent>" does today?
5. For a child in another repo, is Create PR the right way to finish (this plan), or should it also be able to
   merge straight into that repo's own checkout, the way a same-repo child merges into its parent?
