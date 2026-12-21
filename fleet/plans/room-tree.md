# Plan: a room's views live only in the sidebar, as a tree

Note 2026-12-21: `rooms-simplify.md` replaces parts of this plan. Where they disagree, that plan wins.

Status: approved 2026-12-16. Steps 1 to 7 built 2026-12-16 and 2026-12-17. Two decisions are
replaced by `simple-screens.md` (2026-12-18): a room's things are now tabs on its right side
(like Claude Desktop), and they are flat, in opening order, not a tree.

Decisions (user, 2026-12-16):

- A room has no tab strip at the top. Its views are reached only from the left sidebar, like the
  way Claude Desktop opens things beside a chat.
- Work grows from where it started. Everything a room opens sits under the thing it was opened
  from, so the sidebar shows a tree.
- One chat per room. "Many chats per room" is a saved idea only (LOCAL-284).
- Keep the name "Room". A room can start from a chat, a page, a file or a terminal.

## Design

The mockup is `fleet/plans/room-tree-mockups/index.html`. Open it in a browser. Every row, button
and menu works, and "Grow +4" shows how a room fills up. When this text and the mockup disagree,
the mockup wins on looks and this text wins on behaviour.

- `first-round.html`: the first four layouts (tree, nested, drawer, drill-in).
- `streams.html`: the many-chats idea behind LOCAL-284. Not approved.

Picks in the mockup: sidebar "A · Focus path", header "Breadcrumb".

### The model

- A room has one **root**: the chat, page, file or terminal it started from. That is its top row.
- Every other view has a **parent**: the view it was opened from.
  - A page opened by a link or popup sits under the page that opened it.
  - A page opened by clicking a URL in a terminal (for example a dev server) sits under that
    terminal.
  - Anything the agent opens sits under the chat.
  - Anything opened with + sits under the view that is on screen when you press it.
- A room has at most one chat. If the room started from a page, file or terminal, "Ask about
  this…" adds the chat under that item.

### The sidebar (focus path)

- Only the path to what is on screen is open. Other branches fold into one row with a count,
  such as "+3". "N more…" opens the folded children of one level.
- The 2 newest children at each open level stay visible. So do running terminals and new views.
- Rows show a green dot when a terminal is running. A blue dot means the view is new or changed
  since you last looked. An orange bar marks the views that are on screen now.
- Hovering a row shows three actions. + opens something from this row. ⇱ moves the branch into a
  new room. ✕ closes it.
- Views no chat owns keep their own sidebar list. This was already decided for the sidebar design.

### The screen

- Left: the room's chat, always. Its header says what it was started from, if anything.
- Right: the selected page, file, terminal or diff. Selecting the chat brings back the last view
  you looked at.
- The right side's header replaces the tab strip. It has these parts:
  - a breadcrumb from the root to this view, shortened to "root › … › parent › view";
  - ✕ to close the view;
  - \+ to open something from this view;
  - a button to fill the window;
  - a button to hide the right side.
- With no chat yet, the view fills the window and shows an "Ask about this…" bar.
- When the agent opens something, focus does not move. The new row gets a blue dot.
- Closing a view moves its children up one level and puts focus on its parent.

### Keys

- ⌃Tab and ⌃⇧Tab move through the room's views in sidebar order.
- ⌘W closes the view and focuses its parent.
- ⌃⌘[ and ⌃⌘] go back and forward through what you looked at in this room (⌘[ and ⌘] stay page
  back/forward).
- ⌘\ hides or shows the right side.

## What exists today

Paths are under `src/renderer/src/` unless they start with `src/`.

- **Tab strip:** `components/tab-group/TabGroupPanel.tsx:256-272` draws `TabGroupHeaderStrip` for
  every pane. The room's left pane already swaps it out: `useChatRoomStripCover` in
  `fleet/chat-rooms/ChatRoomHeaderControls.tsx:219-237` returns a cover when
  `view.left === groupId`. The right panes have no such switch. `useChatRoomStripTabs`
  (`fleet/chat-rooms/use-chat-room-view.ts:113`) only filters which tabs the strip shows.
