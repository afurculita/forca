# Plan: spaces with tabs, chats and folders (code is optional)

Status: approved 2026-12-14. Steps 1–4 built 2026-12-14 (first version). Not built yet: the
"Also move its folder to the Trash" choice when deleting a space, the Spaces onboarding step
showing Personal, and chats with no workspace running in the space folder. The side pane's limits
are listed in `fleet/SEAMS.md` ("Spaces with folders").

Goal: one kind of space for everything. A space can start with no code, be used as a web
browser and a place to chat, and get folders (plain or git) whenever you want. This is also
what lets Forca be your everyday browser.

Decisions (user, 2026-12-14):

- One kind of space. No "code space" or "web space".
- The sidebar section is called **Folders**, not Code: a folder can hold notes, documents or a
  git repo.
- A space can hold several folders and git repos at once.
- Forca makes a **Personal** space on first run.
- Every browser tab you open yourself is a **space tab**, even while you are inside a repo
  workspace. Tabs that agents, dev servers or the CLI open stay with their workspace.

This replaces "A space is one project" in `fleet/plans/spaces-rooms.md` (2026-12-13).

## Design

The approved mockup is `fleet/plans/space-folders-mockups/index.html`. Open it in a browser.
When this text and the mockup disagree, the mockup wins on looks, this text on behaviour.

## Words

Update the "Words" list in `fleet/plans/spaces-rooms.md` to:

- **Space**: a name, a colour, an icon, its own folder, and three sections: Tabs, Chats,
  Folders. Spaces mode shows one space at a time.
- **Folder** (in the UI): anything listed under Folders. It is an upstream project (`Repo`),
  either `kind: 'git'` or `kind: 'folder'`. Code and docs keep saying "project".
- **Space folder**: the folder every space has, `~/Forca/Spaces/<name>`. It is an upstream
  folder project, always the first row under Folders.
