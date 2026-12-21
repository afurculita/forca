# Plan: spaces, rooms, and the tabs a chat opens

Note 2026-12-21: `rooms-simplify.md` replaces parts of this plan. Where they disagree, that plan wins.

Status: approved 2026-12-13, built 2026-12-14 to 2026-12-19.

Decisions (user, 2026-12-13):

- Go with the picks marked ★ in the mockups.
- In a room, the chat always stays on the left. Everything else opens on the right, with an
  easy way to switch.
- The line between the chat and the right side can be dragged.
- A space is one project (2026-12-13). Replaced 2026-12-14: a space has its own folder plus any
  number of folders and git repos. See `fleet/plans/space-folders.md`.
- **Decided 2026-12-19: a room is the only mode for a chat.** Every chat is a room, new or old;
  an older chat becomes one when it comes on screen. The Chat/Room switch, "Make it a chat", the
  offer at 3 tabs, the chips at a chat's end and the Chats & rooms settings group are gone. The
  parts below about Chat mode are kept as history.
- New chats start as Chat until rooms are built and checked (end of step 4). Then the default
  becomes Room (2026-12-13). Done 2026-12-14: step 4 was checked and the built-in default is now
  Room. People who picked a default keep their pick. Changed 2026-12-19: every new chat starts
  as a room, so the pages it opens show beside it. There is no saved default any more (old picks
  are ignored); the prompt box's Chat/Room switch still changes one chat before its first message.
- When you leave a space, its rooms' tabs go to sleep after a while (2026-12-13). See
  "Sleeping tabs" below.
- Step 5 built 2026-12-14. Spaces mode is off by default until step 6 adds the onboarding and
  settings choice; "One project at a time" in the sidebar's Workspace options menu turns it on.
  Sleeping pages reuse upstream's Memory Saver path (it already drops a hidden page's webview and
  keeps its history and scroll), and keep upstream's protections, such as a page an agent drove in
  the last 30 minutes.
- Step 6 built 2026-12-14: Settings → Spaces (first called Workspaces; renamed 2026-12-14 to match
  "Words"), the Chats & rooms group on the Chat UI page, and
  the onboarding Spaces step (onboarding version 5). Spaces mode stays off for people who already
  use Forca; new people pick in onboarding, where "One project at a time" is picked first.
- Keep the name "Room", even though bot groups also have a room (2026-12-13). In code ours is
  a chat room (`ChatRoom…`), so the two never mix.

## Design

