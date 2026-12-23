# Plan: the "+" launcher moves to the left sidebar as a Start box

Status: built 2026-12-17, steps 1 to 6 (Forca Tasks LOCAL-319 to LOCAL-324). Two differences
from this text: the box opens the tab bar's "+" menu beside the sidebar instead of its own results
list in place of the tree, so there is no agent chip yet and the recent setups sit at the top of that
menu's agent rows; and the recent setups are kept in local storage, not in Settings. The
follow-up that adds the own results list and the agent chip is `fleet/plans/start-box-results.md`.

Mockup: `fleet/plans/launcher-sidebar-mockups/index.html`. Open it in a browser. Tab "D · Start
box" is the chosen design. Tabs A to C are the options we did not pick. When this text and the
mockup disagree, the mockup wins on looks and this text wins on behaviour.

## What it does

One box sits at the top of the left sidebar, under the space header. Its placeholder says
"Start a task, open a URL or file…". It replaces the "+" menu in the tab bar
(`TabBarNewTabMenuContent.tsx`).

- **The box.** ⌘T or a click puts the cursor in it. While it is empty, the room tree stays in
  view. As soon as you type, results replace the tree. Esc clears the box and brings the tree
  back.
- **The chips under the box.**
  - An agent chip shows the default agent, for example "✳ Claude ⌄". Its menu lists every
    agent. Picking one sets the agent that Enter uses. Up to 3 recent agent setups, such as
    "Claude · Opus · high effort", sit at the top of this menu and relaunch in one click. They
    are saved in settings, so they survive a restart. They do not show under the empty box,
    so the tree stays in view.
  - Kind icons open a view in one click. They are the same kinds as today's icon row:
    Terminal, Browser, New Markdown, Open Markdown…, plugin file kinds and Mobile emulator.
    The existing Customize setting still hides and orders them.
- **What Enter does.** The top result always says it in words, so the guess is never hidden.
  ↓ picks another result.
  - Empty box: start the default agent in a new room.
  - A sentence: "Ask Claude: ‹text›". This starts the agent in a new room with that text as
    its first prompt.
  - A URL or host:port: open the page.
  - Text that matches an open tab: jump to it.
  - Everything else: today's results, in this order: open tabs, agents, new kinds, files,
    history, then web search last.
- **Agent options.** Each agent row has a ›. Pressing → or clicking it opens the options as rows
  inside the list, not as a side menu that covers the main pane. Examples are a model or "In its
  own worktree".

## Where new things land

This follows `fleet/plans/room-tree.md`.

- The plain box (clicked, or ⌘T) always starts a new room. It never adds anything to the room on
  screen (decided 2026-12-23). ⌘T twice opens a terminal in a new room too.
- An agent always starts a new room, because each room has one chat.
- The line under the results says where the selected item goes, for example "Opens under
  pnpm dev" or "Opens in a new room".
- To add a view to an existing room, aim the box first: a row's + or the room header's +.
  Then holding ⌥, or clicking "⌥ New room", still sends it to a new room instead.
- Hovering a kind chip, or moving through results, shows a dashed row in the tree at the spot
  where the item will appear.
- Each tree row gets a + on hover. It points the box at that row, so the next view opens under
  it. A small tag in the box ("in pnpm dev ×") shows this, and × removes it.
- The + in a room's right-hand header (from `room-tree.md`) does the same for the view on
  screen. It focuses the sidebar box and aims it. It does not open a second launcher.
- When you start something yourself, focus moves to it. A short note says what opened, with
  Undo. When the agent opens something, focus does not move. That rule comes from the room-tree
  plan.

## What goes away

- The "+" button and its menu in the tab bar. ⌥⌘T and the other new-tab shortcuts stay.
- ⌘T now focuses the box. Pressing ⌘T again while the box is empty opens a terminal, so
  terminal users keep the same key, pressed twice. This replaces the unbound new-tab menu
  shortcut proposed in `new-tab.md`.

## Code to reuse

The search logic already exists. Only the shell around it is new.

- `components/tab-bar/create-entry/`: the classifier, URL rules, file matches, history,
  open-tab search and agent launch options. `TabBarCreateEntry.tsx` takes
  `TabBarCreateEntryProps` and does not depend on the tab bar, so the sidebar can render it with
  a new layout.
- `components/tab-bar/create-menu/tab-create-menu-options.ts`: the kinds and their labels.
- `fleet/spaces/SpaceSidebar.tsx`: mounts the sidebar parts. The box goes at the top, and
  `SidebarCommands` stays at the foot.
- `fleet/chat-rooms/ChatRoomTree.tsx`: the rows that get the hover + and the dashed preview row.

## Steps

1. Add the "Ask ‹agent›: ‹text›" result to the classifier, plus "Enter on an empty box starts the
   default agent". Unit tests in `tab-create-entry-classifier.test.ts`. This also covers point 4
   of `new-tab.md`.
2. Build a `fleet/start-box/` folder: `SidebarStartBox.tsx` (the box and chips) and
   `SidebarStartResults.tsx` (the list in place of the tree). Both reuse the create-entry hooks.
   Put it behind a flag, the same way `sidebar-commands-flag.ts` works.
3. Add a placement target to the launch path: the view on screen, a row picked with +, or a new
   room. Each open call takes it as a parent id.
4. Add the hover + and the dashed preview row to `ChatRoomTree.tsx`.
5. Remove the tab bar "+" while the flag is on. Bind ⌘T to focus the box, and ⌘T on an empty
   focused box to open a terminal. Point the room header + at the box. Add recent setups to
   the agent chip menu.
6. Add a component fixture for the box and an e2e spec in `tests/e2e/fleet/start-box.spec.ts`:
   type a task → a new room appears with that prompt; type a URL → a page opens under the
   current view; ⌥Enter → a new room; ⌘T ⌘T → a terminal under the current view.

## Decisions

Answered by the user on 2026-12-16:

- ⌘T focuses the Start box. ⌘T again on the empty box opens a terminal.
- The Start box lives only in the sidebar. A room header's + aims the sidebar box at the view
  on screen.
- Recent agent setups (up to 3) show at the top of the agent chip's menu, not under the box.
