# Plan: spaces with tabs, chats and folders (code is optional)

Status: approved 2026-12-14. Steps 1–4 built 2026-12-14 (first version). Not built yet: the
"Also move its folder to the Trash" choice when deleting a space, the Spaces onboarding step
showing Personal, and chats with no workspace running in the space folder. Space tabs and the
side pane were removed on 2026-12-16 (see section 3).

Goal: one kind of space for everything. A space can start with no code, be used as a web
browser and a place to chat, and get folders (plain or git) whenever you want. This is also
what lets Forca be your everyday browser.

Decisions (user, 2026-12-14):

- One kind of space. No "code space" or "web space".
- The sidebar section is called **Folders**, not Code: a folder can hold notes, documents or a
  git repo.
- A space can hold several folders and git repos at once.
- Forca makes a **Personal** space on first run.
- ~~Every browser tab you open yourself is a **space tab**.~~ Removed 2026-12-16 (user): there
  are no space tabs. Every tab is an ordinary tab of its workspace.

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
   colour and icon. Its space folder is made the first time it is needed (a link from another app, a chat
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

### 3. Tabs

Space tabs (pages kept in the space folder's workspace and shown in a side pane beside the
workspace in use, plus tabs of any kind pinned as space tabs) were built on 2026-12-14 and
removed on 2026-12-16: the user did not want the concept. Now:

1. **Every tab is an ordinary tab** of its workspace. ⌘⇧B and the "+" menu open pages in the
   workspace in use, as upstream does. There is no side pane and no "Make it a space tab".
2. **Tabs section** in the sidebar lists the tabs of the workspace on screen (pages, terminals,
   files), the same tabs as its tab strip, except chats (under Chats) and what a listed chat
   opened (under that chat's row). "+" opens a page in the workspace on screen. A row's menu
   copies a page's link, opens it in the default browser, moves a tab out of its chat, keeps a
   page loaded, or closes it.
3. **The old space tabs moved once.** The first time you are in a workspace of the space other
   than its folder, the folder's pages move there as ordinary tabs that belong to no chat, with a
   note (`sidebar-tabs/retire-space-tabs.ts`, `forca.space-tabs-retired.v1`). Pinned tabs always
   stayed in their own workspace; the old pins (`forca.space-tab-pins.v1`) are deleted. A space
   that is only its folder keeps its pages there, where they are ordinary tabs already.
4. Moving reopens each page at its address, so back history stays behind.
5. **Chat tabs** (2026-12-16). What a chat opens lists under its row: pages, files and
   terminals its agent opens (`orca tab create`, `file open`, `terminal create`), links you click
   in it, and pages its pages open. A tab row's menu (right-click or "…") moves it out of the chat; Keep loaded and Close are there too. Tabs nobody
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

1. **Outside links** open as a tab of the workspace on screen (2026-12-16). With no workspace
   open, they open in the Personal space folder.
2. Setting "Open outside links in": Workspace on screen (default) or Link window (today's
   behaviour).
3. **Personal space** on first run: space folder `~/Forca/Spaces/Personal`, Default browser
   profile, grey colour, house icon. Onboarding's Spaces step shows it. People who already use
   Forca get it the first time an outside link arrives.

The sidebar in spaces mode shows only the space on screen (decided 2026-12-14, after the user saw
every project listed while Forca was picked). The tree of every project is gone; the dock and the
All sheet (⇧⌘P) move between spaces.

## Edge cases

- **SSH and remote projects** can be members. The space folder is always local.
- **A space folder that was deleted on disk**: show the row as missing with "Make again" and
  "Remove".
- **An agent runs `git init` in a space folder**: upstream turns it into a git project. That is
  fine: tabs and chats keep the same workspace.
- **Spaces mode off ("All in one list")**: space folders show as normal folder projects.
- **Name clash** for `~/Forca/Spaces/<name>`: add " 2", " 3".

## How this fits the fork rules

New code in `src/renderer/src/fleet/spaces/` (space records, Folders, Tabs section, new space
dialog), `src/renderer/src/fleet/browser/sidebar-tabs/` (the Tabs section, its menus, Left
open, sort and tidy) and `src/main/fleet/link/` (outside links). The side pane's upstream seams
were taken out with space tabs on 2026-12-16; none are left for tabs.

The spaces code today treats a space id as a repo id in about 12 fork files
(`space-workspaces.ts`, `space-data.ts`, `space-actions.ts`, `SpaceMenu.tsx`, settings,
`space-colors.ts`, dock and tree). Those are ours, so they change freely.

## Build order (each step works on its own)

1. **Space records** and migration. Nothing changes on screen.
2. **New space dialog, space folders and the Folders section**, with all four "+" choices.
3. **Space tabs** (built, then removed 2026-12-16): now the Tabs section of the workspace on
   screen.
4. **Forca as the browser**: outside links into the current space, the setting, the Personal
   space and its onboarding.

## Later (separate plans)

Browser keys inside pages (⌘T new tab, ⌘N window, ⌘P print, ⌘1–9), bookmarks with import,
a downloads page, private windows, search suggestions, clearing cookies and cache, autofill for
addresses and cards, opening `.html` files from Finder, and sending DRM sites (Netflix, Spotify)
to another browser.