The approved mockup is `fleet/plans/spaces-rooms-mockups/index.html`. Open it in a browser. Every
box in it is clickable. When this text and the mockup disagree, the mockup wins on looks and this
text wins on behaviour. It grew out of the tab study in
`~/Developer/workspace/.work/design-consultation/20261210-orca-tabs/orca-tabs.html` ("Rooms with
the tree, in Arc spaces").

## Words

Use these three words the same way everywhere (UI, settings, docs):

- **Project**: a repo (upstream's `Repo`), or a folder group with no repo.
- **Workspace**: upstream's worktree or folder workspace. The word is upstream's and stays as it is.
- **Space**: one project shown alone in the sidebar (spaces mode), with its own colour, like a
  space in Arc. A project's workspaces and their chats sit inside its space. The Settings page
  is **Spaces**, and it lists every project, because each project is a space.
- **Chat**: an agent chat run as today. The tabs it opens are listed as chips at the end of the
  conversation.
- **Room**: a chat that owns its tabs. The chat sits on the left, and its pages, terminals,
  changes and files open on the right.
- **Owner**: the chat a tab belongs to. Rooms and the chip list both need it.

## What already exists (upstream Orca and the fork)

- **Sidebar**: `components/sidebar/worktree-list/listing/WorktreeList.tsx` lists every project
  (`rows/SectionHeader.tsx`) and its workspace cards (`workspace-card/surface/WorktreeCard.tsx`).
  Chat rows come from `workspace-card/activity/useWorktreeAgentRows.ts`. Pinned workspaces come
  from `WorktreeMeta.isPinned`.
- **Colours**: a project already has one (`Repo.badgeColor` and `repoIcon`). A workspace has none.
- **Tabs**: `src/shared/workspace-layout/tab-groups/tab-types.ts` defines tab kinds, tab groups and
  the split tree. They are stored per workspace (`store/slices/tabs/tabs-slice-contract.ts`).
  `setTabGroupSplitRatio` already resizes a split.
- **Fork pane rules**: `src/renderer/src/fleet/pane-tab-kinds/` already limits a split pane to some
  tab kinds and routes new tabs to the right pane. Rooms build on it.
- **No owner link**: nothing records which chat opened a tab. The nearest thing is
  `fleet/browser/new-tab/agent-links-store.ts`. It records which links agents opened in each
  workspace, but not which chat opened them.
- **Agent-opened pages**: `orca tab create` (`src/cli/browser/browser-tab.ts`) calls the
  `browser.tabCreate` RPC. Native chats carry `ORCA_AGENT_SESSION_ID` in their environment. Chats
  run in a terminal carry `ORCA_TAB_ID`. Either one can name the owner.
- **New chat**: the `tab.newAgent` shortcut, `launchAgentInNewTabWithOutcome`, and the tab-bar
  "+" menu.
- **Composer bar**: `native-chat/composer/controls/NativeChatComposerActions.tsx`. The model
  picker sits there.
- **Transcript end**: `native-chat/NativeChatMessageList.tsx`. The chip list goes after the
  live/waiting rows (around line 363–388).
- **Onboarding**: the steps live in `components/onboarding/use-onboarding-flow-types.ts`.
  `ONBOARDING_FLOW_VERSION` is 4, and `remapOpenOnboardingLastCompletedStep` maps saved progress
  from older versions. `AgentSurfaceStep.tsx` is the card pattern to copy.
- **Settings**: pages are registered in `components/settings/navigation/settings-navigation-*`.
  Search entries live in each pane's `*-search.ts` file. There is no Workspaces page yet.
- **Swipe**: a two-finger swipe already moves back and forward through workspace history
  (`src/main/window/main-window/main-window-swipe-navigation.ts`, with wheel samples from
  `src/preload/history-swipe/history-swipe-wheel.ts`).
- **Shortcuts already taken**: `⌃1–9` picks a tab by number. `⌘1–9` picks a workspace by number.
  `⌃Tab` goes to the last-used tab.
- **The word "room" is taken**: it is already a tab kind for a bot group's shared chat
  (`'room'` in `tab-types.ts`). In code, our room is a **chat room** (`ChatRoom…`), so the two
  never mix.

## Behaviour

### 1. Owner link (the base for everything else)

1. A tab opened **by an agent** belongs to that agent's chat.
   - The CLI sends `ownerAgentSessionId` (from `ORCA_AGENT_SESSION_ID`) or `ownerTabId` (from
     `ORCA_TAB_ID`) with `browser.tabCreate`.
   - Terminals and files work the same way when an agent opens them.
2. A tab **you open** belongs to a chat in these cases:
   - You open it from inside the chat: a link, a tool row ("Edited tax.ts"), or a chip.
   - You open it while that room is on screen.
   - Anything else has no owner and behaves as today.
3. The link is saved in a fork store, keyed by tab id. When a tab closes, the store keeps a
   closed record: its kind, title, and URL or path. That record lets a closed tab open again from
   its chip.
4. When a chat is deleted, its links go too. The tabs stay open and lose their owner.

### 2. Rooms

1. **Layout.** A room shows two panes:
   - **Left:** the chat. The left pane has no tab strip, because the chat never changes there.
     The chat's own header holds the room's controls: the tree button first, and the room's ⋯
     menu with the header's other buttons (changed 2026-12-14: one header row, not a room bar
     above the chat's header).
   - **Right:** this chat's other tabs.
   - Picking another chat in the sidebar swaps both sides together.
2. **Right side, strip.** The strip shows only this room's tabs, with full names.
   - A blue dot means the tab is still running, for example a test watcher.
   - Hovering a tab shows its close button.
   - "+" adds a page or a terminal to this room.
   - When the tabs don't fit, the strip scrolls and keeps the current tab in view.
3. **All-tabs view.** A grid button at the end of the strip shows the tab count.
   - It opens a view over the right side: every tab as a small live card, grouped into Pages,
     Terminals, Changes and Files, with a search box.
   - **Esc** closes it.
4. **Tree.** The same tabs, grouped, unfold under the chat's row in the sidebar.
   - It is open by default.
   - Three things open or close it: the tree button in the chat's header, the arrow on the
     chat row, and a shortcut (see "Shortcuts").
   - Clicking a tab in the tree or in the strip selects it in both places.
5. **Divider.** You can drag the line between the two sides.
   - The chat can take 25% to 70% of the width. The default is 38%.
   - Double-click the line to reset it. With the line focused, ← and → move it 2% at a time.
   - Each room saves its own width.
   - Use `setTabGroupSplitRatio`; don't build a second splitter.
6. **Next and previous.** In a room, `⌃Tab` and `⌃⇧Tab` step through the right side's tabs.
   Outside rooms they do what they do today.
7. **Leaving a room.** (Removed 2026-12-19: a chat cannot leave its room.) "Make it a chat" sat in the chat's ⋯ menu. The tabs stay open, and
   the chips list them again.

How to build it: use the real tab groups. Don't draw a separate view, because browser pages must
keep their webviews.

- The left group holds the chat. The right group is limited to non-chat tabs, through the
  pane-tab-kinds routing.
- The right group's strip shows only the tabs owned by the chat in view.
- When you switch rooms, the right group switches its current tab to the one that room used last.

### 3. Chats (not rooms): chips at the end (removed 2026-12-19: every chat is a room)

1. A list at the end of the transcript shows every tab this chat opened. That includes tabs you
   opened from it; those are marked "you".
2. It is **one line** by default: "7 tabs · 4 open", then the first open chips, then "+N more".
   Clicking the count shows all of them.
3. Open tabs show as solid chips. Closed tabs show as dashed chips, and clicking one opens it
   again. Clicking an open chip shows that tab beside the chat, and its × closes the tab.
4. "Make it a room" moves every open tab into a room in one step. It shows from 2 open tabs, and
   waits while the offer at 3 tabs asks the same. One pair of names everywhere: "Make it a room"
   and "Make it a chat". Undo after the offer's "Make it a room" puts each tab back in its pane and
   place.
5. Settings can switch the list to "Full list".
6. The sidebar lists them too, under the chat's row ("3 tabs"), as it does for a room
   (2026-12-15). Clicking one shows it where it is. The chat you are in shows as active in the
   space's Chats list.

### 4. Starting a chat: Chat or Room (removed 2026-12-19: every chat is a room)

1. **A switch in the prompt box**, next to the model picker: "Chat ▾" or "Room ▾".
   - It starts on your default, which you set in Settings. The default is Room (it was Chat until
     step 4 was checked). People who picked a default themselves keep their pick.
   - It can only be changed before the first message.
   - Picking Room shows the room layout at once, with "Nothing open yet" on the right, and
     "New page" and "New terminal". A room with no tabs never folds to a full-width chat
     (changed 2026-12-14: it used to fold, and a new room looked like it covered the old one).
     A plain chat with no tabs still folds.
2. **Offer it later.** A chat that reaches 3 open tabs shows one quiet line above the prompt:
   "This chat opened 2 pages and a terminal. Keep them together in a room?"
   - The choices are "Make it a room" and "Keep as chat".
   - It asks once per chat. A setting turns it off.
   - "Make it a room" shows "Moved 3 tabs into this room · Undo" in the chat.

3. **Quick prompt** (2026-12-14, ideas 1 + 2 of the new-room prototypes). ⌥⌘N, the sidebar's
   Chats "+", "New Chat in Project" and the peek's New chat open a small prompt box over the
   chat on screen. Nothing moves until you send.
   - It has the Chat/Room switch, set to your default. Esc cancels.
   - Enter opens the new chat with the text as its first message. Empty Enter opens an empty
     chat, as before.
   - ⌥Enter starts the chat in the background: it shows in the sidebar, and a toast offers Open.
   - A new room closes the space tabs side pane, so nothing on screen belongs to another chat.
   - When the old chat goes out of sight, a toast says "'Fix tab routing' is still in the
     sidebar · Back", and the room's header shows "← Fix tab routing" until it is used or that
     chat closes. ⌘[ was not used: terminals and bot items already have it.
   - A room on screen fills the window (2026-12-15). When the old chat shared its pane with a
     terminal or page, the room used to squeeze in beside it. Now the person's other panes are
     out of sight (still running) until they go to one of their tabs (sidebar, Back) or press the
     room header's fill button. Code: `chat-rooms/chat-room-fill.ts`.
   - Code: `src/renderer/src/fleet/chat-rooms/quick-chat/`. E2e: `tests/e2e/fleet/quick-chat.spec.ts`.

### 5. Spaces (sidebar)

1. **One space at a time.** The sidebar shows one project's workspaces and chats. It has two
   groups: Pinned (dev servers and long-lived agents) and Today (chats).
2. **Colour.** Each space tints the top of the sidebar with its colour. The colour is the
   project's `Repo.badgeColor`. Changing it in Settings or onboarding changes that badge too, so
   there is one colour per project and not two.
3. **Dock** at the bottom of the sidebar:
   - It holds a square for each space you pin to the dock, then the busy spaces (an agent
     working or a chat waiting for you). Those leave the dock when they go quiet.
   - An orange number counts the chats waiting for you.
   - "All N" opens the All spaces sheet (see "Navigating many spaces").
   - Hovering a square shows a peek of that space's chats without switching.
4. **Switching.** Three ways:
   - Swipe with two fingers over the sidebar. Over the rest of the window, the swipe still goes
     back and forward as today.
   - Press `⌘1–⌘9`. In spaces mode these follow the dock order.
   - Click a dock square.
5. **Needs you.** Chats waiting for you in other spaces show in a small list under Favorites. It
   is on by default and can be turned off.
6. **Favorites.** The tiles at the top are the browser pins marked "everywhere" from the browser
   plan (`fleet/plans/browser.md`). They are not a second list of pins.
7. **Sleeping tabs.** When you leave a space, its rooms keep their tabs for 30 minutes. Then the
   tabs go to sleep:
   - A sleeping browser page drops its webview. It keeps its URL, title and scroll position, and
     loads again when you open it.
   - Terminals never stop. A sleeping terminal is only hidden.
   - A tab with a blue "still running" dot, or a room whose agent is working or waiting for you,
     does not sleep.
   - Coming back shows the room at once. Pages load when you look at them.
   - Settings: "Put tabs to sleep after leaving a space": 10 minutes, 30 minutes (default),
     1 hour, Never. If upstream already has a tab-sleep feature, use it.
8. **Finished chats.** A finished chat leaves Today after 1 day; this can be changed in Settings. Search
   still finds it.
9. **"All in one list"** keeps today's sidebar, unchanged.

### Navigating many spaces

With about 40 projects, one project at a time was not enough: the "All" popover was a grid of 40
letter squares, and the project groups did not show. Mockup:
[`spaces-rooms-mockups/navigation.html`](spaces-rooms-mockups/navigation.html), tabs A and B.

**A. A tree in the sidebar.** The spaces sidebar lists every project, grouped as in the normal
sidebar.

- Groups are the user's own project groups (`Repo.projectGroupId`), in their order (`tabOrder`, then
  `projectGroupOrder`). A nested group shows as "Parent / Child". "Not in a group" comes last, and
  has no header when there are no groups at all.
- A group folds with a click. Folded groups are saved (`foldedGroups` in `forca.spaces.v1`).
- Each project is one row: its icon, its name, a pin when it is pinned to the dock, a working dot,
  and the orange count of chats waiting for you. Right-click pins or unpins it.
- The project on screen is open. It lists its workspaces (pinned first, then the most recently
  used), and today's chats sit under the workspace in use. Chat rows keep their right-click menu and
  room tree.
- "Needs you" (chats waiting in other projects) and Favorites stay at the top.
- A filter box on top: "Go to project or workspace…". Typing narrows the tree to matching projects
  and workspaces, in every group, folded or not.
- Keys: ↑ ↓ move, → opens a project or unfolds a group, ← folds, Enter goes, Esc clears.
  `⇧⌘P` (`fleet.goToSpace`) focuses the filter from anywhere in the workspace view. When the
  sidebar is hidden it opens the All spaces sheet instead.
- A click on a project switches to it; a click on a workspace opens it.

**Icons.** Every square, row and card shows the project's own icon (`Repo.repoIcon`: image,
emoji, icon or letters, set in Settings › Project identity). A project without one shows its first
letter on `Repo.badgeColor`, as a small lit tile. The colour pickers in Settings › Spaces keep the
plain letter so the colour shows.

**The dock** holds only the pinned projects, then the busy ones (an agent working or a chat
waiting), then "All N". Pins are the existing dock state (`docked`; the first five until you change
it). ⌘1–9 and the swipe follow the dock.

**B. The All spaces sheet.** "All N" opens a sheet over the window.

- Header: a search box, the chips All, Busy, Needs you and Pinned with their counts, and an empty
  slot on the right for actions such as Find icons (`fleet/spaces/icons/`, built separately).
- "Recent & busy": up to four projects that wait for you, are working, or were used last.
- Then each project group as a labelled grid of cards: icon, name, workspace count and last
  activity, a working dot and the waiting count. A pin on hover (and right-click) pins the project.
- Keys: the arrows move between cards, Enter opens, Esc closes, typing searches.

Code: `space-nav-model.ts` (grouping, filtering, the tree's rows, the dock order and the sheet's
filters, with tests), `SpaceTree.tsx`, `SpaceTreeRows.tsx`, `SpacesSheet.tsx` (mounted in
`ForcaBrowserProfilesHost`) and `SpaceIcon.tsx`, all in `src/renderer/src/fleet/spaces/`.

### 6. Onboarding

- Add a new step, "Spaces" (first called "Workspaces"), after "Look", with two cards: "One at a time" (default) and "All
  in one list". Each card has a moving preview.
- When "One at a time" is picked, the step shows the projects as coloured chips. Clicking a chip
  changes its colour.
- The footer says the choice can be changed later in Settings.
- Bump `ONBOARDING_FLOW_VERSION` to 5 and add a remap branch, so people partway through onboarding
  land on the right step.
- The step does not ask about rooms.

### 7. Settings

- A new **Spaces** page (first called Workspaces):
  - Sidebar style, as two small cards.
  - The space list: colour, drag order, shortcut, and "In dock".
  - "Swipe over the sidebar" and "⌘1–⌘9", each with an on/off switch.
  - "More options" holds Needs you, when finished chats leave Today, when tabs go to sleep,
    and Favorites (shared, or one set per space).
- A **Chats & rooms** group, added to the existing Chat settings page (no new page):
  - ~~"New chats start as": Chat or Room.~~ Removed 2026-12-19: every new chat starts as a room.
  - "Show the tab tree when a room opens".
  - "List the chat's tabs at the end": One line or Full list.
  - "Offer to turn a busy chat into a room".
- Every row has a search entry.

### 8. Find icons

Most projects show a coloured first letter. "Find icons" (a button in Settings › Spaces, and later in
the All spaces sheet, `FindIconsButton` from `src/renderer/src/fleet/spaces/icons/`) gives them real
icons in one go.

- It looks only at projects with no icon. A switch, "Include projects that have an icon", adds the rest.
- For each project, three at a time, it reads the project's files on the project's own host (this
  computer, SSH, WSL or a paired server) through the app's file reads. No shell. In order:
  1. A logo or app icon file: `logo.svg`, `public/logo.*`, `assets/logo*`, `icon.png`,
     `resources/build/icon.png`, `apple-touch-icon.png`, favicons. Wordmarks and dark/light variants
     rank last; `.icns` is skipped. Small PNG/WebP files are kept as they are; SVG, JPEG, ICO and
     big files are drawn into a 128 px PNG. Files over 4 MB are not read.
  2. The website's favicon: `homepage` in `package.json`, `Cargo.toml` or `pyproject.toml`, else the
     first README link that is not a code host, registry or badge.
  3. The GitHub owner's avatar from the remote. An avatar that three or more projects share (all of
     one person's repos) moves behind the AI pick.
  4. Always: one Claude Haiku call with the project name, its description and the first 1,500
     characters of the README. It answers with one icon from the 20 the app can draw and one emoji,
     each with a short reason. Anything else in the reply is dropped.
     It stops looking after step 1 when it finds a logo.
- The review shows up to four choices per project (the first is picked) plus "Keep", and why. Nothing
  changes until "Apply N icons", which saves each with `updateRepo(id, { repoIcon })`, the same save
  as Settings › Project identity.
- The model call is the runtime method `fleetIcons.aiPick`. It runs the Claude CLI the way chat
  naming and the recap do: same sign-in, the user's own `claude` command if set.
- Cost, measured on 2026-12-14: $0.0015 for the first call, $0.0008 once Claude's prompt cache is
  warm, about 1.5 to 3 seconds each. Forty projects cost about 3 to 6 cents.

## Shortcuts

Each one must be checked against `src/shared/keybindings/definitions-core-1..4.ts` before use.

| Action                        | Key                    | Note                                                           |
| ----------------------------- | ---------------------- | -------------------------------------------------------------- |
| Next / previous space         | swipe on sidebar       | new; the rest of the window keeps back/fwd                     |
| Space by number               | `⌘1–⌘9`                | existing `workspace.selectByIndex`, dock order in spaces mode  |
| Next / previous tab in a room | `⌃Tab` / `⌃⇧Tab`       | existing keys, kept inside the room                            |
| All-tabs view                 | none yet               | `⌥⌘A` is taken; the grid button in the room's strip opens it   |
| Open or close the room's tree | `⌥⇧⌘T`                 | new (`chatRoom.toggleTree`); `⌥⌘T` is upstream's new agent tab |
| Go to project or workspace    | `⇧⌘P`                  | new (`fleet.goToSpace`); `⌘P` is upstream's Go to File         |
| New room                      | `⇧` + the new-chat key | new                                                            |

The mockup uses these keys too.

## How this fits the fork rules

- **Plugin first.** A plugin can't do this. Plugins can't add to the left sidebar (`sidebarCards`
  is not live), can't add tab kinds, can't draw inside the chat, and can't see the swipe. Only the
  settings rows could be a plugin, and splitting them out would cost more than it saves.
- **New code** goes in `src/renderer/src/fleet/spaces/`, `src/renderer/src/fleet/chat-rooms/`
  (owner store, room layout, tray, nudge) and `src/main/fleet/chat-rooms/` (owner ids on the RPC).
- **Storage** is fork stores in localStorage, as the browser profiles do
  (`fleet/browser/profiles/profile-store.ts`).
- **Text**: every new string goes through `t()`. Whole new UI files go in
  `config/localization-coverage-allowlist.json` only when they can't.

Upstream seams, each about one line, all listed in `fleet/SEAMS.md` in the same commit:

- `src/cli/browser/browser-tab.ts` and `browser-tab-create-request.ts`: send the owner ids.
- `hooks/ipc-events/browser/browser-request-ipc-bridge.ts`: record the owner when the tab is made.
- `tabs-create-actions.ts`, beside the pane-tab-kinds hook: record the owner for tabs opened from
  a chat or in a room, and route them to the room's right side.
- `TabGroupPanel.tsx` or `WindowedTabStrip.tsx`: filter the right group's strip to the room's
  tabs, and hide the left strip in a room.
- `NativeChatMessageList.tsx`: one slot after the waiting rows, for the chip list and the
  "Moved 3 tabs" line.
- `NativeChatComposerActions.tsx`: one item for the Chat or Room switch. One slot above the
  composer for the offer.
- `WorktreeList.tsx`: in spaces mode, render our `SpaceSidebar` in place of the long list.
- `workspace-card/activity/` chat row: the tree arrow and the tree rows under a room's row.
- `history-swipe-wheel.ts` and `main-window-swipe-navigation.ts`: mark samples taken over the
  sidebar and send them to the space switcher.
- `definitions-core-*.ts`: the new shortcuts. In spaces mode, `workspace.selectByIndex` follows
  the dock order.
- `use-onboarding-flow-types.ts`, `OnboardingFlow.tsx`, `onboarding-flow-state.ts` and
  `onboarding-defaults.ts`: the new step, the version bump and the remap.
- `settings-navigation-*-sections.ts` and the Chat settings renderer: the new page and group.

## Build order (each step works on its own)

Each step ends with unit tests, an e2e check where the repo has a pattern for it, and a
screenshot check in the running app.

1. **Owner link.** The fork store, owner ids on `browser.tabCreate`, and owners for tabs opened
   from a chat.
   - Proof: an agent runs `orca tab create`, and the tab's owner is that chat. Close the
     tab and the closed record is still there.
2. **Chips at the end of a chat.** One line and full list, reopening a closed tab, and the side
   pane.
   - Proof: an agent opens a page and a terminal. Both chips show. Close one, click its chip, and
     it opens again.
3. **Rooms.** The two-pane layout on real tab groups, the right strip filtered to the room, the
   all-tabs view, the tree under the chat row, the divider with its per-room width, and `⌃Tab`
   kept inside the room.
   - Start with a 1-hour spike: switch between two rooms and check that browser webviews survive
     without reloading. If they reload, stop and report before going on.
   - Proof: two rooms in one workspace. Switching between them swaps both sides, and each keeps
     its own tabs and width.
4. **Starting a chat.** The Chat or Room switch in the prompt box, the default setting, the offer
   at 3 tabs, "Make it a room", and "Make it a chat". When this step is checked, change the
   default for new chats to Room.
5. **Spaces sidebar.** One space at a time, colours from `Repo.badgeColor`, the dock with live
   spaces and badges, peek, `⌘1–⌘9` in dock order, Needs you, finished chats, and sleeping tabs. Then the swipe over the
   sidebar, done last because it touches main and preload.
   - Proof: swiping over the sidebar changes the space. Swiping over a page still goes back.
     With the sleep time set to 1 minute, a room's page in a space you left drops its webview,
     and a running terminal keeps running.
6. **Settings and onboarding.** The Spaces page, the Chats & rooms group, search entries, and
   the onboarding step with the version 5 remap.
   - Proof: a saved onboarding at version 4, step 2 resumes on the right step.

Steps 1–4 can ship before spaces. Step 5 doesn't need rooms.

## Risks

- **Webviews when switching rooms.** If the right group must swap many browser tabs, pages may
  reload or flash. The step 3 spike checks this first.
- **One swipe, two meanings.** Over the sidebar it switches spaces; elsewhere it goes back and
  forward. If that confuses people in use, turn the sidebar swipe off by default. `⌘1–9` and the
  dock still work.
- **Many spaces.** Someone with 20+ projects gets a long dock. The dock shows only spaces you put
  there, plus the live ones; "All" covers the rest.
- **Upstream churn.** The tab strip and sidebar change often upstream. Keep every seam to a single
  call into fork code.

## Open questions

None. All four were answered on 2026-12-13 (see Decisions).