- **Which panes are a room's:** `useChatSideView` (`use-chat-room-view.ts:41-59`) and
  `roomRightPanes` (`:65-76`, splits included).
- **Sidebar list:** `fleet/chat-rooms/ChatRoomTree.tsx:55-177` is a flat list. It groups views by
  `ROOM_TAB_SECTIONS` (pages, terminals, changes, files) from `chat-room-model.ts:47-89`.
  It is mounted in `components/sidebar/workspace-card/activity/WorktreeCardAgents.tsx:340` and
  `fleet/spaces/SpaceRows.tsx:47`.
- **Owner records:** `byWorkspace[worktreeId].links[tabId] = {chat, by, at}`
  (`fleet/chat-rooms/tab-owner-model.ts:15,41-45`). They are saved in localStorage under
  `forca.chatRooms.tabOwners.v1` (`tab-owner-store.ts:25,51-57`). **No parent is stored today.**
- **Where a tab gets its owner:** each of these places will also set the parent.
  - Popups and `target=_blank`: `lib/browser/palette/browser-page-tab-opening.ts:45`. It knows
    the opener tab and calls `inheritFleetChatOwner` (`tab-owner-inherit.ts:12-26`).
  - CLI `tab create`, `file open`, `file openDiff` and `terminal create`: owner ids go from
    `src/shared/fleet/chat-rooms/tab-owner-ids.ts:36-44`, through
    `src/main/fleet/chat-rooms/tab-owner-notify.ts`, to `onTabOwner` in `tab-owner-watch.ts:133-178`.
  - Link clicks in a chat: `claimChatClick` (`tab-owner-watch.ts:64-75`). Clicks in a plain
    terminal are not given an owner today.
  - The room's + button: `chatRoomOwnerForNewTab` (`chat-room-watch.ts:35-40`), applied at
    `tab-owner-watch.ts:96-103`.
- **Room key:** a room is one `ChatRoomEntry` per `ChatKey` (`chat-room-model.ts:16-33`).
  `chatKeyForTab` (`tab-owner-resolve.ts:28-33`) gives a key only for chat and terminal tabs, so
  today a page or file cannot be a room's root.
- **One chat per room** already holds by construction (one entry per `ChatKey`).

## Steps

Each step ships on its own and keeps the app working.

1. **Store the parent.** Add `from?: string` (the parent tab id) to the owner link in
   `tab-owner-model.ts`. Set it in the four places above. A popup or link gets the opener page. A
   CLI call gets the calling tab, or the chat when the agent made the call. The + button gets the
   view on screen. Old links with no `from` count as children of the root. Closing a view moves
   its children to its parent. Write unit tests for every rule.
   - Built 2026-12-16. Saved data is now read in `tab-owner-parse.ts`. Unit tests are in
     `tab-owner-model.test.ts`; the e2e test is in `tests/e2e/fleet/chat-tab-owner.spec.ts`.
   - Gap: a URL clicked in a plain terminal still gets no owner, so it does not land under the
     terminal yet.
2. **Tree model.** Write a pure function that builds the room's tree from links and open tabs. It
   also does the focus-path folding: the open path, the 2 newest siblings, running and new views
   kept, "+N" counts. Unit tests first.
   - Built 2026-12-16 in `room-tree-model.ts`: `roomTree` (the tree), `foldRoomTree` (rows for the
     sidebar), `roomTreeOrder` (⌃Tab order) and `roomTabAncestors` (breadcrumb path). Unit tests in
     `room-tree-model.test.ts`. No e2e test: nothing on screen uses it until step 3.
   - The view on screen also shows its own children, so you see what it opened.