- **Workspace**: unchanged (upstream's worktree or folder workspace).

## What already exists (checked 2026-12-14)

- **Folder projects.** `window.api.repos.create({ parentPath, name, kind: 'folder' })` makes a
  directory and registers it (`src/main/ipc/repos/repo-creation-handlers.ts:79`).
  `addNonGitFolder(path)` registers a folder that exists (`store/repos/repo-add-actions.ts:242`).
  A new folder project has exactly one workspace, id `repoId::path`
  (`src/shared/worktree/id.ts:27`). Tabs, terminals and chats key on it.
- **Folder to git.** A background check notices a `.git` at the folder's root and turns the
  project into a git project (`src/main/ipc/worktrees/listing/folder-repo-git-upgrade.ts`). The
  workspace id stays the same, so tabs and chats survive. It is skipped when the project has
  extra folder workspaces.
- **Clone.** `repos:clone` with a cancellable flow (`src/main/ipc/repos.ts:35`,
  `useAddRepoCloneFlow.ts:175`).
- **All workspaces stay mounted.** `TerminalSplitWorkspaceSurfaces.tsx:47` renders a surface for
  every mounted workspace and hides all but the active one. Webviews keep their React key, so a
  page shown in a new place does not reload.
- **Tab rows.** `fleet/browser/new-tab/OtherTabsSection.tsx` already draws browser-tab rows with
  favicons and a jump action.
- **Browser profile per project.** `Repo.browserProfileId`. The space folder's pick is the space's
  profile.
- **Outside links.** `src/main/fleet/link/link-workspaces.ts:51` opens a tab in a workspace with
  `runtime.browserTabCreate`.

## Behaviour

### 1. Space records

1. A fork store holds each space: id, name, colour, icon, the space folder's project id, the
   member project ids in sidebar order. It lives in `localStorage` like the other fork stores.
   Main keeps a copy of the current space's folder workspace id for outside links (step 4).
2. A folder belongs to one space at a time. Adding a folder that is already in another space
   asks first, then moves it.
3. Colour and icon live on the space. When a space has one git member, keep that member's
   `Repo.badgeColor` in step with the space colour, as today.
4. **Migration.** Each project that is a space today becomes a space with that one member, its
   colour and icon. Its space folder is made the first time it is needed (a space tab, a chat
   with no workspace). Nothing changes on screen at migration.
5. **Deleting a space.** Its members become spaces of their own (today's behaviour). The space
   folder stays on disk, unless you tick "Also move its folder to the Trash".

### 2. New space and the Folders section

1. **New space** (dock "+"): name, colour, then "Start with": Just the space's own folder
   (default), A folder on this Mac, Clone a git repo from a URL. It creates
   `~/Forca/Spaces/<name>` with `repos.create`, then opens the space on a new tab.
2. **Folders** lists the space folder first ("space folder"), then each member: plain folders
   with a folder icon and the label "folder", git repos with the label "git" and their
   workspaces under them, as the spaces tree draws them today.
3. **"+" next to Folders**:
   - A folder on this Mac: git or not. A git folder joins as a git project with its
     workspaces.
   - Clone a git repo from a URL: cloned into the space folder, then added.
   - New empty folder: made inside the space folder, added as a folder project.
   - Turn the space folder into a git repo: runs `git init` there. Upstream's check upgrades it.
     Files, tabs and chats stay.
4. When the space has only its space folder, Folders shows a short hint and "+ Add folder".
5. Chats started in the space with no workspace picked run in the space folder's workspace.
   Agents can read and write every plain folder member (added as extra roots where the agent's
   sandbox needs them).

### 3. Space tabs

1. **Which tabs.** A browser tab you open yourself (⌘⇧B, the "+" menu, a new tab from the
   address bar, an outside link) is created in the space folder's workspace. Tabs an agent, a
   dev server, the CLI or a page script opens are created where they are today. One seam in
   the browser tab create action picks the owner.
2. **Tabs section** in the sidebar lists the space tabs, with favicons, newest at the bottom,
   like the mockup. "+" opens a new space tab.
   Below them, "Open in <workspace>" lists every other tab open in the workspace on screen
   (pages, terminals, files) that no other list shows: chats are under Chats, a chat's own tabs
   under its row, pinned tabs above (2026-12-16). Its menu pins the tab, keeps a page loaded, or
   closes the tab.
3. **Where they show.** Inside the space folder's workspace, space tabs fill the main area like
   any tabs. Inside a repo workspace, opening a space tab shows the space folder's surface in a
   side pane next to the workspace (the surface is already mounted, so the page does not
   reload). The pane can be resized, made full width, or closed. It remembers its width per
   space.
4. **Move to ▾** on a space tab: to another space, or into a workspace of this space (so agents
   there can use it). Upstream cannot move a browser tab between workspaces, so moving opens
   the same URL in the target and closes the old tab. Back history is lost; the note in the
   menu says so.
5. **Chat tabs** (2026-12-16). What a chat opens lists under its row: pages, files and
   terminals its agent opens (`orca tab create`, `file open`, `terminal create`), links you click
   in it, and pages its pages open. A tab row's menu (right-click or "…") makes it a space tab, which takes it out of the
   chat, or just moves it out of the chat; Keep loaded and Close are there too. Tabs nobody
   looked at for 4 hours (Memory Saver's default) show a clock and their age, and "N left open"
   in the Tabs header lists them for the whole space, grouped by the chat that opened them, with
   Close all. Closing a chat that still has tabs open offers to close them.
6. **Sort and tidy** (2026-12-16). The ↕ button in the Tabs header sorts the tab lists (order
   opened, newest, last looked at, title, site) and groups them (none, by kind, by site). Its
   Clear part closes duplicates, tabs left open, tabs from finished chats, or all tabs of the
   workspace on screen; "Tidy up now" does duplicates plus tabs left open that no busy chat
   owns. Auto-tidy (off by default; 1 day, 3 days, 1 week) does the same for the space on
   screen. Only pages, files and changes close this way, never terminals, pinned or Keep
   loaded tabs, and every close has Undo. Choices are saved in `forca.tab-tidy.v1`.

### 4. Forca as the browser

1. **Outside links** open as a space tab in the space you are in. If spaces mode is off, they
   open in the Personal space. The renderer tells main the current space folder workspace id
   when the space changes; main stores it in `link-store.ts` and passes it to
   `sendToWorkspace`.
2. Setting "Open outside links in": Current space (default) or Link window (today's behaviour).
3. **Personal space** on first run: space folder `~/Forca/Spaces/Personal`, Default browser
   profile, grey colour, house icon. Onboarding's Spaces step shows it. People who already use
   Forca get it the first time an outside link arrives.

The sidebar in spaces mode shows only the space on screen (decided 2026-12-14, after the user saw
every project listed while Forca was picked). The tree of every project is gone; the dock and the
All sheet (⇧⌘P) move between spaces. A closed side pane comes back from the sidebar's Tabs or the
"Space tabs" button at the bottom right of the workspace.

## Edge cases

- **SSH and remote projects** can be members. The space folder is always local.
- **A space folder that was deleted on disk**: show the row as missing with "Make again" and
  "Remove". Space tabs keep their URLs.
- **An agent runs `git init` in a space folder**: upstream turns it into a git project. That is
  fine: tabs and chats keep the same workspace.
- **Spaces mode off ("All in one list")**: space folders show as normal folder projects. Space
  tabs are their tabs.
- **Name clash** for `~/Forca/Spaces/<name>`: add " 2", " 3".

## How this fits the fork rules

New code in `src/renderer/src/fleet/spaces/` (space records, Folders, Tabs section, new space
dialog), `src/renderer/src/fleet/browser/space-tabs/` (owner pick, side pane) and
`src/main/fleet/link/` (current space). Upstream seams, each listed in `fleet/SEAMS.md`:

- `TerminalSplitWorkspaceSurfaces.tsx` and `TerminalWorktreeSplitSurface.tsx`: show the space
  folder surface in a side pane. Focus and shortcut routing assume one active workspace
  (`isWorktreeActive`, `TabGroupSplitLayout.tsx:23`): this is the riskiest seam, so step 3
  starts with a spike.
- The browser tab create action (`tabs-create-actions.ts`): pick the space folder workspace for
  tabs you open yourself.
- Keep the space folder workspace in the mounted list.

The spaces code today treats a space id as a repo id in about 12 fork files
(`space-workspaces.ts`, `space-data.ts`, `space-actions.ts`, `SpaceMenu.tsx`, settings,
`space-colors.ts`, dock and tree). Those are ours, so they change freely.

## Build order (each step works on its own)

1. **Space records** and migration. Nothing changes on screen.
2. **New space dialog, space folders and the Folders section**, with all four "+" choices.
3. **Space tabs**: spike the side pane first, then the owner pick, the Tabs section and
   "Move to ▾".
4. **Forca as the browser**: outside links into the current space, the setting, the Personal
   space and its onboarding.

## Later (separate plans)

Browser keys inside space tabs (⌘T new tab, ⌘N window, ⌘P print, ⌘1–9), bookmarks with import,
a downloads page, private windows, search suggestions, clearing cookies and cache, autofill for
addresses and cards, opening `.html` files from Finder, and sending DRM sites (Netflix, Spotify)
to another browser.