3. **Sidebar tree.** Rewrite `ChatRoomTree.tsx` to draw the tree, with guide lines and the dots,
   the orange bar and the hover actions (+, ✕; ⇱ comes in step 7). Kind sections go away.
   - Built 2026-12-16: `ChatRoomTree.tsx` draws the rows from `use-room-tree-rows.ts`; each row is
     `ChatRoomTreeRow.tsx`. When the room is not on screen, the path to its last shown view stays
     open. A view is "new" when the agent opened it and it was never focused. + (rooms only) shows
     the row on the right, then opens a page or terminal there, so it lands under that row. e2e:
     `tests/e2e/fleet/room-tree.spec.ts`.
   - The orange "on screen" bar was left out: the glass look on the selected row already shows it.
4. **No tab strip on the right.** Add a right-side cover next to `useChatRoomStripCover` that
   draws a `RoomViewHead` (breadcrumb, ✕, +, fill, hide). Each split pane gets its own head.
   Normal workspaces keep their tab strip.
   - Built 2026-12-16: `RoomViewHead.tsx`, drawn by `useChatRoomStripCover` for every pane of the
     room's right side. Fill and hide are one window-only switch per workspace
     (`sideOnly` in `chat-room-store.ts`, drawn by `useChatRoomShownLayout`). With the view hidden,
     the chat header shows "Show the view", and picking a view in the sidebar brings it back.
     `newChatRoomTab` moved to `chat-room-new-tab.ts` and takes the pane to open in. e2e: second
     test in `tests/e2e/fleet/room-tree.spec.ts`.
   - Shared tabs moved from the strip to the sidebar (decided 2026-12-16). Each room's tree starts
     with a "Shared with all rooms" group (`ChatRoomSharedGroup.tsx`) that folds. Dragging a room
     row onto it shares the tab; dragging a shared row onto the room's rows gives it to that room
     (`room-row-drag-store.ts`). The row menu has "Share with all rooms" / "Give to this room"
     (`ShareRowMenuItem.tsx`). Closing a shared tab from a row or the header still says "Closed in
     all rooms" with Undo.
5. **Keys and focus.** ⌃Tab in tree order, ⌘W to the parent, ⌘[ and ⌘] history, ⌘\ hide. When the
   agent opens a view, focus stays and the view is marked new.
   - Built 2026-12-16. Room history uses ⌃⌘[ and ⌃⌘] (decided 2026-12-16): ⌘[ and ⌘] keep page
     back/forward and terminal pane focus. The keys are macOS only by default
     (`src/shared/fleet/chat-rooms/room-keys-keybindings.ts`); actions in `room-key-actions.ts`,
     history in `room-history-model.ts`. ⌃Tab order is the Shared group, then the tree. Closing the
     view on screen shows its parent first, through a seam in the close command
     (`showRoomParentBeforeClose`), so it works for ⌘W, the header ✕ and the sidebar ✕. A page the
     agent opens stays behind when the room already shows a view (`agent-drive-room-rule.ts`). e2e:
     third test in `tests/e2e/fleet/room-tree.spec.ts`.
6. **Rooms that start from a page, file or terminal.** Key a room by its root tab, not only by a
   `ChatKey`. "Ask about this…" adds the room's one chat under the root. This is the largest
   change, so it comes after the tree works for chat rooms.
   - Decided 2026-12-16: opening something from a view makes that view a room's root (+, a link
     or popup from a page, a URL clicked in a terminal). With no chat yet the root's row in the
     Tabs list grows the tree; once a chat is added the room moves to Chats, root on top. The
     "Ask about this…" bar opens the tab chat; "Let it act" makes that agent the room's one chat.
   - Split in three. **6a** (built 2026-12-16): views opened from a view no chat owns record their
     parent in their own store (`loose-tree-model.ts`, `loose-tree-store.ts`, localStorage
     `forca.chatRooms.looseParents.v1`), not as chat links, so the 41 files that read `ChatKey`
     stay as they are. Ways in (`loose-tree-actions.ts`): + on a Tabs row, a popup from a page
     (the `inheritFleetChatOwner` seam), and a page that opens within 8 seconds of a click in a
     terminal (no seam in the link routing code). The Tabs list draws each root's tree
     (`WorkspaceOpenTabRow.tsx`); closing a view moves its children up. e2e: fourth test in
     `room-tree.spec.ts`. **6b** (built 2026-12-16): a view with loose children and no chat shows
     an "Ask about this…" bar at the bottom of its pane (`RootAskBars.tsx`, drawn by
     `TabChatLayer`); it opens the tab chat, and ✕ hides it for that view until reload. "Let it
     act" (`startRoomAgentFor`) now also calls `moveLooseTreeIntoChat`: the views under the root
     become the chat's links, parents first, each keeping its parent and open time
     (`takeLooseBranch`). e2e: fifth test in `room-tree.spec.ts`. **6c** (built 2026-12-17):
     "Let it act" saves the tab as the room's root (`rootTabId` in the room's saved entry). In
     Chats, `ChatRoomRootRow` draws the root's row right before the chat's row, and a CSS sibling
     rule moves the chat's row and its tree one step in. The root leaves the tree under the chat,
     so its children show at the tree's top level. One-line seam in `WorktreeCardAgents.tsx`;
     `SpaceRows.tsx` is fork code. e2e: the fifth test checks the layout.
7. **⇱ Move a branch into a new room, and Map.** Map is an overlay that shows the whole room as a
   graph.
   - Built 2026-12-17. ⇱ on a room's row (`data-chat-room-tree-move-out`; not on the root row
     above the chat) takes the view and its children out of the chat (`room-branch-model.ts`,
     `releaseBranch`) and keeps their shape as loose links, so they show as a tree in Tabs: a room
     with no chat yet, where "Ask about this…" can add one. The view stays on screen; a toast
     says what moved, with Undo. Map (`RoomMap.tsx`, layout in `room-map-model.ts`) covers the
     room's chat and view: boxes left to right as in the mockup, the views on screen outlined, a
     running dot; a click opens that view, Esc or ✕ closes it. It opens from the header's map
     button or ⌃⌘M (`fleet.room.map`; ⌘⇧M is upstream's New markdown tab). The breadcrumb's "…"
     still unfolds the path in place, as built in step 4. e2e: sixth test in `room-tree.spec.ts`.

8. **Split panes in a room (LOCAL-313).** Built 2026-12-17. A room has no tab strip, so a split
   right side lost the strip's drag between panes and its "Close split pane". Now: drag a view's
   sidebar row onto another pane ("Move here" targets show over the room's other panes during the
   drag, `RoomPaneDropZones.tsx`), or use ⇄ in the pane's head to pick a pane. The head's close
   button closes its pane and its views move to the pane next to it (`closeRoomRightPane`). A pane
   a move leaves empty closes too, as with the strip (`room-panes.ts`). These buttons show only
   while the right side is split. e2e: seventh test in `room-tree.spec.ts`.

9. **A dev-server page sits under its terminal (LOCAL-316).** Built 2026-12-17. When the chat's
   agent opens a local page (`localhost:<port>`), Forca finds the process listening on that port
   (the dev badge's port scan and `devServer.info`), then the terminal that runs it. If that
   terminal belongs to the same chat, the page moves under it (`dev-page-parent.ts`). It looks a
   few times over 8 seconds, since a server the agent just started may not be in the last port
   scan yet. With no match, the page stays right under the chat, as before. A page the person
   moved meanwhile is left alone. e2e: `room-dev-page.spec.ts`.

Every step adds or updates an e2e test under `tests/e2e/fleet/`. Before a step counts as done,
it is checked by hand in the running app.

## Decided questions (2026-12-16)

- A dev-server page the agent opens sits under the terminal that serves its port, when a terminal
  in the room serves it. Otherwise today's rule applies (under the view on screen). LOCAL-316.
- Normal workspaces (not rooms) also lose the tab strip, in a later step that moves every
  workspace to the sidebar tree, so the app has one way to switch tabs. LOCAL-317.
- How many newest siblings stay visible is a setting (1 to 10, default 2). Running and new views
  always show. LOCAL-318.
